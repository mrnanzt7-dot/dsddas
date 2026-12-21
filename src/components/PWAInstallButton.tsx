import React, { useState } from 'react';
import { Download, MonitorDown } from 'lucide-react';
import { DownloadAppModal } from './DownloadAppModal';

interface PWAInstallButtonProps {
  variant?: 'icon' | 'button' | 'subtle' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'card',
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {variant === 'card' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`group flex w-full items-center gap-3 rounded-2xl border border-[#5865f2]/40 bg-gradient-to-l from-[#5865f2]/25 via-[#202024] to-[#1a1a1e] px-4 py-3 text-right shadow-lg shadow-[#5865f2]/10 transition-all hover:border-[#5865f2] hover:from-[#5865f2]/40 hover:to-[#202024] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2] ${className}`}
        >
          <img
            src="/pwa-192x192.png"
            alt=""
            className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-white/[0.15]"
          />
          <div className="min-w-0 flex-1">
            <div className="font-display text-sm font-bold text-white leading-tight">
              تحميل تطبيق مجلس
            </div>
            <div className="mt-0.5 truncate text-[11px] font-medium text-[#a5b4fc]" dir="ltr">
              MacOS · Windows · Linux · iOS · Android
            </div>
          </div>
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#5865f2] text-white transition-transform group-hover:scale-105">
            <Download className="h-4 w-4" />
          </span>
        </button>
      ) : variant === 'icon' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="تحميل تطبيق مجلس (كمبيوتر / أندرويد)"
          aria-label="تحميل تطبيق مجلس"
          className={`flex h-11 w-11 items-center justify-center rounded-xl bg-[#1a1a1e] text-[#a5b4fc] transition-colors duration-150 hover:bg-[#5865f2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2] ${className}`}
        >
          <Download className="h-[18px] w-[18px]" />
        </button>
      ) : variant === 'subtle' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#1a1a1e] px-4 py-2 text-xs font-medium text-[#cbd5e1] transition-colors hover:border-[#5865f2]/40 hover:bg-[#242429] hover:text-white ${className}`}
        >
          <MonitorDown className="h-3.5 w-3.5 text-[#818cf8]" />
          <span>تحميل تطبيق مجلس</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#5865f2]/25 transition-colors hover:bg-[#4752c4] ${className}`}
        >
          <Download className="h-4.5 w-4.5" />
          <span>تحميل تطبيق مجلس</span>
        </button>
      )}

      {open && <DownloadAppModal onClose={() => setOpen(false)} />}
    </>
  );
};
