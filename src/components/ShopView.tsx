import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  Coins,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Leaf,
  Loader2,
  Moon,
  PawPrint,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  Ticket,
  Wand2,
  X,
} from 'lucide-react';
import { EquippedCosmetics } from '../lib/preferences';
import {
  SHOP_ITEMS,
  ShopCategory,
  ShopColorGroup,
  ShopItem,
  ShopThemeTag,
  UserRewardsDoc,
} from '../lib/shopCatalog';
import { UserPublicProfile } from '../types/chat';
import { Avatar } from './Avatar';
import { AvatarDecorationOverlay, BundleShowcasePreview } from './AvatarDecoration';
import { MajlisEmojiGlyph } from './MessageContent';

type TopShopNav = 'featured' | 'browse' | 'orbs' | 'games';
type SortOption = 'recent' | 'price_asc' | 'price_desc' | 'discount';

interface ShopViewProps {
  profile: UserPublicProfile;
  rewards: UserRewardsDoc;
  cosmetics: EquippedCosmetics;
  isSiteOwner?: boolean;
  onOpenGiveCoins?: () => void;
  onOpenCoupons?: () => void;
  onBuyShopItem: (itemId: string) => Promise<void>;
  onEquipShopItem: (itemId: string, category: ShopCategory, variant?: string) => Promise<void>;
  onUnequipCosmetic: (kind: 'decoration' | 'nameplate' | 'effect') => void;
}

const COLOR_SWATCHES: Array<{ key: ShopColorGroup; label: string; hex: string }> = [
  { key: 'purple', label: 'بنفسجي', hex: '#9b59b6' },
  { key: 'blue', label: 'أزرق', hex: '#3b82f6' },
  { key: 'green', label: 'أخضر', hex: '#22c55e' },
  { key: 'brown', label: 'بني', hex: '#8b4513' },
  { key: 'yellow', label: 'أصفر', hex: '#eab308' },
  { key: 'orange', label: 'برتقالي', hex: '#f97316' },
  { key: 'red', label: 'أحمر', hex: '#ef4444' },
  { key: 'pink', label: 'وردي', hex: '#ec4899' },
  { key: 'white', label: 'أبيض', hex: '#f1f5f9' },
  { key: 'dark', label: 'داكن', hex: '#1e1f24' },
];

const THEME_TAGS: Array<{
  key: ShopThemeTag;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { key: 'anime', label: 'أنمي', icon: Sparkles },
  { key: 'gaming', label: 'ألعاب', icon: Gamepad2 },
  { key: 'cute', label: 'لطيف ومريح', icon: Heart },
  { key: 'scifi', label: 'خيال علمي', icon: Flame },
  { key: 'fantasy', label: 'خيال', icon: Wand2 },
  { key: 'animals', label: 'حيوانات', icon: PawPrint },
  { key: 'nature', label: 'طبيعة', icon: Leaf },
  { key: 'movies', label: 'أفلام ومغامرة', icon: Film },
  { key: 'dark', label: 'داكن وغامض', icon: Moon },
];

const ITEM_TYPE_FILTERS: Array<{ key: ShopCategory; label: string }> = [
  { key: 'decoration', label: 'إطارات الأفاتار' },
  { key: 'nameplate', label: 'أشرطة الاسم' },
  { key: 'effect', label: 'تأثيرات الملف' },
  { key: 'bundle', label: 'الحزم (Bundles)' },
  { key: 'theme', label: 'الخلفيات' },
  { key: 'badge', label: 'الأيقونات' },
  { key: 'emoji', label: 'الإيموجيات' },
];

