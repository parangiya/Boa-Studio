import { Binary, FileCode2, FilePlus2, TerminalSquare, X } from 'lucide-react';
import type { RefObject } from 'react';
import type { BoaDiagnostic, IdeSettings, OpenTab, ProjectSummary } from '../types/ide';
import { type EditorActionHandle, MonacoBoaEditor } from './MonacoBoaEditor';

interface EditorWorkspaceProps {
  project: ProjectSummary | null;
  tabs: OpenTab[];
  activeTabPath: string | null;
  secondaryTabPath: string | null;
  splitEditor: boolean;
  focusedPane: 'primary' | 'secondary';
  theme: 'light' | 'dark';
  settings: IdeSettings;
  diagnostics: BoaDiagnostic[];
  revealLine: { file: string; line: number; seq: number } | null;
  cursorPos: { line: number; column: number };
  primaryEditorRef: RefObject<EditorActionHandle | null>;
  secondaryEditorRef: RefObject<EditorActionHandle | null>;
  onSelectTab: (path: string) => void;
  onSelectSecondaryTab: (path: string) => void;
  onFocusPane: (pane: 'primary' | 'secondary') => void;
  onCloseTab: (path: string) => void;
  onChangeContent: (path: string, content: string) => void;
  onCursorChange: (line: number, column: number) => void;
  onSaveActive: () => void;
  onOpenDefaultMain: () => void;
  onNewFile: () => void;
  onOpenIdle: () => void;
}

