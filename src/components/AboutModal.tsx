import { X } from 'lucide-react';
import type { EnvironmentStatus } from '../types/ide';

interface AboutModalProps {
  isOpen: boolean;
  envStatus: EnvironmentStatus | null;
  onClose: () => void;
}

export function AboutModal({ isOpen, envStatus, onClose }: AboutModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="About BOA Studio"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1C1C21] border border-[#D1D1D6] dark:border-[#34343D] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#D1D1D6] dark:border-[#2C2C34]">
          <h2 className="text-sm font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
            About BOA Studio
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close About BOA Studio"
            className="p-1 rounded-md text-[#636366] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C34] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center space-y-4">
          <img
            src="/assets/boa-emblem.png"
            alt="BOA Studio emblem"
            className="w-20 h-20 mx-auto object-contain"
          />
          <div>
            <h3 className="text-lg font-bold text-[#1C1C1E] dark:text-[#F2F2F7]">
              BOA Studio
            </h3>
            <p className="text-xs text-[#007AFF] font-medium mt-0.5">
              Create. Compile. Execute. Build with Boa.
            </p>
            <p className="text-xs text-[#636366] dark:text-[#98989F] mt-1">
              Version {envStatus?.boaVersion ?? '0.1.0'} · Official Boa IDE &amp; BOA IDLE
            </p>
          </div>

          <div className="text-left text-xs rounded-xl bg-[#F2F2F7] dark:bg-[#141418] p-3.5 space-y-1.5 border border-[#E5E5EA] dark:border-[#2C2C34]">
            <div className="flex justify-between">
              <span className="text-[#636366] dark:text-[#98989F]">Toolchain</span>
              <span className="font-mono text-[#1C1C1E] dark:text-[#F2F2F7]">
                Lexer · Parser · Semantic · AST · VM
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#636366] dark:text-[#98989F]">File Extensions</span>
              <span className="font-mono text-[#1C1C1E] dark:text-[#F2F2F7]">.boa / .boc</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#636366] dark:text-[#98989F]">Desktop Target</span>
              <span className="font-mono text-[#1C1C1E] dark:text-[#F2F2F7]">
                Tauri 2 (Win / macOS / Linux)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 text-xs font-semibold rounded-lg bg-[#007AFF] text-white hover:bg-[#0066D6] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
