import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Hash,
  MessageCircle,
  Search,
  Settings,
  Sparkles,
  Store,
  Trophy,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { ChannelDoc, DmThreadDoc, JoinedServerRef } from '../types/chat';
import { Avatar } from './Avatar';
import { HomeSection } from './DmSidebar';

interface QuickSwitcherModalProps {
  currentUserId: string;
  servers: JoinedServerRef[];
  channels: ChannelDoc[];
  activeServerId: string | null;
  threads: DmThreadDoc[];
  onClose: () => void;
  onSelectThread: (threadId: string) => void;
  onSelectServer: (serverId: string) => void;
  onSelectChannel: (channel: ChannelDoc) => void;
  onSelectHomeSection: (section: HomeSection) => void;
  onOpenDiscover: () => void;
  onOpenFindUser: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts?: () => void;
}

interface SwitchItem {
  id: string;
  label: string;
  subtitle: string;
  group: 'conversations' | 'channels' | 'servers' | 'actions';
  keywords: string;
  icon?: React.ReactNode;
  avatarSrc?: string;
  avatarName?: string;
  squareAvatar?: boolean;
  onSelect: () => void;
}

const GROUP_LABELS: Record<SwitchItem['group'], string> = {
  conversations: 'المحادثات الخاصة',
  channels: 'قنوات السيرفر الحالي',
  servers: 'السيرفرات',
  actions: 'تنقل سريع',
};

