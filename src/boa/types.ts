export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface SourceSpan {
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
}

export interface BoaDiagnostic {
  file: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  stage: 'lexer' | 'parser' | 'semantic' | 'compiler' | 'runtime' | 'vm';
}

export type BoaValue =
  | number
  | string
  | boolean
  | null
  | BoaValue[]
  | BoaMap
  | BoaFunctionValue
  | BoaNativeFunction;

export interface BoaMap {
  [key: string]: BoaValue;
}

export interface BoaFunctionValue {
  kind: 'boa-fn';
  name: string;
  params: string[];
  body: unknown;
  closure: unknown;
}

export interface BoaNativeFunction {
  kind: 'native-fn';
  name: string;
  arity?: number;
  call: (args: BoaValue[]) => BoaValue;
}

export interface StackFrameInfo {
  functionName: string;
  file: string;
  line: number;
  column?: number;
}

export interface VariableSnapshot {
  name: string;
  type: string;
  valuePreview: string;
  scope: 'local' | 'global' | 'const';
}

export interface BoaExecutionResult {
  ok: boolean;
  mode: 'interpreter' | 'vm';
  stdout: string[];
  resultPreview: string | null;
  diagnostics: BoaDiagnostic[];
  stackTrace: StackFrameInfo[];
  variables: VariableSnapshot[];
  durationMs: number;
  stepsExecuted: number;
  exitCode: number;
}

export interface StdlibFunctionDoc {
  name: string;
  signature: string;
  description: string;
  example: string;
  returns: string;
  capability: string;
}

export interface StdlibModuleDoc {
  name: string;
  summary: string;
  capabilityRequired: string;
  constants?: Array<{ name: string; type: string; value: string; description: string }>;
  functions: StdlibFunctionDoc[];
}

export interface FileHost {
  readText: (relPath: string) => string;
  writeText: (relPath: string, content: string) => void;
  appendText: (relPath: string, content: string) => void;
  exists: (relPath: string) => boolean;
  listDir: (relPath: string) => string[];
  makeDir: (relPath: string) => void;
  remove: (relPath: string) => boolean;
}
