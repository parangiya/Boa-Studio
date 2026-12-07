import type { ExprNode, ProgramNode, StmtNode } from './ast';
import { parseBoa } from './parser';
import { analyzeBoaSemantics } from './semantic';
import type { BoaDiagnostic } from './types';

export enum OpCode {
  LOAD_CONST = 0x01,
  LOAD_VAR = 0x02,
  DEFINE_LET = 0x03,
  DEFINE_CONST = 0x04,
  STORE_VAR = 0x05,
  POP = 0x06,
  DUP = 0x07,

  ADD = 0x10,
  SUB = 0x11,
  MUL = 0x12,
  DIV = 0x13,
  MOD = 0x14,
  EQ = 0x15,
  NEQ = 0x16,
  LT = 0x17,
  LTE = 0x18,
  GT = 0x19,
  GTE = 0x1a,
  NOT = 0x1b,
  NEG = 0x1c,

  JUMP = 0x20,
  JUMP_IF_FALSE = 0x21,
  JUMP_IF_FALSE_PEEK = 0x22,
  JUMP_IF_TRUE_PEEK = 0x23,
  CALL = 0x24,
  RETURN = 0x25,
  MAKE_CLOSURE = 0x26,
  BUILD_ARRAY = 0x27,
  BUILD_MAP = 0x28,
  GET_INDEX = 0x29,
  SET_INDEX = 0x2a,
  GET_PROP = 0x2b,
  SET_PROP = 0x2c,
  IMPORT_MOD = 0x2d,
  PUSH_SCOPE = 0x2e,
  POP_SCOPE = 0x2f,
  ITER_INIT = 0x30,
  ITER_NEXT = 0x31,
  HALT = 0xff,
}

export const OPCODE_NAMES: Record<number, string> = {
  [OpCode.LOAD_CONST]: 'LOAD_CONST',
  [OpCode.LOAD_VAR]: 'LOAD_VAR',
  [OpCode.DEFINE_LET]: 'DEFINE_LET',
  [OpCode.DEFINE_CONST]: 'DEFINE_CONST',
  [OpCode.STORE_VAR]: 'STORE_VAR',
  [OpCode.POP]: 'POP',
  [OpCode.DUP]: 'DUP',
  [OpCode.ADD]: 'ADD',
  [OpCode.SUB]: 'SUB',
  [OpCode.MUL]: 'MUL',
  [OpCode.DIV]: 'DIV',
  [OpCode.MOD]: 'MOD',
  [OpCode.EQ]: 'EQ',
  [OpCode.NEQ]: 'NEQ',
  [OpCode.LT]: 'LT',
  [OpCode.LTE]: 'LTE',
  [OpCode.GT]: 'GT',
  [OpCode.GTE]: 'GTE',
  [OpCode.NOT]: 'NOT',
  [OpCode.NEG]: 'NEG',
  [OpCode.JUMP]: 'JUMP',
  [OpCode.JUMP_IF_FALSE]: 'JUMP_IF_FALSE',
  [OpCode.JUMP_IF_FALSE_PEEK]: 'JUMP_IF_FALSE_PEEK',
  [OpCode.JUMP_IF_TRUE_PEEK]: 'JUMP_IF_TRUE_PEEK',
  [OpCode.CALL]: 'CALL',
  [OpCode.RETURN]: 'RETURN',
  [OpCode.MAKE_CLOSURE]: 'MAKE_CLOSURE',
  [OpCode.BUILD_ARRAY]: 'BUILD_ARRAY',
  [OpCode.BUILD_MAP]: 'BUILD_MAP',
  [OpCode.GET_INDEX]: 'GET_INDEX',
  [OpCode.SET_INDEX]: 'SET_INDEX',
  [OpCode.GET_PROP]: 'GET_PROP',
  [OpCode.SET_PROP]: 'SET_PROP',
  [OpCode.IMPORT_MOD]: 'IMPORT_MOD',
  [OpCode.PUSH_SCOPE]: 'PUSH_SCOPE',
  [OpCode.POP_SCOPE]: 'POP_SCOPE',
  [OpCode.ITER_INIT]: 'ITER_INIT',
  [OpCode.ITER_NEXT]: 'ITER_NEXT',
  [OpCode.HALT]: 'HALT',
};

export type BocConstant = number | string | boolean | null;

export interface Instruction {
  op: OpCode;
  operands: number[];
  line: number;
}

export interface FunctionChunk {
  name: string;
  params: string[];
  instructions: Instruction[];
}

export interface BocModule {
  magic: 'BOA1';
  version: number;
  sourceFile: string;
  constants: BocConstant[];
  functions: FunctionChunk[];
  mainIndex: number;
}

