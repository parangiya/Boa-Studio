import { useState } from 'react';
import { FolderGit2, Plus, Upload, X } from 'lucide-react';
import type { ProjectSummary } from '../types/ide';

interface ProjectModalProps {
  isOpen: boolean;
  projects: ProjectSummary[];
  recentIds: string[];
  activeProjectId: string | null;
  onClose: () => void;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string, template: string, description: string) => Promise<void>;
  onImportProject: (name: string, files: Record<string, string>) => Promise<void>;
}

export function ProjectModal({
  isOpen,
  projects,
  recentIds,
  activeProjectId,
  onClose,
  onSelectProject,
  onCreateProject,
  onImportProject,
}: ProjectModalProps) {
  const [tab, setTab] = useState<'open' | 'create' | 'import'>('open');
  const [name, setName] = useState('');
  const [template, setTemplate] = useState('basic');
  const [description, setDescription] = useState('');
  const [importName, setImportName] = useState('');
  const [importFiles, setImportFiles] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onCreateProject(name.trim(), template, description.trim());
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const mapped: Record<string, string> = {};
    for (const file of Array.from(fileList)) {
      if (file.name.endsWith('.boc') || file.size > 512_000) continue;
      const rel =
        (file as File & { webkitRelativePath?: string }).webkitRelativePath?.split('/').slice(1).join('/') ||
        (file.name.endsWith('.boa') ? `src/${file.name}` : file.name);
      mapped[rel] = await file.text();
    }
    setImportFiles(mapped);
    if (!importName.trim()) {
      const firstRel = (fileList[0] as File & { webkitRelativePath?: string }).webkitRelativePath;
      const guess = firstRel ? firstRel.split('/')[0] : 'imported-boa-project';
      setImportName(guess);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importName.trim()) {
      setError('Project name is required.');
      return;
    }
    if (Object.keys(importFiles).length === 0) {
      setError('Select at least one .boa or boa.toml file to import.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onImportProject(importName.trim(), importFiles);
      setImportName('');
      setImportFiles({});
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Project Manager"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
          <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
            Boa Projects
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Project Manager"
            className="p-1 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex gap-1 px-5 pt-3 border-b border-[#E5E5EA] dark:border-[#2C2C34]">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab('open');
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'open'
                ? 'border-[#007AFF] text-[#007AFF]'
                : 'border-transparent text-[#636366] dark:text-[#98989F]'
            }`}
          >
            Open &amp; Recent
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab('create');
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'create'
                ? 'border-[#007AFF] text-[#007AFF]'
                : 'border-transparent text-[#636366] dark:text-[#98989F]'
            }`}
          >
            New from Template
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setTab('import');
            }}
            className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'import'
                ? 'border-[#007AFF] text-[#007AFF]'
                : 'border-transparent text-[#636366] dark:text-[#98989F]'
            }`}
          >
            Import Local Files
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto">
          {tab === 'open' && (
            <div className="space-y-2">
              {projects.length === 0 ? (
                <p className="text-xs text-[#636366] dark:text-[#98989F]">
                  No Boa projects found in workspace. Create one to begin.
                </p>
              ) : (
                projects.map((p) => {
                  const isCurrent = p.id === activeProjectId;
                  const isRecent = recentIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectProject(p.id);
                        onClose();
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                        isCurrent
                          ? 'border-[#007AFF] bg-[#007AFF]/6 dark:bg-[#0A84FF]/12'
                          : 'border-[#D1D1D6] dark:border-[#34343D] hover:border-[#007AFF]'
                      }`}
                    >
                      <div className="min-w-0 flex items-start gap-3">
                        <FolderGit2 className="w-4 h-4 text-[#007AFF] mt-0.5 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#1C1C1E] dark:text-[#F2F2F7] truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-[#636366] dark:text-[#98989F] truncate mt-0.5">
                            {p.description} · v{p.version} · {p.entry}
                          </div>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-[#007AFF] shrink-0">
                        {isCurrent ? 'Active' : isRecent ? 'Recent' : 'Open'}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {tab === 'create' && (
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label
                  htmlFor="new-project-name"
                  className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1"
                >
                  Project Name
                </label>
                <input
                  id="new-project-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="my-boa-app"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-project-template"
                  className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1"
                >
                  Project Template
                </label>
                <select
                  id="new-project-template"
                  value={template}
                  onChange={(e) => setTemplate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                >
                  <option value="basic">Basic Boa Application (boa.toml + src/main.boa)</option>
                  <option value="algorithms">Algorithms &amp; Functional Collections</option>
                  <option value="stdlib-demo">Standard Library &amp; Sandboxed Files Demo</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="new-project-desc"
                  className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1"
                >
                  Description (optional)
                </label>
                <input
                  id="new-project-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short description stored in boa.toml"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                />
              </div>

              {error && <p className="text-xs text-[#FF3B30]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Creating...' : 'Create Project'}</span>
                </button>
              </div>
            </form>
          )}

          {tab === 'import' && (
            <form onSubmit={handleImportSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="import-project-name"
                  className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1"
                >
                  Imported Project Name
                </label>
                <input
                  id="import-project-name"
                  type="text"
                  value={importName}
                  onChange={(e) => setImportName(e.target.value)}
                  placeholder="my-imported-boa-app"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="import-files-input"
                  className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1"
                >
                  Select `.boa` / `boa.toml` Files
                </label>
                <input
                  id="import-files-input"
                  type="file"
                  multiple
                  accept=".boa,.toml,.txt,.md,.json"
                  onChange={(e) => void handleFilePick(e)}
                  className="w-full text-xs text-[#636366] dark:text-[#98989F] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[#D1D1D6] dark:file:border-[#34343D] file:text-xs file:font-medium file:bg-white dark:file:bg-[#26262C] file:text-[#1C1C1E] dark:file:text-[#F2F2F7]"
                />
                {Object.keys(importFiles).length > 0 && (
                  <p className="text-[11px] text-[#30D158] mt-1.5 font-mono">
                    Ready to import {Object.keys(importFiles).length} file(s):{' '}
                    {Object.keys(importFiles).slice(0, 4).join(', ')}
                  </p>
                )}
              </div>

              {error && <p className="text-xs text-[#FF3B30]">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] disabled:opacity-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Importing...' : 'Import Project'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
