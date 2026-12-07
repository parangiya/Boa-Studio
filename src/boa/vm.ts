import { type BocModule, OpCode, compileBoaToBoc, decodeBocBinary } from './compiler';
import { createCoreBuiltins, createStdlibRegistry, formatBoaValue, isTruthy } from './stdlib';
import type {
  BoaDiagnostic,
  BoaExecutionResult,
  BoaMap,
  BoaNativeFunction,
  BoaValue,
  FileHost,
  StackFrameInfo,
  VariableSnapshot,
} from './types';

interface VmBinding {
  value: BoaValue;
  isConst: boolean;
}

class VmScope {
  parent: VmScope | null;
  bindings = new Map<string, VmBinding>();
  constructor(parent: VmScope | null = null) {
    this.parent = parent;
  }
  define(name: string, value: BoaValue, isConst: boolean) {
    this.bindings.set(name, { value, isConst });
  }
  lookup(name: string): VmBinding | null {
    if (this.bindings.has(name)) return this.bindings.get(name)!;
    return this.parent ? this.parent.lookup(name) : null;
  }
  assign(name: string, value: BoaValue): boolean {
    const existing = this.bindings.get(name);
    if (existing) {
      if (existing.isConst) throw new Error(`Cannot reassign immutable constant '${name}'`);
      existing.value = value;
      return true;
    }
    return this.parent ? this.parent.assign(name, value) : false;
  }
}

interface VmClosure {
  kind: 'boa-fn';
  name: string;
  params: string[];
  fnIndex: number;
  closure: VmScope;
  body: null;
}

interface VmIterator {
  __vmIter: true;
  items: BoaValue[];
  index: number;
}

interface CallFrame {
  fnIndex: number;
  fnName: string;
  ip: number;
  scope: VmScope;
  line: number;
}

export interface VmRunOptions {
  maxSteps?: number;
  timeoutMs?: number;
  fileHost?: FileHost;
}