export interface CompileResult {
  ok: boolean;
  module: BocModule | null;
  binary: Uint8Array | null;
  diagnostics: BoaDiagnostic[];
}

interface LoopContext {
  continueTarget: number;
  breakPatchIndices: number[];
  scopeDepthAtEntry: number;
  isForLoop: boolean;
}

export function compileAstToBoc(program: ProgramNode, file = 'main.boa'): BocModule {
  const constants: BocConstant[] = [];
  const constIndexMap = new Map<string, number>();
  const functions: FunctionChunk[] = [];

  const internConst = (val: BocConstant): number => {
    const key = val === null ? 'null:null' : `${typeof val}:${String(val)}`;
    const existing = constIndexMap.get(key);
    if (existing !== undefined) return existing;
    const idx = constants.length;
    constants.push(val);
    constIndexMap.set(key, idx);
    return idx;
  };

  const compileFunctionBody = (name: string, params: string[], stmts: StmtNode[], isMain: boolean): number => {
    const fnIdx = functions.length;
    const chunk: FunctionChunk = { name, params, instructions: [] };
    functions.push(chunk);

    const loops: LoopContext[] = [];
    let scopeDepth = 0;

    const emit = (op: OpCode, line: number, ...operands: number[]): number => {
      const idx = chunk.instructions.length;
      chunk.instructions.push({ op, operands, line });
      return idx;
    };

    const patchTarget = (instrIdx: number, targetIp: number) => {
      chunk.instructions[instrIdx].operands[0] = targetIp;
    };

    const compileFnDef = (fnName: string, fnParams: string[], fnBody: StmtNode[], line: number) => {
      const childIdx = compileFunctionBody(fnName, fnParams, fnBody, false);
      const nameIdx = internConst(fnName);
      emit(OpCode.MAKE_CLOSURE, line, childIdx);
      emit(OpCode.DEFINE_LET, line, nameIdx);
    };

    const hoistFunctions = (blockStmts: StmtNode[]) => {
      for (const s of blockStmts) {
        if (s.kind === 'FnDeclStmt') {
          compileFnDef(s.name, s.params, s.body, s.span.line);
        }
      }
    };

    const compileBlock = (blockStmts: StmtNode[], newScope: boolean, hoist = true) => {
      if (newScope) {
        scopeDepth++;
        emit(OpCode.PUSH_SCOPE, blockStmts[0]?.span.line ?? 1);
      }
      if (hoist) hoistFunctions(blockStmts);
      for (const s of blockStmts) {
        if (s.kind === 'FnDeclStmt') continue;
        compileStmt(s);
      }
      if (newScope) {
        scopeDepth--;
        emit(OpCode.POP_SCOPE, blockStmts[blockStmts.length - 1]?.span.line ?? 1);
      }
    };

    const compileExpr = (expr: ExprNode) => {
      const line = expr.span.line;
      switch (expr.kind) {
        case 'LiteralExpr':
          emit(OpCode.LOAD_CONST, line, internConst(expr.value));
          return;
        case 'IdentExpr':
          emit(OpCode.LOAD_VAR, line, internConst(expr.name));
          return;
        case 'ArrayExpr':
          for (const el of expr.elements) compileExpr(el);
          emit(OpCode.BUILD_ARRAY, line, expr.elements.length);
          return;
        case 'MapExpr':
          for (const e of expr.entries) {
            emit(OpCode.LOAD_CONST, line, internConst(e.key));
            compileExpr(e.value);
          }
          emit(OpCode.BUILD_MAP, line, expr.entries.length);
          return;
        case 'FnExpr': {
          const childIdx = compileFunctionBody('<anonymous>', expr.params, expr.body, false);
          emit(OpCode.MAKE_CLOSURE, line, childIdx);
          return;
        }
        case 'UnaryExpr':
          compileExpr(expr.operand);
          emit(expr.op === '-' ? OpCode.NEG : OpCode.NOT, line);
          return;
        case 'BinaryExpr': {
          if (expr.op === 'and') {
            compileExpr(expr.left);
            const jumpEnd = emit(OpCode.JUMP_IF_FALSE_PEEK, line, 0);
            emit(OpCode.POP, line);
            compileExpr(expr.right);
            patchTarget(jumpEnd, chunk.instructions.length);
            return;
          }
          if (expr.op === 'or') {
            compileExpr(expr.left);
            const jumpEnd = emit(OpCode.JUMP_IF_TRUE_PEEK, line, 0);
            emit(OpCode.POP, line);
            compileExpr(expr.right);
            patchTarget(jumpEnd, chunk.instructions.length);
            return;
          }
          compileExpr(expr.left);
          compileExpr(expr.right);
          const opMap: Record<string, OpCode> = {
            '+': OpCode.ADD,
            '-': OpCode.SUB,
            '*': OpCode.MUL,
            '/': OpCode.DIV,
            '%': OpCode.MOD,
            '==': OpCode.EQ,
            '!=': OpCode.NEQ,
            '<': OpCode.LT,
            '<=': OpCode.LTE,
            '>': OpCode.GT,
            '>=': OpCode.GTE,
          };
          emit(opMap[expr.op], line);
          return;
        }
        case 'AssignExpr': {
          const binOpMap: Record<string, OpCode> = {
            '+=': OpCode.ADD,
            '-=': OpCode.SUB,
            '*=': OpCode.MUL,
            '/=': OpCode.DIV,
          };
          if (expr.target.kind === 'IdentExpr') {
            const nameIdx = internConst(expr.target.name);
            if (expr.op === '=') {
              compileExpr(expr.value);
            } else {
              emit(OpCode.LOAD_VAR, line, nameIdx);
              compileExpr(expr.value);
              emit(binOpMap[expr.op], line);
            }
            emit(OpCode.STORE_VAR, line, nameIdx);
            return;
          }
          if (expr.target.kind === 'IndexExpr') {
            compileExpr(expr.target.object);
            compileExpr(expr.target.index);
            if (expr.op === '=') {
              compileExpr(expr.value);
            } else {
              compileExpr(expr.target);
              compileExpr(expr.value);
              emit(binOpMap[expr.op], line);
            }
            emit(OpCode.SET_INDEX, line);
            return;
          }
          if (expr.target.kind === 'MemberExpr') {
            const propIdx = internConst(expr.target.property);
            compileExpr(expr.target.object);
            if (expr.op === '=') {
              compileExpr(expr.value);
            } else {
              compileExpr(expr.target);
              compileExpr(expr.value);
              emit(binOpMap[expr.op], line);
            }
            emit(OpCode.SET_PROP, line, propIdx);
            return;
          }
          return;
        }
        case 'IndexExpr':
          compileExpr(expr.object);
          compileExpr(expr.index);
          emit(OpCode.GET_INDEX, line);
          return;
        case 'MemberExpr':
          compileExpr(expr.object);
          emit(OpCode.GET_PROP, line, internConst(expr.property));
          return;
        case 'CallExpr':
          compileExpr(expr.callee);
          for (const a of expr.args) compileExpr(a);
          emit(OpCode.CALL, line, expr.args.length);
          return;
      }
    };

    const compileStmt = (stmt: StmtNode) => {
      const line = stmt.span.line;
      switch (stmt.kind) {
        case 'LetStmt':
          compileExpr(stmt.init);
          emit(OpCode.DEFINE_LET, line, internConst(stmt.name));
          return;
        case 'ConstStmt':
          compileExpr(stmt.init);
          emit(OpCode.DEFINE_CONST, line, internConst(stmt.name));
          return;
        case 'FnDeclStmt':
          compileFnDef(stmt.name, stmt.params, stmt.body, line);
          return;
        case 'ImportStmt':
          emit(OpCode.IMPORT_MOD, line, internConst(stmt.moduleName), internConst(stmt.alias));
          return;
        case 'ReturnStmt':
          if (stmt.value) {
            compileExpr(stmt.value);
          } else {
            emit(OpCode.LOAD_CONST, line, internConst(null));
          }
          emit(OpCode.RETURN, line);
          return;
        case 'IfStmt': {
          compileExpr(stmt.condition);
          const jumpElse = emit(OpCode.JUMP_IF_FALSE, line, 0);
          compileBlock(stmt.thenBranch, true);
          if (stmt.elseBranch) {
            const jumpEnd = emit(OpCode.JUMP, line, 0);
            patchTarget(jumpElse, chunk.instructions.length);
            compileBlock(stmt.elseBranch, true);
            patchTarget(jumpEnd, chunk.instructions.length);
          } else {
            patchTarget(jumpElse, chunk.instructions.length);
          }
          return;
        }
        case 'WhileStmt': {
          const loopStart = chunk.instructions.length;
          compileExpr(stmt.condition);
          const exitJump = emit(OpCode.JUMP_IF_FALSE, line, 0);
          const ctx: LoopContext = {
            continueTarget: loopStart,
            breakPatchIndices: [],
            scopeDepthAtEntry: scopeDepth,
            isForLoop: false,
          };
          loops.push(ctx);
          compileBlock(stmt.body, true);
          emit(OpCode.JUMP, line, loopStart);
          const endIp = chunk.instructions.length;
          patchTarget(exitJump, endIp);
          for (const bIdx of ctx.breakPatchIndices) patchTarget(bIdx, endIp);
          loops.pop();
          return;
        }
        case 'ForInStmt': {
          compileExpr(stmt.iterable);
          emit(OpCode.ITER_INIT, line);
          const iterStart = chunk.instructions.length;
          const iterNextIdx = emit(OpCode.ITER_NEXT, line, 0);
          const ctx: LoopContext = {
            continueTarget: iterStart,
            breakPatchIndices: [],
            scopeDepthAtEntry: scopeDepth,
            isForLoop: true,
          };
          loops.push(ctx);
          scopeDepth++;
          emit(OpCode.PUSH_SCOPE, line);
          emit(OpCode.DEFINE_LET, line, internConst(stmt.iterator));
          compileBlock(stmt.body, false);
          scopeDepth--;
          emit(OpCode.POP_SCOPE, line);
          emit(OpCode.JUMP, line, iterStart);
          const afterLoop = chunk.instructions.length;
          patchTarget(iterNextIdx, afterLoop);
          if (ctx.breakPatchIndices.length > 0) {
            const breakTarget = chunk.instructions.length;
            emit(OpCode.POP, line); // pop iterator object on break
            const skipPop = chunk.instructions.length;
            // adjust normal exit to jump over POP
            patchTarget(iterNextIdx, skipPop);
            chunk.instructions.splice(breakTarget, 0); // no-op structural note
            // Wait: simpler! Put POP at breakTarget, and let normal ITER_NEXT jump to breakTarget + 1!
            // Re-order cleanly:
            chunk.instructions.pop(); // remove POP we just emitted
            const normalJumpOverPop = emit(OpCode.JUMP, line, 0);
            const popIterIp = chunk.instructions.length;
            emit(OpCode.POP, line);
            const finalEnd = chunk.instructions.length;
            patchTarget(iterNextIdx, normalJumpOverPop);
            patchTarget(normalJumpOverPop, finalEnd);
            for (const bIdx of ctx.breakPatchIndices) patchTarget(bIdx, popIterIp);
          }
          loops.pop();
          return;
        }
        case 'BreakStmt': {
          const ctx = loops[loops.length - 1];
          if (ctx) {
            const extraScopes = scopeDepth - ctx.scopeDepthAtEntry;
            for (let s = 0; s < extraScopes; s++) {
              emit(OpCode.POP_SCOPE, line);
            }
            const j = emit(OpCode.JUMP, line, 0);
            ctx.breakPatchIndices.push(j);
          }
          return;
        }
        case 'ContinueStmt': {
          const ctx = loops[loops.length - 1];
          if (ctx) {
            const extraScopes = scopeDepth - ctx.scopeDepthAtEntry;
            for (let s = 0; s < extraScopes; s++) {
              emit(OpCode.POP_SCOPE, line);
            }
            emit(OpCode.JUMP, line, ctx.continueTarget);
          }
          return;
        }
        case 'ExprStmt':
          compileExpr(stmt.expr);
          emit(OpCode.POP, line);
          return;
      }
    };

    compileBlock(stmts, false, true);
    if (isMain) {
      emit(OpCode.HALT, stmts[stmts.length - 1]?.span.line ?? 1);
    } else {
      emit(OpCode.LOAD_CONST, stmts[stmts.length - 1]?.span.line ?? 1, internConst(null));
      emit(OpCode.RETURN, stmts[stmts.length - 1]?.span.line ?? 1);
    }
    return fnIdx;
  };

  const mainIndex = compileFunctionBody('<main>', [], program.body, true);

  return {
    magic: 'BOA1',
    version: 1,
    sourceFile: file,
    constants,
    functions,
    mainIndex,
  };
}

