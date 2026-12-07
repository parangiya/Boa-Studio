import { compileBoaToBoc, decodeBocBinary } from './compiler';
import { disassembleBocBinary, disassembleBocModule } from './disassembler';
import { BoaReplSession, runBoaInterpreter } from './interpreter';
import { parseBoa } from './parser';
import { analyzeBoaSemantics } from './semantic';
import { STDLIB_DOCS } from './stdlib';
import type { BoaDiagnostic } from './types';
import { runBoaVm, runBocBinary } from './vm';

export * from './types';
export * from './lexer';
export * from './ast';
export * from './parser';
export * from './semantic';
export * from './stdlib';
export * from './interpreter';
export * from './compiler';
export * from './disassembler';
export * from './vm';

export interface BoaCheckResult {
  ok: boolean;
  diagnostics: BoaDiagnostic[];
  statementCount: number;
}

export function checkBoaSource(source: string, file = 'main.boa'): BoaCheckResult {
  const parsed = parseBoa(source, file);
  const semantic = analyzeBoaSemantics(parsed.program, file);
  const diagnostics = [...parsed.diagnostics, ...semantic];
  const hasErrors = diagnostics.some((d) => d.severity === 'error');
  return {
    ok: !hasErrors,
    diagnostics,
    statementCount: parsed.program.body.length,
  };
}

export {
  BoaReplSession,
  compileBoaToBoc,
  decodeBocBinary,
  disassembleBocBinary,
  disassembleBocModule,
  runBoaInterpreter,
  runBoaVm,
  runBocBinary,
  STDLIB_DOCS,
};
