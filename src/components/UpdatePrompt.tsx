import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';

const CHECK_INTERVAL_MS = 5 * 60 * 1000;

export const UpdatePrompt: React.FC = () => {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const updateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    let registration: ServiceWorkerRegistration | undefined;

    const triggerCheck = () => {
      if (registration && typeof registration.update === 'function') {
        registration.update().catch(() => {});
      }
    };

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true);
      },
      onRegisteredSW(_swUrl, reg) {
        registration = reg;
      },
    });

    updateFnRef.current = updateSW;

    const interval = window.setInterval(triggerCheck, CHECK_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerCheck();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  if (!updateAvailable) return null;

  const handleUpdate = async () => {
    setUpdating(true);
    try {
      if (updateFnRef.current) {
        await updateFnRef.current(true);
      } else {
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  };

  return (
    <div
      dir="rtl"
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[80] flex max-w-sm items-center gap-3 rounded-2xl border border-[#5865f2]/40 bg-[#1a1a1e]/95 p-3.5 text-right shadow-2xl shadow-black/50 backdrop-blur-md"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5865f2]/20 text-[#a5b4fc]">
        <Sparkles className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold text-white">يوجد تحديث جديد لـ مجلس</div>
        <div className="mt-0.5 text-[11px] text-[#8b95ad]">
          اضغط للتحديث فوراً والحصول على أحدث الميزات.
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            disabled={updating}
            onClick={handleUpdate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${updating ? 'animate-spin' : ''}`} />
            <span>{updating ? 'جاري التحديث...' : 'تحديث الآن'}</span>
          </button>
          <button
            type="button"
            onClick={() => setUpdateAvailable(false)}
            className="rounded-lg px-2 py-1.5 text-[11px] text-[#8b95ad] hover:text-white"
          >
            لاحقاً
          </button>
        </div>
      </div>
      <button
        type="button"
        onClick={() => setUpdateAvailable(false)}
        aria-label="إغلاق التنبيه"
        className="self-start rounded-lg p-1 text-[#64748b] hover:bg-white/[0.06] hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
