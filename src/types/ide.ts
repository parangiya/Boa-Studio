import type {
  BoaDiagnostic,
  BoaExecutionResult,
  StackFrameInfo,
  StdlibModuleDoc,
  VariableSnapshot,
} from '../boa/types';

export interface ProjectSummary {
  id: string;
  name: string;
  version: string;
  entry: string;
  description: string;
  capabilities?: string[];
  updatedAt: string;
}

export interface FileTreeNode {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size?: number;
  children?: FileTreeNode[];
}

export interface OpenTab {
  path: string;
  name: string;
  content: string;
  savedContent: string;
  isBinary?: boolean;
  byteSize?: number;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface IdeSettings {
  theme: ThemePreference;
  fontSize: number;
  fontFamily: string;
  tabSize: 2 | 4;
  autoIndent: boolean;
  wordWrap: 'off' | 'on';
  minimap: boolean;
  autosave: boolean;
  terminalFontSize: number;
  defaultRunMode: 'interpreter' | 'vm';
}

export type SidebarSection = 'explorer' | 'search' | 'sourceControl' | 'extensions' | 'projectSettings';

export type RightPanelTab = 'docs' | 'outline' | 'runtime' | 'assistant';

export type BottomPanelTab =
  | 'output'
  | 'terminal'
  | 'problems'
  | 'debug'
  | 'diagnostics'
  | 'build';

export interface CompileSummary {
  ok: boolean;
  outputPath: string | null;
  byteSize: number;
  sha256: string | null;
  constantCount?: number;
  functionCount?: number;
  disassembly: string | null;
  diagnostics: BoaDiagnostic[];
}

export interface BuildSummary {
  ok: boolean;
  projectName: string;
  version: string;
  entry: string;
  filesChecked: number;
  artifacts: Array<{ source: string; output: string; bytes: number }>;
  diagnostics: BoaDiagnostic[];
  disassembly: string | null;
  durationMs: number;
}

export interface TestFileResult {
  file: string;
  ok: boolean;
  durationMs: number;
  stdout: string[];
  diagnostics: BoaDiagnostic[];
  stackTrace: StackFrameInfo[];
}

export interface TestSuiteResult {
  ok: boolean;
  total: number;
  passed: number;
  failed: number;
  durationMs: number;
  results: TestFileResult[];
}

export interface WorkspaceSnapshot {
  id: string;
  message: string;
  createdAt: string;
  fileCount: number;
  files: Record<string, string>;
}

export interface EnvironmentStatus {
  product: string;
  boaVersion: string;
  engine: string;
  nativeCliAvailable: boolean;
  nativeCliVersion: string | null;
  tauriDesktopReady: boolean;
  sandboxedExecution: boolean;
  geminiConfigured: boolean;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  model?: string;
}

export interface BoaSymbolInfo {
  name: string;
  kind: 'function' | 'variable' | 'constant' | 'import' | 'parameter';
  detail: string;
  line: number;
  column: number;
  endLine: number;
  endColumn: number;
  children?: BoaSymbolInfo[];
}

export interface IdleTranscriptEntry {
  id: string;
  kind: 'input' | 'stdout' | 'value' | 'error' | 'system';
  text: string;
}

export type {
  BoaDiagnostic,
  BoaExecutionResult,
  StackFrameInfo,
  StdlibModuleDoc,
  VariableSnapshot,
};
