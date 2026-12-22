import React, { useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showReconnected, setShowReconnected] = useState(false);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    let timer: number | null = null;
    const handleOnline = () => {
      setIsOnline(true);
      if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        setShowReconnected(true);
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => setShowReconnected(false), 3000);
      }
    };
    const handleOffline = () => {
      wasOfflineRef.current = true;
      setIsOnline(false);
      setShowReconnected(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!isOnline) {
    return (
      <div
        role="status"
        dir="rtl"
        className="fixed top-3 left-1/2 z-[75] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-400/30 bg-[#1a150b]/95 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-sm"
      >
        <WifiOff className="h-3.5 w-3.5 text-amber-400" />
        <span>لا يوجد اتصال بالإنترنت — الوضع غير المتصل</span>
      </div>
    );
  }

  if (showReconnected) {
    return (
      <div
        role="status"
        dir="rtl"
        className="animate-message-in fixed top-3 left-1/2 z-[75] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#23a55a]/40 bg-[#102117]/95 px-4 py-1.5 text-xs font-medium text-[#6ee7b7] shadow-lg backdrop-blur-sm"
      >
        <Wifi className="h-3.5 w-3.5 text-[#23a55a]" />
        <span>عاد الاتصال بالإنترنت</span>
      </div>
    );
  }

  return null;
};