export function executeBocModule(mod: BocModule, options: VmRunOptions = {}): BoaExecutionResult {
  const started = Date.now();
  const maxSteps = options.maxSteps ?? 500_000;
  const timeoutMs = options.timeoutMs ?? 3000;
  const stdout: string[] = [];

  const globalScope = new VmScope(null);
  const builtins = createCoreBuiltins((line) => stdout.push(line));
  for (const [k, v] of Object.entries(builtins)) {
    globalScope.define(k, v, true);
  }

  let steps = 0;
  const stack: Array<BoaValue | VmClosure | VmIterator> = [];
  const frames: CallFrame[] = [
    {
      fnIndex: mod.mainIndex,
      fnName: '<main>',
      ip: 0,
      scope: globalScope,
      line: 1,
    },
  ];

  const buildStackTrace = (): StackFrameInfo[] =>
    frames
      .slice()
      .reverse()
      .map((f) => ({
        functionName: f.fnName,
        file: mod.sourceFile,
        line: f.line,
      }));

  const snapshotVars = (): VariableSnapshot[] => {
    const vars: VariableSnapshot[] = [];
    const activeScope = frames[frames.length - 1]?.scope ?? globalScope;
    const seen = new Set<string>();
    let cur: VmScope | null = activeScope;
    while (cur) {
      const scopeLabel: VariableSnapshot['scope'] = cur === globalScope ? 'global' : 'local';
      for (const [name, b] of cur.bindings.entries()) {
        if (seen.has(name)) continue;
        seen.add(name);
        if (typeof b.value === 'object' && b.value !== null && 'kind' in b.value && b.value.kind === 'native-fn') {
          continue;
        }
        vars.push({
          name,
          type: Array.isArray(b.value)
            ? 'list'
            : b.value === null
              ? 'null'
              : typeof b.value === 'object' && 'kind' in b.value
                ? 'function'
                : typeof b.value === 'object'
                  ? 'map'
                  : typeof b.value,
          valuePreview: formatBoaValue(b.value),
          scope: b.isConst ? 'const' : scopeLabel,
        });
      }
      cur = cur.parent;
    }
    return vars;
  };

  const runLoop = (stopFrameDepth: number): BoaValue => {
    while (frames.length > stopFrameDepth) {
      const frame = frames[frames.length - 1];
      const chunk = mod.functions[frame.fnIndex];
      if (!chunk || frame.ip >= chunk.instructions.length) {
        frames.pop();
        stack.push(null);
        continue;
      }

      const instr = chunk.instructions[frame.ip];
      frame.ip++;
      frame.line = instr.line;

      steps++;
      if (steps > maxSteps) {
        throw new Error(`VM instruction limit exceeded (${maxSteps} steps)`);
      }
      if ((steps & 1023) === 0 && Date.now() - started > timeoutMs) {
        throw new Error(`VM execution timed out after ${timeoutMs}ms`);
      }

      switch (instr.op) {
        case OpCode.LOAD_CONST:
          stack.push(mod.constants[instr.operands[0]] ?? null);
          break;
        case OpCode.LOAD_VAR: {
          const name = String(mod.constants[instr.operands[0]]);
          const binding = frame.scope.lookup(name);
          if (!binding) throw new Error(`Undefined variable '${name}'`);
          stack.push(binding.value);
          break;
        }
        case OpCode.DEFINE_LET: {
          const name = String(mod.constants[instr.operands[0]]);
          const val = stack.pop() as BoaValue;
          frame.scope.define(name, val ?? null, false);
          break;
        }
        case OpCode.DEFINE_CONST: {
          const name = String(mod.constants[instr.operands[0]]);
          const val = stack.pop() as BoaValue;
          frame.scope.define(name, val ?? null, true);
          break;
        }
        case OpCode.STORE_VAR: {
          const name = String(mod.constants[instr.operands[0]]);
          const val = stack[stack.length - 1] as BoaValue;
          const ok = frame.scope.assign(name, val);
          if (!ok) throw new Error(`Undefined variable '${name}'`);
          break;
        }
        case OpCode.POP:
          stack.pop();
          break;
        case OpCode.DUP:
          stack.push(stack[stack.length - 1]);
          break;
        case OpCode.NEG: {
          const v = stack.pop() as BoaValue;
          if (typeof v !== 'number') throw new Error("Unary '-' requires a number");
          stack.push(-v);
          break;
        }
        case OpCode.NOT: {
          const v = stack.pop() as BoaValue;
          stack.push(!isTruthy(v));
          break;
        }
        case OpCode.ADD: {
          const r = stack.pop() as BoaValue;
          const l = stack.pop() as BoaValue;
          if (typeof l === 'string' || typeof r === 'string') {
            stack.push(formatBoaValue(l) + formatBoaValue(r));
          } else if (typeof l === 'number' && typeof r === 'number') {
            stack.push(l + r);
          } else if (Array.isArray(l) && Array.isArray(r)) {
            stack.push([...l, ...r]);
          } else {
            throw new Error(`Unsupported operands for '+'`);
          }
          break;
        }
        case OpCode.SUB: {
          const r = stack.pop() as BoaValue;
          const l = stack.pop() as BoaValue;
          if (typeof l !== 'number' || typeof r !== 'number') throw new Error("Operator '-' requires numbers");
          stack.push(l - r);
          break;
        }
        case OpCode.MUL: {
          const r = stack.pop() as BoaValue;
          const l = stack.pop() as BoaValue;
          if (typeof l === 'number' && typeof r === 'number') stack.push(l * r);
          else if (typeof l === 'string' && typeof r === 'number') stack.push(l.repeat(Math.max(0, r)));
          else throw new Error("Operator '*' requires numbers");
          break;
        }
        case OpCode.DIV: {
          const r = stack.pop() as BoaValue;
          const l = stack.pop() as BoaValue;
          if (typeof l !== 'number' || typeof r !== 'number') throw new Error("Operator '/' requires numbers");
          if (r === 0) throw new Error('Division by zero');
          stack.push(l / r);
          break;
        }
        case OpCode.MOD: {
          const r = stack.pop() as BoaValue;
          const l = stack.pop() as BoaValue;
          if (typeof l !== 'number' || typeof r !== 'number') throw new Error("Operator '%' requires numbers");
          if (r === 0) throw new Error('Modulo by zero');
          stack.push(l % r);
          break;
        }
        case OpCode.EQ: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(l === r);
          break;
        }
        case OpCode.NEQ: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(l !== r);
          break;
        }
        case OpCode.LT: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(Number(l) < Number(r));
          break;
        }
        case OpCode.LTE: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(Number(l) <= Number(r));
          break;
        }
        case OpCode.GT: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(Number(l) > Number(r));
          break;
        }
        case OpCode.GTE: {
          const r = stack.pop();
          const l = stack.pop();
          stack.push(Number(l) >= Number(r));
          break;
        }
        case OpCode.JUMP:
          frame.ip = instr.operands[0];
          break;
        case OpCode.JUMP_IF_FALSE: {
          const cond = stack.pop() as BoaValue;
          if (!isTruthy(cond)) frame.ip = instr.operands[0];
          break;
        }
        case OpCode.JUMP_IF_FALSE_PEEK: {
          const cond = stack[stack.length - 1] as BoaValue;
          if (!isTruthy(cond)) frame.ip = instr.operands[0];
          break;
        }
        case OpCode.JUMP_IF_TRUE_PEEK: {
          const cond = stack[stack.length - 1] as BoaValue;
          if (isTruthy(cond)) frame.ip = instr.operands[0];
          break;
        }
        case OpCode.BUILD_ARRAY: {
          const count = instr.operands[0];
          const items = stack.splice(stack.length - count, count) as BoaValue[];
          stack.push(items);
          break;
        }
        case OpCode.BUILD_MAP: {
          const pairs = instr.operands[0];
          const raw = stack.splice(stack.length - pairs * 2, pairs * 2) as BoaValue[];
          const map: BoaMap = {};
          for (let i = 0; i < raw.length; i += 2) {
            map[formatBoaValue(raw[i])] = raw[i + 1];
          }
          stack.push(map);
          break;
        }
        case OpCode.GET_INDEX: {
          const idx = stack.pop() as BoaValue;
          const obj = stack.pop() as BoaValue;
          if (Array.isArray(obj)) {
            if (typeof idx !== 'number') throw new Error('List index must be a number');
            const pos = idx < 0 ? obj.length + idx : idx;
            if (pos < 0 || pos >= obj.length) throw new Error(`List index ${idx} out of bounds`);
            stack.push(obj[pos]);
          } else if (typeof obj === 'string') {
            if (typeof idx !== 'number') throw new Error('String index must be a number');
            const pos = idx < 0 ? obj.length + idx : idx;
            if (pos < 0 || pos >= obj.length) throw new Error(`String index ${idx} out of bounds`);
            stack.push(obj[pos]);
          } else if (obj && typeof obj === 'object' && !('kind' in obj)) {
            stack.push((obj as BoaMap)[formatBoaValue(idx)] ?? null);
          } else {
            throw new Error(`Cannot index into '${typeof obj}'`);
          }
          break;
        }
        case OpCode.SET_INDEX: {
          const val = stack.pop() as BoaValue;
          const idx = stack.pop() as BoaValue;
          const obj = stack.pop() as BoaValue;
          if (Array.isArray(obj) && typeof idx === 'number') {
            obj[idx] = val;
            stack.push(val);
          } else if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('kind' in obj)) {
            (obj as BoaMap)[formatBoaValue(idx)] = val;
            stack.push(val);
          } else {
            throw new Error('Invalid index assignment target');
          }
          break;
        }
        case OpCode.GET_PROP: {
          const prop = String(mod.constants[instr.operands[0]]);
          const obj = stack.pop() as BoaValue;
          if ((Array.isArray(obj) || typeof obj === 'string') && prop === 'length') {
            stack.push(obj.length);
          } else if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('kind' in obj)) {
            stack.push((obj as BoaMap)[prop] ?? null);
          } else {
            throw new Error(`Cannot access property '${prop}' on '${typeof obj}'`);
          }
          break;
        }
        case OpCode.SET_PROP: {
          const prop = String(mod.constants[instr.operands[0]]);
          const val = stack.pop() as BoaValue;
          const obj = stack.pop() as BoaValue;
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('kind' in obj)) {
            (obj as BoaMap)[prop] = val;
            stack.push(val);
          } else {
            throw new Error(`Cannot set property '${prop}' on '${typeof obj}'`);
          }
          break;
        }
        case OpCode.IMPORT_MOD: {
          const modName = String(mod.constants[instr.operands[0]]);
          const alias = String(mod.constants[instr.operands[1]]);
          const modMap = stdlib[modName];
          if (!modMap) throw new Error(`Unknown Boa module '${modName}'`);
          frame.scope.define(alias, modMap, true);
          break;
        }
        case OpCode.MAKE_CLOSURE: {
          const fnIndex = instr.operands[0];
          const proto = mod.functions[fnIndex];
          const closureObj: VmClosure = {
            kind: 'boa-fn',
            name: proto.name,
            params: proto.params,
            fnIndex,
            closure: frame.scope,
            body: null,
          };
          stack.push(closureObj);
          break;
        }
        case OpCode.CALL: {
          const argCount = instr.operands[0];
          const args = stack.splice(stack.length - argCount, argCount) as BoaValue[];
          const callee = stack.pop();
          if (callee && typeof callee === 'object' && 'kind' in callee) {
            if (callee.kind === 'native-fn') {
              const nativeFn = callee as BoaNativeFunction;
              stack.push(nativeFn.call(args));
            } else if (callee.kind === 'boa-fn') {
              if (frames.length > 256) throw new Error('VM call stack overflow');
              const closure = callee as unknown as VmClosure;
              const callScope = new VmScope(closure.closure);
              for (let i = 0; i < closure.params.length; i++) {
                callScope.define(closure.params[i], i < args.length ? args[i] : null, false);
              }
              frames.push({
                fnIndex: closure.fnIndex,
                fnName: closure.name,
                ip: 0,
                scope: callScope,
                line: mod.functions[closure.fnIndex]?.instructions[0]?.line ?? instr.line,
              });
            } else {
              throw new Error('Target is not callable');
            }
          } else {
            throw new Error(`Value '${formatBoaValue(callee as BoaValue)}' is not callable`);
          }
          break;
        }
        case OpCode.RETURN: {
          const retVal = stack.pop() as BoaValue;
          frames.pop();
          stack.push(retVal ?? null);
          break;
        }
        case OpCode.PUSH_SCOPE:
          frame.scope = new VmScope(frame.scope);
          break;
        case OpCode.POP_SCOPE:
          if (frame.scope.parent) frame.scope = frame.scope.parent;
          break;
        case OpCode.ITER_INIT: {
          const iterable = stack.pop() as BoaValue;
          let items: BoaValue[];
          if (Array.isArray(iterable)) items = iterable;
          else if (typeof iterable === 'string') items = iterable.split('');
          else throw new Error(`Cannot iterate over '${typeof iterable}'`);
          stack.push({ __vmIter: true, items, index: 0 });
          break;
        }
        case OpCode.ITER_NEXT: {
          const iter = stack[stack.length - 1] as VmIterator;
          if (!iter || !iter.__vmIter) throw new Error('Corrupted VM iterator state');
          if (iter.index < iter.items.length) {
            stack.push(iter.items[iter.index++]);
          } else {
            stack.pop();
            frame.ip = instr.operands[0];
          }
          break;
        }
        case OpCode.HALT:
          frames.pop();
          return (stack.pop() as BoaValue) ?? null;
      }
    }
    return (stack.pop() as BoaValue) ?? null;
  };

  const invokeClosureSync = (fnVal: unknown, args: BoaValue[]): BoaValue => {
    const closure = fnVal as VmClosure;
    const targetDepth = frames.length;
    const callScope = new VmScope(closure.closure);
    for (let i = 0; i < closure.params.length; i++) {
      callScope.define(closure.params[i], i < args.length ? args[i] : null, false);
    }
    frames.push({
      fnIndex: closure.fnIndex,
      fnName: closure.name,
      ip: 0,
      scope: callScope,
      line: mod.functions[closure.fnIndex]?.instructions[0]?.line ?? 1,
    });
    return runLoop(targetDepth);
  };

  const stdlib = createStdlibRegistry(
    (fnVal, args) => invokeClosureSync(fnVal, args),
    options.fileHost
  );

  try {
    const result = runLoop(0);
    return {
      ok: true,
      mode: 'vm',
      stdout,
      resultPreview: result !== null ? formatBoaValue(result) : null,
      diagnostics: [],
      stackTrace: [],
      variables: snapshotVars(),
      durationMs: Date.now() - started,
      stepsExecuted: steps,
      exitCode: 0,
    };
  } catch (err) {
    const activeLine = frames[frames.length - 1]?.line ?? 1;
    const diag: BoaDiagnostic = {
      file: mod.sourceFile,
      line: activeLine,
      column: 1,
      endLine: activeLine,
      endColumn: 1,
      severity: 'error',
      code: 'E0400',
      message: (err as Error).message,
      stage: 'vm',
    };
    return {
      ok: false,
      mode: 'vm',
      stdout,
      resultPreview: null,
      diagnostics: [diag],
      stackTrace: buildStackTrace(),
      variables: snapshotVars(),
      durationMs: Date.now() - started,
      stepsExecuted: steps,
      exitCode: 1,
    };
  }
}

export function runBoaVm(source: string, file = 'main.boa', options: VmRunOptions = {}): BoaExecutionResult {
  const started = Date.now();
  const compiled = compileBoaToBoc(source, file);
  if (!compiled.ok || !compiled.module) {
    return {
      ok: false,
      mode: 'vm',
      stdout: [],
      resultPreview: null,
      diagnostics: compiled.diagnostics,
      stackTrace: [],
      variables: [],
      durationMs: Date.now() - started,
      stepsExecuted: 0,
      exitCode: 1,
    };
  }
  const vmRes = executeBocModule(compiled.module, options);
  vmRes.diagnostics = [...compiled.diagnostics, ...vmRes.diagnostics];
  return vmRes;
}

export function runBocBinary(binary: Uint8Array, options: VmRunOptions = {}): BoaExecutionResult {
  const mod = decodeBocBinary(binary);
  return executeBocModule(mod, options);
}
