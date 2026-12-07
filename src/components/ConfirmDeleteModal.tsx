interface ConfirmDeleteModalProps {
  targetPath: string | null;
  onCancel: () => void;
  onConfirm: (path: string) => void;
}

export function ConfirmDeleteModal({ targetPath, onCancel, onConfirm }: ConfirmDeleteModalProps) {
  if (!targetPath) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Confirm file deletion"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
            Delete "{targetPath}"?
          </h2>
          <p className="text-xs text-[#636366] dark:text-[#98989F] mt-1">
            This permanently removes the selected file or directory from your project workspace.
          </p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(targetPath)}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
