import type { ExprNode, ProgramNode, StmtNode } from './ast';
import { parseBoa } from './parser';
import { analyzeBoaSemantics } from './semantic';
import { createCoreBuiltins, createStdlibRegistry, formatBoaValue, isBoaFunction, isNativeFunction, isTruthy } from './stdlib';
import type {
  BoaDiagnostic,
  BoaExecutionResult,
  BoaFunctionValue,
  BoaMap,
  BoaValue,
  FileHost,
  StackFrameInfo,
  VariableSnapshot,
} from './types';

class ReturnSignal {
  value: BoaValue;
  constructor(value: BoaValue) {
    this.value = value;
  }
}

class BreakSignal {}
class ContinueSignal {}

class BoaRuntimeError extends Error {
  line: number;
  column: number;
  stackFrames: StackFrameInfo[];
  constructor(message: string, line: number, column: number, stackFrames: StackFrameInfo[]) {
    super(message);
    this.line = line;
    this.column = column;
    this.stackFrames = stackFrames;
  }
}

interface EnvBinding {
  value: BoaValue;
  isConst: boolean;
}

class Environment {
  parent: Environment | null;
  bindings = new Map<string, EnvBinding>();

  constructor(parent: Environment | null = null) {
    this.parent = parent;
  }

  define(name: string, value: BoaValue, isConst = false) {
    this.bindings.set(name, { value, isConst });
  }

  lookup(name: string): EnvBinding | null {
    if (this.bindings.has(name)) return this.bindings.get(name)!;
    return this.parent ? this.parent.lookup(name) : null;
  }

  assign(name: string, value: BoaValue): boolean {
    const existing = this.bindings.get(name);
    if (existing) {
      if (existing.isConst) {
        throw new Error(`Cannot reassign constant '${name}'`);
      }
      existing.value = value;
      return true;
    }
    return this.parent ? this.parent.assign(name, value) : false;
  }
}

export interface InterpreterOptions {
  file?: string;
  maxSteps?: number;
  timeoutMs?: number;
  fileHost?: FileHost;
}

export class BoaInterpreterEngine {
  private globalEnv: Environment;
  private stdout: string[] = [];
  private stdlib: Record<string, BoaMap>;
  private callStack: StackFrameInfo[] = [];
  private steps = 0;
  private maxSteps: number;
  private startTime = 0;
  private timeoutMs: number;
  private file: string;

  constructor(options: InterpreterOptions = {}) {
    this.file = options.file ?? 'main.boa';
    this.maxSteps = options.maxSteps ?? 500_000;
    this.timeoutMs = options.timeoutMs ?? 3000;
    this.globalEnv = new Environment();

    const builtins = createCoreBuiltins((line) => this.stdout.push(line));
    for (const [k, v] of Object.entries(builtins)) {
      this.globalEnv.define(k, v, true);
    }

    this.stdlib = createStdlibRegistry(
      (fnVal, args) => this.invokeBoaFunction(fnVal, args, { line: 1, column: 1 }),
      options.fileHost
    );
  }

  private tick(line: number, column: number) {
    this.steps++;
    if (this.steps > this.maxSteps) {
      throw new BoaRuntimeError(
        `Execution step limit exceeded (${this.maxSteps} steps)`,
        line,
        column,
        [...this.callStack]
      );
    }
    if ((this.steps & 1023) === 0 && Date.now() - this.startTime > this.timeoutMs) {
      throw new BoaRuntimeError(
        `Execution timed out after ${this.timeoutMs}ms`,
        line,
        column,
        [...this.callStack]
      );
    }
  }

  getGlobalNames(): string[] {
    return Array.from(this.globalEnv.bindings.keys());
  }

