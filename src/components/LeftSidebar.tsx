import { useEffect, useState } from 'react';
import {
  Binary,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Cpu,
  FileCode2,
  FilePlus2,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  FolderPlus,
  GitBranch,
  Hammer,
  History,
  Package,
  Pencil,
  Play,
  Save,
  Search,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  FileTreeNode,
  OpenTab,
  ProjectSummary,
  SidebarSection,
  StdlibModuleDoc,
  WorkspaceSnapshot,
} from '../types/ide';

interface LeftSidebarProps {
  isOpen: boolean;
  section: SidebarSection;
  project: ProjectSummary | null;
  tree: FileTreeNode[];
  tabs: OpenTab[];
  activeFilePath: string | null;
  stdlibDocs: StdlibModuleDoc[];
  snapshots: WorkspaceSnapshot[];
  searchQuery: string;
  searchMatches: Array<{ file: string; line: number; text: string }>;
  onSelectSection: (section: SidebarSection) => void;
  onOpenFile: (path: string, jumpToLine?: number) => void;
  onCreateFile: (relPath: string) => void;
  onCreateFolder: (relPath: string) => void;
  onRenameNode: (from: string, to: string) => void;
  onRequestDeleteNode: (path: string) => void;
  onSearchChange: (q: string) => void;
  onCreateSnapshot: (message: string) => Promise<void>;
  onSaveProjectManifest: (next: {
    name: string;
    version: string;
    entry: string;
    description: string;
  }) => Promise<void>;
  onRunCheck: () => void;
  onRunInterpreter: () => void;
  onRunVm: () => void;
  onRunTests: () => void;
  onCompile: () => void;
  onDisassemble: () => void;
  onBuild: () => void;
}