export function EditorWorkspace({
  project,
  tabs,
  activeTabPath,
  secondaryTabPath,
  splitEditor,
  focusedPane,
  theme,
  settings,
  diagnostics,
  revealLine,
  cursorPos,
  primaryEditorRef,
  secondaryEditorRef,
  onSelectTab,
  onSelectSecondaryTab,
  onFocusPane,
  onCloseTab,
  onChangeContent,
  onCursorChange,
  onSaveActive,
  onOpenDefaultMain,
  onNewFile,
  onOpenIdle,
}: EditorWorkspaceProps) {
  const activeTab = tabs.find((t) => t.path === activeTabPath) ?? null;
  const secondaryTab =
    tabs.find((t) => t.path === secondaryTabPath) ??
    tabs.find((t) => t.path !== activeTabPath) ??
    activeTab;

  const renderPaneContent = (
    tab: OpenTab | null,
    pane: 'primary' | 'secondary',
    editorRef: RefObject<EditorActionHandle | null>
  ) => {
    if (!tab) return null;
    if (tab.isBinary) {
      return (
        <div
          onClick={() => onFocusPane(pane)}
          className="h-full overflow-auto p-4 bg-white dark:bg-[#16161A]"
        >
          <pre className="text-xs font-mono leading-relaxed text-[#1C1C1E] dark:text-[#E5E5EA] whitespace-pre">
            {tab.content}
          </pre>
        </div>
      );
    }
    return (
      <MonacoBoaEditor
        ref={editorRef}
        filePath={tab.path}
        value={tab.content}
        theme={theme}
        settings={settings}
        diagnostics={diagnostics}
        revealLine={revealLine}
        onChange={(next) => onChangeContent(tab.path, next)}
        onCursorChange={onCursorChange}
        onSaveShortcut={onSaveActive}
        onFocusPane={() => onFocusPane(pane)}
      />
    );
  };

  return (
    <section className="flex-1 flex flex-col min-w-0 min-h-0 bg-white dark:bg-[#16161A]">
      {/* Multi-tab bar */}
      <div
        role="tablist"
        aria-label="Open files"
        className="flex items-center overflow-x-auto bg-[#F2F2F7] dark:bg-[#1C1C21] border-b border-[#D1D1D6] dark:border-[#2C2C34] min-h-[36px]"
      >
        {tabs.map((tab) => {
          const isActive = tab.path === activeTabPath;
          const isSecondary = splitEditor && secondaryTab?.path === tab.path;
          const isDirty = !tab.isBinary && tab.content !== tab.savedContent;
          return (
            <div
              key={tab.path}
              className={`group flex items-center border-r border-[#D1D1D6] dark:border-[#2C2C34] shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-[#16161A] text-[#1C1C1E] dark:text-[#F2F2F7]'
                  : isSecondary
                    ? 'bg-[#E8E8ED] dark:bg-[#24242B] text-[#1C1C1E] dark:text-[#F2F2F7]'
                    : 'bg-[#F2F2F7] dark:bg-[#1C1C21] text-[#636366] dark:text-[#98989F] hover:bg-[#E8E8ED] dark:hover:bg-[#24242B]'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  if (splitEditor && focusedPane === 'secondary') {
                    onSelectSecondaryTab(tab.path);
                  } else {
                    onSelectTab(tab.path);
                  }
                }}
                className="flex items-center gap-1.5 pl-3 pr-2 py-2 text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                {tab.isBinary ? (
                  <Binary className="w-3.5 h-3.5 text-[#AF52DE]" />
                ) : (
                  <FileCode2 className="w-3.5 h-3.5 text-[#007AFF]" />
                )}
                <span>{tab.name}</span>
                {isDirty && (
                  <span
                    title="Unsaved changes"
                    aria-label="Unsaved changes"
                    className="text-[#007AFF] font-bold"
                  >
                    •
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => onCloseTab(tab.path)}
                aria-label={`Close ${tab.name}`}
                className="mr-1.5 p-0.5 rounded hover:bg-[#D1D1D6]/60 dark:hover:bg-[#34343D] text-[#636366] dark:text-[#98989F] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Breadcrumb bar */}
      {activeTab && (
        <div className="flex items-center justify-between px-3 py-1 bg-white dark:bg-[#16161A] border-b border-[#E5E5EA] dark:border-[#26262E] text-[11px] text-[#636366] dark:text-[#98989F]">
          <div className="flex items-center gap-1.5 truncate">
            <span>{project?.name ?? 'workspace'}</span>
            <span>/</span>
            <span className="font-mono text-[#1C1C1E] dark:text-[#E5E5EA]">{activeTab.path}</span>
            {splitEditor && secondaryTab && (
              <span className="font-mono text-[#007AFF]">
                | Split: {secondaryTab.path}
              </span>
            )}
            {activeTab.isBinary && (
              <span>· Read-only .boc bytecode disassembly ({activeTab.byteSize} bytes)</span>
            )}
          </div>
          <div className="flex items-center gap-3 tabular-nums shrink-0">
            <span>
              Ln {cursorPos.line}, Col {cursorPos.column}
            </span>
            <span>Spaces: {settings.tabSize}</span>
            <span>{activeTab.path.endsWith('.boa') ? 'Boa v0.1' : activeTab.isBinary ? 'BOC Bytecode' : 'Config'}</span>
          </div>
        </div>
      )}

      {/* Editor Surface (Single or Split) */}
      <div className="flex-1 min-h-0 relative flex">
        {activeTab ? (
          splitEditor ? (
            <div className="flex-1 grid grid-cols-2 min-w-0 min-h-0 divide-x divide-[#D1D1D6] dark:divide-[#2C2C34]">
              <div className="flex flex-col min-w-0 min-h-0">
                <div className="px-3 py-1 text-[11px] font-mono bg-[#F8F8FA] dark:bg-[#1C1C21] border-b border-[#E5E5EA] dark:border-[#2C2C34] flex items-center justify-between">
                  <span className={focusedPane === 'primary' ? 'text-[#007AFF] font-semibold' : 'text-[#636366]'}>
                    Pane 1 · {activeTab.path}
                  </span>
                </div>
                <div className="flex-1 min-h-0">
                  {renderPaneContent(activeTab, 'primary', primaryEditorRef)}
                </div>
              </div>

              <div className="flex flex-col min-w-0 min-h-0">
                <div className="px-3 py-1 text-[11px] font-mono bg-[#F8F8FA] dark:bg-[#1C1C21] border-b border-[#E5E5EA] dark:border-[#2C2C34] flex items-center justify-between gap-2">
                  <span className={focusedPane === 'secondary' ? 'text-[#007AFF] font-semibold' : 'text-[#636366]'}>
                    Pane 2
                  </span>
                  <select
                    aria-label="Select file for second editor pane"
                    value={secondaryTab?.path ?? ''}
                    onChange={(e) => onSelectSecondaryTab(e.target.value)}
                    className="px-1.5 py-0.5 text-[11px] rounded border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
                  >
                    {tabs.map((t) => (
                      <option key={t.path} value={t.path}>
                        {t.path}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1 min-h-0">
                  {renderPaneContent(secondaryTab, 'secondary', secondaryEditorRef)}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-0 min-h-0">
              {renderPaneContent(activeTab, 'primary', primaryEditorRef)}
            </div>
          )
        ) : (
          <div className="h-full w-full flex items-center justify-center p-8 bg-[#F9F9FB] dark:bg-[#16161A]">
            <div className="max-w-md w-full text-center space-y-4">
              <img
                src="/assets/boa-emblem.png"
                alt="BOA Studio emblem"
                className="w-16 h-16 mx-auto object-contain"
              />
              <div>
                <h2 className="text-lg font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                  BOA Studio
                </h2>
                <p className="text-xs text-[#636366] dark:text-[#98989F] mt-1">
                  Create. Compile. Execute. Build with Boa.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={onOpenDefaultMain}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>Open src/main.boa</span>
                </button>
                <button
                  type="button"
                  onClick={onNewFile}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
                >
                  <FilePlus2 className="w-3.5 h-3.5 text-[#007AFF]" />
                  <span>New .boa File</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenIdle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
                >
                  <TerminalSquare className="w-3.5 h-3.5 text-[#AF52DE]" />
                  <span>Launch Boa IDLE</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
