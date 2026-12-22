import React from 'react';
import { Keyboard, X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string[]; label: string; description: string }> = [
  {
    keys: ['Ctrl', 'K'],
    label: 'التنقل السريع',
    description: 'افتح البحث للانتقال بين المحادثات والقنوات والسيرفرات والأقسام',
  },
  {
    keys: ['Ctrl', 'Shift', 'M'],
    label: 'كتم / فتح الميكروفون',
    description: 'كتم أو تشغيل الميكروفون بسرعة أثناء المكالمات',
  },
  {
    keys: ['Ctrl', 'Shift', 'D'],
    label: 'كتم / فتح السماعة',
    description: 'كتم أو تشغيل صوت المكالمة بالكامل',
  },
  {
    keys: ['Ctrl', '/'],
    label: 'اختصارات لوحة المفاتيح',
    description: 'إظهار أو إخفاء هذه القائمة في أي وقت',
  },
  {
    keys: ['Shift', 'Enter'],
    label: 'سطر جديد في الرسالة',
    description: 'إضافة سطر جديد داخل مربع الكتابة دون إرسال الرسالة',
  },
  {
    keys: ['Esc'],
    label: 'إغلاق النافذة / إلغاء',
    description: 'إغلاق النوافذ المنبثقة أو إلغاء الرد وتعديل الرسالة',
  },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ onClose }) => {
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="اختصارات لوحة المفاتيح"
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1a1a1f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5865f2]/20 text-[#a5b4fc]">
              <Keyboard className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-sm font-bold text-white">اختصارات لوحة المفاتيح</h2>
              <p className="text-[11px] text-[#8b96ad]">استخدم مجلس بسرعة أكبر</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-white/[0.05] px-5 py-2">
          {SHORTCUTS.map((item) => (
            <div key={item.label} className="flex items-center justify-between gap-4 py-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#f1f5f9]">{item.label}</div>
                <div className="mt-0.5 text-[11px] leading-4 text-[#8b96ad]">{item.description}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1" dir="ltr">
                {item.keys.map((k, idx) => (
                  <React.Fragment key={k}>
                    {idx > 0 && <span className="text-[10px] text-[#64748b]">+</span>}
                    <kbd className="rounded-md border border-white/[0.12] bg-[#121216] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#e2e8f0] shadow-xs">
                      {k}
                    </kbd>
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-white/[0.06] bg-[#141418] px-5 py-3 text-left">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2a2a32] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#363640]"
          >
            حسناً
          </button>
        </div>
      </div>
    </div>
  );
};
