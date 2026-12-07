import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eraser, RotateCcw, Send } from 'lucide-react';
import type { IdleTranscriptEntry, ProjectSummary, VariableSnapshot } from '../types/ide';

interface BoaIdleViewProps {
  project: ProjectSummary | null;
  sessionId: string;
  fontSize: number;
  onBackToIde: () => void;
}

export function BoaIdleView({
  project,
  sessionId,
  fontSize,
  onBackToIde,
}: BoaIdleViewProps) {
  const [transcript, setTranscript] = useState<IdleTranscriptEntry[]>([
    {
      id: 'banner-1',
      kind: 'system',
      text: 'Boa Interactive Shell v0.1 — Persistent Session Environment',
    },
    {
      id: 'banner-2',
      kind: 'system',
      text: 'Type expressions, let/const bindings, or multiline fn blocks. Press Enter to run; Shift+Enter adds a newline; empty Enter submits multiline blocks.',
    },
  ]);
  const [input, setInput] = useState('');
  const [multilineBuffer, setMultilineBuffer] = useState<string | null>(null);
  const [variables, setVariables] = useState<VariableSnapshot[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [transcript]);

  const appendEntries = (entries: Omit<IdleTranscriptEntry, 'id'>[]) => {
    setTranscript((prev) => [
      ...prev,
      ...entries.map((e, i) => ({ ...e, id: `${Date.now()}-${i}-${Math.random()}` })),
    ]);
  };

  const evaluateCode = async (rawCode: string, forceSubmit = false) => {
    const projectId = project?.id ?? 'my-first-boa-project';

    // If we're accumulating a multiline block
    if (multilineBuffer !== null) {
      if (rawCode.trim() === '' || forceSubmit) {
        const fullBlock = multilineBuffer + (rawCode.trim() ? `\n${rawCode}` : '');
        if (rawCode.trim() !== '') {
          appendEntries([{ kind: 'input', text: `... ${rawCode}` }]);
        }
        setMultilineBuffer(null);
        setInput('');
        await sendToBackend(fullBlock, projectId, false);
      } else {
        appendEntries([{ kind: 'input', text: `... ${rawCode}` }]);
        setMultilineBuffer(`${multilineBuffer}\n${rawCode}`);
        setInput('    ');
      }
      return;
    }

    if (!rawCode.trim()) return;

    setHistory((prev) => [rawCode, ...prev.slice(0, 49)]);
    setHistoryIdx(-1);

    const lines = rawCode.split('\n');
    const promptPrefix = lines.map((l, idx) => `${idx === 0 ? '>>>' : '...'} ${l}`).join('\n');
    appendEntries([{ kind: 'input', text: promptPrefix }]);
    setInput('');

    await sendToBackend(rawCode, projectId, true);
  };

  const sendToBackend = async (code: string, projectId: string, allowMultilinePrompt: boolean) => {
    setIsEvaluating(true);
    try {
      const resp = await fetch('/api/idle/eval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, projectId, code }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        appendEntries([{ kind: 'error', text: data.error || 'Evaluation failed' }]);
        return;
      }

      if (allowMultilinePrompt && data.needsMoreInput) {
        setMultilineBuffer(code);
        setInput('    ');
        return;
      }

      const nextEntries: Omit<IdleTranscriptEntry, 'id'>[] = [];
      for (const line of data.stdout ?? []) {
        nextEntries.push({ kind: 'stdout', text: line });
      }
      if (data.value !== null && data.value !== undefined) {
        nextEntries.push({ kind: 'value', text: String(data.value) });
      }
      for (const diag of data.diagnostics ?? []) {
        if (diag.severity === 'error') {
          nextEntries.push({
            kind: 'error',
            text: `${diag.stage.toUpperCase()} ${diag.code} (L${diag.line}): ${diag.message}`,
          });
        }
      }
      if (nextEntries.length > 0) appendEntries(nextEntries);
      if (Array.isArray(data.variables)) {
        setVariables(data.variables);
      }
    } catch (err) {
      appendEntries([{ kind: 'error', text: (err as Error).message }]);
    } finally {
      setIsEvaluating(false);
      inputRef.current?.focus();
    }
  };

  const handleResetSession = async () => {
    const projectId = project?.id ?? 'my-first-boa-project';
    await fetch('/api/idle/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, projectId }),
    });
    setMultilineBuffer(null);
    setVariables([]);
    appendEntries([
      {
        kind: 'system',
        text: '--- Session Reset (Boa Interactive Shell v0.1) ---',
      },
    ]);
  };

  const handleClearConsole = () => {
    setTranscript([
      {
        id: `cleared-${Date.now()}`,
        kind: 'system',
        text: 'Boa Interactive Shell v0.1',
      },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void evaluateCode(input);
      return;
    }
    if (e.key === 'ArrowUp' && !input.includes('\n') && multilineBuffer === null && history.length > 0) {
      e.preventDefault();
      const nextIdx = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(nextIdx);
      setInput(history[nextIdx]);
    } else if (e.key === 'ArrowDown' && !input.includes('\n') && multilineBuffer === null) {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInput(history[nextIdx]);
      }
    }
  };

  const examples = [
    { label: 'let x = 20', code: 'let x = 20' },
    { label: 'let y = 30', code: 'let y = 30' },
    { label: 'x + y', code: 'x + y' },
    {
      label: 'fn greet(name)',
      code: 'fn greet(name):\n    return "Hello, " + name',
    },
    { label: 'greet("Boa")', code: 'greet("Boa")' },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[#F2F2F7] dark:bg-[#141418]">
      {/* Subheader */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#1C1C21] border-b border-[#D1D1D6] dark:border-[#2C2C34]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToIde}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-[#F8F8FA] dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Editor</span>
          </button>
          <div>
            <h1 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
              BOA IDLE · Boa Interactive Shell v0.1
            </h1>
            <p className="text-[11px] text-[#636366] dark:text-[#98989F]">
              Sandbox: {project?.name ?? 'my-first-boa-project'} · Persistent session memory
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClearConsole}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] cursor-pointer"
          >
            <Eraser className="w-3.5 h-3.5 text-[#636366] dark:text-[#A1A1AA]" />
            <span>Clear Console</span>
          </button>
          <button
            type="button"
            onClick={handleResetSession}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#DC2626] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#AF52DE]" />
            <span>Reset Session</span>
          </button>
        </div>
      </div>

      {/* Main Split: Interactive Console + Live Session Environment */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#16161A]">
          {/* Quick interactive prompts bar */}
          <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[#E5E5EA] dark:border-[#26262E] bg-[#F8F8FA] dark:bg-[#1C1C21] overflow-x-auto">
            <span className="text-[11px] font-medium text-[#636366] dark:text-[#98989F] shrink-0">
              Try:
            </span>
            {examples.map((ex) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => void evaluateCode(ex.code, true)}
                className="px-2.5 py-1 text-[11px] font-mono rounded-md bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#007AFF] hover:border-[#007AFF] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {ex.label}
              </button>
            ))}
          </div>

          {/* Output Transcript */}
          <div
            ref={scrollRef}
            data-testid="boa-idle-transcript"
            style={{ fontSize: `${fontSize}px` }}
            className="flex-1 overflow-y-auto p-4 font-mono space-y-1.5"
          >
            {transcript.map((item) => (
              <pre
                key={item.id}
                className={`whitespace-pre-wrap leading-relaxed ${
                  item.kind === 'input'
                    ? 'text-[#007AFF] font-medium'
                    : item.kind === 'value'
                      ? 'text-[#16A34A] dark:text-[#4ADE80] font-semibold'
                      : item.kind === 'error'
                        ? 'text-[#DC2626]'
                        : item.kind === 'system'
                          ? 'text-[#636366] dark:text-[#98989F]'
                          : 'text-[#1C1C1E] dark:text-[#F2F2F7]'
                }`}
              >
                {item.text}
              </pre>
            ))}
          </div>

          {/* Prompt Input */}
          <div className="border-t border-[#D1D1D6] dark:border-[#2C2C34] p-3 bg-[#F8F8FA] dark:bg-[#1C1C21]">
            <div className="flex items-start gap-2 font-mono">
              <span
                className="pt-1.5 text-sm font-bold text-[#AF52DE] select-none shrink-0"
                aria-hidden="true"
              >
                {multilineBuffer !== null ? '...' : '>>>'}
              </span>
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={input.includes('\n') ? Math.min(6, input.split('\n').length) : 2}
                placeholder={
                  multilineBuffer !== null
                    ? 'Enter indented line, or press Enter on empty line to execute block...'
                    : 'Enter Boa expression or statement (e.g. let x = 20)...'
                }
                aria-label="BOA IDLE prompt input"
                style={{ fontSize: `${fontSize}px` }}
                className="flex-1 resize-none rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] px-3 py-1.5 text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
              />
              <button
                type="button"
                disabled={isEvaluating}
                onClick={() => void evaluateCode(input, true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-sans font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] disabled:opacity-50 shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Execute</span>
              </button>
            </div>
          </div>
        </div>

        {/* Active Session Variables & Functions */}
        <aside className="hidden lg:flex w-72 flex-col border-l border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F8F8FA] dark:bg-[#1C1C21]">
          <div className="px-3 py-2.5 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
            <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              Session Environment
            </h2>
            <p className="text-[11px] text-[#636366] dark:text-[#98989F]">
              Active bindings preserved across commands
            </p>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {variables.length === 0 ? (
              <p className="text-xs text-[#636366] dark:text-[#98989F]">
                No variables or functions bound in this session yet.
              </p>
            ) : (
              variables.map((v) => (
                <div
                  key={v.name}
                  className="p-2.5 rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#007AFF]">{v.name}</span>
                    <span className="text-[11px] font-mono text-[#AF52DE]">{v.type}</span>
                  </div>
                  <div className="mt-1 font-mono text-xs text-[#1C1C1E] dark:text-[#F2F2F7] break-all">
                    {v.valuePreview}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
