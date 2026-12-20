import React from 'react';
import { Lock, Store } from 'lucide-react';
import { CUSTOM_EMOJIS } from '../lib/shopCatalog';
import { MajlisEmojiGlyph } from './MessageContent';

interface ShopEmojiPickerProps {
  ownedItems: string[];
  onPick: (token: string) => void;
  onClose: () => void;
  onOpenShop?: () => void;
}

export const ShopEmojiPicker: React.FC<ShopEmojiPickerProps> = ({
  ownedItems,
  onPick,
  onClose,
  onOpenShop,
}) => {
  return (
    <div className="absolute bottom-14 left-3 z-30 w-72 rounded-2xl border border-white/[0.1] bg-[#1f1f23] p-3 shadow-2xl">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white">إيموجيات مجلس الخاصة</span>
        {onOpenShop && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenShop();
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#5865f2]/20 px-2 py-1 text-[10px] font-semibold text-[#b2bcff] hover:bg-[#5865f2] hover:text-white"
          >
            <Store className="h-3 w-3" />
            <span>المتجر</span>
          </button>
        )}
      </div>
      <p className="mb-2.5 text-[10.5px] leading-4 text-[#949ba4]">
        يُسمح فقط بإيموجيات موقع مجلس الخاصة. الإيموجيات الخارجية من لوحة المفاتيح غير مسموح بها.
      </p>

      <div className="grid grid-cols-2 gap-1.5">
        {CUSTOM_EMOJIS.map((item) => {
          const owned = item.freeStarter || ownedItems.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              disabled={!owned}
              onClick={() => {
                if (owned && item.token) {
                  onPick(item.token);
                  onClose();
                }
              }}
              style={
                owned
                  ? { borderColor: `${item.color}40`, backgroundColor: `${item.color}18` }
                  : undefined
              }
              className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-right text-xs transition-colors ${
                owned
                  ? 'text-white hover:brightness-125'
                  : 'cursor-not-allowed border-white/[0.06] bg-[#121214]/70 text-[#6d7178]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                <MajlisEmojiGlyph id={item.id} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.shortLabel || item.name}</span>
              </span>
              {!owned && <Lock className="h-3 w-3 shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
