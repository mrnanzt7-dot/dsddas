import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Hash,
  LogOut,
  MicOff,
  MonitorOff,
  MonitorUp,
  PhoneOff,
  Plus,
  Radio,
  Search,
  Settings,
  Trash2,
  UserPlus,
  Volume2,
} from 'lucide-react';
import {
  ChannelDoc,
  MemberRole,
  ServerDoc,
  UserPublicProfile,
  VoiceParticipantDoc,
} from '../types/chat';
import { useSiteAdmin } from '../lib/adminContext';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';
import { UserControlBar } from './UserControlBar';

interface ChannelSidebarProps {
  server: ServerDoc | null;
  channels: ChannelDoc[];
  activeChannelId: string | null;
  myRole: MemberRole | null;
  profile: UserPublicProfile;
  voiceChannelId: string | null;
  voiceParticipantsByChannel: Record<string, VoiceParticipantDoc[]>;
  muted: boolean;
  deafened: boolean;
  isSharingScreen: boolean;
  onSelectChannel: (channel: ChannelDoc) => void;
  onOpenCreateChannel: (defaultType: 'text' | 'voice') => void;
  onOpenInvite: () => void;
  onOpenServerSettings: () => void;
  onLeaveServer: () => void;
  onDeleteServer: () => void;
  onDeleteChannel: (channelId: string) => void;
  onDisconnectVoice: () => void;
  onToggleScreenShare: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onOpenProfileSettings: () => void;
  onOpenQuickSwitcher?: () => void;
}

