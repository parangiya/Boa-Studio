import { type BocModule, OPCODE_NAMES, OpCode, decodeBocBinary } from './compiler';

export function disassembleBocModule(mod: BocModule, binarySize?: number): string {
  const lines: string[] = [];
  lines.push(`; Boa Bytecode Disassembly (.boc v${mod.version})`);
  lines.push(`; Source: ${mod.sourceFile}`);
  lines.push(`; Constants: ${mod.constants.length} | Functions: ${mod.functions.length}${binarySize !== undefined ? ` | Binary Size: ${binarySize} bytes` : ''}`);
  lines.push('');
  lines.push('== CONSTANT POOL ==');
  mod.constants.forEach((c, idx) => {
    const repr = typeof c === 'string' ? JSON.stringify(c) : String(c);
    lines.push(`  #${String(idx).padStart(4, '0')}  ${typeof c === 'object' ? 'null' : typeof c}  ${repr}`);
  });

  for (let fnIdx = 0; fnIdx < mod.functions.length; fnIdx++) {
    const fn = mod.functions[fnIdx];
    lines.push('');
    lines.push(`== FN [${fnIdx}] ${fn.name}(${fn.params.join(', ')}) ==`);
    fn.instructions.forEach((instr, ip) => {
      const opName = (OPCODE_NAMES[instr.op] ?? `OP_${instr.op}`).padEnd(20, ' ');
      let detail = '';
      if (
        instr.op === OpCode.LOAD_CONST ||
        instr.op === OpCode.LOAD_VAR ||
        instr.op === OpCode.DEFINE_LET ||
        instr.op === OpCode.DEFINE_CONST ||
        instr.op === OpCode.STORE_VAR ||
        instr.op === OpCode.GET_PROP ||
        instr.op === OpCode.SET_PROP
      ) {
        const c = mod.constants[instr.operands[0]];
        detail = `#${instr.operands[0]} (${typeof c === 'string' ? JSON.stringify(c) : String(c)})`;
      } else if (instr.op === OpCode.IMPORT_MOD) {
        const m = mod.constants[instr.operands[0]];
        detail = `module=${JSON.stringify(m)}`;
      } else if (instr.op === OpCode.MAKE_CLOSURE) {
        const targetFn = mod.functions[instr.operands[0]];
        detail = `fn[${instr.operands[0]}] (${targetFn?.name ?? '?'})`;
      } else if (instr.operands.length > 0) {
        detail = instr.operands.join(', ');
      }
      lines.push(
        `  ${String(ip).padStart(4, '0')}  L${String(instr.line).padEnd(4, ' ')}  ${opName} ${detail}`.trimEnd()
      );
    });
  }

  return lines.join('\n');
}

export function disassembleBocBinary(binary: Uint8Array): string {
  const mod = decodeBocBinary(binary);
  return disassembleBocModule(mod, binary.byteLength);
}
