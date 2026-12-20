import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Gift,
  Headphones,
  Loader2,
  Lock,
  MessageCircle,
  MonitorUp,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  Volume2,
} from 'lucide-react';
import { FoundUserSummary } from '../lib/firestoreActions';
import {
  formatRemainingTime,
  NitroGrantDoc,
  QUEST_DEFINITIONS,
  SHOP_ITEMS,
  ShopCategory,
  UserRewardsDoc,
} from '../lib/shopCatalog';
import {
  ChannelDoc,
  DmThreadDoc,
  UserPublicProfile,
  VoiceParticipantDoc,
} from '../types/chat';
import { Avatar } from './Avatar';
import { HomeSection } from './DmSidebar';
import { MajlisEmojiGlyph } from './MessageContent';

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
  onEquipShopItem: (itemId: string, category: ShopCategory) => Promise<void>;
  onClaimQuest: (questId: string) => Promise<void>;
  onGrantNitro: (targetUid: string, active: boolean, durationMs: number) => Promise<void>;
  onOpenShop: () => void;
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
  onClaimQuest,
  onGrantNitro,
  onOpenShop,
}) => {
  const [friendTab, setFriendTab] = useState<'all' | 'online' | 'add'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundUser, setFoundUser] = useState<FoundUserSummary | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Shop state
  const [shopFilter, setShopFilter] = useState<'all' | ShopCategory>('all');
  const [shopBusyId, setShopBusyId] = useState<string | null>(null);

  // Quest state
  const [claimingId, setClaimingId] = useState<string | null>(null);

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
      };
    });
  }, [threads, profile.uid]);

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
      <div className="flex min-w-0 flex-1 flex-col bg-[#1a1a1e]">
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
                <div className="mb-3 flex items-center gap-2 text-amber-400">
                  <ShieldCheck className="h-5 w-5" />
                  <h3 className="font-display text-base font-bold">
                    لوحة تحكم صاحب الموقع (منح وإيقاف النيترو)
                  </h3>
                </div>
                <p className="mb-4 text-xs text-[#949ba4]">
                  أنت فقط من يستطيع اختيار المستخدمين المسموح لهم ببث 1080p وتفعيل النيترو أو إيقافه عنهم.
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
                          <button
                            type="button"
                            onClick={() => onGrantNitro(g.uid, !g.active, g.active ? 0 : nitroDuration)}
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                              g.active
                                ? 'bg-[#da373c]/20 text-[#f23f43] hover:bg-[#da373c] hover:text-white'
                                : 'bg-[#23a55a]/20 text-[#23a55a] hover:bg-[#23a55a] hover:text-white'
                            }`}
                          >
                            {g.active ? 'إيقاف' : 'تفعيل'}
                          </button>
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

  // ==================== SHOP SECTION (THEMES, ICONS & EXCLUSIVE EMOJIS) ====================
  if (section === 'shop') {
    const filteredItems =
      shopFilter === 'all' ? SHOP_ITEMS : SHOP_ITEMS.filter((i) => i.category === shopFilter);

    return (
      <div className="flex min-w-0 flex-1 flex-col bg-[#1a1a1e]">
        <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-5">
          <div className="flex items-center gap-2.5">
            <Store className="h-5 w-5 text-[#f2f3f5]" />
            <h1 className="font-display text-[15px] font-bold text-[#f2f3f5]">متجر مجلس</h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#202024] px-3 py-1 text-xs font-bold text-amber-400">
            <Coins className="h-3.5 w-3.5" />
            <span className="tabular-nums">{rewards.coins} كوينز</span>
          </div>
        </header>

        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-4xl">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-gradient-to-l from-[#2b1f44]/60 to-[#202024] p-4">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  هدايا المتجر: خلفيات، أيقونات، وإيموجيات مجلس الخاصة
                </h2>
                <p className="mt-1 text-xs text-[#b5bac1]">
                  أنجز المهام لتحصل على الكوينز واشترِ الخلفيات والأيقونات وإيموجيات الرسائل (الإيموجيات الخارجية من لوحة المفاتيح ممنوعة).
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: 'الكل' },
                    { key: 'theme', label: 'الخلفيات' },
                    { key: 'badge', label: 'الأيقونات' },
                    { key: 'emoji', label: 'الإيموجيات' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setShopFilter(tab.key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      shopFilter === tab.key
                        ? 'bg-[#5865f2] text-white'
                        : 'bg-[#121214] text-[#949ba4] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
                const owned = item.freeStarter || rewards.ownedItems.includes(item.id);
                const equipped =
                  (item.category === 'theme' && rewards.equippedTheme === item.id) ||
                  (item.category === 'badge' && rewards.equippedBadge === item.id);
                const canAfford = rewards.coins >= item.price;
                const busy = shopBusyId === item.id;

                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/[0.07] bg-[#202024] p-4 transition-colors hover:border-white/[0.15]"
                  >
                    <div>
                      {/* Preview */}
                      <div
                        className={`mb-3 flex h-24 items-center justify-center rounded-xl border border-white/[0.06] ${
                          item.category === 'theme' && item.previewBg
                            ? item.previewBg
                            : 'bg-[#121214]'
                        }`}
                      >
                        {item.category === 'theme' && (
                          <span className="rounded-lg bg-black/50 px-3 py-1 text-xs font-semibold text-white">
                            معاينة الخلفية
                          </span>
                        )}
                        {item.category === 'badge' && (
                          <div
                            style={{
                              borderColor: `${item.color}66`,
                              backgroundColor: `${item.color}20`,
                              color: item.color,
                            }}
                            className="flex h-12 w-12 items-center justify-center rounded-2xl border"
                          >
                            <MajlisEmojiGlyph id={item.id} className="h-6 w-6" />
                          </div>
                        )}
                        {item.category === 'emoji' && (
                          <span
                            style={{
                              borderColor: `${item.color}66`,
                              backgroundColor: `${item.color}22`,
                              color: item.color,
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold"
                          >
                            <MajlisEmojiGlyph id={item.id} className="h-4 w-4" />
                            <span>{item.shortLabel || item.name}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">{item.name}</h3>
                        <span className="shrink-0 rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-[#b5bac1]">
                          {item.category === 'theme'
                            ? 'خلفية'
                            : item.category === 'badge'
                              ? 'أيقونة'
                              : 'إيموجي'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-[#949ba4]">{item.description}</p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                        {item.price === 0 ? (
                          <span className="text-[#23a55a]">مجاني</span>
                        ) : (
                          <>
                            <Coins className="h-3.5 w-3.5" />
                            <span className="tabular-nums">{item.price}</span>
                          </>
                        )}
                      </span>

                      {!owned ? (
                        <button
                          type="button"
                          disabled={busy || !canAfford}
                          onClick={async () => {
                            setShopBusyId(item.id);
                            try {
                              await onBuyShopItem(item.id);
                            } finally {
                              setShopBusyId(null);
                            }
                          }}
                          className="rounded-lg bg-[#5865f2] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#2a2a2f] disabled:text-[#72767d]"
                        >
                          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'شراء'}
                        </button>
                      ) : item.category === 'emoji' ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#23a55a]/15 px-3 py-1 text-xs font-semibold text-[#23a55a]">
                          <Check className="h-3.5 w-3.5" />
                          <span>مملوك</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={busy || equipped}
                          onClick={async () => {
                            setShopBusyId(item.id);
                            try {
                              await onEquipShopItem(item.id, item.category);
                            } finally {
                              setShopBusyId(null);
                            }
                          }}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            equipped
                              ? 'bg-[#23a55a]/20 text-[#23a55a]'
                              : 'bg-[#2a2a2f] text-white hover:bg-[#5865f2]'
                          }`}
                        >
                          {equipped ? 'مفعّل' : 'استخدام'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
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
      <div className="flex min-w-0 flex-1 flex-col bg-[#1a1a1e]">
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
    <div className="flex min-w-0 flex-1 flex-col bg-[#1a1a1e]">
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
            متصل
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
                    <Avatar src={foundUser.photoURL} name={foundUser.displayName} size="md" ringColor="border-[#202024]" />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-white">
                        {foundUser.displayName}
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
              <div className="mb-2 text-[11px] font-semibold tracking-wide text-[#949ba4]">
                {friendTab === 'online' ? 'متصل' : 'جميع الأصدقاء'} — {friendsList.length}
              </div>
              {friendsList.map((f) => (
                <div
                  key={f.threadId}
                  className="flex items-center justify-between gap-3 rounded-xl border-t border-white/[0.05] px-3 py-3 transition-colors hover:bg-[#242429]"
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
                    />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#f2f3f5]">
                        {f.displayName}
                      </div>
                      <div className="truncate text-xs text-[#949ba4]">
                        {f.lastMessageText || 'متصل'}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectThread(f.threadId)}
                    title="فتح المحادثة"
                    aria-label="فتح المحادثة"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#121214] text-[#b5bac1] transition-colors hover:text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </button>
                </div>
              ))}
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
