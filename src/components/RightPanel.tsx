import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Code2,
  FileDown,
  ListTree,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  AiChatMessage,
  BoaSymbolInfo,
  EnvironmentStatus,
  OpenTab,
  RightPanelTab,
  StdlibModuleDoc,
} from '../types/ide';
import { extractBoaSymbols } from '../utils/boaSymbols';

interface RightPanelProps {
  isOpen: boolean;
  activeTab: RightPanelTab;
  activeFile: OpenTab | null;
  stdlibDocs: StdlibModuleDoc[];
  envStatus: EnvironmentStatus | null;
  diagnosticCount: number;
  onSelectTab: (tab: RightPanelTab) => void;
  onJumpToLine: (file: string, line: number) => void;
  onInsertSnippet: (snippet: string) => void;
  onOpenCourseModal: () => void;
}

export function RightPanel({
  isOpen,
  activeTab,
  activeFile,
  stdlibDocs,
  envStatus,
  diagnosticCount,
  onSelectTab,
  onJumpToLine,
  onInsertSnippet,
  onOpenCourseModal,
}: RightPanelProps) {
  const [docSearch, setDocSearch] = useState('');
  const [selectedModName, setSelectedModName] = useState('math');

  // Multi-turn Gemini Assistant state
  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome-ai',
      role: 'model',
      text: 'Ask me about Boa syntax, compiler/VM diagnostics, .boc bytecode, or standard library modules.',
    },
  ]);
  const [promptInput, setPromptInput] = useState('');
  const [aiModel, setAiModel] = useState<'gemini-4-hydrogen' | 'gemini-3.1-flash-lite'>('gemini-4-hydrogen');
  const [aiRole, setAiRole] = useState<'architect' | 'debugger' | 'tutor'>('architect');
  const [attachActiveFile, setAttachActiveFile] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const symbols: BoaSymbolInfo[] = useMemo(() => {
    if (!activeFile || activeFile.isBinary || !activeFile.path.endsWith('.boa')) return [];
    return extractBoaSymbols(activeFile.content, activeFile.path);
  }, [activeFile]);

  const filteredModules = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return stdlibDocs;
    return stdlibDocs.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.functions.some((f) => f.name.toLowerCase().includes(q))
    );
  }, [stdlibDocs, docSearch]);

  const activeDocMod =
    filteredModules.find((m) => m.name === selectedModName) ?? filteredModules[0] ?? null;

  if (!isOpen) return null;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed || aiLoading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextConversation = [...messages.filter((m) => m.id !== 'welcome-ai'), userMsg];
    setMessages((prev) => [...prev, userMsg]);
    setPromptInput('');
    setAiError(null);
    setAiLoading(true);

    try {
      const resp = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextConversation.map((m) => ({ role: m.role, text: m.text })),
          model: aiModel,
          role: aiRole,
          activeFileContext:
            attachActiveFile && activeFile && !activeFile.isBinary
              ? { path: activeFile.path, content: activeFile.content }
              : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setAiError(data.error || 'Assistant request failed.');
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: data.text || '(No response)',
            model: data.model,
          },
        ]);
        setTimeout(() => {
          chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: 'smooth' });
        }, 50);
      }
    } catch (err) {
      setAiError((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  };

  const extractFirstBoaBlock = (text: string): string | null => {
    const match = text.match(/```(?:boa)?\n([\s\S]*?)```/);
    return match ? match[1].trim() : null;
  };

  const tabItems: Array<{ id: RightPanelTab; label: string; icon: typeof BookOpen }> = [
    { id: 'outline', label: 'Outline', icon: ListTree },
    { id: 'docs', label: 'Boa Docs', icon: BookOpen },
    { id: 'runtime', label: 'Runtime', icon: Activity },
    { id: 'assistant', label: 'Assistant', icon: Sparkles },
  ];

  return (
    <aside
      aria-label="Right Inspector and Documentation Panel"
      className="w-80 xl:w-90 flex flex-col h-full shrink-0 border-l border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F8F8FA] dark:bg-[#1C1C21]"
    >
      {/* Tab Strip */}
      <div
        role="tablist"
        aria-label="Right panel views"
        className="flex items-center gap-1 px-2 py-1.5 border-b border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F2F2F7] dark:bg-[#18181D] overflow-x-auto"
      >
        {tabItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white dark:bg-[#26262C] text-[#007AFF] border border-[#D1D1D6] dark:border-[#34343D] shadow-xs'
                  : 'text-[#636366] dark:text-[#98989F] hover:text-[#1C1C1E] dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {activeTab === 'outline' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                Document Symbols
              </h2>
              <span className="text-[11px] font-mono text-[#636366] dark:text-[#98989F] tabular-nums">
                {symbols.length} top-level
              </span>
            </div>

            {!activeFile ? (
              <p className="text-xs text-[#636366] dark:text-[#98989F]">
                Open a .boa file to inspect its AST outline.
              </p>
            ) : !activeFile.path.endsWith('.boa') ? (
              <p className="text-xs text-[#636366] dark:text-[#98989F]">
                AST outline is available for .boa source files.
              </p>
            ) : symbols.length === 0 ? (
              <p className="text-xs text-[#636366] dark:text-[#98989F]">
                No top-level functions, constants, variables, or imports found.
              </p>
            ) : (
              <div className="space-y-1">
                {symbols.map((sym, idx) => (
                  <div key={`${sym.name}-${sym.line}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onJumpToLine(activeFile.path, sym.line)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#26262C] border border-[#E5E5EA] dark:border-[#34343D] hover:border-[#007AFF] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] truncate">
                          {sym.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#AF52DE] truncate">
                          {sym.detail}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-[#636366] dark:text-[#98989F] tabular-nums shrink-0">
                        L{sym.line}
                      </span>
                    </button>
                    {sym.children && sym.children.length > 0 && (
                      <div className="pl-4 mt-1 space-y-1">
                        {sym.children.map((child, cIdx) => (
                          <button
                            key={`${child.name}-${cIdx}`}
                            type="button"
                            onClick={() => onJumpToLine(activeFile.path, child.line)}
                            className="w-full flex items-center justify-between gap-2 px-2 py-1 rounded-md hover:bg-[#ECECF1] dark:hover:bg-[#2A2A32] text-left cursor-pointer"
                          >
                            <span className="text-[11px] font-mono text-[#1C1C1E] dark:text-[#E5E5EA] truncate">
                              {child.name}
                            </span>
                            <span className="text-[10px] font-mono text-[#636366] dark:text-[#98989F]">
                              {child.detail} · L{child.line}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'docs' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-3 border-b border-[#D1D1D6] dark:border-[#2C2C34] space-y-2">
              <button
                type="button"
                onClick={onOpenCourseModal}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Boa Programming Course (PDF)</span>
              </button>
              <input
                type="search"
                value={docSearch}
                onChange={(e) => setDocSearch(e.target.value)}
                placeholder="Search Boa stdlib modules or functions..."
                aria-label="Filter Boa documentation"
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1 p-2 border-b border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F2F2F7] dark:bg-[#16161A]">
              {filteredModules.map((mod) => (
                <button
                  key={mod.name}
                  type="button"
                  onClick={() => setSelectedModName(mod.name)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                    activeDocMod?.name === mod.name
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#D4D4D8] border border-[#D1D1D6] dark:border-[#34343D]'
                  }`}
                >
                  {mod.name}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {activeDocMod ? (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
                        import {activeDocMod.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onInsertSnippet(`import ${activeDocMod.name}\n`)}
                        className="text-[11px] font-medium text-[#007AFF] hover:underline cursor-pointer"
                      >
                        Insert import
                      </button>
                    </div>
                    <p className="text-[11px] text-[#636366] dark:text-[#98989F] mt-1">
                      {activeDocMod.summary}
                    </p>
                    <p className="text-[11px] text-[#636366] dark:text-[#98989F] mt-1">
                      Capability:{' '}
                      <span className="font-mono text-[#1C1C1E] dark:text-[#E5E5EA]">
                        {activeDocMod.capabilityRequired}
                      </span>
                    </p>
                  </div>

                  {activeDocMod.constants && activeDocMod.constants.length > 0 && (
                    <div className="pt-2 border-t border-[#D1D1D6] dark:border-[#2C2C34] space-y-1">
                      <h4 className="text-[11px] font-semibold text-[#636366] dark:text-[#98989F]">
                        Constants
                      </h4>
                      {activeDocMod.constants.map((c) => (
                        <div key={c.name} className="text-xs">
                          <div className="font-mono text-[#AF52DE]">
                            {activeDocMod.name}.{c.name} = {c.value}
                          </div>
                          <div className="text-[11px] text-[#636366] dark:text-[#98989F]">
                            {c.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="pt-2 border-t border-[#D1D1D6] dark:border-[#2C2C34] space-y-2.5">
                    <h4 className="text-[11px] font-semibold text-[#636366] dark:text-[#98989F]">
                      Functions
                    </h4>
                    {activeDocMod.functions.map((fn) => (
                      <div
                        key={fn.name}
                        className="pb-2 border-b border-[#E5E5EA] dark:border-[#27272F] last:border-b-0"
                      >
                        <div className="font-mono text-[11px] font-semibold text-[#007AFF] break-all">
                          {fn.signature}
                        </div>
                        <p className="text-[11px] text-[#1C1C1E] dark:text-[#E5E5EA] mt-1">
                          {fn.description}
                        </p>
                        <div className="flex items-center justify-between mt-1.5 gap-2">
                          <code className="text-[11px] font-mono text-[#636366] dark:text-[#98989F] truncate">
                            {fn.example}
                          </code>
                          <button
                            type="button"
                            onClick={() => onInsertSnippet(`${fn.example}\n`)}
                            className="text-[11px] text-[#007AFF] hover:underline shrink-0 cursor-pointer"
                          >
                            Insert
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#636366] dark:text-[#98989F]">
                  No matching standard library modules.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'runtime' && (
          <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
            <div className="p-3 rounded-xl bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] space-y-1.5">
              <h2 className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                Boa Engine Environment
              </h2>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#636366] dark:text-[#98989F]">Language Version</span>
                <span className="font-mono">{envStatus?.boaVersion ?? '0.1.0'}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#636366] dark:text-[#98989F]">Runtime Engine</span>
                <span className="font-mono">{envStatus?.engine ?? 'Boa VM v0.1'}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#636366] dark:text-[#98989F]">Native CLI (`boa`)</span>
                <span className="font-mono">
                  {envStatus?.nativeCliAvailable
                    ? envStatus.nativeCliVersion || 'Detected'
                    : 'Not installed in container'}
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#636366] dark:text-[#98989F]">Workspace Sandbox</span>
                <span className="font-mono text-[#30D158]">
                  {envStatus?.sandboxedExecution ? 'Path-confined' : 'Active'}
                </span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-[#636366] dark:text-[#98989F]">Desktop Bridge</span>
                <span className="font-mono">Tauri 2 (src-tauri/)</span>
              </div>
            </div>

            {activeFile && (
              <div className="p-3 rounded-xl bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] space-y-1.5">
                <h3 className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  Active File Metrics
                </h3>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#636366] dark:text-[#98989F]">Path</span>
                  <span className="font-mono truncate max-w-[160px]">{activeFile.path}</span>
                </div>
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-[#636366] dark:text-[#98989F]">Lines</span>
                  <span className="font-mono">{activeFile.content.split('\n').length}</span>
                </div>
                <div className="flex justify-between text-[11px] tabular-nums">
                  <span className="text-[#636366] dark:text-[#98989F]">Diagnostics</span>
                  <span className="font-mono">{diagnosticCount}</span>
                </div>
              </div>
            )}

            <div className="p-3 rounded-xl bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] space-y-1.5">
              <h3 className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                Execution Limits
              </h3>
              <p className="text-[11px] leading-relaxed text-[#636366] dark:text-[#98989F]">
                Interpreter and Stack VM enforce a 3,000 ms wall-clock timeout and 500,000-step
                instruction guard to protect the IDE from infinite loops. File I/O is confined to the
                active project folder.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'assistant' && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="p-2.5 border-b border-[#D1D1D6] dark:border-[#2C2C34] space-y-2 bg-white dark:bg-[#16161A]">
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="Assistant role"
                  value={aiRole}
                  onChange={(e) => setAiRole(e.target.value as 'architect' | 'debugger' | 'tutor')}
                  className="flex-1 px-2 py-1 text-[11px] rounded-md border border-[#D1D1D6] dark:border-[#34343D] bg-[#F8F8FA] dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7]"
                >
                  <option value="architect">Boa Architect</option>
                  <option value="debugger">Compiler Debugger</option>
                  <option value="tutor">Language Tutor</option>
                </select>
                <select
                  aria-label="Gemini model"
                  value={aiModel}
                  onChange={(e) =>
                    setAiModel(e.target.value as 'gemini-4-hydrogen' | 'gemini-3.1-flash-lite')
                  }
                  className="flex-1 px-2 py-1 text-[11px] rounded-md border border-[#D1D1D6] dark:border-[#34343D] bg-[#F8F8FA] dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7]"
                >
                  <option value="gemini-4-hydrogen">Gemini 4 Hydrogen</option>
                  <option value="gemini-3.1-flash-lite">Gemini 3.1 Flash Lite</option>
                </select>
                <button
                  type="button"
                  title="Clear chat"
                  aria-label="Clear assistant conversation"
                  onClick={() =>
                    setMessages([
                      {
                        id: `reset-${Date.now()}`,
                        role: 'model',
                        text: 'Conversation cleared. Ask anything about Boa code or diagnostics.',
                      },
                    ])
                  }
                  className="p-1.5 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <label className="flex items-center gap-2 text-[11px] text-[#636366] dark:text-[#98989F] cursor-pointer">
                <input
                  type="checkbox"
                  checked={attachActiveFile}
                  onChange={(e) => setAttachActiveFile(e.target.checked)}
                  className="accent-[#007AFF]"
                />
                <span className="truncate">
                  Attach active file ({activeFile?.path ?? 'none'})
                </span>
              </label>
            </div>

            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {messages.map((m) => {
                const boaSnippet = m.role === 'model' ? extractFirstBoaBlock(m.text) : null;
                return (
                  <div
                    key={m.id}
                    className={`p-2.5 rounded-xl text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#007AFF] text-white ml-4'
                        : 'bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] mr-2'
                    }`}
                  >
                    <pre className="whitespace-pre-wrap font-sans break-words">{m.text}</pre>
                    {boaSnippet && activeFile && !activeFile.isBinary && (
                      <button
                        type="button"
                        onClick={() => onInsertSnippet(`${boaSnippet}\n`)}
                        className="mt-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/20 cursor-pointer"
                      >
                        <Code2 className="w-3 h-3" />
                        <span>Insert code into editor</span>
                      </button>
                    )}
                  </div>
                );
              })}

              {aiLoading && (
                <div className="p-2.5 rounded-xl text-xs bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#636366] dark:text-[#98989F]">
                  Thinking with {aiModel}...
                </div>
              )}

              {aiError && (
                <div className="p-2.5 rounded-xl text-xs bg-[#FF3B30]/10 border border-[#FF3B30]/30 text-[#FF3B30]">
                  {aiError}
                </div>
              )}
            </div>

            <form
              onSubmit={handleSendChat}
              className="p-2.5 border-t border-[#D1D1D6] dark:border-[#2C2C34] bg-white dark:bg-[#16161A] flex items-end gap-2"
            >
              <textarea
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendChat(e);
                  }
                }}
                placeholder="Ask about Boa syntax, errors, or bytecode..."
                aria-label="Boa Assistant message"
                className="flex-1 resize-none px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-[#F8F8FA] dark:bg-[#1C1C21] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
              />
              <button
                type="submit"
                disabled={aiLoading || !promptInput.trim()}
                aria-label="Send message to Boa Assistant"
                className="p-2 rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] disabled:opacity-45 cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