const HERO_SLIDES = [
  {
    id: 'legends',
    eyebrow: 'تشكيلة الأساطير',
    title: 'تشكيلة اللهب والأساطير الجديدة',
    subtitle: 'حزم 3 قطع وقطعتين مع إطارات الدرع والرعد واللهب الأخضر.',
    bg: 'bg-[radial-gradient(ellipse_at_25%_50%,rgba(34,197,94,0.42),transparent_55%),radial-gradient(ellipse_at_75%_30%,rgba(234,179,8,0.34),transparent_58%),linear-gradient(90deg,#0f1d14_0%,#1c2416_50%,#0e1612_100%)]',
    filterTag: 'movies' as ShopThemeTag,
  },
  {
    id: 'ears',
    eyebrow: 'مجموعة الآذان اللطيفة',
    title: 'القطة، الثعلب، الراكون ونمر الثلج',
    subtitle: 'زيّن صورتك بألطف الأذنين والفيونكات والذيل الفروي مع أشرطة اسم متناسقة.',
    bg: 'bg-[radial-gradient(ellipse_at_25%_45%,rgba(244,114,182,0.36),transparent_55%),radial-gradient(ellipse_at_75%_55%,rgba(168,85,247,0.3),transparent_55%),linear-gradient(90deg,#231524_0%,#1a1626_55%,#121216_100%)]',
    filterTag: 'cute' as ShopThemeTag,
  },
  {
    id: 'cosmic',
    eyebrow: 'موسم السديم والطاقة',
    title: 'البطاقات المتوهجة والسديم البنفسجي',
    subtitle: 'إطارات طاقة مستقبلية وأشرطة اسم كونية تظهر مباشرة على حسابك.',
    bg: 'bg-[radial-gradient(ellipse_at_30%_40%,rgba(56,189,248,0.36),transparent_55%),radial-gradient(ellipse_at_75%_55%,rgba(147,51,234,0.38),transparent_58%),linear-gradient(90deg,#0f1c2e_0%,#1e1435_55%,#121216_100%)]',
    filterTag: 'scifi' as ShopThemeTag,
  },
];

const WISHLIST_KEY_PREFIX = 'majlis_shop_wishlist_v1_';