  snapshotVariables(): VariableSnapshot[] {
    const vars: VariableSnapshot[] = [];
    for (const [name, binding] of this.globalEnv.bindings.entries()) {
      if (typeof binding.value === 'object' && binding.value !== null && 'kind' in binding.value && binding.value.kind === 'native-fn') {
        continue;
      }
      vars.push({
        name,
        type: Array.isArray(binding.value)
          ? 'list'
          : binding.value === null
            ? 'null'
            : typeof binding.value === 'object' && 'kind' in binding.value
              ? 'function'
              : typeof binding.value === 'object'
                ? 'map'
                : typeof binding.value,
        valuePreview: formatBoaValue(binding.value),
        scope: binding.isConst ? 'const' : 'global',
      });
    }
    return vars;
  }

  executeProgram(program: ProgramNode, file = this.file): { lastValue: BoaValue; stdout: string[]; stackTrace: StackFrameInfo[]; steps: number } {
    this.file = file;
    this.stdout = [];
    this.steps = 0;
    this.startTime = Date.now();
    this.callStack = [{ functionName: '<module>', file, line: 1, column: 1 }];

    let lastValue: BoaValue = null;
    for (const stmt of program.body) {
      if (stmt.kind === 'FnDeclStmt') {
        const fnVal: BoaFunctionValue = {
          kind: 'boa-fn',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: this.globalEnv,
        };
        this.globalEnv.define(stmt.name, fnVal, false);
      }
    }

    for (const stmt of program.body) {
      if (stmt.kind === 'FnDeclStmt') continue;
      lastValue = this.execStmt(stmt, this.globalEnv);
    }

    return {
      lastValue,
      stdout: [...this.stdout],
      stackTrace: [...this.callStack],
      steps: this.steps,
    };
  }

  private execBlock(stmts: StmtNode[], env: Environment): BoaValue {
    for (const s of stmts) {
      if (s.kind === 'FnDeclStmt') {
        const fnVal: BoaFunctionValue = {
          kind: 'boa-fn',
          name: s.name,
          params: s.params,
          body: s.body,
          closure: env,
        };
        env.define(s.name, fnVal, false);
      }
    }
    let last: BoaValue = null;
    for (const s of stmts) {
      if (s.kind === 'FnDeclStmt') continue;
      last = this.execStmt(s, env);
    }
    return last;
  }

