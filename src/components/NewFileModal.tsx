import { useState } from 'react';
import { FilePlus2, X } from 'lucide-react';

interface NewFileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (relPath: string) => void;
}

export function NewFileModal({ isOpen, onClose, onCreate }: NewFileModalProps) {
  const [filePath, setFilePath] = useState('src/untitled.boa');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = filePath.trim().replace(/^\/+/, '');
    if (!cleaned) {
      setError('File path cannot be empty.');
      return;
    }
    const finalPath = cleaned.includes('.') ? cleaned : `${cleaned}.boa`;
    setError(null);
    onCreate(finalPath);
    setFilePath('src/untitled.boa');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create new Boa file"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
          <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
            New Boa Source File
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close New File dialog"
            className="p-1 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="new-boa-file-path"
              className="block text-xs font-medium text-[#1C1C1E] dark:text-[#F2F2F7] mb-1.5"
            >
              Project-Relative Path
            </label>
            <input
              id="new-boa-file-path"
              type="text"
              value={filePath}
              onChange={(e) => setFilePath(e.target.value)}
              autoFocus
              className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-[#D1D1D6] dark:border-[#34343D] bg-white dark:bg-[#141418] text-[#1C1C1E] dark:text-[#F2F2F7] focus:border-[#007AFF] outline-none"
            />
            {error && <p className="text-xs text-[#DC2626] mt-1">{error}</p>}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>Create File</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