export const QuickSwitcherModal: React.FC<QuickSwitcherModalProps> = ({
  currentUserId,
  servers,
  channels,
  activeServerId,
  threads,
  onClose,
  onSelectThread,
  onSelectServer,
  onSelectChannel,
  onSelectHomeSection,
  onOpenDiscover,
  onOpenFindUser,
  onOpenSettings,
  onOpenShortcuts,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  const items = useMemo<SwitchItem[]>(() => {
    const out: SwitchItem[] = [];

    for (const thread of threads) {
      const isA = thread.userAId === currentUserId;
      const otherName = isA ? thread.userBName : thread.userAName;
      const otherAvatar = isA ? thread.userBAvatar : thread.userAAvatar;
      out.push({
        id: `dm:${thread.id}`,
        label: otherName,
        subtitle: thread.lastMessageText || 'محادثة خاصة',
        group: 'conversations',
        keywords: `${otherName} ${thread.lastMessageText || ''} dm خاص محادثة`,
        avatarSrc: otherAvatar,
        avatarName: otherName,
        onSelect: () => onSelectThread(thread.id),
      });
    }

    if (activeServerId) {
      const srvName = servers.find((s) => s.serverId === activeServerId)?.serverName || 'السيرفر';
      for (const ch of channels) {
        out.push({
          id: `ch:${ch.id}`,
          label: ch.type === 'text' ? `#${ch.name}` : ch.name,
          subtitle: ch.type === 'voice' ? `غرفة صوتية · ${srvName}` : `قناة نصية · ${srvName}`,
          group: 'channels',
          keywords: `${ch.name} ${ch.topic || ''} ${ch.type === 'voice' ? 'صوت voice' : 'قناة text'}`,
          icon:
            ch.type === 'voice' ? (
              <Volume2 className="h-4 w-4 text-[#23a55a]" />
            ) : (
              <Hash className="h-4 w-4 text-[#a5b4fc]" />
            ),
          onSelect: () => onSelectChannel(ch),
        });
      }
    }

    for (const srv of servers) {
      out.push({
        id: `srv:${srv.serverId}`,
        label: srv.serverName,
        subtitle: srv.serverId === activeServerId ? 'السيرفر المفتوح حالياً' : 'الانتقال للسيرفر',
        group: 'servers',
        keywords: `${srv.serverName} server سيرفر`,
        avatarSrc: srv.iconURL,
        avatarName: srv.serverName,
        squareAvatar: true,
        onSelect: () => onSelectServer(srv.serverId),
      });
    }

    out.push(
      {
        id: 'act:friends',
        label: 'الأصدقاء',
        subtitle: 'عرض قائمة الأصدقاء وإضافة أصدقاء',
        group: 'actions',
        keywords: 'friends أصدقاء اصدقاء الرئيسية home',
        icon: <Users className="h-4 w-4 text-[#a5b4fc]" />,
        onSelect: () => onSelectHomeSection('friends'),
      },
      {
        id: 'act:find',
        label: 'البحث عن شخص',
        subtitle: 'بدء محادثة جديدة عبر اسم المستخدم',
        group: 'actions',
        keywords: 'find search user بحث شخص اضافة إضافة صديق',
        icon: <UserPlus className="h-4 w-4 text-[#23a55a]" />,
        onSelect: onOpenFindUser,
      },
      {
        id: 'act:shop',
        label: 'المتجر',
        subtitle: 'الإيموجيات والزخارف والسمات',
        group: 'actions',
        keywords: 'shop store متجر شراء زينة',
        icon: <Store className="h-4 w-4 text-amber-300" />,
        onSelect: () => onSelectHomeSection('shop'),
      },
      {
        id: 'act:quests',
        label: 'المهام والهدايا',
        subtitle: 'مكافأة الدخول اليومية والكوينز',
        group: 'actions',
        keywords: 'quests مهام هدايا مكافأة يومية coins',
        icon: <Trophy className="h-4 w-4 text-[#e879f9]" />,
        onSelect: () => onSelectHomeSection('quests'),
      },
      {
        id: 'act:nitro',
        label: 'مجلس نيترو',
        subtitle: 'بث 1080p وحالة النيترو',
        group: 'actions',
        keywords: 'nitro نيترو بث 1080',
        icon: <Sparkles className="h-4 w-4 text-[#e879f9]" />,
        onSelect: () => onSelectHomeSection('nitro'),
      },
      {
        id: 'act:discover',
        label: 'استكشاف السيرفرات',
        subtitle: 'تصفح السيرفرات العامة والانضمام إليها',
        group: 'actions',
        keywords: 'discover explore استكشاف سيرفرات عامة',
        icon: <Compass className="h-4 w-4 text-[#23a55a]" />,
        onSelect: onOpenDiscover,
      },
      {
        id: 'act:settings',
        label: 'الإعدادات',
        subtitle: 'الحساب والصوت والمظهر واللغة',
        group: 'actions',
        keywords: 'settings اعدادات إعدادات حساب ملف صوت مظهر',
        icon: <Settings className="h-4 w-4 text-[#cbd5e1]" />,
        onSelect: onOpenSettings,
      }
    );

    return out;
  }, [
    threads,
    currentUserId,
    activeServerId,
    servers,
    channels,
    onSelectThread,
    onSelectChannel,
    onSelectServer,
    onSelectHomeSection,
    onOpenFindUser,
    onOpenDiscover,
    onOpenSettings,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.subtitle.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const handleSelect = (item: SwitchItem | undefined) => {
    if (!item) return;
    onClose();
    item.onSelect();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filtered.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filtered.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      handleSelect(filtered[activeIndex]);
    }
  };

  const groupedOrder: SwitchItem['group'][] = ['conversations', 'channels', 'servers', 'actions'];

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/75 px-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="التنقل السريع"
    >
      <div
        className="flex max-h-[75vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1a1a1f] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input */}
        <div className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-[#a5b4fc]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن صديق أو قناة أو سيرفر أو قسم..."
            className="flex-1 bg-transparent text-sm text-white placeholder-[#64748b] outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="rounded-md px-2 py-1 text-[11px] font-medium text-[#94a3b8] hover:bg-white/[0.06] hover:text-white"
            >
              مسح
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التنقل السريع"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="custom-scroll flex-1 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <MessageCircle className="mb-2 h-8 w-8 text-[#475569]" />
              <div className="text-sm font-semibold text-[#cbd5e1]">لا توجد نتائج مطابقة</div>
              <p className="mt-1 text-xs text-[#64748b]">
                جرب اسماً آخر أو افتح «البحث عن شخص» لإضافة صديق جديد.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {groupedOrder.map((group) => {
                const groupItems = filtered
                  .map((item, globalIdx) => ({ item, globalIdx }))
                  .filter((entry) => entry.item.group === group);
                if (groupItems.length === 0) return null;
                return (
                  <div key={group}>
                    <div className="mb-1 px-2.5 text-[11px] font-bold text-[#64748b]">
                      {GROUP_LABELS[group]}
                    </div>
                    <div className="space-y-0.5">
                      {groupItems.map(({ item, globalIdx }) => {
                        const isActive = globalIdx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            ref={isActive ? activeItemRef : null}
                            type="button"
                            onMouseEnter={() => setActiveIndex(globalIdx)}
                            onClick={() => handleSelect(item)}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-right transition-colors ${
                              isActive
                                ? 'bg-[#5865f2] text-white'
                                : 'text-[#e2e8f0] hover:bg-white/[0.06]'
                            }`}
                          >
                            {item.avatarName !== undefined ? (
                              <Avatar
                                src={item.avatarSrc}
                                name={item.avatarName}
                                size="xs"
                                square={item.squareAvatar}
                              />
                            ) : (
                              <span
                                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                                  isActive ? 'bg-white/20 text-white' : 'bg-[#26262c]'
                                }`}
                              >
                                {item.icon}
                              </span>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold">{item.label}</div>
                              <div
                                className={`truncate text-[11px] ${
                                  isActive ? 'text-white/80' : 'text-[#94a3b8]'
                                }`}
                              >
                                {item.subtitle}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Keyboard Hints */}
        <div className="hidden shrink-0 items-center justify-between border-t border-white/[0.06] bg-[#141418] px-4 py-2 text-[11px] text-[#64748b] sm:flex">
          <div className="flex items-center gap-3">
            <span>↑↓ للتنقل</span>
            <span>Enter للفتح</span>
            <span>Esc للإغلاق</span>
          </div>
          {onOpenShortcuts ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenShortcuts();
              }}
              className="font-mono text-[10px] text-[#94a3b8] transition-colors hover:text-white"
            >
              كل الاختصارات (Ctrl+/)
            </button>
          ) : (
            <span className="font-mono text-[10px]">Ctrl + K</span>
          )}
        </div>
      </div>
    </div>
  );
};
