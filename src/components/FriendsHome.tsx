import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  Flame,
  Gift,
  Headphones,
  Loader2,
  Lock,
  MessageCircle,
  MonitorUp,
  PhoneCall,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Ticket,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  Video,
  Volume2,
} from 'lucide-react';
import { FoundUserSummary } from '../lib/firestoreActions';
import { DEFAULT_COSMETICS, EquippedCosmetics } from '../lib/preferences';
import {
  formatRemainingTime,
  NitroGrantDoc,
  QUEST_DEFINITIONS,
  ShopCategory,
  UserRewardsDoc,
} from '../lib/shopCatalog';
import {
  claimDailyStreak,
  DAILY_STREAK_REWARDS,
  getDailyStreakState,
} from '../lib/soundboard';
import {
  ChannelDoc,
  DmThreadDoc,
  UserPublicProfile,
  VoiceParticipantDoc,
} from '../types/chat';
import { useSiteAdmin } from '../lib/adminContext';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { HomeSection } from './DmSidebar';
import { MajlisEmojiGlyph } from './MessageContent';
import { ShopView } from './ShopView';

interface FriendsHomeProps {
  section: HomeSection;
  profile: UserPublicProfile;
  threads: DmThreadDoc[];
  voiceParticipantsByChannel: Record<string, VoiceParticipantDoc[]>;
  channels: ChannelDoc[];
  hasJoinedServers: boolean;
  rewards: UserRewardsDoc;
  nitroStatus: { active: boolean; source: 'owner' | 'grant' | 'quest' | 'none'; expiresAtMs: number };
  isSiteOwner: boolean;
  allNitroGrants: NitroGrantDoc[];
  onSelectThread: (threadId: string) => void;
  onLookupByUsername: (username: string) => Promise<FoundUserSummary | null>;
  onStartDm: (target: { uid: string; displayName: string; photoURL: string }) => Promise<void>;
  onOpenCreateServer: () => void;
  onOpenProfileSettings: () => void;
  onBuyShopItem: (itemId: string) => Promise<void>;
  onEquipShopItem: (itemId: string, category: ShopCategory, variant?: string) => Promise<void>;
  onUnequipCosmetic?: (kind: 'decoration' | 'nameplate' | 'effect') => void;
  cosmetics?: EquippedCosmetics;
  onClaimQuest: (questId: string) => Promise<void>;
  onClaimDailyReward?: (coins: number, streakDay: number) => Promise<void>;
  onGrantNitro: (targetUid: string, active: boolean, durationMs: number) => Promise<void>;
  onDeleteNitroGrant?: (targetUid: string) => Promise<void>;
  onOpenGiveCoins?: () => void;
  onOpenCoupons?: (tab?: 'redeem' | 'manage') => void;
  onOpenShop: () => void;
  onCallFriend?: (target: {
    uid: string;
    displayName: string;
    photoURL: string;
    threadId: string;
    video?: boolean;
  }) => Promise<void>;
}

