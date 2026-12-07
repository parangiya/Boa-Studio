import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Trash2,
} from 'lucide-react';
import type {
  BoaDiagnostic,
  BoaExecutionResult,
  BottomPanelTab,
  BuildSummary,
  CompileSummary,
  TestSuiteResult,
} from '../types/ide';

interface BottomPanelProps {
  activeTab: BottomPanelTab;
  isCollapsed: boolean;
  terminalFontSize: number;
  executionResult: BoaExecutionResult | null;
  testSuiteResult: TestSuiteResult | null;
  diagnostics: BoaDiagnostic[];
  compileSummary: CompileSummary | null;
  buildSummary: BuildSummary | null;
  disassemblyText: string | null;
  terminalLog: Array<{ id: string; kind: 'cmd' | 'out' | 'err'; text: string }>;
  onSelectTab: (tab: BottomPanelTab) => void;
  onToggleCollapse: () => void;
  onClearOutput: () => void;
  onRunTerminalCommand: (cmd: string) => void;
  onRunTests: () => void;
  onJumpToDiagnostic: (file: string, line: number) => void;
}

export function BottomPanel({
  activeTab,
  isCollapsed,
  terminalFontSize,
  executionResult,
  testSuiteResult,
  diagnostics,
  compileSummary,
  buildSummary,
  disassemblyText,
  terminalLog,
  onSelectTab,
  onToggleCollapse,
  onClearOutput,
  onRunTerminalCommand,
  onRunTests,
  onJumpToDiagnostic,
}: BottomPanelProps) {
  const [termInput, setTermInput] = useState('');
  const [panelHeight, setPanelHeight] = useState(250);

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warningCount = diagnostics.filter((d) => d.severity === 'warning').length;

  const tabs: Array<{ id: BottomPanelTab; label: string }> = [
    { id: 'output', label: 'Output' },
    { id: 'terminal', label: 'Integrated Terminal' },
    {
      id: 'problems',
      label: `Problems (${errorCount + warningCount})`,
    },
    { id: 'debug', label: 'Debug Console & Tests' },
    { id: 'diagnostics', label: 'Compiler Diagnostics' },
    { id: 'build', label: 'Build Results' },
  ];

  const handleTermSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cmd = termInput.trim();
    if (!cmd) return;
    onRunTerminalCommand(cmd);
    setTermInput('');
  };

  const startResize = (e: React.MouseEvent) => {
    if (isCollapsed) return;
    e.preventDefault();
    const startY = e.clientY;
    const startH = panelHeight;
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(140, Math.min(520, startH + (startY - ev.clientY)));
      setPanelHeight(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <section
      aria-label="Workspace Output and Diagnostics"
      style={{ height: isCollapsed ? '36px' : `${panelHeight}px` }}
      className="flex flex-col border-t border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F8F8FA] dark:bg-[#1C1C21] shrink-0"
    >
      {/* Top Resize Handle */}
      {!isCollapsed && (
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize Bottom Panel"
          onMouseDown={startResize}
          className="h-1 cursor-row-resize hover:bg-[#007AFF]/50 transition-colors shrink-0"
        />
      )}

      {/* Header Tabs */}
      <div className="flex items-center justify-between px-2 border-b border-[#D1D1D6] dark:border-[#2C2C34] h-9 shrink-0 overflow-x-auto">
        <div role="tablist" aria-label="Bottom panel views" className="flex items-center gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id && !isCollapsed;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onSelectTab(t.id);
                  if (isCollapsed) onToggleCollapse();
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#26262C] text-[#007AFF] shadow-xs border border-[#D1D1D6] dark:border-[#34343D]'
                    : 'text-[#636366] dark:text-[#98989F] hover:text-[#1C1C1E] dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onClearOutput}
            aria-label="Clear active output"
            title="Clear"
            className="p-1.5 rounded text-[#636366] dark:text-[#98989F] hover:bg-[#E8E8ED] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand bottom panel' : 'Collapse bottom panel'}
            className="p-1.5 rounded text-[#636366] dark:text-[#98989F] hover:bg-[#E8E8ED] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            {isCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Body */}
      {!isCollapsed && (
        <div
          style={{ fontSize: `${terminalFontSize}px` }}
          className="flex-1 overflow-auto p-3 bg-white dark:bg-[#141418] font-mono"
        >
          {activeTab === 'output' && (
            <div className="space-y-2">
              {!executionResult ? (
                <p className="text-xs font-sans text-[#636366] dark:text-[#98989F]">
                  Click Run to execute the active .boa file via the Boa Interpreter or Boa VM.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-sans pb-2 border-b border-[#E5E5EA] dark:border-[#26262E] text-[#636366] dark:text-[#98989F] tabular-nums">
                    <span className={executionResult.ok ? 'text-[#30D158] font-semibold' : 'text-[#FF3B30] font-semibold'}>
                      {executionResult.ok ? 'Exited 0' : `Failed (exit ${executionResult.exitCode})`}
                    </span>
                    <span>· Engine: {executionResult.mode === 'vm' ? 'Boa VM (.boc)' : 'Boa Interpreter'}</span>
                    <span>· {executionResult.durationMs} ms</span>
                    <span>· {executionResult.stepsExecuted} steps</span>
                  </div>

                  {executionResult.stdout.length > 0 && (
                    <pre className="leading-relaxed text-[#1C1C1E] dark:text-[#F2F2F7] whitespace-pre-wrap">
                      {executionResult.stdout.join('\n')}
                    </pre>
                  )}

                  {executionResult.resultPreview !== null && (
                    <div className="text-xs text-[#007AFF]">
                      Result: {executionResult.resultPreview}
                    </div>
                  )}

                  {executionResult.diagnostics
                    .filter((d) => d.severity === 'error')
                    .map((d, i) => (
                      <div key={i} className="text-xs text-[#FF3B30]">
                        [{d.stage.toUpperCase()} {d.code}] {d.file}:{d.line}:{d.column} — {d.message}
                      </div>
                    ))}
                </>
              )}
            </div>
          )}

          {activeTab === 'terminal' && (
            <div className="flex flex-col h-full justify-between gap-2">
              <div className="space-y-1 overflow-y-auto">
                {terminalLog.map((entry) => (
                  <div
                    key={entry.id}
                    className={`whitespace-pre-wrap leading-relaxed ${
                      entry.kind === 'cmd'
                        ? 'text-[#007AFF] font-semibold'
                        : entry.kind === 'err'
                          ? 'text-[#FF3B30]'
                          : 'text-[#1C1C1E] dark:text-[#E5E5EA]'
                    }`}
                  >
                    {entry.text}
                  </div>
                ))}
              </div>
              <form onSubmit={handleTermSubmit} className="flex items-center gap-2 pt-2 border-t border-[#E5E5EA] dark:border-[#26262E]">
                <span className="text-[#007AFF] font-semibold shrink-0">boa-cli $</span>
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="boa run src/main.boa | boa run --vm src/main.boa | boa test | boa compile | boa build | help"
                  aria-label="Integrated Boa CLI terminal input"
                  className="flex-1 bg-transparent text-[#1C1C1E] dark:text-[#F2F2F7] outline-none"
                />
              </form>
            </div>
          )}

          {activeTab === 'problems' && (
            <div className="font-sans">
              {diagnostics.length === 0 ? (
                <p className="text-xs text-[#636366] dark:text-[#98989F]">
                  No syntax, semantic, or runtime problems detected.
                </p>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E5E5EA] dark:border-[#26262E] text-[#636366] dark:text-[#98989F]">
                      <th className="py-1.5 pr-3 font-medium">Severity</th>
                      <th className="py-1.5 pr-3 font-medium">Location</th>
                      <th className="py-1.5 pr-3 font-medium">Code</th>
                      <th className="py-1.5 font-medium">Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diagnostics.map((d, idx) => (
                      <tr
                        key={idx}
                        onClick={() => onJumpToDiagnostic(d.file, d.line)}
                        className="border-b border-[#F2F2F7] dark:border-[#22222A] hover:bg-[#F2F2F7] dark:hover:bg-[#1E1E26] cursor-pointer"
                      >
                        <td className="py-1.5 pr-3 whitespace-nowrap">
                          {d.severity === 'error' ? (
                            <span className="inline-flex items-center gap-1 text-[#FF3B30] font-medium">
                              <AlertCircle className="w-3.5 h-3.5" /> Error
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#FF9500] font-medium">
                              <AlertTriangle className="w-3.5 h-3.5" /> Warning
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 pr-3 font-mono tabular-nums text-[#007AFF] whitespace-nowrap">
                          {d.file}:{d.line}:{d.column}
                        </td>
                        <td className="py-1.5 pr-3 font-mono text-[#636366] dark:text-[#98989F] whitespace-nowrap">
                          {d.code}
                        </td>
                        <td className="py-1.5 text-[#1C1C1E] dark:text-[#F2F2F7]">{d.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'debug' && (
            <div className="font-sans space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] mb-2">
                    Call Stack Trace
                  </h3>
                  {!executionResult ? (
                    <p className="text-xs text-[#636366] dark:text-[#98989F]">
                      Click Debug in the toolbar to inspect call frames and active variables.
                    </p>
                  ) : executionResult.stackTrace.length === 0 ? (
                    <p className="text-xs text-[#636366] dark:text-[#98989F]">
                      Execution finished normally with an empty error call stack.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {executionResult.stackTrace.map((frame, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => onJumpToDiagnostic(frame.file, frame.line)}
                          className="w-full text-left px-2.5 py-1.5 rounded-md bg-[#F8F8FA] dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#2C2C34] hover:border-[#007AFF] text-xs font-mono flex items-center justify-between cursor-pointer"
                        >
                          <span className="text-[#AF52DE] font-semibold">{frame.functionName}</span>
                          <span className="text-[#636366] dark:text-[#98989F] tabular-nums">
                            {frame.file}:{frame.line}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] mb-2">
                    Variable &amp; Scope Inspector
                  </h3>
                  {!executionResult || executionResult.variables.length === 0 ? (
                    <p className="text-xs text-[#636366] dark:text-[#98989F]">
                      No user-defined variables captured in the last run.
                    </p>
                  ) : (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E5E5EA] dark:border-[#26262E] text-[#636366] dark:text-[#98989F]">
                          <th className="py-1 pr-2 font-medium">Name</th>
                          <th className="py-1 pr-2 font-medium">Scope</th>
                          <th className="py-1 pr-2 font-medium">Type</th>
                          <th className="py-1 font-medium">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {executionResult.variables.map((v) => (
                          <tr key={v.name} className="border-b border-[#F2F2F7] dark:border-[#22222A]">
                            <td className="py-1 pr-2 font-mono font-semibold text-[#007AFF]">{v.name}</td>
                            <td className="py-1 pr-2 text-[#636366] dark:text-[#98989F]">{v.scope}</td>
                            <td className="py-1 pr-2 font-mono text-[#AF52DE]">{v.type}</td>
                            <td className="py-1 font-mono text-[#1C1C1E] dark:text-[#F2F2F7] truncate max-w-[220px]">
                              {v.valuePreview}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>

              {/* Boa Test Suite Runner */}
              <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#26262E]">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h3 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                    Project Test Suite (`tests/*.boa`)
                  </h3>
                  <button
                    type="button"
                    onClick={onRunTests}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#AF52DE] text-white hover:bg-[#9333EA] cursor-pointer"
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span>Run Tests</span>
                  </button>
                </div>

                {!testSuiteResult ? (
                  <p className="text-xs text-[#636366] dark:text-[#98989F]">
                    Click Run Tests to execute all `tests/*.boa` and `*_test.boa` files in the workspace.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-xs tabular-nums flex items-center gap-3">
                      <span className={testSuiteResult.ok ? 'text-[#30D158] font-semibold' : 'text-[#FF3B30] font-semibold'}>
                        {testSuiteResult.passed}/{testSuiteResult.total} test files passed
                      </span>
                      <span className="text-[#636366] dark:text-[#98989F]">
                        · {testSuiteResult.durationMs} ms
                      </span>
                    </div>
                    {testSuiteResult.results.map((r) => (
                      <div
                        key={r.file}
                        className="p-2 rounded-lg bg-[#F8F8FA] dark:bg-[#1C1C21] border border-[#E5E5EA] dark:border-[#2C2C34] text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <button
                            type="button"
                            onClick={() => onJumpToDiagnostic(r.file, 1)}
                            className="font-mono font-semibold text-[#007AFF] hover:underline cursor-pointer"
                          >
                            {r.file}
                          </button>
                          <span className={r.ok ? 'text-[#30D158] font-semibold' : 'text-[#FF3B30] font-semibold'}>
                            {r.ok ? 'PASS' : 'FAIL'} · {r.durationMs} ms
                          </span>
                        </div>
                        {r.stdout.length > 0 && (
                          <pre className="mt-1 text-[11px] font-mono text-[#636366] dark:text-[#98989F]">
                            {r.stdout.join('\n')}
                          </pre>
                        )}
                        {r.diagnostics.map((d, idx) => (
                          <div key={idx} className="mt-1 text-[11px] font-mono text-[#FF3B30]">
                            L{d.line}: {d.message}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="font-sans space-y-2">
              <div className="flex items-center gap-3 text-xs text-[#636366] dark:text-[#98989F]">
                <span>Passes: Lexer · Parser · Semantic Analyzer</span>
                <span>· Errors: {errorCount}</span>
                <span>· Warnings: {warningCount}</span>
              </div>
              {diagnostics.length === 0 ? (
                <div className="text-xs text-[#30D158] font-medium">
                  All compiler validation passes succeeded with zero errors.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {diagnostics.map((d, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onJumpToDiagnostic(d.file, d.line)}
                      className="w-full text-left p-2 rounded-md border border-[#E5E5EA] dark:border-[#2A2A34] hover:border-[#007AFF] text-xs font-mono block cursor-pointer"
                    >
                      <span className={d.severity === 'error' ? 'text-[#FF3B30]' : 'text-[#FF9500]'}>
                        [{d.stage} · {d.code}]
                      </span>{' '}
                      <span className="text-[#007AFF]">
                        {d.file}:{d.line}:{d.column}
                      </span>{' '}
                      <span className="text-[#1C1C1E] dark:text-[#F2F2F7]">{d.message}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'build' && (
            <div className="space-y-3">
              {buildSummary && (
                <div className="font-sans text-xs pb-2 border-b border-[#E5E5EA] dark:border-[#26262E] space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={buildSummary.ok ? 'text-[#30D158] font-semibold' : 'text-[#FF3B30] font-semibold'}>
                      {buildSummary.ok ? 'Build Succeeded' : 'Build Failed'}
                    </span>
                    <span className="text-[#636366] dark:text-[#98989F]">
                      {buildSummary.projectName} v{buildSummary.version} · {buildSummary.filesChecked} files checked · {buildSummary.durationMs} ms
                    </span>
                  </div>
                  {buildSummary.artifacts.map((a) => (
                    <div key={a.output} className="font-mono text-[11px] text-[#007AFF]">
                      Artifact: {a.output} ({a.bytes} bytes) from {a.source}
                    </div>
                  ))}
                </div>
              )}

              {compileSummary && (
                <div className="font-sans text-xs pb-2 border-b border-[#E5E5EA] dark:border-[#26262E] space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={compileSummary.ok ? 'text-[#30D158] font-semibold' : 'text-[#FF3B30] font-semibold'}>
                      {compileSummary.ok ? 'Compiled Bytecode Artifact' : 'Compilation Failed'}
                    </span>
                    {compileSummary.outputPath && (
                      <span className="font-mono text-[#007AFF]">
                        {compileSummary.outputPath} · {compileSummary.byteSize} bytes
                      </span>
                    )}
                    {compileSummary.sha256 && (
                      <span className="font-mono text-[11px] text-[#636366] dark:text-[#98989F]">
                        sha256: {compileSummary.sha256.slice(0, 16)}…
                      </span>
                    )}
                  </div>
                </div>
              )}

              {disassemblyText ? (
                <pre className="text-xs leading-relaxed text-[#1C1C1E] dark:text-[#E5E5EA] whitespace-pre">
                  {disassemblyText}
                </pre>
              ) : (
                !buildSummary &&
                !compileSummary && (
                  <p className="text-xs font-sans text-[#636366] dark:text-[#98989F]">
                    Use Compile or Build to generate .boc bytecode and inspect disassembly.
                  </p>
                )
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
