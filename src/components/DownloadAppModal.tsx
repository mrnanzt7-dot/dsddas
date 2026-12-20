import React from 'react';
import {
  CheckCircle2,
  Download,
  MonitorDown,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadAppModalProps {
  onClose: () => void;
}

const WINDOWS_EXE_URL =
  'https://github.com/mrnanzt7-dot/YANAL2/releases/download/v1.0.0/Majlis.Setup.1.0.0.exe';
const ANDROID_APK_URL =
  'https://github.com/mrnanzt7-dot/YANAL2/releases/download/v1.0.0/Majlis.apk';

export const DownloadAppModal: React.FC<DownloadAppModalProps> = ({ onClose }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleInstantInstall = async () => {
    await install();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تحميل تطبيق مجلس"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#1a1a1e] p-6 text-right shadow-2xl"
      >
        {/* Header with App Icon */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="أيقونة تطبيق مجلس"
              className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-lg shadow-[#5865f2]/20 ring-1 ring-white/[0.12]"
            />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f1f5f9]">تحميل تطبيق مجلس</h2>
              <p className="text-xs text-[#8b95ad]">متوفر للكمبيوتر (Windows) والهاتف</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[#64748b] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Windows EXE Card */}
        <div className="mt-5 rounded-2xl border border-[#5865f2]/30 bg-[#121214] p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5865f2]/15 text-[#a5b4fc]">
              <MonitorDown className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">تطبيق ويندوز (EXE)</div>
              <div dir="ltr" className="text-right text-[11px] text-[#8b95ad]">
                Majlis.Setup.1.0.0.exe · v1.0.0
              </div>
            </div>
          </div>

          <a
            href={WINDOWS_EXE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4752c4]"
          >
            <Download className="h-4 w-4" />
            <span>تحميل للويندوز (.exe)</span>
          </a>
        </div>

        {/* Android APK Card */}
        <div className="mt-3 rounded-2xl border border-[#23a55a]/30 bg-[#121214] p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#23a55a]/15 text-[#6ee7b7]">
              <Smartphone className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">تطبيق أندرويد (APK)</div>
              <div dir="ltr" className="text-right text-[11px] text-[#8b95ad]">
                Majlis.apk · v1.0.0
              </div>
            </div>
          </div>

          <a
            href={ANDROID_APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#23a55a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0ea271]"
          >
            <Download className="h-4 w-4" />
            <span>تحميل للأندرويد (.apk)</span>
          </a>
        </div>

        {/* Instant Install (Desktop PWA / Android) */}
        <div className="mt-3 rounded-2xl border border-white/[0.08] bg-[#121214] p-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[#cbd5e1]">
              <Download className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white">التثبيت المباشر من المتصفح</div>
              <div className="text-[11px] text-[#8b95ad]">تحديث تلقائي بدون الحاجة لإعادة التحميل</div>
            </div>
          </div>

          {isInstalled ? (
            <div className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#23a55a]/15 px-4 py-2 text-xs font-semibold text-[#6ee7b7]">
              <CheckCircle2 className="h-4 w-4" />
              <span>التطبيق مثبّت حالياً</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleInstantInstall}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#23a55a] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0ea271]"
            >
              <Download className="h-4 w-4" />
              <span>تثبيت التطبيق الآن</span>
            </button>
          ) : (
            <p className="mt-3 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] leading-5 text-[#94a3b8]">
              {isIOS ? (
                <>
                  من Safari اضغط زر <strong>المشاركة</strong> ثم{' '}
                  <strong>إضافة إلى الشاشة الرئيسية</strong>.
                </>
              ) : (
                <>
                  من متصفح <strong>Chrome</strong> أو <strong>Edge</strong> اضغط القائمة{' '}
                  <strong>(⋮)</strong> ثم <strong>تثبيت التطبيق</strong>.
                </>
              )}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
