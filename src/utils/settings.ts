import type { IdeSettings } from '../types/ide';

const SETTINGS_STORAGE_KEY = 'boa_studio_settings_v2';
const RECENT_PROJECTS_KEY = 'boa_studio_recent_projects_v1';

export const DEFAULT_SETTINGS: IdeSettings = {
  theme: 'light',
  fontSize: 14,
  fontFamily: 'JetBrains Mono',
  tabSize: 4,
  autoIndent: true,
  wordWrap: 'off',
  minimap: false,
  autosave: false,
  terminalFontSize: 13,
  defaultRunMode: 'interpreter',
};

export function loadSettings(): IdeSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY) ?? localStorage.getItem('boa_studio_settings_v1');
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: IdeSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveEffectiveTheme(pref: IdeSettings['theme']): 'light' | 'dark' {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function loadRecentProjects(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentProject(projectId: string): string[] {
  const prev = loadRecentProjects().filter((id) => id !== projectId);
  const next = [projectId, ...prev].slice(0, 8);
  try {
    localStorage.setItem(RECENT_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
