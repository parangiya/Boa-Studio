import { Download, ExternalLink, X } from 'lucide-react';

interface CourseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CourseModal({ isOpen, onClose }: CourseModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Boa Programming Course"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-5xl h-[86vh] flex flex-col rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/boa-emblem.png"
              alt="BOA Studio emblem"
              className="w-6 h-6 object-contain"
            />
            <div>
              <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
                The Official Boa Programming Course
              </h2>
              <p className="text-[11px] text-[#636366] dark:text-[#98989F]">
                10-Chapter Guide · Syntax, Standard Library, .boc Bytecode &amp; BOA IDLE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/docs/Boa_Programming_Course.pdf"
              download="Boa_Programming_Course.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6]"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </a>
            <a
              href="/docs/Boa_Programming_Course.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D1D1D6] dark:border-[#34343D] text-[#1C1C1E] dark:text-[#F2F2F7] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open PDF</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Boa Programming Course"
              className="p-1.5 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-[#F2F2F7] dark:bg-[#141418] overflow-hidden">
          <iframe
            title="Boa Programming Course"
            src="/docs/boa-course.html"
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
