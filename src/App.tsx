import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { BoaIdleView } from './components/BoaIdleView';
import { BottomPanel } from './components/BottomPanel';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { CourseModal } from './components/CourseModal';
import { EditorWorkspace } from './components/EditorWorkspace';
import { LeftSidebar } from './components/LeftSidebar';
import type { EditorActionHandle } from './components/MonacoBoaEditor';
import { NewFileModal } from './components/NewFileModal';
import { ProjectModal } from './components/ProjectModal';
import { RightPanel } from './components/RightPanel';
import { SettingsModal } from './components/SettingsModal';
import { TopMenuBar, type TopMenuActionHandlers } from './components/TopMenuBar';
import { TopToolbar } from './components/TopToolbar';
import { checkBoaSource, STDLIB_DOCS } from './boa';
import type {
  BoaDiagnostic,
  BoaExecutionResult,
  BottomPanelTab,
  BuildSummary,
  CompileSummary,
  EnvironmentStatus,
  FileTreeNode,
  IdeSettings,
  OpenTab,
  ProjectSummary,
  RightPanelTab,
  SidebarSection,
  StdlibModuleDoc,
  TestSuiteResult,
  WorkspaceSnapshot,
} from './types/ide';
import {
  loadRecentProjects,
  loadSettings,
  recordRecentProject,
  resolveEffectiveTheme,
  saveSettings,
} from './utils/settings';

