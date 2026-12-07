import { useEffect, useRef, useState } from 'react';
import type { ThemePreference } from '../types/ide';

export interface TopMenuActionHandlers {
  onNewFile: () => void;
  onOpenProjectModal: () => void;
  onSave: () => void;
  onSaveAll: () => void;
  onCloseTab: () => void;
  onOpenSettings: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onFind: () => void;
  onReplace: () => void;
  onToggleComment: () => void;
  onFormatDocument: () => void;
  onSelectAll: () => void;
  onGotoLine: () => void;
  onSearchProject: () => void;
  onOpenOutline: () => void;
  onToggleLeftSidebar: () => void;
  onToggleRightPanel: () => void;
  onToggleBottomPanel: () => void;
  onToggleSplitEditor: () => void;
  onToggleMinimap: () => void;
  onChangeTheme: (theme: ThemePreference) => void;
  onToggleIdle: () => void;
  onRunInterpreter: () => void;
  onRunVm: () => void;
  onRunTests: () => void;
  onDebug: () => void;
  onStop: () => void;
  onOpenTerminal: () => void;
  onClearTerminal: () => void;
  onCheckSyntax: () => void;
  onCompile: () => void;
  onDisassemble: () => void;
  onBuild: () => void;
  onCreateSnapshot: () => void;
  onOpenCourse: () => void;
  onOpenDocs: () => void;
  onOpenAbout: () => void;
}

interface TopMenuBarProps {
  hasActiveTab: boolean;
  hasUnsavedTabs: boolean;
  isRunning: boolean;
  showLeftSidebar: boolean;
  showRightPanel: boolean;
  showBottomPanel: boolean;
  splitEditor: boolean;
  minimap: boolean;
  theme: ThemePreference;
  actions: TopMenuActionHandlers;
}

interface MenuItem {
  label?: string;
  shortcut?: string;
  disabled?: boolean;
  checked?: boolean;
  divider?: boolean;
  onClick?: () => void;
}