export const FriendsHome: React.FC<FriendsHomeProps> = ({
  section,
  profile,
  threads,
  voiceParticipantsByChannel,
  channels,
  rewards,
  nitroStatus,
  isSiteOwner,
  allNitroGrants,
  onSelectThread,
  onLookupByUsername,
  onStartDm,
  onBuyShopItem,
  onEquipShopItem,
  onUnequipCosmetic = () => {},
  cosmetics = DEFAULT_COSMETICS,
  onClaimQuest,
  onClaimDailyReward,
  onGrantNitro,
  onDeleteNitroGrant,
  onOpenGiveCoins,
  onOpenCoupons,
  onOpenShop,
  onCallFriend,
}) => {
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();
  const [friendTab, setFriendTab] = useState<'all' | 'online' | 'add'>('all');
  const [friendFilter, setFriendFilter] = useState('');
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundUser, setFoundUser] = useState<FoundUserSummary | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Quest & daily streak state
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [streakState, setStreakState] = useState(() => getDailyStreakState(profile.uid));
  const [claimingDaily, setClaimingDaily] = useState(false);

  // Site owner Nitro grant panel state
  const [nitroSearch, setNitroSearch] = useState('');
  const [nitroSearching, setNitroSearching] = useState(false);
  const [nitroFound, setNitroFound] = useState<FoundUserSummary | null>(null);
  const [nitroError, setNitroError] = useState<string | null>(null);
  const [nitroDuration, setNitroDuration] = useState<number>(24 * 60 * 60 * 1000);
  const [nitroBusyUid, setNitroBusyUid] = useState<string | null>(null);

  const friendsList = useMemo(() => {
    return threads.map((t) => {
      const isA = t.userAId === profile.uid;
      return {
        threadId: t.id,
        uid: isA ? t.userBId : t.userAId,
        displayName: isA ? t.userBName : t.userAName,
        photoURL: isA ? t.userBAvatar : t.userAAvatar,
        lastMessageText: t.lastMessageText,
        lastMessageMs: t.lastMessageAt?.toMillis?.() || 0,
      };
    });
  }, [threads, profile.uid]);

  const filteredFriendsList = useMemo(() => {
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const base =
      friendTab === 'online'
        ? friendsList.filter((f) => f.lastMessageMs >= dayAgo)
        : friendsList;
    const q = friendFilter.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (f) =>
        f.displayName.toLowerCase().includes(q) ||
        (f.lastMessageText || '').toLowerCase().includes(q)
    );
  }, [friendsList, friendFilter, friendTab]);

  const handleCopyUsername = async () => {
    try {
      await navigator.clipboard.writeText(profile.username);
      setCopiedUsername(true);
      window.setTimeout(() => setCopiedUsername(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const activeVoiceItems = useMemo(() => {
    const out: Array<{ participant: VoiceParticipantDoc; channelName: string }> = [];
    for (const [chId, list] of Object.entries(voiceParticipantsByChannel)) {
      const chName = channels.find((c) => c.id === chId)?.name || 'غرفة صوتية';
      for (const p of list) {
        if (p.uid !== profile.uid) {
          out.push({ participant: p, channelName: chName });
        }
      }
    }
    return out;
  }, [voiceParticipantsByChannel, channels, profile.uid]);

  const handleAddFriendSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSearching(true);
    setFoundUser(null);
    setSearchError(null);
    try {
      const res = await onLookupByUsername(q);
      if (!res) {
        setSearchError('لم يتم العثور على مستخدم بهذا الاسم بالضبط. تأكد من الإملاء.');
      } else if (res.uid === profile.uid) {
        setSearchError('هذا اسم المستخدم الخاص بك!');
      } else {
        setFoundUser(res);
      }
    } catch {
      setSearchError('حدث خطأ أثناء البحث. حاول مرة أخرى.');
    } finally {
      setSearching(false);
    }
  };

  const handleNitroUserSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = nitroSearch.trim();
    if (!q) return;
    setNitroSearching(true);
    setNitroFound(null);
    setNitroError(null);
    try {
      const res = await onLookupByUsername(q);
      if (!res) {
        setNitroError('لم يتم العثور على حساب بهذا الاسم.');
      } else {
        setNitroFound(res);
      }
    } catch {
      setNitroError('تعذر البحث الآن.');
    } finally {
      setNitroSearching(false);
    }
  };

  // ==================== NITRO SECTION (LOCKED + OWNER CONTROL) ====================
  if (section === 'nitro') {
    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#1a1a1e] md:rounded-[24px] md:border md:border-white/[0.06]">
        <header className="flex h-12 shrink-0 items-center justify-between gap-2.5 border-b border-white/[0.06] px-5">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-[#e879f9]" />
            <h1 className="font-display text-[15px] font-bold text-[#f2f3f5]">مجلس نيترو</h1>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                nitroStatus.active
                  ? 'bg-[#23a55a]/20 text-[#23a55a]'
                  : 'bg-[#da373c]/20 text-[#f23f43]'
              }`}
            >
              {nitroStatus.active ? 'مفعّل' : 'مغلق'}
            </span>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#202024] px-3 py-1 text-xs font-bold text-amber-400">
            <Coins className="h-3.5 w-3.5" />
            <span className="tabular-nums">{rewards.coins}</span>
          </div>
        </header>

        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-2xl space-y-5">
            {/* Status Card */}
            <div className="rounded-2xl border border-[#a855f7]/30 bg-gradient-to-br from-[#3b1c5a]/50 via-[#202024] to-[#1a1a1e] p-7 text-center">
              <div
                className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-white ${
                  nitroStatus.active ? 'bg-[#23a55a]' : 'bg-[#2a2a2f] ring-1 ring-white/[0.12]'
                }`}
              >
                {nitroStatus.active ? (
                  <Unlock className="h-7 w-7" />
                ) : (
                  <Lock className="h-7 w-7 text-[#f23f43]" />
                )}
              </div>

              {nitroStatus.active ? (
                <>
                  <h2 className="font-display text-2xl font-bold text-white">
                    النيترو مفعّل لحسابك الآن
                  </h2>
                  <p className="mt-2 text-sm text-[#b5bac1]">
                    {nitroStatus.source === 'owner'
                      ? 'أنت صاحب الموقع — تملك صلاحية بث 1080p والتحكم الكامل بمنح النيترو للأعضاء.'
                      : nitroStatus.source === 'quest'
                        ? `مكافأة المهمة مفعّلة! المتبقي: ${formatRemainingTime(nitroStatus.expiresAtMs)}`
                        : `تم منحك النيترو من صاحب الموقع! المتبقي: ${formatRemainingTime(nitroStatus.expiresAtMs)}`}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-bold text-white">
                    النيترو مغلق حالياً
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[#b5bac1]">
                    ميزة بث الشاشة بجودة <strong className="text-white">1080p</strong> مغلقة ولا تُمنح
                    إلا بموافقة صاحب الموقع، أو يمكنك فتحها <strong className="text-[#e879f9]">مؤقتاً لمدة 10 دقائق</strong> عند إنجاز مهمة «تكلم مع صديقك لمدة 5 دقائق».
                  </p>
                </>
              )}

              <div className="mt-6 grid grid-cols-1 gap-3 text-right sm:grid-cols-3">
                <div className="rounded-xl border border-white/[0.06] bg-[#121214]/70 p-4">
                  <MonitorUp
                    className={`mb-2 h-5 w-5 ${
                      nitroStatus.active ? 'text-[#23a55a]' : 'text-[#72767d]'
                    }`}
                  />
                  <div className="text-sm font-bold text-white">بث 1080p</div>
                  <p className="mt-1 text-xs text-[#949ba4]">
                    {nitroStatus.active
                      ? 'مفتوح لحسابك الآن.'
                      : 'مغلق — يُمنح من صاحب الموقع أو المهام.'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-[#121214]/70 p-4">
                  <Headphones className="mb-2 h-5 w-5 text-[#23a55a]" />
                  <div className="text-sm font-bold text-white">مكالمات وصوت</div>
                  <p className="mt-1 text-xs text-[#949ba4]">متاح دائماً داخل الغرف والرسائل.</p>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-[#121214]/70 p-4">
                  <Gift className="mb-2 h-5 w-5 text-[#fbbf24]" />
                  <div className="text-sm font-bold text-white">هدايا المهام</div>
                  <p className="mt-1 text-xs text-[#949ba4]">تكلم 5 دقائق لتحصل على 10 دقائق نيترو.</p>
                </div>
              </div>
            </div>

            {/* Site Owner Admin Control Panel */}
            {isSiteOwner && (
              <div className="rounded-2xl border border-amber-400/30 bg-[#202024] p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-400">
                    <ShieldCheck className="h-5 w-5" />
                    <h3 className="font-display text-base font-bold">
                      لوحة تحكم صاحب الموقع (منح وإيقاف النيترو)
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onOpenCoupons && (
                      <button
                        type="button"
                        onClick={() => onOpenCoupons('manage')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-purple-400/40 bg-purple-500/20 px-3 py-1.5 text-xs font-bold text-purple-200 transition-colors hover:bg-purple-500 hover:text-white"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        <span>إدارة الكوبونات</span>
                      </button>
                    )}
                    {onOpenGiveCoins && (
                      <button
                        type="button"
                        onClick={onOpenGiveCoins}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-[#121214] transition-colors hover:bg-amber-400"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        <span>إدارة الكوينز والنيترو</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="mb-4 text-xs text-[#949ba4]">
                  أنت فقط من يستطيع منح أو سحب الكوينز والنيترو (بما فيه النيترو المؤقت من المهام أو الهدايا) من أي عضو في الموقع.
                </p>

                <form onSubmit={handleNitroUserSearch} className="flex flex-wrap items-center gap-2">
                  <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#121214] px-3 py-2 focus-within:border-[#5865f2]">
                    <Search className="h-4 w-4 shrink-0 text-[#949ba4]" />
                    <input
                      value={nitroSearch}
                      onChange={(e) => setNitroSearch(e.target.value)}
                      placeholder="اكتب اسم المستخدم بالضبط..."
                      className="w-full bg-transparent text-sm text-white placeholder-[#72767d] outline-none"
                    />
                  </div>
                  <select
                    value={nitroDuration}
                    onChange={(e) => setNitroDuration(Number(e.target.value))}
                    className="rounded-xl border border-white/[0.08] bg-[#121214] px-3 py-2 text-xs font-semibold text-white outline-none"
                  >
                    <option value={10 * 60 * 1000}>10 دقائق</option>
                    <option value={60 * 60 * 1000}>ساعة واحدة</option>
                    <option value={24 * 60 * 60 * 1000}>يوم واحد</option>
                    <option value={7 * 24 * 60 * 60 * 1000}>7 أيام</option>
                    <option value={0}>دائم</option>
                  </select>
                  <button
                    type="submit"
                    disabled={nitroSearching || !nitroSearch.trim()}
                    className="rounded-xl bg-[#5865f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
                  >
                    {nitroSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'بحث'}
                  </button>
                </form>

                {nitroError && (
                  <div className="mt-2 rounded-lg bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
                    {nitroError}
                  </div>
                )}

                {nitroFound && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#121214] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar src={nitroFound.photoURL} name={nitroFound.displayName} size="sm" />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">
                          {nitroFound.displayName}
                        </div>
                        <div className="truncate text-xs text-[#949ba4]">@{nitroFound.username}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={nitroBusyUid === nitroFound.uid}
                        onClick={async () => {
                          setNitroBusyUid(nitroFound.uid);
                          try {
                            await onGrantNitro(nitroFound.uid, true, nitroDuration);
                          } finally {
                            setNitroBusyUid(null);
                          }
                        }}
                        className="rounded-lg bg-[#23a55a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d8e4c] disabled:opacity-50"
                      >
                        تفعيل النيترو (1080p)
                      </button>
                      <button
                        type="button"
                        disabled={nitroBusyUid === nitroFound.uid}
                        onClick={async () => {
                          setNitroBusyUid(nitroFound.uid);
                          try {
                            await onGrantNitro(nitroFound.uid, false, 0);
                          } finally {
                            setNitroBusyUid(null);
                          }
                        }}
                        className="rounded-lg bg-[#da373c]/20 px-3 py-1.5 text-xs font-semibold text-[#f23f43] hover:bg-[#da373c] hover:text-white disabled:opacity-50"
                      >
                        إيقاف
                      </button>
                    </div>
                  </div>
                )}

                {allNitroGrants.length > 0 && (
                  <div className="mt-4 border-t border-white/[0.06] pt-3">
                    <div className="mb-2 text-[11px] font-bold text-[#949ba4]">
                      الحسابات الممنوحة ({allNitroGrants.filter((g) => g.active).length})
                    </div>
                    <div className="space-y-1.5">
                      {allNitroGrants.map((g) => (
                        <div
                          key={g.uid}
                          className="flex items-center justify-between gap-2 rounded-lg bg-[#121214] px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-mono text-white">{g.uid}</div>
                            <div className={g.active ? 'text-[#23a55a]' : 'text-[#72767d]'}>
                              {g.active ? `مفعّل · ${formatRemainingTime(g.expiresAtMs)}` : 'موقوف'}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onGrantNitro(g.uid, !g.active, g.active ? 0 : nitroDuration)}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                                g.active
                                  ? 'bg-[#da373c]/20 text-[#f23f43] hover:bg-[#da373c] hover:text-white'
                                  : 'bg-[#23a55a]/20 text-[#23a55a] hover:bg-[#23a55a] hover:text-white'
                              }`}
                            >
                              {g.active ? 'سحب / إيقاف' : 'تفعيل'}
                            </button>
                            {onDeleteNitroGrant && (
                              <button
                                type="button"
                                onClick={() => onDeleteNitroGrant(g.uid)}
                                title="حذف من القائمة"
                                aria-label="حذف من القائمة"
                                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white/[0.06] text-[#949ba4] transition-colors hover:bg-[#da373c]/25 hover:text-red-300"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== SHOP SECTION (DISCORD-STYLE SHOWCASE) ====================
  if (section === 'shop') {
    return (
      <ShopView
        profile={profile}
        rewards={rewards}
        cosmetics={cosmetics}
        isSiteOwner={isSiteOwner}
        onOpenGiveCoins={onOpenGiveCoins}
        onOpenCoupons={onOpenCoupons ? () => onOpenCoupons(isSiteOwner ? 'manage' : 'redeem') : undefined}
        onBuyShopItem={onBuyShopItem}
        onEquipShopItem={onEquipShopItem}
        onUnequipCosmetic={onUnequipCosmetic}
      />
    );
  }

  // ==================== QUESTS SECTION (CALL 5 MIN -> 10 MIN NITRO + COINS) ====================
  if (section === 'quests') {
    const getProgress = (id: string): number => {
      if (id === 'quest_call_5m') return rewards.callSeconds;
      if (id === 'quest_messages_5') return rewards.messagesSent;
      if (id === 'quest_invite_1') return rewards.invitesSent;
      return 0;
    };

    const formatProgressLabel = (id: string, val: number, target: number): string => {
      if (id === 'quest_call_5m') {
        const curM = Math.floor(Math.min(val, target) / 60);
        const curS = Math.min(val, target) % 60;
        return `${curM}:${String(curS).padStart(2, '0')} / 5:00`;
      }
      return `${Math.min(val, target)} / ${target}`;
    };

    return (
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#1a1a1e] md:rounded-[24px] md:border md:border-white/[0.06]">
        <header className="flex h-12 shrink-0 items-center justify-between gap-2.5 border-b border-white/[0.06] px-5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#e879f9]" />
            <h1 className="font-display text-[15px] font-bold text-[#f2f3f5]">المهام والهدايا</h1>
            <span className="rounded-full bg-[#5865f2] px-2 py-0.5 text-[10px] font-bold text-white">
              جديد
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#202024] px-3 py-1 text-xs font-bold text-amber-400">
              <Coins className="h-3.5 w-3.5" />
              <span className="tabular-nums">{rewards.coins}</span>
            </div>
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-1 rounded-lg bg-[#5865f2] px-3 py-1 text-xs font-semibold text-white hover:bg-[#4752c4]"
            >
              <Store className="h-3.5 w-3.5" />
              <span>المتجر</span>
            </button>
          </div>
        </header>

        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-2xl space-y-4">
            {nitroStatus.source === 'quest' && nitroStatus.active && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#23a55a]/40 bg-[#23a55a]/15 px-4 py-3 text-xs text-white">
                <div className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-amber-400" />
                  <span>
                    مكافأتك مفعّلة! <strong>مزايا مجلس والنيترو (1080p)</strong> مفتوحة لمدة{' '}
                    <span className="font-mono font-bold text-[#6ee7b7]">
                      {formatRemainingTime(nitroStatus.expiresAtMs)}
                    </span>
                  </span>
                </div>
              </div>
            )}

            {onClaimDailyReward && (
              <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-l from-amber-500/15 via-[#202024] to-[#202024] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/30">
                      <Flame className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-bold text-white">مكافأة الدخول اليومية</h2>
                        <span className="rounded-md bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums">
                          اليوم {streakState.streakDay} / 7
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#949ba4]">
                        {streakState.claimedToday
                          ? 'استلمت مكافأة اليوم! عد غداً لتحصل على المزيد من الكوينز.'
                          : `مكافأة اليوم: +${streakState.todayReward} كوينز للمتجر`}
                      </p>
                    </div>
                  </div>

                  {streakState.claimedToday ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[#23a55a]/15 px-3 py-1.5 text-xs font-semibold text-[#6ee7b7]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>تم الاستلام</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={claimingDaily}
                      onClick={async () => {
                        setClaimingDaily(true);
                        try {
                          const res = claimDailyStreak(profile.uid);
                          if (res.coins > 0) {
                            await onClaimDailyReward(res.coins, res.streakDay);
                          }
                          setStreakState(getDailyStreakState(profile.uid));
                        } finally {
                          setClaimingDaily(false);
                        }
                      }}
                      className="rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-bold text-[#121214] transition-colors hover:bg-amber-300 disabled:opacity-50"
                    >
                      {claimingDaily ? 'جارٍ الاستلام...' : `استلام +${streakState.todayReward}`}
                    </button>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-7 gap-1.5">
                  {DAILY_STREAK_REWARDS.map((amount, idx) => {
                    const dayNum = idx + 1;
                    const done =
                      dayNum < streakState.streakDay ||
                      (dayNum === streakState.streakDay && streakState.claimedToday);
                    const isToday = dayNum === streakState.streakDay && !streakState.claimedToday;
                    return (
                      <div
                        key={dayNum}
                        className={`flex flex-col items-center justify-center rounded-xl py-2 text-center ring-1 ${
                          done
                            ? 'bg-[#23a55a]/15 text-[#6ee7b7] ring-[#23a55a]/30'
                            : isToday
                              ? 'bg-amber-400/20 text-amber-200 ring-amber-400/50'
                              : 'bg-[#121214]/70 text-[#64748b] ring-white/[0.05]'
                        }`}
                      >
                        <span className="text-[9px] font-bold">يوم {dayNum}</span>
                        <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums">
                          {done ? '✓' : `+${amount}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {QUEST_DEFINITIONS.map((q) => {
              const progress = getProgress(q.id);
              const pct = Math.min(100, Math.round((progress / q.target) * 100));
              const claimed = rewards.claimedQuests.includes(q.id);
              const ready = progress >= q.target && !claimed;

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-white/[0.06] bg-[#202024] p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <CheckCircle2
                        className={`mt-0.5 h-5 w-5 shrink-0 ${
                          claimed
                            ? 'text-[#23a55a]'
                            : ready
                              ? 'text-amber-400'
                              : 'text-[#72767d]'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-bold text-white">{q.title}</div>
                        <p className="mt-1 text-xs leading-5 text-[#949ba4]">{q.description}</p>

                        {/* Rewards Pills */}
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-0.5 text-amber-300">
                            <Coins className="h-3 w-3" />+{q.rewardCoins} كوينز للمتجر
                          </span>
                          {q.rewardNitroMinutes > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#a855f7]/20 px-2 py-0.5 text-[#e9d5ff]">
                              <Sparkles className="h-3 w-3" />
                              نيترو مفتوح {q.rewardNitroMinutes} دقائق (بث 1080p)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="rounded-lg bg-[#23a55a]/15 px-3 py-1.5 text-xs font-semibold text-[#6ee7b7]">
                        تم الاستلام
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        disabled={claimingId === q.id}
                        onClick={async () => {
                          setClaimingId(q.id);
                          try {
                            await onClaimQuest(q.id);
                          } finally {
                            setClaimingId(null);
                          }
                        }}
                        className="rounded-lg bg-[#23a55a] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#1d8e4c] disabled:opacity-50"
                      >
                        {claimingId === q.id ? 'جارٍ الاستلام...' : 'استلام المكافأة'}
                      </button>
                    ) : (
                      <span className="rounded-lg bg-[#121214] px-3 py-1.5 font-mono text-xs text-[#949ba4]">
                        {formatProgressLabel(q.id, progress, q.target)}
                      </span>
                    )}
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#121214]">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        claimed || ready ? 'bg-[#23a55a]' : 'bg-[#5865f2]'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ==================== FRIENDS HOME (DEFAULT) ====================
  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#1a1a1e] md:rounded-[24px] md:border md:border-white/[0.06]">
      {/* Friends Top Toolbar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex shrink-0 items-center gap-2 text-sm font-bold text-[#f2f3f5]">
            <Users className="h-5 w-5 text-[#949ba4]" />
            <span>الأصدقاء</span>
          </div>
          <span className="h-1 w-1 rounded-full bg-[#4e5058]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setFriendTab('online')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              friendTab === 'online'
                ? 'bg-[#2a2a2f] text-white'
                : 'text-[#949ba4] hover:bg-[#242429] hover:text-white'
            }`}
          >
            الأحدث
          </button>
          <button
            type="button"
            onClick={() => setFriendTab('all')}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
              friendTab === 'all'
                ? 'bg-[#2a2a2f] text-white'
                : 'text-[#949ba4] hover:bg-[#242429] hover:text-white'
            }`}
          >
            الكل
          </button>
          <button
            type="button"
            onClick={() => setFriendTab('add')}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
              friendTab === 'add'
                ? 'bg-[#23a55a] text-white'
                : 'bg-[#5865f2] text-white hover:bg-[#4752c4]'
            }`}
          >
            إضافة صديق
          </button>
        </div>

        <button
          type="button"
          onClick={() => setFriendTab('add')}
          title="إضافة صديق"
          aria-label="إضافة صديق"
          className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#b5bac1] transition-colors hover:bg-white/[0.08] hover:text-white sm:flex"
        >
          <UserPlus className="h-4.5 w-4.5" />
        </button>
      </header>

      {/* Main Split: Friends List + Active Now Panel */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <div className="custom-scroll flex min-w-0 flex-1 flex-col overflow-y-auto px-6 py-5">
          {friendTab === 'add' ? (
            <div className="max-w-xl">
              <h2 className="font-display text-base font-bold text-[#f2f3f5]">إضافة صديق</h2>
              <p className="mt-1 text-xs text-[#949ba4]">
                يمكنك إضافة صديق ومراسلته عبر كتابة اسم المستخدم الخاص به بالضبط.
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#202024] px-3.5 py-2.5 text-xs">
                <span className="text-[#949ba4]">
                  اسم المستخدم الخاص بك:{' '}
                  <strong className="font-mono text-white" dir="ltr">
                    {profile.username}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyUsername}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#2a2a31] px-2.5 py-1 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                >
                  {copiedUsername ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#23a55a]" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>

              <form onSubmit={handleAddFriendSearch} className="mt-4 flex items-center gap-2">
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 focus-within:border-[#5865f2]">
                  <Search className="h-4 w-4 shrink-0 text-[#949ba4]" />
                  <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="أدخل اسم المستخدم هنا..."
                    className="w-full bg-transparent text-sm text-white placeholder-[#72767d] outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching || !searchInput.trim()}
                  className="shrink-0 rounded-xl bg-[#5865f2] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {searching ? 'جاري البحث...' : 'بحث'}
                </button>
              </form>

              {searchError && (
                <div className="mt-3 rounded-xl border border-[#da373c]/30 bg-[#da373c]/10 px-4 py-2.5 text-xs text-red-300">
                  {searchError}
                </div>
              )}

              {foundUser && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#202024] p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar
                      src={foundUser.photoURL}
                      name={foundUser.displayName}
                      size="md"
                      ringColor="border-[#202024]"
                      isAdmin={Boolean(siteAdminUid && foundUser.uid === siteAdminUid)}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`truncate text-sm font-bold ${
                            siteAdminUid && foundUser.uid === siteAdminUid
                              ? 'text-amber-200'
                              : 'text-white'
                          }`}
                        >
                          {foundUser.displayName}
                        </span>
                        {siteAdminUid && foundUser.uid === siteAdminUid && (
                          <AdminCrownBadge label={siteAdminLabel} compact />
                        )}
                      </div>
                      <div className="truncate text-xs text-[#949ba4]">@{foundUser.username}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onStartDm({
                        uid: foundUser.uid,
                        displayName: foundUser.displayName,
                        photoURL: foundUser.photoURL,
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4752c4]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    <span>مراسلة</span>
                  </button>
                </div>
              )}
            </div>
          ) : friendsList.length === 0 ? (
            <div className="flex flex-1 items-center justify-center text-center text-sm text-[#949ba4]">
              لا يوجد أصدقاء متصلون حالياً. عد لاحقاً!
            </div>
          ) : (
            <div className="space-y-1">
              <div className="mb-3 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#121214] px-3 py-2 focus-within:border-[#5865f2]/60">
                <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
                <input
                  type="text"
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  placeholder="ابحث في أصدقائك أو آخر رسالة..."
                  className="w-full bg-transparent text-xs text-white placeholder-[#64748b] outline-none"
                />
                {friendFilter && (
                  <button
                    type="button"
                    onClick={() => setFriendFilter('')}
                    className="shrink-0 text-[11px] text-[#94a3b8] hover:text-white"
                  >
                    مسح
                  </button>
                )}
              </div>

              <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#949ba4]">
                {friendTab === 'online' ? 'نشطون آخر 24 ساعة' : 'جميع الأصدقاء'} — {filteredFriendsList.length}
              </div>

              {filteredFriendsList.length === 0 ? (
                <div className="rounded-xl border border-white/[0.06] bg-[#202024] p-6 text-center text-xs text-[#949ba4]">
                  {friendFilter.trim()
                    ? `لا توجد نتائج مطابقة لعبارة «${friendFilter.trim()}».`
                    : 'لا توجد محادثات نشطة خلال آخر 24 ساعة.'}
                </div>
              ) : (
                filteredFriendsList.map((f) => {
                  const isFriendAdmin = Boolean(siteAdminUid && f.uid === siteAdminUid);
                  return (
                  <div
                    key={f.threadId}
                    className="flex items-center justify-between gap-2 rounded-xl border-t border-white/[0.05] px-3 py-3 transition-colors hover:bg-[#242429]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectThread(f.threadId)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-right"
                    >
                      <Avatar
                        src={f.photoURL}
                        name={f.displayName}
                        size="md"
                        status="online"
                        ringColor="border-[#1a1a1e]"
                        isAdmin={isFriendAdmin}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-sm font-semibold ${
                              isFriendAdmin ? 'text-amber-200' : 'text-[#f2f3f5]'
                            }`}
                          >
                            {f.displayName}
                          </span>
                          {isFriendAdmin && <AdminCrownBadge label={siteAdminLabel} compact />}
                        </div>
                        <div className="truncate text-xs text-[#949ba4]">
                          {f.lastMessageText || 'متصل'}
                        </div>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {onCallFriend && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onCallFriend({
                                uid: f.uid,
                                displayName: f.displayName,
                                photoURL: f.photoURL,
                                threadId: f.threadId,
                                video: true,
                              })
                            }
                            title="مكالمة فيديو"
                            aria-label={`مكالمة فيديو مع ${f.displayName}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#121214] text-[#a5b4fc] transition-colors hover:bg-[#5865f2] hover:text-white"
                          >
                            <Video className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onCallFriend({
                                uid: f.uid,
                                displayName: f.displayName,
                                photoURL: f.photoURL,
                                threadId: f.threadId,
                                video: false,
                              })
                            }
                            title="مكالمة صوتية"
                            aria-label={`مكالمة صوتية مع ${f.displayName}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#121214] text-[#23a55a] transition-colors hover:bg-[#23a55a] hover:text-white"
                          >
                            <PhoneCall className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectThread(f.threadId)}
                        title="فتح المحادثة"
                        aria-label="فتح المحادثة"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#121214] text-[#b5bac1] transition-colors hover:bg-[#2a2a31] hover:text-white"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Active Now Panel */}
        <aside className="custom-scroll hidden w-[340px] shrink-0 overflow-y-auto border-r border-white/[0.06] bg-[#1a1a1e] p-5 lg:block">
          <h2 className="font-display text-lg font-bold text-[#f2f3f5]">نشط الآن</h2>

          {activeVoiceItems.length === 0 ? (
            <div className="mt-4 rounded-xl border border-white/[0.06] bg-[#202024] p-6 text-center">
              <div className="text-sm font-bold text-[#f2f3f5]">الأمور هادئة حالياً...</div>
              <p className="mt-1.5 text-xs leading-5 text-[#949ba4]">
                عندما يبدأ أحد الأصدقاء نشاطاً — مثل التحدث في غرفة صوتية أو مشاركة الشاشة — سيظهر
                هنا!
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {activeVoiceItems.map((item) => (
                <div
                  key={item.participant.uid}
                  className="rounded-xl border border-white/[0.06] bg-[#202024] p-3.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      src={item.participant.photoURL}
                      name={item.participant.displayName}
                      size="sm"
                      status="online"
                      ringColor="border-[#202024]"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {item.participant.displayName}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[#949ba4]">
                        <Volume2 className="h-3 w-3 text-[#23a55a]" />
                        <span className="truncate">{item.channelName}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
