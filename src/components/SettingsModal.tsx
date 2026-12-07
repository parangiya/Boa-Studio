import { Monitor, X } from 'lucide-react';
import type { IdeSettings, ThemePreference } from '../types/ide';

interface SettingsModalProps {
  isOpen: boolean;
  settings: IdeSettings;
  onUpdate: (next: IdeSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ isOpen, settings, onUpdate, onClose }: SettingsModalProps) {
  if (!isOpen) return null;

  const update = <K extends keyof IdeSettings>(key: K, value: IdeSettings[K]) => {
    onUpdate({ ...settings, [key]: value });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BOA Studio Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
          <div className="flex items-center gap-2">
            <img
              src="/assets/boa-emblem.png"
              alt="BOA Studio emblem"
              className="w-6 h-6 object-contain"
            />
            <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
              BOA Studio Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="p-1 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
          {/* Appearance */}
          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-theme" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Color Theme
            </label>
            <select
              id="setting-theme"
              value={settings.theme}
              onChange={(e) => update('theme', e.target.value as ThemePreference)}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
            >
              <option value="light">Light (BOA Studio Default)</option>
              <option value="dark">Dark</option>
              <option value="system">System Preference</option>
            </select>
          </div>

          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-font-family" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Editor Font Family
            </label>
            <select
              id="setting-font-family"
              value={settings.fontFamily}
              onChange={(e) => update('fontFamily', e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
            >
              <option value="JetBrains Mono">JetBrains Mono</option>
              <option value="Fira Code">Fira Code</option>
              <option value="ui-monospace">System Monospace</option>
            </select>
          </div>

          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-font-size" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Editor Font Size (px)
            </label>
            <input
              id="setting-font-size"
              type="number"
              min={11}
              max={24}
              value={settings.fontSize}
              onChange={(e) => update('fontSize', Number(e.target.value) || 14)}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-tab-size" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Tab Indentation Size
            </label>
            <select
              id="setting-tab-size"
              value={settings.tabSize}
              onChange={(e) => update('tabSize', Number(e.target.value) as 2 | 4)}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
            >
              <option value={4}>4 spaces</option>
              <option value={2}>2 spaces</option>
            </select>
          </div>

          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-term-size" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Terminal &amp; IDLE Font Size (px)
            </label>
            <input
              id="setting-term-size"
              type="number"
              min={11}
              max={20}
              value={settings.terminalFontSize}
              onChange={(e) => update('terminalFontSize', Number(e.target.value) || 13)}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 items-center gap-4">
            <label htmlFor="setting-run-mode" className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
              Default Execution Engine
            </label>
            <select
              id="setting-run-mode"
              value={settings.defaultRunMode}
              onChange={(e) => update('defaultRunMode', e.target.value as 'interpreter' | 'vm')}
              className="px-2.5 py-1.5 rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
            >
              <option value="interpreter">Boa Interpreter (AST)</option>
              <option value="vm">Boa Virtual Machine (.boc)</option>
            </select>
          </div>

          <div className="pt-2 border-t border-[#E5E5EA] dark:border-[#2C2C34] space-y-2.5">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
                Automatic Indentation
              </span>
              <input
                type="checkbox"
                checked={settings.autoIndent}
                onChange={(e) => update('autoIndent', e.target.checked)}
                className="w-4 h-4 accent-[#007AFF]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
                Word Wrap in Editor
              </span>
              <input
                type="checkbox"
                checked={settings.wordWrap === 'on'}
                onChange={(e) => update('wordWrap', e.target.checked ? 'on' : 'off')}
                className="w-4 h-4 accent-[#007AFF]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
                Show Editor Minimap
              </span>
              <input
                type="checkbox"
                checked={settings.minimap}
                onChange={(e) => update('minimap', e.target.checked)}
                className="w-4 h-4 accent-[#007AFF]"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7]">
                Autosave Modified Files (1.5s debounce)
              </span>
              <input
                type="checkbox"
                checked={settings.autosave}
                onChange={(e) => update('autosave', e.target.checked)}
                className="w-4 h-4 accent-[#007AFF]"
              />
            </label>
          </div>

          <div className="pt-3 border-t border-[#E5E5EA] dark:border-[#2C2C34] text-[11px] text-[#636366] dark:text-[#98989F] space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
              <Monitor className="w-3.5 h-3.5 text-[#007AFF]" />
              <span>Desktop Packaging (Tauri 2)</span>
            </div>
            <p>
              Cross-platform Tauri 2 scaffolding (`src-tauri/`) is configured for Windows (`.exe` /
              `.msi`), Linux (`.AppImage` / `.deb` / `.rpm`), and macOS (`.dmg` / `.app`). See
              `BOA_STUDIO_PACKAGING.md`.
            </p>
          </div>
        </div>

        <div className="flex justify-end px-5 py-3 border-t border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F8F8FA] dark:bg-[#16161A]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