export function TopMenuBar({
  hasActiveTab,
  hasUnsavedTabs,
  isRunning,
  showLeftSidebar,
  showRightPanel,
  showBottomPanel,
  splitEditor,
  minimap,
  theme,
  actions,
}: TopMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onDown = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenu]);

  const menus: Record<string, MenuItem[]> = {
    File: [
      { label: 'New Boa File...', shortcut: 'Ctrl+N', onClick: actions.onNewFile },
      { label: 'Open / Create Project...', shortcut: 'Ctrl+O', onClick: actions.onOpenProjectModal },
      { divider: true },
      { label: 'Save', shortcut: 'Ctrl+S', disabled: !hasActiveTab, onClick: actions.onSave },
      { label: 'Save All', disabled: !hasUnsavedTabs, onClick: actions.onSaveAll },
      { label: 'Close Active Tab', disabled: !hasActiveTab, onClick: actions.onCloseTab },
      { divider: true },
      { label: 'Settings...', shortcut: 'Ctrl+,', onClick: actions.onOpenSettings },
    ],
    Edit: [
      { label: 'Undo', shortcut: 'Ctrl+Z', disabled: !hasActiveTab, onClick: actions.onUndo },
      { label: 'Redo', shortcut: 'Ctrl+Y', disabled: !hasActiveTab, onClick: actions.onRedo },
      { divider: true },
      { label: 'Find', shortcut: 'Ctrl+F', disabled: !hasActiveTab, onClick: actions.onFind },
      { label: 'Replace', shortcut: 'Ctrl+H', disabled: !hasActiveTab, onClick: actions.onReplace },
      { divider: true },
      { label: 'Toggle Line Comment', shortcut: 'Ctrl+/', disabled: !hasActiveTab, onClick: actions.onToggleComment },
      { label: 'Format Boa File', shortcut: 'Shift+Alt+F', disabled: !hasActiveTab, onClick: actions.onFormatDocument },
    ],
    Selection: [
      { label: 'Select All', shortcut: 'Ctrl+A', disabled: !hasActiveTab, onClick: actions.onSelectAll },
    ],
    View: [
      { label: 'Left Sidebar', checked: showLeftSidebar, onClick: actions.onToggleLeftSidebar },
      { label: 'Right Inspector Panel', checked: showRightPanel, onClick: actions.onToggleRightPanel },
      { label: 'Bottom Output Panel', checked: showBottomPanel, onClick: actions.onToggleBottomPanel },
      { label: 'Split Editor Right', checked: splitEditor, onClick: actions.onToggleSplitEditor },
      { label: 'Editor Minimap', checked: minimap, onClick: actions.onToggleMinimap },
      { divider: true },
      { label: 'Theme: Light (Default)', checked: theme === 'light', onClick: () => actions.onChangeTheme('light') },
      { label: 'Theme: Dark', checked: theme === 'dark', onClick: () => actions.onChangeTheme('dark') },
      { label: 'Theme: System', checked: theme === 'system', onClick: () => actions.onChangeTheme('system') },
      { divider: true },
      { label: 'Switch to BOA IDLE Shell', onClick: actions.onToggleIdle },
    ],
    Navigate: [
      { label: 'Go to Line...', shortcut: 'Ctrl+G', disabled: !hasActiveTab, onClick: actions.onGotoLine },
      { label: 'Search Across Project', shortcut: 'Ctrl+Shift+F', onClick: actions.onSearchProject },
      { label: 'Symbol Outline', onClick: actions.onOpenOutline },
    ],
    Run: [
      { label: 'Run (Boa Interpreter)', shortcut: 'F5', disabled: isRunning || !hasActiveTab, onClick: actions.onRunInterpreter },
      { label: 'Run in Boa VM (.boc)', disabled: isRunning || !hasActiveTab, onClick: actions.onRunVm },
      { label: 'Run Test Suite (tests/*.boa)', disabled: isRunning, onClick: actions.onRunTests },
      { divider: true },
      { label: 'Stop Execution', disabled: !isRunning, onClick: actions.onStop },
    ],
    Debug: [
      { label: 'Debug with Scope & Stack Inspector', disabled: isRunning || !hasActiveTab, onClick: actions.onDebug },
      { label: 'Run Project Tests', disabled: isRunning, onClick: actions.onRunTests },
    ],
    Terminal: [
      { label: 'Focus Integrated Terminal', onClick: actions.onOpenTerminal },
      { label: 'Clear Terminal Output', onClick: actions.onClearTerminal },
      { label: 'Launch BOA IDLE Interactive Shell', onClick: actions.onToggleIdle },
    ],
    Tools: [
      { label: 'Check Syntax & Semantics', disabled: !hasActiveTab, onClick: actions.onCheckSyntax },
      { label: 'Compile .boa to .boc Bytecode', disabled: isRunning || !hasActiveTab, onClick: actions.onCompile },
      { label: 'Disassemble Bytecode', disabled: !hasActiveTab, onClick: actions.onDisassemble },
      { label: 'Build Project (boa.toml)', disabled: isRunning, onClick: actions.onBuild },
      { divider: true },
      { label: 'Create Workspace Snapshot', onClick: actions.onCreateSnapshot },
    ],
    Help: [
      { label: 'Boa Programming Course (PDF)', onClick: actions.onOpenCourse },
      { label: 'Boa Standard Library Docs', onClick: actions.onOpenDocs },
      { divider: true },
      { label: 'About BOA Studio', onClick: actions.onOpenAbout },
    ],
  };

  const menuNames = Object.keys(menus);

  return (
    <div
      ref={barRef}
      role="menubar"
      aria-label="BOA Studio Application Menu"
      className="relative z-40 flex items-center justify-between px-3 h-8 bg-[#EFEFF4] dark:bg-[#18181D] border-b border-[#D1D1D6] dark:border-[#2C2C34] text-xs select-none"
    >
      <div className="flex items-center gap-1 overflow-x-auto">
        <div className="flex items-center gap-2 pr-3 mr-1 border-r border-[#D1D1D6] dark:border-[#2C2C34] shrink-0">
          <img
            src="/assets/boa-emblem.png"
            alt="BOA Studio emblem"
            className="w-4.5 h-4.5 object-contain"
          />
          <span className="font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] tracking-tight">
            BOA Studio
          </span>
        </div>

        {menuNames.map((name) => {
          const isOpen = openMenu === name;
          return (
            <div key={name} className="relative shrink-0">
              <button
                type="button"
                role="menuitem"
                aria-haspopup="true"
                aria-expanded={isOpen}
                onClick={() => setOpenMenu((prev) => (prev === name ? null : name))}
                onMouseEnter={() => {
                  if (openMenu && openMenu !== name) setOpenMenu(name);
                }}
                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  isOpen
                    ? 'bg-[#007AFF] text-white'
                    : 'text-[#1C1C1E] dark:text-[#E5E5EA] hover:bg-[#E2E2EA] dark:hover:bg-[#2A2A32]'
                }`}
              >
                {name}
              </button>

              {isOpen && (
                <div
                  role="menu"
                  aria-label={`${name} menu`}
                  className="fixed mt-1 min-w-[230px] py-1.5 rounded-xl bg-white/95 dark:bg-[#222229]/95 backdrop-blur-md border border-[#D1D1D6] dark:border-[#34343D] shadow-xl z-50"
                  style={{
                    left: `${
                      barRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')[
                        menuNames.indexOf(name)
                      ]?.getBoundingClientRect().left ?? 16
                    }px`,
                    top: '30px',
                  }}
                >
                  {menus[name].map((item, idx) =>
                    item.divider ? (
                      <div
                        key={`div-${idx}`}
                        className="my-1 border-t border-[#E5E5EA] dark:border-[#34343D]"
                      />
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        role="menuitem"
                        disabled={item.disabled}
                        onClick={() => {
                          setOpenMenu(null);
                          item.onClick?.();
                        }}
                        className="w-full flex items-center justify-between gap-4 px-3 py-1.5 text-left text-xs text-[#1C1C1E] dark:text-[#F2F2F7] hover:bg-[#007AFF] hover:text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="w-3 text-center text-[11px]">
                            {item.checked ? '✓' : ''}
                          </span>
                          <span>{item.label}</span>
                        </span>
                        {item.shortcut && (
                          <span className="text-[10px] opacity-65 font-mono">
                            {item.shortcut}
                          </span>
                        )}
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <span className="hidden lg:inline text-[11px] text-[#636366] dark:text-[#98989F] shrink-0">
        Create. Compile. Execute. Build with Boa.
      </span>
    </div>
  );
}