function loadWishlist(uid: string): string[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(`${WISHLIST_KEY_PREFIX}${uid}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWishlist(uid: string, list: string[]): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${WISHLIST_KEY_PREFIX}${uid}`, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export const ShopView: React.FC<ShopViewProps> = ({
  profile,
  rewards,
  cosmetics,
  isSiteOwner = false,
  onOpenGiveCoins,
  onOpenCoupons,
  onBuyShopItem,
  onEquipShopItem,
  onUnequipCosmetic,
}) => {
  const [topNav, setTopNav] = useState<TopShopNav>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [showFilters, setShowFilters] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [heroIndex, setHeroIndex] = useState(0);

  // Filter states
  const [selectedTypes, setSelectedTypes] = useState<ShopCategory[]>([]);
  const [selectedColors, setSelectedColors] = useState<ShopColorGroup[]>([]);
  const [selectedThemes, setSelectedThemes] = useState<ShopThemeTag[]>([]);
  const [onlyOrbs, setOnlyOrbs] = useState(false);
  const [onlyCollabs, setOnlyCollabs] = useState(false);
  const [onlyWishlist, setOnlyWishlist] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => loadWishlist(profile.uid));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [variantMap, setVariantMap] = useState<Record<string, string>>({});

  useEffect(() => {
    setWishlist(loadWishlist(profile.uid));
  }, [profile.uid]);

  const toggleWishlist = (itemId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      saveWishlist(profile.uid, next);
      return next;
    });
  };

  const toggleArrayValue = <T,>(arr: T[], val: T, setter: React.Dispatch<React.SetStateAction<T[]>>) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const clearFilters = () => {
    setSelectedTypes([]);
    setSelectedColors([]);
    setSelectedThemes([]);
    setOnlyOrbs(false);
    setOnlyCollabs(false);
    setOnlyWishlist(false);
    setSearchQuery('');
  };

  const hasActiveFilters =
    selectedTypes.length > 0 ||
    selectedColors.length > 0 ||
    selectedThemes.length > 0 ||
    onlyOrbs ||
    onlyCollabs ||
    onlyWishlist ||
    searchQuery.trim().length > 0;

  const isOwned = (item: ShopItem): boolean => {
    if (item.freeStarter) return true;
    if (rewards.ownedItems.includes(item.id)) return true;
    if (item.bundleItems && item.bundleItems.every((bid) => rewards.ownedItems.includes(bid))) {
      return true;
    }
    return false;
  };

  const isEquipped = (item: ShopItem): boolean => {
    if (item.category === 'theme') return rewards.equippedTheme === item.id;
    if (item.category === 'badge') return rewards.equippedBadge === item.id;
    if (item.category === 'decoration') return cosmetics.decorationId === item.id;
    if (item.category === 'nameplate') return cosmetics.nameplateId === item.id;
    if (item.category === 'effect') return cosmetics.effectId === item.id;
    if (item.category === 'bundle' && item.bundleItems) {
      return item.bundleItems.some(
        (id) =>
          cosmetics.decorationId === id ||
          cosmetics.nameplateId === id ||
          cosmetics.effectId === id
      );
    }
    return false;
  };

  const displayedItems = useMemo(() => {
    let list = [...SHOP_ITEMS];

    // Top Nav scopes
    if (topNav === 'featured') {
      list = list.filter((i) => i.section === 'featured' || i.section === 'ears');
    } else if (topNav === 'orbs') {
      list = list.filter((i) => i.orbsEligible !== false);
    } else if (topNav === 'games') {
      list = list.filter((i) => i.isCollab || i.themeTags?.includes('gaming'));
    }

    // Search
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.shortLabel || '').toLowerCase().includes(q)
      );
    }

    // Sidebar filters
    if (selectedTypes.length > 0) {
      list = list.filter((i) => selectedTypes.includes(i.category));
    }
    if (selectedColors.length > 0) {
      list = list.filter((i) => i.colorGroup && selectedColors.includes(i.colorGroup));
    }
    if (selectedThemes.length > 0) {
      list = list.filter(
        (i) => i.themeTags && selectedThemes.some((t) => i.themeTags!.includes(t))
      );
    }
    if (onlyOrbs) {
      list = list.filter((i) => i.orbsEligible !== false);
    }
    if (onlyCollabs) {
      list = list.filter((i) => Boolean(i.isCollab));
    }
    if (onlyWishlist) {
      list = list.filter((i) => wishlist.includes(i.id));
    }

    // Sort
    list.sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'discount') return (b.discountPercent || 0) - (a.discountPercent || 0);
      return (b.addedOrder || 0) - (a.addedOrder || 0);
    });

    return list;
  }, [
    topNav,
    searchQuery,
    selectedTypes,
    selectedColors,
    selectedThemes,
    onlyOrbs,
    onlyCollabs,
    onlyWishlist,
    wishlist,
    sortBy,
  ]);

  const activeSlide = HERO_SLIDES[heroIndex % HERO_SLIDES.length];
  const equippedNameplateItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === cosmetics.nameplateId) || null,
    [cosmetics.nameplateId]
  );

  const renderCard = (item: ShopItem) => {
    const owned = isOwned(item);
    const equipped = isEquipped(item);
    const canAfford = rewards.coins >= item.price;
    const busy = busyId === item.id;
    const liked = wishlist.includes(item.id);
    const selectedVariant = variantMap[item.id] || item.variants?.[0]?.id || '';

    return (
      <div
        key={item.id}
        className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-white/[0.07] bg-[#1e1f24] transition-all duration-200 hover:-translate-y-0.5 hover:border-white/[0.18] hover:shadow-2xl"
      >
        {/* Artwork Preview */}
        <div
          className={`relative flex h-[178px] w-full items-center justify-center overflow-hidden border-b border-white/[0.05] ${
            item.previewBg || 'bg-[#1a1a1f]'
          }`}
        >
          {item.category === 'bundle' && <BundleShowcasePreview bundleId={item.id} />}

          {item.category === 'decoration' && (
            <div className="relative h-24 w-24 rounded-full bg-[#3f4147] shadow-2xl ring-1 ring-white/10">
              <div className="flex h-full w-full items-center justify-center rounded-full text-2xl font-bold text-[#949ba4]">
                {profile.displayName.trim().slice(0, 1) || 'م'}
              </div>
              <AvatarDecorationOverlay decorationId={item.id} variant={selectedVariant} />
            </div>
          )}

          {item.category === 'nameplate' && (
            <div className="mx-3 flex h-12 w-full items-center gap-2.5 rounded-xl border border-white/15 px-3 shadow-xl">
              <Avatar
                src={profile.photoURL}
                name={profile.displayName}
                size="sm"
                status={profile.status}
                ringColor="border-[#18181b]"
              />
              <span className="truncate text-sm font-bold text-white drop-shadow">
                {profile.displayName}
              </span>
            </div>
          )}

          {item.category === 'effect' && (
            <div className="flex h-28 w-24 flex-col items-center justify-center rounded-xl border border-white/20 bg-black/35 p-2 shadow-2xl">
              <Avatar src={profile.photoURL} name={profile.displayName} size="md" />
              <div className="mt-2 h-1.5 w-14 rounded bg-white/40" />
              <div className="mt-1 h-1.5 w-9 rounded bg-white/20" />
            </div>
          )}

          {item.category === 'theme' && (
            <span className="rounded-lg bg-black/55 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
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
              className="flex h-16 w-16 items-center justify-center rounded-2xl border shadow-lg"
            >
              <MajlisEmojiGlyph id={item.id} className="h-8 w-8" />
            </div>
          )}

          {item.category === 'emoji' && (
            <span
              style={{
                borderColor: `${item.color}66`,
                backgroundColor: `${item.color}22`,
                color: item.color,
              }}
              className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold shadow-lg"
            >
              <MajlisEmojiGlyph id={item.id} className="h-5 w-5" />
              <span>{item.shortLabel || item.name}</span>
            </span>
          )}

          {/* Wishlist Heart */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleWishlist(item.id);
            }}
            title={liked ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            aria-label={liked ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
            className={`absolute top-2.5 left-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 backdrop-blur-sm transition-all ${
              liked ? 'text-rose-400 opacity-100' : 'text-white/75 opacity-0 hover:text-white group-hover:opacity-100'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
          </button>

          {equipped && (
            <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#5865f2] px-2 py-0.5 text-[10px] font-bold text-white shadow">
              <Check className="h-3 w-3" />
              <span>مفعّل</span>
            </span>
          )}
        </div>

        {/* Bottom Details & Actions */}
        <div className="flex flex-1 flex-col justify-between p-3.5">
          <div>
            <h3 className="truncate text-[13.5px] font-bold text-white">{item.name}</h3>
            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
                  {item.price === 0 ? (
                    <span className="text-[#23a55a]">مجاني</span>
                  ) : (
                    <>
                      <Coins className="h-3.5 w-3.5 text-amber-400" />
                      <span className="tabular-nums">{item.price}</span>
                    </>
                  )}
                </span>
                {item.discountPercent && (
                  <span className="text-[11px] font-bold text-[#23a55a]">
                    (-{item.discountPercent}%)
                  </span>
                )}
              </div>

              {item.variants && item.variants.length > 0 && (
                <div className="flex items-center gap-1 rounded-full bg-[#121214] p-0.5">
                  {item.variants.map((v) => {
                    const active = (selectedVariant || item.variants![0].id) === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        title={v.label}
                        onClick={(e) => {
                          e.stopPropagation();
                          setVariantMap((prev) => ({ ...prev, [item.id]: v.id }));
                          if (equipped) {
                            onEquipShopItem(item.id, item.category, v.id);
                          }
                        }}
                        style={{ backgroundColor: v.color }}
                        className={`h-4 w-4 rounded-full transition-transform ${
                          active ? 'scale-110 ring-2 ring-white' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3">
            {!owned ? (
              <button
                type="button"
                disabled={busy || !canAfford}
                onClick={async () => {
                  setBusyId(item.id);
                  try {
                    await onBuyShopItem(item.id);
                    if (
                      item.category === 'decoration' ||
                      item.category === 'nameplate' ||
                      item.category === 'effect' ||
                      item.category === 'bundle'
                    ) {
                      await onEquipShopItem(item.id, item.category, selectedVariant);
                    }
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="flex w-full items-center justify-center rounded-lg bg-[#5865f2] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#2a2a2f] disabled:text-[#72767d]"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'شراء الآن'}
              </button>
            ) : item.category === 'emoji' ? (
              <span className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#23a55a]/15 px-3 py-1.5 text-xs font-bold text-[#23a55a]">
                <Check className="h-3.5 w-3.5" />
                <span>مملوك</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusyId(item.id);
                  try {
                    if (
                      equipped &&
                      (item.category === 'decoration' ||
                        item.category === 'nameplate' ||
                        item.category === 'effect')
                    ) {
                      onUnequipCosmetic(item.category);
                    } else {
                      await onEquipShopItem(item.id, item.category, selectedVariant);
                    }
                  } finally {
                    setBusyId(null);
                  }
                }}
                className={`flex w-full items-center justify-center rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  equipped
                    ? 'bg-[#23a55a]/20 text-[#6ee7b7] hover:bg-[#da373c]/25 hover:text-red-300'
                    : 'bg-[#2b2d31] text-white hover:bg-[#5865f2]'
                }`}
              >
                {equipped
                  ? item.category === 'decoration' ||
                    item.category === 'nameplate' ||
                    item.category === 'effect'
                    ? 'إزالة'
                    : 'مفعّل'
                  : 'لبس / تفعيل'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#121214]">
      {/* Top Shop Navigation Bar (matches Discord Shop Browse header) */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] bg-[#121214] px-3 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:gap-4">
          <div className="flex shrink-0 items-center gap-2 text-white">
            <Store className="h-5 w-5" />
          </div>
          <nav className="flex items-center gap-0.5 sm:gap-2">
            {(
              [
                { key: 'featured', label: 'المميز' },
                { key: 'browse', label: 'تصفّح' },
                { key: 'orbs', label: 'متجر الكوينز' },
                { key: 'games', label: 'الألعاب والتعاونات' },
              ] as const
            ).map((tab) => {
              const active = topNav === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setTopNav(tab.key)}
                  className={`relative whitespace-nowrap px-2.5 py-3 text-xs font-semibold transition-colors sm:text-[13px] ${
                    active ? 'text-white' : 'text-[#949ba4] hover:text-[#dbdee1]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-white" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Search the Shop */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#949ba4]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في المتجر..."
              className="h-8 w-52 rounded-lg border border-white/[0.08] bg-[#1e1f24] pr-8 pl-7 text-xs text-white placeholder-[#72767d] outline-none focus:border-[#5865f2]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 left-2 -translate-y-1/2 text-[#949ba4] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Wishlist toggle */}
          <button
            type="button"
            onClick={() => setOnlyWishlist((v) => !v)}
            title="المفضلة"
            aria-label="المفضلة"
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              onlyWishlist
                ? 'border-rose-400/50 bg-rose-500/20 text-rose-300'
                : 'border-white/[0.08] bg-[#1e1f24] text-[#dbdee1] hover:bg-[#2a2a2f]'
            }`}
          >
            <Heart className={`h-4 w-4 ${onlyWishlist ? 'fill-current' : ''}`} />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Owner Give/Remove Coins & Nitro Shortcut */}
          {isSiteOwner && onOpenGiveCoins && (
            <button
              type="button"
              onClick={onOpenGiveCoins}
              title="منح أو سحب الكوينز والنيترو"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 text-xs font-bold text-amber-300 transition-colors hover:bg-amber-400 hover:text-[#121214]"
            >
              <Coins className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">كوينز / نيترو</span>
            </button>
          )}

          {/* Coupons button for everyone */}
          {onOpenCoupons && (
            <button
              type="button"
              onClick={onOpenCoupons}
              title="تفعيل كوبون هدية"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-purple-400/35 bg-purple-500/15 px-2.5 text-xs font-bold text-purple-200 transition-colors hover:bg-purple-500 hover:text-white"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">كوبون</span>
            </button>
          )}

          {/* Coins Balance Chip */}
          <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1e1f24] px-2.5 text-xs font-bold text-amber-400">
            <Coins className="h-3.5 w-3.5" />
            <span className="tabular-nums">{rewards.coins}</span>
          </div>
        </div>
      </header>

      {/* Main Content Split: Collapsible Filter Sidebar + Grid Area */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Scrollable Grid & Banner Area */}
        <div className="custom-scroll flex-1 overflow-y-auto px-5 py-4 pb-16">
          {/* Mobile Search */}
          <div className="relative mb-3 md:hidden">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#949ba4]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في المتجر..."
              className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#1e1f24] pr-8 pl-3 text-xs text-white placeholder-[#72767d] outline-none focus:border-[#5865f2]"
            />
          </div>

          {/* Sort & Filter Toggle Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {/* Live compact equipped preview */}
            <div
              className={`flex items-center gap-2.5 rounded-xl border border-white/[0.08] px-3 py-1.5 ${
                equippedNameplateItem?.previewBg || 'bg-[#1a1b20]'
              }`}
            >
              <Avatar
                src={profile.photoURL}
                name={profile.displayName}
                size="sm"
                status={profile.status}
                ringColor="border-[#1a1b20]"
                decorationId={cosmetics.decorationId}
                decorationVariant={cosmetics.decorationVariant}
              />
              <span className="text-xs font-bold text-white drop-shadow">
                {profile.displayName}
              </span>
              {(cosmetics.decorationId || cosmetics.nameplateId || cosmetics.effectId) && (
                <button
                  type="button"
                  onClick={() => {
                    onUnequipCosmetic('decoration');
                    onUnequipCosmetic('nameplate');
                    onUnequipCosmetic('effect');
                  }}
                  title="إزالة الزينة"
                  className="rounded-full bg-black/40 p-1 text-white/75 hover:bg-black/70 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[#949ba4]">ترتيب حسب:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-9 rounded-lg border border-white/[0.08] bg-[#1e1f24] px-3 text-xs font-semibold text-white outline-none focus:border-[#5865f2]"
              >
                <option value="recent">الأحدث إضافة</option>
                <option value="price_asc">السعر: الأقل أولاً</option>
                <option value="price_desc">السعر: الأعلى أولاً</option>
                <option value="discount">الأعلى خصماً</option>
              </select>

              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#2a2b31] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#35363e]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{showFilters ? 'إخفاء الفلاتر' : 'إظهار الفلاتر'}</span>
              </button>
            </div>
          </div>

          {/* Hero Promo Carousel Banner */}
          <div
            className={`relative mb-5 overflow-hidden rounded-2xl border border-white/[0.08] px-6 py-7 shadow-xl transition-all ${activeSlide.bg}`}
          >
            <div className="max-w-lg">
              <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300 backdrop-blur-sm">
                <Sparkles className="h-3 w-3" />
                <span>{activeSlide.eyebrow}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
                {activeSlide.title}
              </h2>
              <p className="mt-1.5 text-xs leading-5 text-[#e2e8f0]/90">
                {activeSlide.subtitle}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedThemes([activeSlide.filterTag]);
                  setTopNav('browse');
                }}
                className="mt-3.5 rounded-lg bg-white px-3.5 py-1.5 text-xs font-bold text-[#121214] hover:bg-white/90"
              >
                تصفّح التشكيلة
              </button>
            </div>

            <button
              type="button"
              onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
              aria-label="الشريحة التالية"
              className="absolute top-1/2 left-4 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-black/80"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setHeroIndex(idx)}
                  aria-label={s.title}
                  className={`h-1.5 rounded-full transition-all ${
                    heroIndex % HERO_SLIDES.length === idx
                      ? 'w-5 bg-white'
                      : 'w-1.5 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Active Filters Chips */}
          {hasActiveFilters && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#949ba4]">
                عدد النتائج: <strong className="text-white">{displayedItems.length}</strong>
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg bg-white/[0.08] px-2.5 py-1 text-[11px] font-semibold text-[#dbdee1] hover:bg-white/[0.15]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>مسح الفلاتر</span>
              </button>
            </div>
          )}

          {/* 4-Column Product Grid */}
          {displayedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#1a1b20] p-12 text-center">
              <Store className="mx-auto mb-3 h-10 w-10 text-[#949ba4]" />
              <div className="text-sm font-bold text-white">لا توجد عناصر مطابقة للفلاتر الحالية</div>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-bold text-white hover:bg-[#4752c4]"
              >
                إعادة ضبط الفلاتر
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {displayedItems.map(renderCard)}
            </div>
          )}
        </div>

        {/* Collapsible Filter Sidebar (overlay drawer on mobile, side column on desktop) */}
        {showFilters && (
          <>
            <div
              className="fixed inset-0 z-30 bg-black/60 lg:hidden"
              onClick={() => setShowFilters(false)}
              aria-hidden="true"
            />
            <aside className="custom-scroll fixed inset-y-0 left-0 z-40 w-[260px] max-w-[85vw] shrink-0 overflow-y-auto border-s border-white/[0.08] bg-[#141518] p-4 shadow-2xl lg:static lg:z-auto lg:w-[235px] lg:border-white/[0.06] lg:shadow-none">
              <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3 lg:hidden">
                <span className="text-sm font-bold text-white">تصفية المتجر</span>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  aria-label="إغلاق الفلاتر"
                  className="rounded-lg p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-6">
              {/* Item Type */}
              <div>
                <div className="mb-2.5 text-xs font-bold text-white">نوع العنصر</div>
                <div className="space-y-2">
                  {ITEM_TYPE_FILTERS.map((t) => {
                    const checked = selectedTypes.includes(t.key);
                    return (
                      <label
                        key={t.key}
                        className="flex cursor-pointer items-center gap-2.5 text-xs text-[#dbdee1] hover:text-white"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayValue(selectedTypes, t.key, setSelectedTypes)}
                          className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                        />
                        <span>{t.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Show Only */}
              <div>
                <div className="mb-2.5 text-xs font-bold text-white">عرض فقط</div>
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#dbdee1] hover:text-white">
                    <input
                      type="checkbox"
                      checked={onlyOrbs}
                      onChange={(e) => setOnlyOrbs(e.target.checked)}
                      className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                    />
                    <span>متاح بالكوينز</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#dbdee1] hover:text-white">
                    <input
                      type="checkbox"
                      checked={onlyCollabs}
                      onChange={(e) => setOnlyCollabs(e.target.checked)}
                      className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                    />
                    <span>التعاونات والأساطير</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#dbdee1] hover:text-white">
                    <input
                      type="checkbox"
                      checked={onlyWishlist}
                      onChange={(e) => setOnlyWishlist(e.target.checked)}
                      className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                    />
                    <span>المفضلة فقط</span>
                  </label>
                </div>
              </div>

              {/* Color Swatches */}
              <div>
                <div className="mb-2.5 text-xs font-bold text-white">اللون</div>
                <div className="grid grid-cols-5 gap-2">
                  {COLOR_SWATCHES.map((sw) => {
                    const active = selectedColors.includes(sw.key);
                    return (
                      <button
                        key={sw.key}
                        type="button"
                        title={sw.label}
                        onClick={() => toggleArrayValue(selectedColors, sw.key, setSelectedColors)}
                        style={{ backgroundColor: sw.hex }}
                        className={`h-8 w-8 rounded-full border transition-transform ${
                          active
                            ? 'scale-110 border-white ring-2 ring-[#5865f2]'
                            : 'border-white/20 opacity-85 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Theme Tags */}
              <div>
                <div className="mb-2.5 text-xs font-bold text-white">الطابع / الثيم</div>
                <div className="flex flex-wrap gap-1.5">
                  {THEME_TAGS.map((tag) => {
                    const Icon = tag.icon;
                    const active = selectedThemes.includes(tag.key);
                    return (
                      <button
                        key={tag.key}
                        type="button"
                        onClick={() => toggleArrayValue(selectedThemes, tag.key, setSelectedThemes)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? 'border-[#5865f2] bg-[#5865f2] text-white'
                            : 'border-white/[0.1] bg-[#1e1f24] text-[#dbdee1] hover:border-white/[0.25] hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{tag.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              </div>
            </aside>
          </>
        )}
      </div>
    </div>
  );
};