class BinaryWriter {
  private bytes: number[] = [];

  writeU8(v: number) {
    this.bytes.push(v & 0xff);
  }
  writeU16(v: number) {
    this.bytes.push((v >> 8) & 0xff, v & 0xff);
  }
  writeU32(v: number) {
    this.bytes.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff);
  }
  writeF64(v: number) {
    const buf = new ArrayBuffer(8);
    new DataView(buf).setFloat64(0, v, false);
    const arr = new Uint8Array(buf);
    for (let i = 0; i < 8; i++) this.bytes.push(arr[i]);
  }
  writeString(s: string) {
    const encoded = new TextEncoder().encode(s);
    this.writeU32(encoded.length);
    for (let i = 0; i < encoded.length; i++) this.bytes.push(encoded[i]);
  }
  toUint8Array(): Uint8Array {
    return new Uint8Array(this.bytes);
  }
}

class BinaryReader {
  private view: DataView;
  private bytes: Uint8Array;
  private offset = 0;

  constructor(data: Uint8Array) {
    this.bytes = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  readU8(): number {
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }
  readU16(): number {
    const v = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return v;
  }
  readU32(): number {
    const v = this.view.getUint32(this.offset, false);
    this.offset += 4;
    return v;
  }
  readF64(): number {
    const v = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return v;
  }
  readString(): string {
    const len = this.readU32();
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return new TextDecoder().decode(slice);
  }
}

export function encodeBocBinary(mod: BocModule): Uint8Array {
  const w = new BinaryWriter();
  // Magic: 'B' 'O' 'A' 0x01
  w.writeU8(0x42);
  w.writeU8(0x4f);
  w.writeU8(0x41);
  w.writeU8(0x01);
  w.writeU16(mod.version);
  w.writeString(mod.sourceFile);

  // Constants pool
  w.writeU32(mod.constants.length);
  for (const c of mod.constants) {
    if (c === null) {
      w.writeU8(0x00);
    } else if (typeof c === 'boolean') {
      w.writeU8(0x01);
      w.writeU8(c ? 1 : 0);
    } else if (typeof c === 'number') {
      w.writeU8(0x02);
      w.writeF64(c);
    } else {
      w.writeU8(0x03);
      w.writeString(c);
    }
  }

  // Functions
  w.writeU32(mod.functions.length);
  w.writeU32(mod.mainIndex);
  for (const fn of mod.functions) {
    w.writeString(fn.name);
    w.writeU16(fn.params.length);
    for (const p of fn.params) w.writeString(p);
    w.writeU32(fn.instructions.length);
    for (const instr of fn.instructions) {
      w.writeU8(instr.op);
      w.writeU32(instr.line);
      w.writeU8(instr.operands.length);
      for (const opnd of instr.operands) {
        w.writeU32(opnd);
      }
    }
  }

  return w.toUint8Array();
}

export function decodeBocBinary(data: Uint8Array): BocModule {
  const r = new BinaryReader(data);
  const b0 = r.readU8();
  const b1 = r.readU8();
  const b2 = r.readU8();
  const b3 = r.readU8();
  if (b0 !== 0x42 || b1 !== 0x4f || b2 !== 0x41 || b3 !== 0x01) {
    throw new Error('Invalid .boc bytecode magic header (expected BOA\\x01)');
  }
  const version = r.readU16();
  const sourceFile = r.readString();

  const constCount = r.readU32();
  const constants: BocConstant[] = [];
  for (let i = 0; i < constCount; i++) {
    const tag = r.readU8();
    if (tag === 0x00) constants.push(null);
    else if (tag === 0x01) constants.push(r.readU8() === 1);
    else if (tag === 0x02) constants.push(r.readF64());
    else if (tag === 0x03) constants.push(r.readString());
    else throw new Error(`Unknown constant tag 0x${tag.toString(16)}`);
  }

  const fnCount = r.readU32();
  const mainIndex = r.readU32();
  const functions: FunctionChunk[] = [];
  for (let i = 0; i < fnCount; i++) {
    const name = r.readString();
    const paramCount = r.readU16();
    const params: string[] = [];
    for (let p = 0; p < paramCount; p++) params.push(r.readString());
    const instrCount = r.readU32();
    const instructions: Instruction[] = [];
    for (let k = 0; k < instrCount; k++) {
      const op = r.readU8() as OpCode;
      const line = r.readU32();
      const opndCount = r.readU8();
      const operands: number[] = [];
      for (let o = 0; o < opndCount; o++) operands.push(r.readU32());
      instructions.push({ op, operands, line });
    }
    functions.push({ name, params, instructions });
  }

  return {
    magic: 'BOA1',
    version,
    sourceFile,
    constants,
    functions,
    mainIndex,
  };
}

export function compileBoaToBoc(source: string, file = 'main.boa'): CompileResult {
  const parsed = parseBoa(source, file);
  const semantic = analyzeBoaSemantics(parsed.program, file);
  const diagnostics = [...parsed.diagnostics, ...semantic];
  if (diagnostics.some((d) => d.severity === 'error')) {
    return { ok: false, module: null, binary: null, diagnostics };
  }
  const module = compileAstToBoc(parsed.program, file);
  const binary = encodeBocBinary(module);
  return { ok: true, module, binary, diagnostics };
}