export default function App() {
  const [settings, setSettings] = useState<IdeSettings>(() => loadSettings());
  const effectiveTheme = useMemo(() => resolveEffectiveTheme(settings.theme), [settings.theme]);

  const [envStatus, setEnvStatus] = useState<EnvironmentStatus | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentProjects());
  const [activeProject, setActiveProject] = useState<ProjectSummary | null>(null);
  const [fileTree, setFileTree] = useState<FileTreeNode[]>([]);
  const [stdlibDocs, setStdlibDocs] = useState<StdlibModuleDoc[]>(STDLIB_DOCS);
  const [snapshots, setSnapshots] = useState<WorkspaceSnapshot[]>([]);

  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [activeTabPath, setActiveTabPath] = useState<string | null>(null);
  const [secondaryTabPath, setSecondaryTabPath] = useState<string | null>(null);
  const [splitEditor, setSplitEditor] = useState(false);
  const [focusedPane, setFocusedPane] = useState<'primary' | 'secondary'>('primary');
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 });
  const [revealLine, setRevealLine] = useState<{ file: string; line: number; seq: number } | null>(null);

  const primaryEditorRef = useRef<EditorActionHandle | null>(null);
  const secondaryEditorRef = useRef<EditorActionHandle | null>(null);

  const [activeView, setActiveView] = useState<'ide' | 'idle'>('ide');
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [sidebarSection, setSidebarSection] = useState<SidebarSection>('explorer');
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightTab, setRightTab] = useState<RightPanelTab>('outline');
  const [bottomTab, setBottomTab] = useState<BottomPanelTab>('output');
  const [bottomCollapsed, setBottomCollapsed] = useState(false);

  const [runMode, setRunMode] = useState<'interpreter' | 'vm'>(settings.defaultRunMode);
  const [isRunning, setIsRunning] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [diagnostics, setDiagnostics] = useState<BoaDiagnostic[]>([]);
  const [executionResult, setExecutionResult] = useState<BoaExecutionResult | null>(null);
  const [testSuiteResult, setTestSuiteResult] = useState<TestSuiteResult | null>(null);
  const [compileSummary, setCompileSummary] = useState<CompileSummary | null>(null);
  const [buildSummary, setBuildSummary] = useState<BuildSummary | null>(null);
  const [disassemblyText, setDisassemblyText] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchMatches, setSearchMatches] = useState<Array<{ file: string; line: number; text: string }>>([]);

  const [terminalLog, setTerminalLog] = useState<
    Array<{ id: string; kind: 'cmd' | 'out' | 'err'; text: string }>
  >([
    {
      id: 'init-1',
      kind: 'out',
      text: 'BOA Studio Integrated Terminal · Type "help" for Boa CLI commands.',
    },
  ]);

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isNewFileModalOpen, setIsNewFileModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [deleteTargetPath, setDeleteTargetPath] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('splash') === '1';
  });

  const idleSessionId = useMemo(() => `idle-${activeProject?.id ?? 'default'}`, [activeProject?.id]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [effectiveTheme]);

  // Persist settings
  const handleUpdateSettings = (next: IdeSettings) => {
    setSettings(next);
    saveSettings(next);
    setRunMode(next.defaultRunMode);
  };

  const refreshSnapshots = useCallback(async (projectId: string) => {
    const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}/snapshots`);
    if (!resp.ok) return;
    const data = await resp.json();
    setSnapshots(Array.isArray(data.snapshots) ? data.snapshots : []);
  }, []);

  const refreshTree = useCallback(async (projectId: string) => {
    const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}/tree`);
    if (!resp.ok) return;
    const data = await resp.json();
    if (data.project) setActiveProject(data.project);
    setFileTree(data.tree);
  }, []);

  // Load project workspace
  const loadProjectWorkspace = useCallback(
    async (projectId: string, openEntry = true) => {
      const resp = await fetch(`/api/projects/${encodeURIComponent(projectId)}/tree`);
      if (!resp.ok) return;
      const data = await resp.json();
      setActiveProject(data.project);
      setFileTree(data.tree);
      setRecentIds(recordRecentProject(projectId));
      void refreshSnapshots(projectId);

      if (openEntry && data.project?.entry) {
        const fResp = await fetch(
          `/api/projects/${encodeURIComponent(projectId)}/file?path=${encodeURIComponent(data.project.entry)}`
        );
        if (fResp.ok) {
          const fData = await fResp.json();
          const tab: OpenTab = {
            path: data.project.entry,
            name: data.project.entry.split('/').pop() || data.project.entry,
            content: fData.content,
            savedContent: fData.content,
            isBinary: Boolean(fData.isBinary),
            byteSize: fData.size,
          };
          setTabs([tab]);
          setActiveTabPath(tab.path);
          setSecondaryTabPath(null);
          const chk = checkBoaSource(fData.content, tab.path);
          setDiagnostics(chk.diagnostics);
        }
      }
    },
    [refreshSnapshots]
  );

  useEffect(() => {
    void (async () => {
      try {
        const [projResp, stdResp, envResp] = await Promise.all([
          fetch('/api/projects'),
          fetch('/api/stdlib'),
          fetch('/api/environment'),
        ]);
        if (envResp.ok) {
          setEnvStatus(await envResp.json());
        }
        if (stdResp.ok) {
          const s = await stdResp.json();
          if (Array.isArray(s.modules)) setStdlibDocs(s.modules);
        }
        if (projResp.ok) {
          const p = await projResp.json();
          const list: ProjectSummary[] = p.projects ?? [];
          setProjects(list);
          const storedRecent = loadRecentProjects();
          const preferred =
            list.find((item) => item.id === storedRecent[0]) ??
            list.find((item) => item.id === 'my-first-boa-project') ??
            list[0];
          if (preferred) {
            await loadProjectWorkspace(preferred.id, true);
          }
        }
      } catch {
        // initial load resilience
      }
    })();
  }, [loadProjectWorkspace]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.path === activeTabPath) ?? null,
    [tabs, activeTabPath]
  );

  const hasUnsavedTabs = useMemo(
    () => tabs.some((t) => !t.isBinary && t.content !== t.savedContent),
    [tabs]
  );

  const focusedEditor = focusedPane === 'secondary' && splitEditor ? secondaryEditorRef.current : primaryEditorRef.current;

  // Live lightweight syntax/semantic validation on active .boa tab
  useEffect(() => {
    if (!activeTab || activeTab.isBinary || !activeTab.path.endsWith('.boa')) return;
    const timer = setTimeout(() => {
      const chk = checkBoaSource(activeTab.content, activeTab.path);
      setDiagnostics(chk.diagnostics);
    }, 350);
    return () => clearTimeout(timer);
  }, [activeTab?.content, activeTab?.path, activeTab?.isBinary]);

  // Save helpers
  const saveTab = useCallback(
    async (targetPath: string): Promise<boolean> => {
      if (!activeProject) return false;
      const tab = tabs.find((t) => t.path === targetPath);
      if (!tab || tab.isBinary) return false;
      const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/file`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: tab.path, content: tab.content }),
      });
      if (!resp.ok) return false;
      setTabs((prev) =>
        prev.map((t) => (t.path === tab.path ? { ...t, savedContent: t.content } : t))
      );
      await refreshTree(activeProject.id);
      return true;
    },
    [activeProject, tabs, refreshTree]
  );

  const handleSaveActive = useCallback(async () => {
    if (activeTabPath) {
      await saveTab(activeTabPath);
    }
  }, [activeTabPath, saveTab]);

  const handleSaveAll = useCallback(async () => {
    for (const t of tabs) {
      if (!t.isBinary && t.content !== t.savedContent) {
        await saveTab(t.path);
      }
    }
  }, [tabs, saveTab]);

  // Autosave support
  useEffect(() => {
    if (!settings.autosave || !activeTab || activeTab.isBinary) return;
    if (activeTab.content === activeTab.savedContent) return;
    const timer = setTimeout(() => {
      void saveTab(activeTab.path);
    }, 1500);
    return () => clearTimeout(timer);
  }, [settings.autosave, activeTab, saveTab]);

  // Open file in tab
  const handleOpenFile = async (relPath: string, jumpLine?: number) => {
    if (!activeProject) return;
    const existing = tabs.find((t) => t.path === relPath);
    if (existing) {
      if (splitEditor && focusedPane === 'secondary') {
        setSecondaryTabPath(relPath);
      } else {
        setActiveTabPath(relPath);
      }
      setActiveView('ide');
      if (jumpLine) setRevealLine({ file: relPath, line: jumpLine, seq: Date.now() });
      return;
    }

    const resp = await fetch(
      `/api/projects/${encodeURIComponent(activeProject.id)}/file?path=${encodeURIComponent(relPath)}`
    );
    if (!resp.ok) return;
    const data = await resp.json();
    const nextTab: OpenTab = {
      path: relPath,
      name: relPath.split('/').pop() || relPath,
      content: data.content,
      savedContent: data.content,
      isBinary: Boolean(data.isBinary),
      byteSize: data.size,
    };
    setTabs((prev) => [...prev, nextTab]);
    if (splitEditor && focusedPane === 'secondary') {
      setSecondaryTabPath(relPath);
    } else {
      setActiveTabPath(relPath);
    }
    setActiveView('ide');
    if (jumpLine) setRevealLine({ file: relPath, line: jumpLine, seq: Date.now() });
  };

  const handleCloseTab = (relPath: string) => {
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.path !== relPath);
      if (activeTabPath === relPath) {
        setActiveTabPath(remaining[remaining.length - 1]?.path ?? null);
      }
      if (secondaryTabPath === relPath) {
        setSecondaryTabPath(remaining[0]?.path ?? null);
      }
      return remaining;
    });
  };

  const handleCreateFile = async (relPath: string) => {
    if (!activeProject) return;
    const initialContent = relPath.endsWith('.boa')
      ? `# ${relPath}\n\nfn main():\n    print("Hello from ${relPath}")\n\nmain()\n`
      : '';
    const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/file`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: relPath, content: initialContent }),
    });
    if (resp.ok) {
      await refreshTree(activeProject.id);
      await handleOpenFile(relPath);
    }
  };

  const handleCreateFolder = async (relPath: string) => {
    if (!activeProject) return;
    const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/mkdir`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: relPath }),
    });
    if (resp.ok) {
      await refreshTree(activeProject.id);
    }
  };

  const handleRenameNode = async (from: string, to: string) => {
    if (!activeProject) return;
    const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/rename`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to }),
    });
    if (resp.ok) {
      setTabs((prev) =>
        prev.map((t) =>
          t.path === from ? { ...t, path: to, name: to.split('/').pop() || to } : t
        )
      );
      if (activeTabPath === from) setActiveTabPath(to);
      if (secondaryTabPath === from) setSecondaryTabPath(to);
      await refreshTree(activeProject.id);
    }
  };

  const handleConfirmDelete = async (relPath: string) => {
    if (!activeProject) return;
    const resp = await fetch(
      `/api/projects/${encodeURIComponent(activeProject.id)}/file?path=${encodeURIComponent(relPath)}`,
      { method: 'DELETE' }
    );
    setDeleteTargetPath(null);
    if (resp.ok) {
      setTabs((prev) => prev.filter((t) => t.path !== relPath && !t.path.startsWith(`${relPath}/`)));
      if (activeTabPath === relPath || activeTabPath?.startsWith(`${relPath}/`)) {
        setActiveTabPath(null);
      }
      await refreshTree(activeProject.id);
    }
  };

  const handleSearchChange = async (q: string) => {
    setSearchQuery(q);
    if (!activeProject || !q.trim()) {
      setSearchMatches([]);
      return;
    }
    const resp = await fetch(
      `/api/projects/${encodeURIComponent(activeProject.id)}/search?q=${encodeURIComponent(q)}`
    );
    if (resp.ok) {
      const data = await resp.json();
      setSearchMatches(data.matches ?? []);
    }
  };

  const handleCreateSnapshot = async (message: string) => {
    if (!activeProject) return;
    await handleSaveAll();
    const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/snapshots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (resp.ok) {
      await refreshSnapshots(activeProject.id);
    }
  };

  const handleSaveProjectManifest = async (next: {
    name: string;
    version: string;
    entry: string;
    description: string;
  }) => {
    if (!activeProject) return;
    const toml = `# Boa Project Manifest
[package]
name = "${next.name.replace(/"/g, '\\"')}"
version = "${next.version.replace(/"/g, '\\"')}"
entry = "${next.entry.replace(/"/g, '\\"')}"
description = "${next.description.replace(/"/g, '\\"')}"
capabilities = ["fs.project_sandbox"]
`;
    const resp = await fetch(`/api/projects/${encodeURIComponent(activeProject.id)}/file`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: 'boa.toml', content: toml }),
    });
    if (resp.ok) {
      setTabs((prev) =>
        prev.map((t) =>
          t.path === 'boa.toml' ? { ...t, content: toml, savedContent: toml } : t
        )
      );
      await refreshTree(activeProject.id);
    }
  };

  // Execution & Compiler Actions
  const runBoaCode = async (modeOverride?: 'interpreter' | 'vm', openDebug = false) => {
    if (!activeProject || !activeTab) return;
    if (activeTab.content !== activeTab.savedContent && !activeTab.isBinary) {
      await saveTab(activeTab.path);
    }

    abortControllerRef.current?.abort();
    const ctrl = new AbortController();
    abortControllerRef.current = ctrl;
    setIsRunning(true);
    setBottomCollapsed(false);
    setBottomTab(openDebug ? 'debug' : 'output');

    try {
      const resp = await fetch('/api/boa/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          projectId: activeProject.id,
          file: activeTab.path,
          source: activeTab.isBinary ? undefined : activeTab.content,
          mode: modeOverride ?? runMode,
        }),
      });
      const result: BoaExecutionResult = await resp.json();
      setExecutionResult(result);
      setDiagnostics(result.diagnostics ?? []);
      if (!result.ok && !openDebug && result.diagnostics.length > 0) {
        setBottomTab('output');
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setExecutionResult({
          ok: false,
          mode: modeOverride ?? runMode,
          stdout: [],
          resultPreview: null,
          diagnostics: [
            {
              file: activeTab.path,
              line: 1,
              column: 1,
              endLine: 1,
              endColumn: 1,
              severity: 'error',
              code: 'E0500',
              message: (err as Error).message,
              stage: 'runtime',
            },
          ],
          stackTrace: [],
          variables: [],
          durationMs: 0,
          stepsExecuted: 0,
          exitCode: 1,
        });
      }
    } finally {
      setIsRunning(false);
      abortControllerRef.current = null;
    }
  };

  const handleRunTests = async () => {
    if (!activeProject) return;
    await handleSaveAll();
    setIsRunning(true);
    setBottomCollapsed(false);
    setBottomTab('debug');
    try {
      const resp = await fetch('/api/boa/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: activeProject.id, mode: runMode }),
      });
      if (resp.ok) {
        const data: TestSuiteResult = await resp.json();
        setTestSuiteResult(data);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
    setIsRunning(false);
  };

  const handleCheck = async () => {
    if (!activeTab || activeTab.isBinary) return;
    setBottomCollapsed(false);
    setBottomTab('diagnostics');
    const resp = await fetch('/api/boa/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: activeTab.content, file: activeTab.path }),
    });
    if (resp.ok) {
      const data = await resp.json();
      setDiagnostics(data.diagnostics ?? []);
    }
  };

  const handleCompile = async () => {
    if (!activeProject || !activeTab || activeTab.isBinary) return;
    await saveTab(activeTab.path);
    setIsRunning(true);
    setBottomCollapsed(false);
    setBottomTab('build');
    try {
      const resp = await fetch('/api/boa/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: activeProject.id,
          file: activeTab.path,
          source: activeTab.content,
        }),
      });
      const data: CompileSummary = await resp.json();
      setCompileSummary(data);
      setDiagnostics(data.diagnostics ?? []);
      if (data.disassembly) setDisassemblyText(data.disassembly);
      await refreshTree(activeProject.id);
    } finally {
      setIsRunning(false);
    }
  };

  const handleDisassemble = async () => {
    if (!activeProject || !activeTab) return;
    setBottomCollapsed(false);
    setBottomTab('build');
    const resp = await fetch('/api/boa/disassemble', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId: activeProject.id,
        file: activeTab.path,
        source: activeTab.isBinary ? undefined : activeTab.content,
      }),
    });
    const data = await resp.json();
    setDiagnostics(data.diagnostics ?? []);
    if (data.disassembly) {
      setDisassemblyText(data.disassembly);
    } else {
      setBottomTab('problems');
    }
  };

  const handleBuild = async () => {
    if (!activeProject) return;
    await handleSaveAll();
    setIsRunning(true);
    setBottomCollapsed(false);
    setBottomTab('build');
    try {
      const resp = await fetch('/api/boa/build', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId: activeProject.id }),
      });
      const data: BuildSummary = await resp.json();
      setBuildSummary(data);
      setDiagnostics(data.diagnostics ?? []);
      if (data.disassembly) setDisassemblyText(data.disassembly);
      await refreshTree(activeProject.id);
    } finally {
      setIsRunning(false);
    }
  };

  // Integrated Terminal Boa CLI
  const handleTerminalCommand = async (rawCmd: string) => {
    const appendTerm = (kind: 'cmd' | 'out' | 'err', text: string) => {
      setTerminalLog((prev) => [...prev, { id: `${Date.now()}-${Math.random()}`, kind, text }]);
    };
    appendTerm('cmd', `boa-cli $ ${rawCmd}`);

    const parts = rawCmd.trim().split(/\s+/);
    const cmd = parts[0];

    if (cmd === 'clear') {
      setTerminalLog([]);
      return;
    }
    if (cmd === 'help') {
      appendTerm(
        'out',
        [
          'Available Boa Studio CLI commands:',
          '  boa run <file>         Execute .boa file via Boa Interpreter',
          '  boa run --vm <file>    Execute .boa file via Boa VM',
          '  boa test               Run project tests (tests/*.boa)',
          '  boa check <file>       Validate syntax & semantics',
          '  boa compile <file>     Compile .boa to build/<name>.boc',
          '  boa disasm <file>      Disassemble .boa or .boc bytecode',
          '  boa build              Build project using boa.toml',
          '  ls                     List files in project root',
          '  clear                  Clear terminal log',
        ].join('\n')
      );
      return;
    }

    if (cmd === 'ls') {
      const names = fileTree.map((n) => (n.type === 'dir' ? `${n.name}/` : n.name));
      appendTerm('out', names.join('  ') || '(empty)');
      return;
    }

    if (cmd === 'boa' && activeProject) {
      const sub = parts[1];
      if (sub === 'test') {
        const resp = await fetch('/api/boa/test', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: activeProject.id, mode: runMode }),
        });
        const data: TestSuiteResult = await resp.json();
        setTestSuiteResult(data);
        appendTerm(
          data.ok ? 'out' : 'err',
          `Tests: ${data.passed}/${data.total} passed (${data.durationMs}ms)\n` +
            data.results.map((r) => `  [${r.ok ? 'PASS' : 'FAIL'}] ${r.file}`).join('\n')
        );
        return;
      }

      if (sub === 'build') {
        const resp = await fetch('/api/boa/build', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: activeProject.id }),
        });
        const data: BuildSummary = await resp.json();
        await refreshTree(activeProject.id);
        if (data.ok) {
          appendTerm(
            'out',
            `Build succeeded (${data.filesChecked} files checked, ${data.durationMs}ms)\n` +
              data.artifacts.map((a) => `  -> ${a.output} (${a.bytes} bytes)`).join('\n')
          );
        } else {
          appendTerm(
            'err',
            data.diagnostics.map((d) => `${d.file}:${d.line}:${d.column} ${d.message}`).join('\n')
          );
        }
        return;
      }

      if (sub === 'run') {
        const useVm = parts.includes('--vm');
        const target = parts.find((p, i) => i >= 2 && p !== '--vm') ?? activeTab?.path ?? activeProject.entry;
        const resp = await fetch('/api/boa/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectId: activeProject.id,
            file: target,
            mode: useVm ? 'vm' : 'interpreter',
          }),
        });
        const res: BoaExecutionResult = await resp.json();
        if (!resp.ok) {
          appendTerm('err', (res as unknown as { error?: string }).error || 'Run failed');
          return;
        }
        if (res.stdout.length > 0) appendTerm('out', res.stdout.join('\n'));
        if (!res.ok) {
          appendTerm(
            'err',
            res.diagnostics.map((d) => `${d.file}:${d.line} ${d.message}`).join('\n')
          );
        } else {
          appendTerm('out', `[${res.mode}] exited 0 in ${res.durationMs}ms`);
        }
        return;
      }

      if (sub === 'compile') {
        const target = parts[2] ?? activeTab?.path ?? activeProject.entry;
        const resp = await fetch('/api/boa/compile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: activeProject.id, file: target }),
        });
        const res: CompileSummary = await resp.json();
        await refreshTree(activeProject.id);
        if (res.ok) {
          appendTerm('out', `Compiled ${target} -> ${res.outputPath} (${res.byteSize} bytes)`);
        } else {
          appendTerm('err', res.diagnostics.map((d) => `${d.file}:${d.line} ${d.message}`).join('\n'));
        }
        return;
      }

      if (sub === 'disasm') {
        const target = parts[2] ?? activeTab?.path ?? activeProject.entry;
        const resp = await fetch('/api/boa/disassemble', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ projectId: activeProject.id, file: target }),
        });
        const res = await resp.json();
        if (res.ok && res.disassembly) {
          appendTerm('out', res.disassembly);
        } else {
          appendTerm('err', res.error || 'Disassembly failed');
        }
        return;
      }

      if (sub === 'check') {
        const target = parts[2] ?? activeTab?.path ?? activeProject.entry;
        const fResp = await fetch(
          `/api/projects/${encodeURIComponent(activeProject.id)}/file?path=${encodeURIComponent(target)}`
        );
        if (!fResp.ok) {
          appendTerm('err', `File not found: ${target}`);
          return;
        }
        const fData = await fResp.json();
        const chk = checkBoaSource(fData.content, target);
        if (chk.ok) {
          appendTerm('out', `Check passed: ${target} (${chk.statementCount} statements)`);
        } else {
          appendTerm(
            'err',
            chk.diagnostics.map((d) => `${d.file}:${d.line}:${d.column} ${d.message}`).join('\n')
          );
        }
        return;
      }
    }

    appendTerm('err', `Unknown or unsupported command '${rawCmd}'. Type "help" for Boa CLI commands.`);
  };

  const handleCreateProject = async (name: string, template: string, description: string) => {
    const resp = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, template, description }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Failed to create project');
    const created: ProjectSummary = data.project;
    setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    setExecutionResult(null);
    setTestSuiteResult(null);
    setCompileSummary(null);
    setBuildSummary(null);
    setDisassemblyText(null);
    await loadProjectWorkspace(created.id, true);
  };

  const handleImportProject = async (name: string, files: Record<string, string>) => {
    const resp = await fetch('/api/projects/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, files }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || 'Failed to import project');
    const created: ProjectSummary = data.project;
    setProjects((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    await loadProjectWorkspace(created.id, true);
  };

  const handleInsertSnippet = (snippet: string) => {
    if (!activeTab || activeTab.isBinary) return;
    setTabs((prev) =>
      prev.map((t) =>
        t.path === activeTab.path
          ? { ...t, content: `${t.content}${t.content.endsWith('\n') ? '' : '\n'}${snippet}` }
          : t
      )
    );
    setActiveView('ide');
  };

  const handleSelectSidebarSection = (next: SidebarSection) => {
    if (showLeftSidebar && sidebarSection === next) {
      setShowLeftSidebar(false);
    } else {
      setSidebarSection(next);
      setShowLeftSidebar(true);
    }
  };

  const menuActions: TopMenuActionHandlers = {
    onNewFile: () => setIsNewFileModalOpen(true),
    onOpenProjectModal: () => setIsProjectModalOpen(true),
    onSave: () => void handleSaveActive(),
    onSaveAll: () => void handleSaveAll(),
    onCloseTab: () => activeTabPath && handleCloseTab(activeTabPath),
    onOpenSettings: () => setIsSettingsModalOpen(true),
    onUndo: () => focusedEditor?.undo(),
    onRedo: () => focusedEditor?.redo(),
    onFind: () => focusedEditor?.find(),
    onReplace: () => focusedEditor?.replace(),
    onToggleComment: () => focusedEditor?.toggleComment(),
    onFormatDocument: () => focusedEditor?.format(),
    onSelectAll: () => focusedEditor?.selectAll(),
    onGotoLine: () => focusedEditor?.gotoLine(),
    onSearchProject: () => {
      setShowLeftSidebar(true);
      setSidebarSection('search');
      setActiveView('ide');
    },
    onOpenOutline: () => {
      setShowRightPanel(true);
      setRightTab('outline');
      setActiveView('ide');
    },
    onToggleLeftSidebar: () => setShowLeftSidebar((s) => !s),
    onToggleRightPanel: () => setShowRightPanel((s) => !s),
    onToggleBottomPanel: () => setBottomCollapsed((c) => !c),
    onToggleSplitEditor: () => setSplitEditor((s) => !s),
    onToggleMinimap: () => handleUpdateSettings({ ...settings, minimap: !settings.minimap }),
    onChangeTheme: (theme) => handleUpdateSettings({ ...settings, theme }),
    onToggleIdle: () => setActiveView((v) => (v === 'idle' ? 'ide' : 'idle')),
    onRunInterpreter: () => void runBoaCode('interpreter', false),
    onRunVm: () => void runBoaCode('vm', false),
    onRunTests: () => void handleRunTests(),
    onDebug: () => void runBoaCode(runMode, true),
    onStop: handleStop,
    onOpenTerminal: () => {
      setBottomCollapsed(false);
      setBottomTab('terminal');
      setActiveView('ide');
    },
    onClearTerminal: () => setTerminalLog([]),
    onCheckSyntax: () => void handleCheck(),
    onCompile: () => void handleCompile(),
    onDisassemble: () => void handleDisassemble(),
    onBuild: () => void handleBuild(),
    onCreateSnapshot: () => {
      setShowLeftSidebar(true);
      setSidebarSection('sourceControl');
      setActiveView('ide');
    },
    onOpenCourse: () => setIsCourseModalOpen(true),
    onOpenDocs: () => {
      setShowRightPanel(true);
      setRightTab('docs');
      setActiveView('ide');
    },
    onOpenAbout: () => setIsAboutModalOpen(true),
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F2F2F7] dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]">
      <TopMenuBar
        hasActiveTab={Boolean(activeTab)}
        hasUnsavedTabs={hasUnsavedTabs}
        isRunning={isRunning}
        showLeftSidebar={showLeftSidebar}
        showRightPanel={showRightPanel}
        showBottomPanel={!bottomCollapsed}
        splitEditor={splitEditor}
        minimap={settings.minimap}
        theme={settings.theme}
        actions={menuActions}
      />

      <TopToolbar
        project={activeProject}
        activeView={activeView}
        runMode={runMode}
        isRunning={isRunning}
        hasActiveTab={Boolean(activeTab)}
        hasUnsavedTabs={hasUnsavedTabs}
        splitEditor={splitEditor}
        showRightPanel={showRightPanel}
        onChangeRunMode={setRunMode}
        onNewFile={() => setIsNewFileModalOpen(true)}
        onOpenProjectModal={() => setIsProjectModalOpen(true)}
        onSave={() => void handleSaveActive()}
        onSaveAll={() => void handleSaveAll()}
        onRun={() => void runBoaCode(runMode, false)}
        onDebug={() => void runBoaCode(runMode, true)}
        onStop={handleStop}
        onCompile={() => void handleCompile()}
        onBuild={() => void handleBuild()}
        onToggleSplit={() => setSplitEditor((s) => !s)}
        onToggleRightPanel={() => setShowRightPanel((s) => !s)}
        onToggleIdle={() => setActiveView((v) => (v === 'idle' ? 'ide' : 'idle'))}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />

      {activeView === 'idle' ? (
        <BoaIdleView
          project={activeProject}
          sessionId={idleSessionId}
          fontSize={settings.terminalFontSize}
          onBackToIde={() => setActiveView('ide')}
        />
      ) : (
        <main className="flex-1 flex min-h-0 overflow-hidden">
          <LeftSidebar
            isOpen={showLeftSidebar}
            section={sidebarSection}
            project={activeProject}
            tree={fileTree}
            tabs={tabs}
            activeFilePath={activeTabPath}
            stdlibDocs={stdlibDocs}
            snapshots={snapshots}
            searchQuery={searchQuery}
            searchMatches={searchMatches}
            onSelectSection={handleSelectSidebarSection}
            onOpenFile={(p, line) => void handleOpenFile(p, line)}
            onCreateFile={(p) => void handleCreateFile(p)}
            onCreateFolder={(p) => void handleCreateFolder(p)}
            onRenameNode={(from, to) => void handleRenameNode(from, to)}
            onRequestDeleteNode={(p) => setDeleteTargetPath(p)}
            onSearchChange={(q) => void handleSearchChange(q)}
            onCreateSnapshot={handleCreateSnapshot}
            onSaveProjectManifest={handleSaveProjectManifest}
            onRunCheck={() => void handleCheck()}
            onRunInterpreter={() => void runBoaCode('interpreter', false)}
            onRunVm={() => void runBoaCode('vm', false)}
            onRunTests={() => void handleRunTests()}
            onCompile={() => void handleCompile()}
            onDisassemble={() => void handleDisassemble()}
            onBuild={() => void handleBuild()}
          />

          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <EditorWorkspace
              project={activeProject}
              tabs={tabs}
              activeTabPath={activeTabPath}
              secondaryTabPath={secondaryTabPath}
              splitEditor={splitEditor}
              focusedPane={focusedPane}
              theme={effectiveTheme}
              settings={settings}
              diagnostics={diagnostics}
              revealLine={revealLine}
              cursorPos={cursorPos}
              primaryEditorRef={primaryEditorRef}
              secondaryEditorRef={secondaryEditorRef}
              onSelectTab={setActiveTabPath}
              onSelectSecondaryTab={setSecondaryTabPath}
              onFocusPane={setFocusedPane}
              onCloseTab={handleCloseTab}
              onChangeContent={(path, next) =>
                setTabs((prev) => prev.map((t) => (t.path === path ? { ...t, content: next } : t)))
              }
              onCursorChange={(line, column) => setCursorPos({ line, column })}
              onSaveActive={() => void handleSaveActive()}
              onOpenDefaultMain={() => void handleOpenFile(activeProject?.entry || 'src/main.boa')}
              onNewFile={() => setIsNewFileModalOpen(true)}
              onOpenIdle={() => setActiveView('idle')}
            />

            <BottomPanel
              activeTab={bottomTab}
              isCollapsed={bottomCollapsed}
              terminalFontSize={settings.terminalFontSize}
              executionResult={executionResult}
              testSuiteResult={testSuiteResult}
              diagnostics={diagnostics}
              compileSummary={compileSummary}
              buildSummary={buildSummary}
              disassemblyText={disassemblyText}
              terminalLog={terminalLog}
              onSelectTab={setBottomTab}
              onToggleCollapse={() => setBottomCollapsed((c) => !c)}
              onClearOutput={() => {
                if (bottomTab === 'terminal') setTerminalLog([]);
                else if (bottomTab === 'output') setExecutionResult(null);
                else if (bottomTab === 'build') {
                  setCompileSummary(null);
                  setBuildSummary(null);
                  setDisassemblyText(null);
                }
              }}
              onRunTerminalCommand={(cmd) => void handleTerminalCommand(cmd)}
              onRunTests={() => void handleRunTests()}
              onJumpToDiagnostic={(file, line) => void handleOpenFile(file, line)}
            />
          </div>

          <RightPanel
            isOpen={showRightPanel}
            activeTab={rightTab}
            activeFile={activeTab}
            stdlibDocs={stdlibDocs}
            envStatus={envStatus}
            diagnosticCount={diagnostics.length}
            onSelectTab={setRightTab}
            onJumpToLine={(file, line) => void handleOpenFile(file, line)}
            onInsertSnippet={handleInsertSnippet}
            onOpenCourseModal={() => setIsCourseModalOpen(true)}
          />
        </main>
      )}

      <ProjectModal
        isOpen={isProjectModalOpen}
        projects={projects}
        recentIds={recentIds}
        activeProjectId={activeProject?.id ?? null}
        onClose={() => setIsProjectModalOpen(false)}
        onSelectProject={(id) => void loadProjectWorkspace(id, true)}
        onCreateProject={handleCreateProject}
        onImportProject={handleImportProject}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        settings={settings}
        onUpdate={handleUpdateSettings}
        onClose={() => setIsSettingsModalOpen(false)}
      />

      <NewFileModal
        isOpen={isNewFileModalOpen}
        onClose={() => setIsNewFileModalOpen(false)}
        onCreate={(relPath) => void handleCreateFile(relPath)}
      />

      <ConfirmDeleteModal
        targetPath={deleteTargetPath}
        onCancel={() => setDeleteTargetPath(null)}
        onConfirm={(p) => void handleConfirmDelete(p)}
      />

      <AboutModal
        isOpen={isAboutModalOpen}
        envStatus={envStatus}
        onClose={() => setIsAboutModalOpen(false)}
      />

      <CourseModal
        isOpen={isCourseModalOpen}
        onClose={() => setIsCourseModalOpen(false)}
      />

      {showSplash && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="BOA Studio Splash"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2F2F7]/95 dark:bg-[#141418]/95 backdrop-blur-md p-6"
        >
          <div className="max-w-sm w-full text-center space-y-4 rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] p-8 shadow-2xl">
            <img
              src="/assets/boa-emblem.png"
              alt="BOA Studio emblem"
              className="w-24 h-24 mx-auto object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
                BOA Studio
              </h1>
              <p className="text-xs text-[#007AFF] font-medium mt-1">
                Create. Compile. Execute. Build with Boa.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSplash(false)}
              className="w-full py-2 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
            >
              Open Workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