export const ChannelSidebar: React.FC<ChannelSidebarProps> = ({
  server,
  channels,
  activeChannelId,
  myRole,
  profile,
  voiceChannelId,
  voiceParticipantsByChannel,
  muted,
  deafened,
  isSharingScreen,
  onSelectChannel,
  onOpenCreateChannel,
  onOpenInvite,
  onOpenServerSettings,
  onLeaveServer,
  onDeleteServer,
  onDeleteChannel,
  onDisconnectVoice,
  onToggleScreenShare,
  onToggleMute,
  onToggleDeafen,
  onOpenProfileSettings,
  onOpenQuickSwitcher,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();

  const canManage = myRole === 'owner' || myRole === 'admin';
  const isOwner = myRole === 'owner';

  const grouped = useMemo(() => {
    const map = new Map<string, ChannelDoc[]>();
    const sorted = [...channels].sort((a, b) => a.order - b.order);
    for (const ch of sorted) {
      const cat = ch.category || (ch.type === 'voice' ? 'القنوات الصوتية' : 'القنوات النصية');
      const list = map.get(cat) || [];
      list.push(ch);
      map.set(cat, list);
    }
    return Array.from(map.entries());
  }, [channels]);

  const connectedVoiceChannel = useMemo(
    () => channels.find((c) => c.id === voiceChannelId) || null,
    [channels, voiceChannelId]
  );

  const toggleCat = (cat: string) => {
    setCollapsedCats((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <aside
      aria-label="قنوات السيرفر"
      className="flex h-full w-[248px] max-w-[calc(100vw-72px)] shrink-0 flex-col overflow-hidden border-l border-white/[0.06] bg-[#121214] md:rounded-[24px] md:border md:border-white/[0.06]"
    >
      {/* Server Header */}
      <div className="relative flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-4">
        <button
          onClick={() => setMenuOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 text-right font-display text-[15px] font-bold text-[#f1f5f9] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-[#5865f2]"
        >
          <span className="truncate">{server?.name || 'اختر سيرفراً'}</span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#8b96ad] transition-transform duration-150 ${
              menuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {menuOpen && server && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <div className="absolute top-14 right-2.5 left-2.5 z-30 rounded-2xl border border-white/[0.08] bg-[#202024] p-2 shadow-2xl">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onOpenInvite();
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#a5b4fc] transition-colors hover:bg-[#5865f2] hover:text-white"
              >
                <span>دعوة أصدقاء</span>
                <UserPlus className="h-3.5 w-3.5" />
              </button>

              {canManage && (
                <>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCreateChannel('text');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                  >
                    <span>إنشاء قناة نصية</span>
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenCreateChannel('voice');
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                  >
                    <span>إنشاء غرفة صوتية</span>
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}

              {isOwner && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenServerSettings();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                >
                  <span>إعدادات السيرفر</span>
                  <Settings className="h-3.5 w-3.5" />
                </button>
              )}

              <div className="my-1 h-px bg-white/[0.06]" />

              {isOwner ? (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteServer();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500 hover:text-white"
                >
                  <span>حذف السيرفر</span>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onLeaveServer();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-red-400 transition-colors hover:bg-red-500 hover:text-white"
                >
                  <span>مغادرة السيرفر</span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Quick Switcher Search Button */}
      {onOpenQuickSwitcher && (
        <div className="shrink-0 px-2.5 pt-2.5">
          <button
            type="button"
            onClick={onOpenQuickSwitcher}
            className="flex h-8.5 w-full items-center justify-between gap-2 rounded-2xl bg-[#1d1d22] px-3 text-xs text-[#8b96ad] transition-colors hover:bg-[#26262d] hover:text-white"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">تنقل سريع...</span>
            </span>
            <kbd className="hidden shrink-0 rounded-lg bg-black/30 px-1.5 py-0.5 font-mono text-[10px] text-[#94a3b8] sm:inline">
              Ctrl+K
            </kbd>
          </button>
        </div>
      )}

      {/* Channels List */}
      <div className="custom-scroll flex-1 overflow-y-auto px-2.5 py-3.5">
        {grouped.length === 0 ? (
          <div className="px-2 py-6 text-center text-xs text-[#64748b]">
            لا توجد قنوات في هذا السيرفر بعد.
            {canManage && (
              <button
                onClick={() => onOpenCreateChannel('text')}
                className="mt-3 block w-full rounded-xl bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                إنشاء أول قناة
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {grouped.map(([category, list]) => {
              const isCollapsed = Boolean(collapsedCats[category]);
              const defaultType =
                list.some((c) => c.type === 'voice') && !list.some((c) => c.type === 'text')
                  ? 'voice'
                  : 'text';
              return (
                <section key={category}>
                  <div className="mb-1.5 flex items-center justify-between px-1.5">
                    <button
                      onClick={() => toggleCat(category)}
                      className="flex min-w-0 items-center gap-1 text-[11px] font-bold tracking-wide text-[#64748b] transition-colors hover:text-[#cbd5e1]"
                    >
                      <ChevronDown
                        className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                          isCollapsed ? 'rotate-90' : ''
                        }`}
                      />
                      <span className="truncate">{category}</span>
                    </button>
                    {canManage && (
                      <button
                        onClick={() => onOpenCreateChannel(defaultType)}
                        title="إضافة قناة"
                        aria-label="إضافة قناة"
                        className="rounded-md p-0.5 text-[#64748b] transition-colors hover:bg-white/[0.06] hover:text-[#f1f5f9]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {!isCollapsed && (
                    <div className="space-y-0.5">
                      {list.map((ch) => {
                        const isSelected = activeChannelId === ch.id;
                        const participants =
                          ch.type === 'voice' ? voiceParticipantsByChannel[ch.id] || [] : [];
                        return (
                          <div key={ch.id}>
                            <div className="group flex items-center gap-0.5">
                              <button
                                onClick={() => onSelectChannel(ch)}
                                className={`flex min-w-0 flex-1 items-center gap-2 rounded-2xl px-3 py-2 text-right text-[14px] transition-all focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
                                  isSelected
                                    ? 'bg-[#5865f2]/[0.16] font-semibold text-white ring-1 ring-[#5865f2]/30'
                                    : 'text-[#8b96ad] hover:bg-[#242429] hover:text-[#e2e8f0]'
                                }`}
                              >
                                {ch.type === 'voice' ? (
                                  <Volume2
                                    className={`h-4 w-4 shrink-0 ${
                                      voiceChannelId === ch.id
                                        ? 'text-[#23a55a]'
                                        : isSelected
                                          ? 'text-[#a5b4fc]'
                                          : 'text-[#64748b]'
                                    }`}
                                  />
                                ) : (
                                  <Hash
                                    className={`h-4 w-4 shrink-0 ${
                                      isSelected ? 'text-[#a5b4fc]' : 'text-[#64748b]'
                                    }`}
                                  />
                                )}
                                <span className="truncate">{ch.name}</span>
                                {ch.type === 'voice' && participants.length > 0 && (
                                  <span className="mr-auto font-mono text-[11px] tabular-nums text-[#64748b]">
                                    {participants.length}
                                  </span>
                                )}
                              </button>

                              {canManage && channels.length > 1 && (
                                <button
                                  onClick={() => onDeleteChannel(ch.id)}
                                  title="حذف القناة"
                                  aria-label="حذف القناة"
                                  className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#64748b] hover:bg-red-500/15 hover:text-red-400 group-hover:flex"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {ch.type === 'voice' && participants.length > 0 && (
                              <div className="mt-1 mr-5 space-y-0.5 pb-1">
                                {participants.map((p) => (
                                  <div
                                    key={p.uid}
                                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs text-[#94a3b8] hover:bg-[#242429] hover:text-[#e2e8f0]"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <Avatar
                                        src={p.photoURL}
                                        name={p.displayName}
                                        size="xs"
                                        isAdmin={Boolean(siteAdminUid && p.uid === siteAdminUid)}
                                        className={
                                          p.speaking && !p.muted
                                            ? 'rounded-full ring-2 ring-[#23a55a] ring-offset-1 ring-offset-[#121214]'
                                            : ''
                                        }
                                      />
                                      <span
                                        className={`truncate ${
                                          siteAdminUid && p.uid === siteAdminUid
                                            ? 'font-semibold text-amber-200'
                                            : ''
                                        }`}
                                      >
                                        {p.displayName}
                                      </span>
                                      {siteAdminUid && p.uid === siteAdminUid && (
                                        <AdminCrownBadge label={siteAdminLabel} compact />
                                      )}
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      {p.screenSharing && (
                                        <span
                                          title="يشارك شاشته الآن"
                                          className="inline-flex items-center gap-0.5 rounded-md bg-red-500/90 px-1.5 py-0.5 text-[9px] font-bold text-white"
                                        >
                                          <Radio className="h-2.5 w-2.5" />
                                          <span>مباشر</span>
                                        </span>
                                      )}
                                      {(p.muted || p.deafened) && (
                                        <MicOff className="h-3 w-3 shrink-0 text-red-400" />
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Connected Voice Dock */}
      {connectedVoiceChannel && (
        <div className="border-t border-white/[0.06] bg-[#1f1f23] px-3 pt-2.5 pb-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold text-[#23a55a]">متصل بالصوت</div>
              <div className="truncate text-[11px] text-[#64748b]">{connectedVoiceChannel.name}</div>
            </div>
            <button
              onClick={onDisconnectVoice}
              title="مغادرة الغرفة الصوتية"
              aria-label="مغادرة الغرفة الصوتية"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94a3b8] transition-colors hover:bg-red-500/15 hover:text-red-400"
            >
              <PhoneOff className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1">
            <button
              onClick={onToggleScreenShare}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 text-xs font-semibold transition-colors ${
                isSharingScreen
                  ? 'bg-[#23a55a] text-white hover:bg-[#0ea271]'
                  : 'bg-[#202024] text-[#e2e8f0] ring-1 ring-white/[0.06] hover:bg-[#2a2a2f]'
              }`}
            >
              {isSharingScreen ? (
                <>
                  <MonitorOff className="h-3.5 w-3.5" />
                  <span>إيقاف مشاركة الشاشة</span>
                </>
              ) : (
                <>
                  <MonitorUp className="h-3.5 w-3.5" />
                  <span>مشاركة الشاشة</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      <div className="shrink-0 px-2.5 pb-2.5">
        <PWAInstallButton variant="card" />
      </div>

      {/* User Control Bar */}
      <UserControlBar
        profile={profile}
        muted={muted}
        deafened={deafened}
        onToggleMute={onToggleMute}
        onToggleDeafen={onToggleDeafen}
        onOpenProfileSettings={onOpenProfileSettings}
      />
    </aside>
  );
};
