import {
  Bug,
  Columns2,
  Cpu,
  FilePlus2,
  FolderOpen,
  Hammer,
  PanelRight,
  Play,
  Save,
  SaveAll,
  Settings,
  Square,
  TerminalSquare,
} from 'lucide-react';
import type { ProjectSummary } from '../types/ide';

interface TopToolbarProps {
  project: ProjectSummary | null;
  activeView: 'ide' | 'idle';
  runMode: 'interpreter' | 'vm';
  isRunning: boolean;
  hasActiveTab: boolean;
  hasUnsavedTabs: boolean;
  splitEditor: boolean;
  showRightPanel: boolean;
  onChangeRunMode: (mode: 'interpreter' | 'vm') => void;
  onNewFile: () => void;
  onOpenProjectModal: () => void;
  onSave: () => void;
  onSaveAll: () => void;
  onRun: () => void;
  onDebug: () => void;
  onStop: () => void;
  onCompile: () => void;
  onBuild: () => void;
  onToggleSplit: () => void;
  onToggleRightPanel: () => void;
  onToggleIdle: () => void;
  onOpenSettings: () => void;
}

export function TopToolbar({
  project,
  activeView,
  runMode,
  isRunning,
  hasActiveTab,
  hasUnsavedTabs,
  splitEditor,
  showRightPanel,
  onChangeRunMode,
  onNewFile,
  onOpenProjectModal,
  onSave,
  onSaveAll,
  onRun,
  onDebug,
  onStop,
  onCompile,
  onBuild,
  onToggleSplit,
  onToggleRightPanel,
  onToggleIdle,
  onOpenSettings,
}: TopToolbarProps) {
  return (
    <header className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#F8F8FA] dark:bg-[#1C1C21] border-b border-[#D1D1D6] dark:border-[#2C2C34] select-none overflow-x-auto">
      {/* File & Project Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {project && (
          <span className="hidden xl:inline text-xs font-medium text-[#636366] dark:text-[#98989F] pr-1.5 border-r border-[#D1D1D6] dark:border-[#2C2C34] whitespace-nowrap shrink-0">
            {project.name}
          </span>
        )}

        <button
          type="button"
          onClick={onNewFile}
          title="New Boa File"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FilePlus2 className="w-3.5 h-3.5 text-[#007AFF]" />
          <span>New File</span>
        </button>

        <button
          type="button"
          onClick={onOpenProjectModal}
          title="Open or Create Project"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderOpen className="w-3.5 h-3.5 text-[#007AFF]" />
          <span>Open Project</span>
        </button>

        <button
          type="button"
          onClick={onSave}
          disabled={!hasActiveTab}
          title="Save Active File (Ctrl+S)"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5 text-[#636366] dark:text-[#A1A1AA]" />
          <span>Save</span>
        </button>

        <button
          type="button"
          onClick={onSaveAll}
          disabled={!hasUnsavedTabs}
          title="Save All Modified Files"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SaveAll className="w-3.5 h-3.5 text-[#636366] dark:text-[#A1A1AA]" />
          <span>Save All</span>
        </button>
      </div>

      {/* Execution, Compiler & Build Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div
          role="group"
          aria-label="Execution Runtime Mode"
          className="inline-flex items-center p-0.5 rounded-lg bg-[#E8E8ED] dark:bg-[#2C2C34] shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeRunMode('interpreter')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              runMode === 'interpreter'
                ? 'bg-white dark:bg-[#1C1C21] text-[#1C1C1E] dark:text-[#F2F2F7] shadow-xs'
                : 'text-[#636366] dark:text-[#A1A1AA] hover:text-[#1C1C1E] dark:hover:text-white'
            }`}
          >
            Interpreter
          </button>
          <button
            type="button"
            onClick={() => onChangeRunMode('vm')}
            className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              runMode === 'vm'
                ? 'bg-white dark:bg-[#1C1C21] text-[#1C1C1E] dark:text-[#F2F2F7] shadow-xs'
                : 'text-[#636366] dark:text-[#A1A1AA] hover:text-[#1C1C1E] dark:hover:text-white'
            }`}
          >
            Boa VM
          </button>
        </div>

        <button
          type="button"
          onClick={onRun}
          disabled={isRunning || !hasActiveTab}
          title={runMode === 'vm' ? 'Run with Boa VM' : 'Run with Boa Interpreter'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-white bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Run</span>
        </button>

        <button
          type="button"
          onClick={onDebug}
          disabled={isRunning || !hasActiveTab}
          title="Run with Stack & Variable Inspector"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Bug className="w-3.5 h-3.5 text-[#AF52DE]" />
          <span>Debug</span>
        </button>

        <button
          type="button"
          onClick={onStop}
          disabled={!isRunning}
          title="Stop Execution"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Square className="w-3 h-3 fill-current text-[#FF3B30]" />
          <span>Stop</span>
        </button>

        <button
          type="button"
          onClick={onCompile}
          disabled={isRunning || !hasActiveTab}
          title="Compile .boa to .boc Bytecode"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Cpu className="w-3.5 h-3.5 text-[#32ADE6]" />
          <span>Compile</span>
        </button>

        <button
          type="button"
          onClick={onBuild}
          disabled={isRunning || !project}
          title="Build Project from boa.toml"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Hammer className="w-3.5 h-3.5 text-[#30D158]" />
          <span>Build</span>
        </button>
      </div>

      {/* Layout, BOA IDLE & Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleSplit}
          aria-pressed={splitEditor}
          aria-label="Toggle Split Editor"
          title="Split Editor Right"
          className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            splitEditor
              ? 'bg-[#007AFF]/12 text-[#007AFF] border-[#007AFF]'
              : 'bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038]'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
          <span className="hidden 2xl:inline">Split</span>
        </button>

        <button
          type="button"
          onClick={onToggleRightPanel}
          aria-pressed={showRightPanel}
          aria-label="Toggle Right Inspector Panel"
          title="Toggle Right Panel (Outline / Docs / Runtime / Assistant)"
          className={`inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            showRightPanel
              ? 'bg-[#007AFF]/12 text-[#007AFF] border-[#007AFF]'
              : 'bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038]'
          }`}
        >
          <PanelRight className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleIdle}
          aria-pressed={activeView === 'idle'}
          title="Open BOA IDLE Interactive Shell"
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeView === 'idle'
              ? 'bg-[#AF52DE] text-white border-[#AF52DE]'
              : 'bg-white dark:bg-[#26262C] text-[#1C1C1E] dark:text-[#F2F2F7] border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038]'
          }`}
        >
          <TerminalSquare className="w-3.5 h-3.5" />
          <span>Boa IDLE</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Settings"
          title="IDE Settings"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg text-[#1C1C1E] dark:text-[#F2F2F7] bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] hover:bg-[#F2F2F7] dark:hover:bg-[#303038] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5 text-[#636366] dark:text-[#A1A1AA]" />
        </button>
      </div>
    </header>
  );
}