  private execStmt(stmt: StmtNode, env: Environment): BoaValue {
    this.tick(stmt.span.line, stmt.span.column);
    if (this.callStack.length > 0) {
      this.callStack[this.callStack.length - 1].line = stmt.span.line;
      this.callStack[this.callStack.length - 1].column = stmt.span.column;
    }

    switch (stmt.kind) {
      case 'LetStmt': {
        const val = this.evalExpr(stmt.init, env);
        env.define(stmt.name, val, false);
        return null;
      }
      case 'ConstStmt': {
        const val = this.evalExpr(stmt.init, env);
        env.define(stmt.name, val, true);
        return null;
      }
      case 'FnDeclStmt': {
        const fnVal: BoaFunctionValue = {
          kind: 'boa-fn',
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: env,
        };
        env.define(stmt.name, fnVal, false);
        return null;
      }
      case 'ReturnStmt': {
        const val = stmt.value ? this.evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(val);
      }
      case 'BreakStmt':
        throw new BreakSignal();
      case 'ContinueStmt':
        throw new ContinueSignal();
      case 'ImportStmt': {
        const mod = this.stdlib[stmt.moduleName];
        if (!mod) {
          throw new BoaRuntimeError(
            `Unknown module '${stmt.moduleName}'`,
            stmt.span.line,
            stmt.span.column,
            [...this.callStack]
          );
        }
        env.define(stmt.alias, mod, true);
        return null;
      }
      case 'IfStmt': {
        const cond = this.evalExpr(stmt.condition, env);
        if (isTruthy(cond)) {
          return this.execBlock(stmt.thenBranch, new Environment(env));
        }
        if (stmt.elseBranch) {
          return this.execBlock(stmt.elseBranch, new Environment(env));
        }
        return null;
      }
      case 'WhileStmt': {
        while (isTruthy(this.evalExpr(stmt.condition, env))) {
          this.tick(stmt.span.line, stmt.span.column);
          try {
            this.execBlock(stmt.body, new Environment(env));
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return null;
      }
      case 'ForInStmt': {
        const iterable = this.evalExpr(stmt.iterable, env);
        let items: BoaValue[];
        if (Array.isArray(iterable)) {
          items = iterable;
        } else if (typeof iterable === 'string') {
          items = iterable.split('');
        } else {
          throw new BoaRuntimeError(
            `Cannot iterate over type '${typeof iterable}'`,
            stmt.span.line,
            stmt.span.column,
            [...this.callStack]
          );
        }
        for (const item of items) {
          this.tick(stmt.span.line, stmt.span.column);
          const loopEnv = new Environment(env);
          loopEnv.define(stmt.iterator, item, false);
          try {
            this.execBlock(stmt.body, loopEnv);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return null;
      }
      case 'ExprStmt':
        return this.evalExpr(stmt.expr, env);
    }
  }

  private evalExpr(expr: ExprNode, env: Environment): BoaValue {
    this.tick(expr.span.line, expr.span.column);
    switch (expr.kind) {
      case 'LiteralExpr':
        return expr.value;
      case 'IdentExpr': {
        const found = env.lookup(expr.name);
        if (!found) {
          throw new BoaRuntimeError(
            `Undefined variable '${expr.name}'`,
            expr.span.line,
            expr.span.column,
            [...this.callStack]
          );
        }
        return found.value;
      }
      case 'ArrayExpr':
        return expr.elements.map((e) => this.evalExpr(e, env));
      case 'MapExpr': {
        const obj: BoaMap = {};
        for (const entry of expr.entries) {
          obj[entry.key] = this.evalExpr(entry.value, env);
        }
        return obj;
      }
      case 'FnExpr':
        return {
          kind: 'boa-fn',
          name: '<anonymous>',
          params: expr.params,
          body: expr.body,
          closure: env,
        };
      case 'UnaryExpr': {
        const val = this.evalExpr(expr.operand, env);
        if (expr.op === '-') {
          if (typeof val !== 'number') {
            throw new BoaRuntimeError('Unary "-" requires a number', expr.span.line, expr.span.column, [...this.callStack]);
          }
          return -val;
        }
        if (expr.op === '!') {
          return !isTruthy(val);
        }
        return val;
      }
      case 'BinaryExpr': {
        if (expr.op === 'and') {
          const l = this.evalExpr(expr.left, env);
          return isTruthy(l) ? this.evalExpr(expr.right, env) : l;
        }
        if (expr.op === 'or') {
          const l = this.evalExpr(expr.left, env);
          return isTruthy(l) ? l : this.evalExpr(expr.right, env);
        }
        const left = this.evalExpr(expr.left, env);
        const right = this.evalExpr(expr.right, env);
        return this.applyBinaryOp(expr.op, left, right, expr.span.line, expr.span.column);
      }
      case 'AssignExpr': {
        const rhs = this.evalExpr(expr.value, env);
        if (expr.target.kind === 'IdentExpr') {
          const name = expr.target.name;
          let finalVal = rhs;
          if (expr.op !== '=') {
            const cur = env.lookup(name);
            if (!cur) {
              throw new BoaRuntimeError(`Undefined variable '${name}'`, expr.span.line, expr.span.column, [...this.callStack]);
            }
            const binOp = expr.op.slice(0, 1);
            finalVal = this.applyBinaryOp(binOp, cur.value, rhs, expr.span.line, expr.span.column);
          }
          try {
            const ok = env.assign(name, finalVal);
            if (!ok) {
              throw new BoaRuntimeError(`Undefined variable '${name}'`, expr.span.line, expr.span.column, [...this.callStack]);
            }
          } catch (e) {
            throw new BoaRuntimeError((e as Error).message, expr.span.line, expr.span.column, [...this.callStack]);
          }
          return finalVal;
        }
        if (expr.target.kind === 'IndexExpr') {
          const obj = this.evalExpr(expr.target.object, env);
          const idx = this.evalExpr(expr.target.index, env);
          if (Array.isArray(obj) && typeof idx === 'number') {
            let next = rhs;
            if (expr.op !== '=') {
              next = this.applyBinaryOp(expr.op[0], obj[idx] ?? null, rhs, expr.span.line, expr.span.column);
            }
            obj[idx] = next;
            return next;
          }
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('kind' in obj)) {
            const key = formatBoaValue(idx);
            let next = rhs;
            if (expr.op !== '=') {
              next = this.applyBinaryOp(expr.op[0], (obj as BoaMap)[key] ?? null, rhs, expr.span.line, expr.span.column);
            }
            (obj as BoaMap)[key] = next;
            return next;
          }
          throw new BoaRuntimeError('Invalid index assignment target', expr.span.line, expr.span.column, [...this.callStack]);
        }
        if (expr.target.kind === 'MemberExpr') {
          const obj = this.evalExpr(expr.target.object, env);
          if (obj && typeof obj === 'object' && !Array.isArray(obj) && !('kind' in obj)) {
            let next = rhs;
            if (expr.op !== '=') {
              next = this.applyBinaryOp(
                expr.op[0],
                (obj as BoaMap)[expr.target.property] ?? null,
                rhs,
                expr.span.line,
                expr.span.column
              );
            }
            (obj as BoaMap)[expr.target.property] = next;
            return next;
          }
          throw new BoaRuntimeError('Invalid member assignment target', expr.span.line, expr.span.column, [...this.callStack]);
        }
        return rhs;
      }
      case 'IndexExpr': {
        const target = this.evalExpr(expr.object, env);
        const idx = this.evalExpr(expr.index, env);
        if (Array.isArray(target)) {
          if (typeof idx !== 'number') {
            throw new BoaRuntimeError('List index must be a number', expr.span.line, expr.span.column, [...this.callStack]);
          }
          const resolved = idx < 0 ? target.length + idx : idx;
          if (resolved < 0 || resolved >= target.length) {
            throw new BoaRuntimeError(`List index ${idx} out of bounds (length ${target.length})`, expr.span.line, expr.span.column, [...this.callStack]);
          }
          return target[resolved];
        }
        if (typeof target === 'string') {
          if (typeof idx !== 'number') {
            throw new BoaRuntimeError('String index must be a number', expr.span.line, expr.span.column, [...this.callStack]);
          }
          const resolved = idx < 0 ? target.length + idx : idx;
          if (resolved < 0 || resolved >= target.length) {
            throw new BoaRuntimeError(`String index ${idx} out of bounds`, expr.span.line, expr.span.column, [...this.callStack]);
          }
          return target[resolved];
        }
        if (target && typeof target === 'object' && !('kind' in target)) {
          const key = formatBoaValue(idx);
          return key in target ? (target as BoaMap)[key] : null;
        }
        throw new BoaRuntimeError(`Cannot index into '${typeof target}'`, expr.span.line, expr.span.column, [...this.callStack]);
      }
      case 'MemberExpr': {
        const target = this.evalExpr(expr.object, env);
        if (Array.isArray(target)) {
          if (expr.property === 'length') return target.length;
        }
        if (typeof target === 'string') {
          if (expr.property === 'length') return target.length;
        }
        if (target && typeof target === 'object' && !Array.isArray(target) && !('kind' in target)) {
          const map = target as BoaMap;
          if (expr.property in map) return map[expr.property];
          return null;
        }
        throw new BoaRuntimeError(`Cannot read property '${expr.property}' on '${typeof target}'`, expr.span.line, expr.span.column, [...this.callStack]);
      }
      case 'CallExpr': {
        const callee = this.evalExpr(expr.callee, env);
        const args = expr.args.map((a) => this.evalExpr(a, env));
        if (isNativeFunction(callee)) {
          try {
            return callee.call(args);
          } catch (err) {
            throw new BoaRuntimeError(
              (err as Error).message,
              expr.span.line,
              expr.span.column,
              [...this.callStack]
            );
          }
        }
        if (isBoaFunction(callee)) {
          return this.invokeBoaFunction(callee, args, {
            line: expr.span.line,
            column: expr.span.column,
          });
        }
        throw new BoaRuntimeError(`Value '${formatBoaValue(callee)}' is not callable`, expr.span.line, expr.span.column, [...this.callStack]);
      }
    }
  }

  private invokeBoaFunction(
    fnVal: BoaFunctionValue,
    args: BoaValue[],
    callSite: { line: number; column: number }
  ): BoaValue {
    if (this.callStack.length > 256) {
      throw new BoaRuntimeError('Maximum call stack depth exceeded', callSite.line, callSite.column, [...this.callStack]);
    }
    const fnEnv = new Environment(fnVal.closure as Environment);
    for (let i = 0; i < fnVal.params.length; i++) {
      fnEnv.define(fnVal.params[i], i < args.length ? args[i] : null, false);
    }

    this.callStack.push({
      functionName: fnVal.name,
      file: this.file,
      line: callSite.line,
      column: callSite.column,
    });

    try {
      this.execBlock(fnVal.body as StmtNode[], fnEnv);
      return null;
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        return sig.value;
      }
      throw sig;
    } finally {
      this.callStack.pop();
    }
  }

  private applyBinaryOp(op: string, left: BoaValue, right: BoaValue, line: number, col: number): BoaValue {
    switch (op) {
      case '+':
        if (typeof left === 'string' || typeof right === 'string') {
          return formatBoaValue(left) + formatBoaValue(right);
        }
        if (typeof left === 'number' && typeof right === 'number') return left + right;
        if (Array.isArray(left) && Array.isArray(right)) return [...left, ...right];
        throw new BoaRuntimeError(`Unsupported operand types for '+': ${typeof left} and ${typeof right}`, line, col, [...this.callStack]);
      case '-':
        if (typeof left === 'number' && typeof right === 'number') return left - right;
        throw new BoaRuntimeError(`Operator '-' requires numbers`, line, col, [...this.callStack]);
      case '*':
        if (typeof left === 'number' && typeof right === 'number') return left * right;
        if (typeof left === 'string' && typeof right === 'number') return left.repeat(Math.max(0, right));
        throw new BoaRuntimeError(`Operator '*' requires numbers`, line, col, [...this.callStack]);
      case '/':
        if (typeof left === 'number' && typeof right === 'number') {
          if (right === 0) throw new BoaRuntimeError('Division by zero', line, col, [...this.callStack]);
          return left / right;
        }
        throw new BoaRuntimeError(`Operator '/' requires numbers`, line, col, [...this.callStack]);
      case '%':
        if (typeof left === 'number' && typeof right === 'number') {
          if (right === 0) throw new BoaRuntimeError('Modulo by zero', line, col, [...this.callStack]);
          return left % right;
        }
        throw new BoaRuntimeError(`Operator '%' requires numbers`, line, col, [...this.callStack]);
      case '==':
        return left === right;
      case '!=':
        return left !== right;
      case '<':
        return Number(left) < Number(right);
      case '<=':
        return Number(left) <= Number(right);
      case '>':
        return Number(left) > Number(right);
      case '>=':
        return Number(left) >= Number(right);
      default:
        throw new BoaRuntimeError(`Unknown operator '${op}'`, line, col, [...this.callStack]);
    }
  }
}

export function runBoaInterpreter(
  source: string,
  options: InterpreterOptions = {}
): BoaExecutionResult {
  const file = options.file ?? 'main.boa';
  const started = Date.now();
  const parsed = parseBoa(source, file);
  const semanticDiags = analyzeBoaSemantics(parsed.program, file);
  const allDiags: BoaDiagnostic[] = [...parsed.diagnostics, ...semanticDiags];

  if (allDiags.some((d) => d.severity === 'error')) {
    return {
      ok: false,
      mode: 'interpreter',
      stdout: [],
      resultPreview: null,
      diagnostics: allDiags,
      stackTrace: [],
      variables: [],
      durationMs: Date.now() - started,
      stepsExecuted: 0,
      exitCode: 1,
    };
  }

  const engine = new BoaInterpreterEngine(options);
  try {
    const res = engine.executeProgram(parsed.program, file);
    return {
      ok: true,
      mode: 'interpreter',
      stdout: res.stdout,
      resultPreview: res.lastValue !== null ? formatBoaValue(res.lastValue) : null,
      diagnostics: allDiags,
      stackTrace: [],
      variables: engine.snapshotVariables(),
      durationMs: Date.now() - started,
      stepsExecuted: res.steps,
      exitCode: 0,
    };
  } catch (err) {
    const rtErr = err as BoaRuntimeError;
    const line = rtErr.line ?? 1;
    const column = rtErr.column ?? 1;
    allDiags.push({
      file,
      line,
      column,
      endLine: line,
      endColumn: column + 1,
      severity: 'error',
      code: 'E0300',
      message: rtErr.message,
      stage: 'runtime',
    });
    return {
      ok: false,
      mode: 'interpreter',
      stdout: [],
      resultPreview: null,
      diagnostics: allDiags,
      stackTrace: rtErr.stackFrames ?? [],
      variables: engine.snapshotVariables(),
      durationMs: Date.now() - started,
      stepsExecuted: 0,
      exitCode: 1,
    };
  }
}

export class BoaReplSession {
  private engine: BoaInterpreterEngine;
  private fileHost?: FileHost;

  constructor(fileHost?: FileHost) {
    this.fileHost = fileHost;
    this.engine = new BoaInterpreterEngine({ file: '<idle>', fileHost });
  }

  reset() {
    this.engine = new BoaInterpreterEngine({ file: '<idle>', fileHost: this.fileHost });
  }

  getVariables(): VariableSnapshot[] {
    return this.engine.snapshotVariables();
  }

  eval(input: string): {
    ok: boolean;
    stdout: string[];
    value: string | null;
    diagnostics: BoaDiagnostic[];
    variables: VariableSnapshot[];
    needsMoreInput: boolean;
  } {
    const trimmed = input.trimEnd();
    // Detect obvious incomplete block header ending with `:` or `{`
    const lines = trimmed.split('\n');
    const lastLine = lines[lines.length - 1] ?? '';
    if (lines.length === 1 && (lastLine.trimEnd().endsWith(':') || lastLine.trimEnd().endsWith('{'))) {
      return {
        ok: true,
        stdout: [],
        value: null,
        diagnostics: [],
        variables: this.engine.snapshotVariables(),
        needsMoreInput: true,
      };
    }

    const parsed = parseBoa(input, '<idle>');
    const semantic = analyzeBoaSemantics(parsed.program, '<idle>', this.engine.getGlobalNames());
    const diags = [...parsed.diagnostics, ...semantic];
    if (diags.some((d) => d.severity === 'error')) {
      return {
        ok: false,
        stdout: [],
        value: null,
        diagnostics: diags,
        variables: this.engine.snapshotVariables(),
        needsMoreInput: false,
      };
    }

    try {
      const res = this.engine.executeProgram(parsed.program, '<idle>');
      const lastStmt = parsed.program.body[parsed.program.body.length - 1];
      const shouldPrintValue = lastStmt?.kind === 'ExprStmt' && res.lastValue !== null;
      return {
        ok: true,
        stdout: res.stdout,
        value: shouldPrintValue ? formatBoaValue(res.lastValue) : null,
        diagnostics: diags,
        variables: this.engine.snapshotVariables(),
        needsMoreInput: false,
      };
    } catch (err) {
      const rt = err as BoaRuntimeError;
      return {
        ok: false,
        stdout: [],
        value: null,
        diagnostics: [
          ...diags,
          {
            file: '<idle>',
            line: rt.line ?? 1,
            column: rt.column ?? 1,
            endLine: rt.line ?? 1,
            endColumn: (rt.column ?? 1) + 1,
            severity: 'error',
            code: 'E0300',
            message: rt.message,
            stage: 'runtime',
          },
        ],
        variables: this.engine.snapshotVariables(),
        needsMoreInput: false,
      };
    }
  }
}