export function LeftSidebar({
  isOpen,
  section,
  project,
  tree,
  tabs,
  activeFilePath,
  stdlibDocs,
  snapshots,
  searchQuery,
  searchMatches,
  onSelectSection,
  onOpenFile,
  onCreateFile,
  onCreateFolder,
  onRenameNode,
  onRequestDeleteNode,
  onSearchChange,
  onCreateSnapshot,
  onSaveProjectManifest,
  onRunCheck,
  onRunInterpreter,
  onRunVm,
  onRunTests,
  onCompile,
  onDisassemble,
  onBuild,
}: LeftSidebarProps) {
  const [drawerWidth, setDrawerWidth] = useState(264);
  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({
    src: true,
    examples: true,
    tests: true,
    build: true,
  });
  const [creatingMode, setCreatingMode] = useState<'file' | 'folder' | null>(null);
  const [newPathInput, setNewPathInput] = useState('');
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Source control state
  const [commitMsg, setCommitMsg] = useState('');
  const [snapshotting, setSnapshotting] = useState(false);

  // Project manifest settings form state
  const [manifestName, setManifestName] = useState(project?.name ?? '');
  const [manifestVersion, setManifestVersion] = useState(project?.version ?? '0.1.0');
  const [manifestEntry, setManifestEntry] = useState(project?.entry ?? 'src/main.boa');
  const [manifestDesc, setManifestDesc] = useState(project?.description ?? '');
  const [savingManifest, setSavingManifest] = useState(false);
  const [manifestSavedNotice, setManifestSavedNotice] = useState(false);

  useEffect(() => {
    setManifestName(project?.name ?? '');
    setManifestVersion(project?.version ?? '0.1.0');
    setManifestEntry(project?.entry ?? 'src/main.boa');
    setManifestDesc(project?.description ?? '');
  }, [project]);

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = drawerWidth;
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(210, Math.min(420, startW + (ev.clientX - startX)));
      setDrawerWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const toggleDir = (dirPath: string) => {
    setExpandedDirs((prev) => ({ ...prev, [dirPath]: !prev[dirPath] }));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPathInput.trim();
    if (!trimmed) return;
    if (creatingMode === 'file') {
      const normalized = trimmed.includes('.') ? trimmed : `${trimmed}.boa`;
      onCreateFile(normalized);
    } else if (creatingMode === 'folder') {
      onCreateFolder(trimmed);
    }
    setCreatingMode(null);
    setNewPathInput('');
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renamingPath && renameValue.trim() && renameValue.trim() !== renamingPath) {
      onRenameNode(renamingPath, renameValue.trim());
    }
    setRenamingPath(null);
    setRenameValue('');
  };

  const modifiedTabs = tabs.filter((t) => !t.isBinary && t.content !== t.savedContent);

  const handleCommitSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMsg.trim() || snapshotting) return;
    setSnapshotting(true);
    try {
      await onCreateSnapshot(commitMsg.trim());
      setCommitMsg('');
    } finally {
      setSnapshotting(false);
    }
  };

  const handleManifestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manifestName.trim()) return;
    setSavingManifest(true);
    try {
      await onSaveProjectManifest({
        name: manifestName.trim(),
        version: manifestVersion.trim() || '0.1.0',
        entry: manifestEntry.trim() || 'src/main.boa',
        description: manifestDesc.trim(),
      });
      setManifestSavedNotice(true);
      setTimeout(() => setManifestSavedNotice(false), 2000);
    } finally {
      setSavingManifest(false);
    }
  };

  const renderTreeNodes = (nodes: FileTreeNode[], depth = 0) => {
    return nodes.map((node) => {
      if (node.type === 'dir') {
        const isOpen = Boolean(expandedDirs[node.path]);
        return (
          <div key={node.path}>
            <div className="group flex items-center justify-between pr-2 rounded-md hover:bg-[#ECECF1] dark:hover:bg-[#2A2A32]">
              <button
                type="button"
                onClick={() => toggleDir(node.path)}
                style={{ paddingLeft: `${8 + depth * 12}px` }}
                className="flex-1 flex items-center gap-1.5 py-1.5 text-left text-xs font-medium text-[#1C1C1E] dark:text-[#E5E5EA] truncate cursor-pointer"
              >
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-[#636366] shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[#636366] shrink-0" />
                )}
                {isOpen ? (
                  <FolderOpen className="w-3.5 h-3.5 text-[#007AFF] shrink-0" />
                ) : (
                  <Folder className="w-3.5 h-3.5 text-[#007AFF] shrink-0" />
                )}
                <span className="truncate">{node.name}</span>
              </button>
              <button
                type="button"
                onClick={() => onRequestDeleteNode(node.path)}
                aria-label={`Delete folder ${node.name}`}
                className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#636366] hover:text-[#FF3B30] transition-opacity cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            {isOpen && node.children && <div>{renderTreeNodes(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const isActive = activeFilePath === node.path;
      const isBoc = node.name.endsWith('.boc');
      const isBoa = node.name.endsWith('.boa');

      if (renamingPath === node.path) {
        return (
          <form
            key={node.path}
            onSubmit={handleRenameSubmit}
            style={{ paddingLeft: `${18 + depth * 12}px` }}
            className="pr-2 py-1"
          >
            <input
              type="text"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => setRenamingPath(null)}
              autoFocus
              aria-label={`Rename ${node.name}`}
              className="w-full px-2 py-0.5 text-xs rounded border border-[#007AFF] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] outline-none"
            />
          </form>
        );
      }

      return (
        <div
          key={node.path}
          className={`group flex items-center justify-between pr-1.5 rounded-md transition-colors ${
            isActive
              ? 'bg-[#007AFF]/12 text-[#007AFF] dark:bg-[#0A84FF]/20 dark:text-[#60A5FA]'
              : 'text-[#1C1C1E] dark:text-[#D4D4D8] hover:bg-[#ECECF1] dark:hover:bg-[#2A2A32]'
          }`}
        >
          <button
            type="button"
            onClick={() => onOpenFile(node.path)}
            style={{ paddingLeft: `${22 + depth * 12}px` }}
            className="flex-1 flex items-center gap-1.5 py-1.5 text-left text-xs truncate cursor-pointer"
          >
            {isBoa ? (
              <FileCode2 className="w-3.5 h-3.5 text-[#007AFF] shrink-0" />
            ) : isBoc ? (
              <Binary className="w-3.5 h-3.5 text-[#AF52DE] shrink-0" />
            ) : (
              <FileText className="w-3.5 h-3.5 text-[#636366] shrink-0" />
            )}
            <span className="truncate">{node.name}</span>
          </button>
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
            <button
              type="button"
              onClick={() => {
                setRenamingPath(node.path);
                setRenameValue(node.path);
              }}
              aria-label={`Rename ${node.name}`}
              className="p-1 rounded text-[#636366] hover:text-[#1C1C1E] dark:hover:text-white cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onRequestDeleteNode(node.path)}
              aria-label={`Delete ${node.name}`}
              className="p-1 rounded text-[#636366] hover:text-[#FF3B30] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      );
    });
  };

  const navItems: Array<{ id: SidebarSection; label: string; icon: typeof Folder }> = [
    { id: 'explorer', label: 'Explorer', icon: Folder },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'sourceControl', label: 'Source Control', icon: GitBranch },
    { id: 'extensions', label: 'Boa Packages', icon: Package },
    { id: 'projectSettings', label: 'Project Settings', icon: Sliders },
  ];

  return (
    <aside className="flex h-full shrink-0 border-r border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F8F8FA] dark:bg-[#1C1C21]">
      {/* Activity Rail */}
      <nav
        aria-label="Sidebar Views"
        className="w-12 flex flex-col items-center py-2.5 gap-2 border-r border-[#D1D1D6] dark:border-[#2C2C34] bg-[#F2F2F7] dark:bg-[#16161A]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isOpen && section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-label={item.label}
              title={item.label}
              className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#007AFF] text-white'
                  : 'text-[#636366] dark:text-[#98989F] hover:bg-[#E8E8ED] dark:hover:bg-[#2C2C34] hover:text-[#1C1C1E] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.id === 'sourceControl' && modifiedTabs.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-[#FF9500] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                  {modifiedTabs.length}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Sidebar Drawer */}
      {isOpen && (
        <>
          <div style={{ width: `${drawerWidth}px` }} className="flex flex-col h-full overflow-hidden">
            {section === 'explorer' && (
              <>
                <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
                  <div className="flex items-center gap-2 min-w-0">
                    <img
                      src="/assets/boa-emblem.png"
                      alt="BOA Studio sidebar emblem"
                      className="w-5 h-5 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] truncate">
                        {project?.name ?? 'Explorer'}
                      </h2>
                      <p className="text-[11px] text-[#636366] dark:text-[#98989F] truncate">
                        v{project?.version ?? '0.1.0'} · {project?.entry ?? 'src/main.boa'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingMode('file');
                        setNewPathInput('src/');
                      }}
                      aria-label="New file in project"
                      title="New .boa file"
                      className="p-1.5 rounded-md text-[#636366] dark:text-[#A1A1AA] hover:bg-[#E8E8ED] dark:hover:bg-[#2C2C34] cursor-pointer"
                    >
                      <FilePlus2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingMode('folder');
                        setNewPathInput('');
                      }}
                      aria-label="New folder in project"
                      title="New folder"
                      className="p-1.5 rounded-md text-[#636366] dark:text-[#A1A1AA] hover:bg-[#E8E8ED] dark:hover:bg-[#2C2C34] cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {creatingMode && (
                  <form
                    onSubmit={handleCreateSubmit}
                    className="p-2 border-b border-[#D1D1D6] dark:border-[#2C2C34] bg-white dark:bg-[#141418]"
                  >
                    <label className="block text-[11px] font-medium text-[#636366] dark:text-[#A1A1AA] mb-1">
                      {creatingMode === 'file' ? 'New file path (e.g. src/utils.boa)' : 'New folder path'}
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={newPathInput}
                        onChange={(e) => setNewPathInput(e.target.value)}
                        placeholder={creatingMode === 'file' ? 'src/helper.boa' : 'lib'}
                        autoFocus
                        className="flex-1 min-w-0 px-2 py-1 text-xs rounded border border-[#007AFF] bg-white dark:bg-[#1C1C21] text-[#1C1C1E] dark:text-[#F2F2F7] outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 text-xs font-medium rounded bg-[#007AFF] text-white cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </form>
                )}

                <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
                  {tree.length === 0 ? (
                    <p className="px-2 py-4 text-xs text-[#636366] dark:text-[#98989F]">
                      Empty project workspace.
                    </p>
                  ) : (
                    renderTreeNodes(tree)
                  )}
                </div>
              </>
            )}

            {section === 'search' && (
              <div className="flex flex-col h-full">
                <div className="p-3 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
                  <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] mb-2">
                    Search Project
                  </h2>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search .boa and config files..."
                    aria-label="Search across project files"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                  />
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {!searchQuery.trim() ? (
                    <p className="text-xs text-[#636366] dark:text-[#98989F] px-1 py-2">
                      Type a symbol, function, or string to search across project files.
                    </p>
                  ) : searchMatches.length === 0 ? (
                    <p className="text-xs text-[#636366] dark:text-[#98989F] px-1 py-2">
                      No matches found for "{searchQuery}".
                    </p>
                  ) : (
                    searchMatches.map((m, idx) => (
                      <button
                        key={`${m.file}:${m.line}:${idx}`}
                        type="button"
                        onClick={() => onOpenFile(m.file, m.line)}
                        className="w-full text-left p-2 rounded-lg hover:bg-[#ECECF1] dark:hover:bg-[#2A2A32] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between text-[11px] font-medium text-[#007AFF]">
                          <span className="truncate">{m.file}</span>
                          <span className="tabular-nums text-[#636366] dark:text-[#98989F]">L{m.line}</span>
                        </div>
                        <p className="text-xs font-mono text-[#1C1C1E] dark:text-[#E5E5EA] truncate mt-0.5">
                          {m.text}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}

            {section === 'sourceControl' && (
              <div className="flex flex-col h-full overflow-y-auto p-3 space-y-4">
                <div>
                  <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] mb-1">
                    Source Control &amp; Snapshots
                  </h2>
                  <p className="text-[11px] text-[#636366] dark:text-[#98989F] mb-2">
                    Track unsaved changes and capture immutable workspace snapshots.
                  </p>
                  <form onSubmit={handleCommitSnapshot} className="space-y-2">
                    <input
                      type="text"
                      value={commitMsg}
                      onChange={(e) => setCommitMsg(e.target.value)}
                      placeholder="Snapshot message (e.g. Working parser)"
                      aria-label="Workspace snapshot message"
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={snapshotting || !commitMsg.trim()}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] disabled:opacity-45 cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      <span>{snapshotting ? 'Saving Snapshot...' : 'Commit Workspace Snapshot'}</span>
                    </button>
                  </form>
                </div>

                <div className="pt-2 border-t border-[#D1D1D6] dark:border-[#2C2C34]">
                  <h3 className="text-[11px] font-semibold text-[#636366] dark:text-[#98989F] mb-1.5">
                    Modified Unsaved Files ({modifiedTabs.length})
                  </h3>
                  {modifiedTabs.length === 0 ? (
                    <p className="text-[11px] text-[#636366] dark:text-[#98989F]">
                      All open files are saved to disk.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {modifiedTabs.map((t) => (
                        <button
                          key={t.path}
                          type="button"
                          onClick={() => onOpenFile(t.path)}
                          className="w-full flex items-center justify-between px-2 py-1.5 rounded-md bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-xs cursor-pointer"
                        >
                          <span className="truncate font-mono text-[#1C1C1E] dark:text-[#F2F2F7]">
                            {t.path}
                          </span>
                          <span className="text-[10px] font-semibold text-[#FF9500]">M</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[#D1D1D6] dark:border-[#2C2C34]">
                  <div className="flex items-center gap-1.5 mb-2">
                    <History className="w-3.5 h-3.5 text-[#007AFF]" />
                    <h3 className="text-[11px] font-semibold text-[#636366] dark:text-[#98989F]">
                      Snapshot History ({snapshots.length})
                    </h3>
                  </div>
                  {snapshots.length === 0 ? (
                    <p className="text-[11px] text-[#636366] dark:text-[#98989F]">
                      No workspace snapshots recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {snapshots.map((snap) => (
                        <div
                          key={snap.id}
                          className="p-2 rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-xs"
                        >
                          <div className="font-medium text-[#1C1C1E] dark:text-[#F2F2F7] truncate">
                            {snap.message}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-[#636366] dark:text-[#98989F] mt-1 tabular-nums">
                            <span className="font-mono">#{snap.id} · {snap.fileCount} files</span>
                            <span>{new Date(snap.createdAt).toLocaleTimeString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {section === 'extensions' && (
              <div className="flex flex-col h-full overflow-y-auto p-3 space-y-3">
                <div>
                  <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                    Boa Packages &amp; Capabilities
                  </h2>
                  <p className="text-[11px] text-[#636366] dark:text-[#98989F] mt-1 leading-relaxed">
                    Boa v0.1 bundles 11 built-in sandboxed Standard Library modules directly in the
                    runtime. Third-party registry packages are planned for Boa v0.2.
                  </p>
                </div>

                <div className="space-y-1.5">
                  {stdlibDocs.map((mod) => (
                    <div
                      key={mod.name}
                      className="p-2.5 rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-semibold text-[#007AFF]">
                          {mod.name}
                        </span>
                        <span className="text-[10px] font-mono text-[#30D158]">
                          Built-in v0.1
                        </span>
                      </div>
                      <p className="text-[11px] text-[#636366] dark:text-[#98989F] mt-0.5">
                        {mod.summary}
                      </p>
                      <div className="text-[10px] font-mono text-[#AF52DE] mt-1">
                        {mod.capabilityRequired} · {mod.functions.length} fns
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {section === 'projectSettings' && (
              <div className="flex flex-col h-full overflow-y-auto p-3 space-y-4">
                <form onSubmit={handleManifestSubmit} className="space-y-2.5">
                  <h2 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7]">
                    Manifest (`boa.toml`)
                  </h2>
                  <div>
                    <label htmlFor="toml-name" className="block text-[11px] text-[#636366] dark:text-[#98989F] mb-1">
                      Package Name
                    </label>
                    <input
                      id="toml-name"
                      type="text"
                      value={manifestName}
                      onChange={(e) => setManifestName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="toml-ver" className="block text-[11px] text-[#636366] dark:text-[#98989F] mb-1">
                        Version
                      </label>
                      <input
                        id="toml-ver"
                        type="text"
                        value={manifestVersion}
                        onChange={(e) => setManifestVersion(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
                      />
                    </div>
                    <div>
                      <label htmlFor="toml-entry" className="block text-[11px] text-[#636366] dark:text-[#98989F] mb-1">
                        Entrypoint
                      </label>
                      <input
                        id="toml-entry"
                        type="text"
                        value={manifestEntry}
                        onChange={(e) => setManifestEntry(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="toml-desc" className="block text-[11px] text-[#636366] dark:text-[#98989F] mb-1">
                      Description
                    </label>
                    <input
                      id="toml-desc"
                      type="text"
                      value={manifestDesc}
                      onChange={(e) => setManifestDesc(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingManifest}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{manifestSavedNotice ? 'Saved boa.toml' : savingManifest ? 'Saving...' : 'Save boa.toml'}</span>
                  </button>
                </form>

                <div className="pt-3 border-t border-[#D1D1D6] dark:border-[#2C2C34] space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] mb-1">
                    Compiler &amp; Test Toolchain
                  </h3>
                  <button
                    type="button"
                    onClick={onRunCheck}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#30D158]" />
                    <span>Check Syntax &amp; Semantics</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRunInterpreter}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 text-[#007AFF]" />
                    <span>Run (Interpreter)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRunVm}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <Cpu className="w-3.5 h-3.5 text-[#32ADE6]" />
                    <span>Run in Boa VM</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRunTests}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-[#AF52DE]" />
                    <span>Run Test Suite</span>
                  </button>
                  <button
                    type="button"
                    onClick={onCompile}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <Binary className="w-3.5 h-3.5 text-[#AF52DE]" />
                    <span>Compile to .boc</span>
                  </button>
                  <button
                    type="button"
                    onClick={onDisassemble}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <FileCode2 className="w-3.5 h-3.5 text-[#636366]" />
                    <span>Disassemble Bytecode</span>
                  </button>
                  <button
                    type="button"
                    onClick={onBuild}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#26262C] border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:border-[#007AFF] cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5 text-[#30D158]" />
                    <span>Build Project</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Horizontal resize handle */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize Left Sidebar"
            onMouseDown={startResize}
            className="w-1 cursor-col-resize hover:bg-[#007AFF]/50 transition-colors shrink-0"
          />
        </>
      )}
    </aside>
  );
}
