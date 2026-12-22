import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Film,
  Flame,
  Gamepad2,
  Heart,
  Layers,
  LayoutGrid,
  Leaf,
  Loader2,
  Moon,
  Package,
  Palette,
  PawPrint,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Store,
  Ticket,
  UserCheck,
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

type TopShopNav = 'featured' | 'browse' | 'owned' | 'orbs' | 'games';
type SortOption = 'recent' | 'price_asc' | 'price_desc' | 'discount';
type QuickCategoryKey = 'all' | ShopCategory;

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

const QUICK_CATEGORIES: Array<{
  key: QuickCategoryKey;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { key: 'all', label: 'الكل', icon: LayoutGrid },
  { key: 'bundle', label: 'الحزم', icon: Layers },
  { key: 'decoration', label: 'الإطارات', icon: Sparkles },
  { key: 'nameplate', label: 'أشرطة الاسم', icon: UserCheck },
  { key: 'effect', label: 'التأثيرات', icon: Wand2 },
  { key: 'theme', label: 'الخلفيات', icon: Palette },
  { key: 'badge', label: 'الشارات', icon: Award },
  { key: 'emoji', label: 'الإيموجيات', icon: Smile },
];

const ITEM_TYPE_FILTERS: Array<{ key: ShopCategory; label: string }> = [
  { key: 'bundle', label: 'الحزم (Bundles)' },
  { key: 'decoration', label: 'إطارات الأفاتار' },
  { key: 'nameplate', label: 'أشرطة الاسم' },
  { key: 'effect', label: 'تأثيرات الملف' },
  { key: 'theme', label: 'الخلفيات' },
  { key: 'badge', label: 'الأيقونات' },
  { key: 'emoji', label: 'الإيموجيات' },
];

const CATEGORY_LABELS: Record<ShopCategory, string> = {
  bundle: 'حزمة متكاملة',
  decoration: 'إطار أفاتار',
  nameplate: 'شريط اسم',
  effect: 'تأثير ملف شخصي',
  theme: 'خلفية محادثة',
  badge: 'أيقونة ملف',
  emoji: 'إيموجي مجلس',
};

const HERO_SLIDES: Array<{
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  actionLabel: string;
  filterTag: ShopThemeTag;
  previewDecos: string[];
  featuredItemId: string;
  surfaceClass: string;
}> = [
  {
    id: 'expansion',
    eyebrow: 'تشكيلة مميزة',
    title: 'حزم الساكورا، التنين والمجرة',
    subtitle: 'معاينة فورية لكل إطار وشريط اسم وتأثير على بطاقة حسابك قبل الشراء.',
    actionLabel: 'عرض التشكيلة',
    filterTag: 'anime',
    previewDecos: ['deco_sakura', 'deco_dragon', 'deco_galaxy'],
    featuredItemId: 'bundle_sakura',
    surfaceClass: 'bg-gradient-to-l from-[#1c1622] via-[#18171c] to-[#121624]',
  },
  {
    id: 'legends',
    eyebrow: 'مجموعة الأساطير',
    title: 'تشكيلة اللهب والدرع والرعد',
    subtitle: 'حزم من قطعتين أو 3 قطع بتصميم متناسق يظهر مباشرة في الدردشة والملف الشخصي.',
    actionLabel: 'تصفّح المجموعة',
    filterTag: 'movies',
    previewDecos: ['deco_doom_flame', 'deco_shield', 'deco_thunder'],
    featuredItemId: 'bundle_doom',
    surfaceClass: 'bg-gradient-to-l from-[#131d17] via-[#17191d] to-[#141a24]',
  },
  {
    id: 'ears',
    eyebrow: 'مجموعة الآذان اللطيفة',
    title: 'القطة، الثعلب، الراكون والباندا',
    subtitle: 'إطارات مرحة وأشرطة اسم هادئة يمكنك تجربة ألوانها والتبديل بينها في أي لحظة.',
    actionLabel: 'عرض الآذان',
    filterTag: 'cute',
    previewDecos: ['deco_ribbon_kitten', 'deco_fox', 'deco_panda'],
    featuredItemId: 'bundle_raccoon',
    surfaceClass: 'bg-gradient-to-l from-[#1e161d] via-[#18171c] to-[#141b16]',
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
  const [quickCategory, setQuickCategory] = useState<QuickCategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [showFilters, setShowFilters] = useState(false);
  const [showMyLook, setShowMyLook] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);

  // Filter states
  const [selectedTypes, setSelectedTypes] = useState<ShopCategory[]>([]);
  const [selectedColors, setSelectedColors] = useState<ShopColorGroup[]>([]);
  const [selectedThemes, setSelectedThemes] = useState<ShopThemeTag[]>([]);
  const [onlyAffordable, setOnlyAffordable] = useState(false);
  const [onlyCollabs, setOnlyCollabs] = useState(false);
  const [onlyWishlist, setOnlyWishlist] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => loadWishlist(profile.uid));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [variantMap, setVariantMap] = useState<Record<string, string>>({});
  const [previewItem, setPreviewItem] = useState<ShopItem | null>(null);

  useEffect(() => {
    setWishlist(loadWishlist(profile.uid));
  }, [profile.uid]);

  useEffect(() => {
    if (!previewItem && !showMyLook) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPreviewItem(null);
        setShowMyLook(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewItem, showMyLook]);

  const toggleWishlist = (itemId: string) => {
    setWishlist((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      saveWishlist(profile.uid, next);
      return next;
    });
  };

  const toggleArrayValue = <T,>(
    arr: T[],
    val: T,
    setter: React.Dispatch<React.SetStateAction<T[]>>
  ) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const clearFilters = () => {
    setQuickCategory('all');
    setSelectedTypes([]);
    setSelectedColors([]);
    setSelectedThemes([]);
    setOnlyAffordable(false);
    setOnlyCollabs(false);
    setOnlyWishlist(false);
    setSearchQuery('');
    setSortBy('recent');
  };

  const activeFilterCount =
    selectedTypes.length +
    selectedColors.length +
    selectedThemes.length +
    (onlyAffordable ? 1 : 0) +
    (onlyCollabs ? 1 : 0) +
    (onlyWishlist ? 1 : 0);

  const hasActiveFilters =
    quickCategory !== 'all' ||
    activeFilterCount > 0 ||
    searchQuery.trim().length > 0 ||
    sortBy !== 'recent';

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

  const ownedCount = useMemo(
    () => SHOP_ITEMS.filter((i) => isOwned(i)).length,
    [rewards.ownedItems]
  );

  const displayedItems = useMemo(() => {
    let list = [...SHOP_ITEMS];

    // Top Nav scopes
    if (topNav === 'featured') {
      list = list.filter((i) => i.section === 'featured' || i.section === 'ears');
    } else if (topNav === 'owned') {
      list = list.filter((i) => isOwned(i));
    } else if (topNav === 'orbs') {
      list = list.filter((i) => i.orbsEligible !== false);
    } else if (topNav === 'games') {
      list = list.filter((i) => i.isCollab || i.themeTags?.includes('gaming'));
    }

    // Quick category pill bar
    if (quickCategory !== 'all') {
      list = list.filter((i) => i.category === quickCategory);
    }

    // Search
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          (i.shortLabel || '').toLowerCase().includes(q) ||
          CATEGORY_LABELS[i.category].toLowerCase().includes(q)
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
    if (onlyAffordable) {
      list = list.filter((i) => isOwned(i) || i.price <= rewards.coins);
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
    quickCategory,
    searchQuery,
    selectedTypes,
    selectedColors,
    selectedThemes,
    onlyAffordable,
    onlyCollabs,
    onlyWishlist,
    wishlist,
    sortBy,
    rewards.coins,
    rewards.ownedItems,
  ]);

  // Curated shelves when browsing cleanly with no active filters
  const showSectionedShelves =
    (topNav === 'browse' || topNav === 'featured') && !hasActiveFilters;

  const shelves = useMemo(() => {
    if (!showSectionedShelves) return [];
    const byOrder = (items: ShopItem[]) =>
      [...items].sort((a, b) => (b.addedOrder || 0) - (a.addedOrder || 0));

    return [
      {
        id: 'bundle' as ShopCategory,
        title: 'الحزم المتكاملة',
        subtitle: 'إطار وشريط اسم وتأثير متناسقة بسعر أوفر',
        items: byOrder(displayedItems.filter((i) => i.category === 'bundle')),
        gridClass: 'grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3',
      },
      {
        id: 'decoration' as ShopCategory,
        title: 'إطارات الأفاتار',
        subtitle: 'زيّن صورتك الشخصية في القنوات والمكالمات',
        items: byOrder(displayedItems.filter((i) => i.category === 'decoration')),
        gridClass: 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
      },
      {
        id: 'nameplate' as ShopCategory,
        title: 'أشرطة الاسم',
        subtitle: 'تظهر مباشرة خلف اسمك في شريط الحساب',
        items: byOrder(displayedItems.filter((i) => i.category === 'nameplate')),
        gridClass: 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
      },
      {
        id: 'effect' as ShopCategory,
        title: 'تأثيرات الملف الشخصي',
        subtitle: 'تمنح بطاقة ملفك مظهراً مميزاً',
        items: byOrder(displayedItems.filter((i) => i.category === 'effect')),
        gridClass: 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3',
      },
      {
        id: 'theme' as ShopCategory,
        title: 'خلفيات المحادثة',
        subtitle: 'غيّر أجواء الغرف والرسائل الخاصة',
        items: byOrder(displayedItems.filter((i) => i.category === 'theme')),
        gridClass: 'grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
      },
      {
        id: 'badge' as ShopCategory,
        title: 'شارات الملف الشخصي',
        subtitle: 'أيقونة تظهر بجانب اسمك',
        items: byOrder(displayedItems.filter((i) => i.category === 'badge')),
        gridClass: 'grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4',
      },
      {
        id: 'emoji' as ShopCategory,
        title: 'إيموجيات مجلس الحصرية',
        subtitle: 'تُستخدم داخل المحادثات عبر منتقي الإيموجي',
        items: byOrder(displayedItems.filter((i) => i.category === 'emoji')),
        gridClass: 'grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6',
      },
    ].filter((s) => s.items.length > 0);
  }, [displayedItems, showSectionedShelves]);

  const activeSlide = HERO_SLIDES[heroIndex % HERO_SLIDES.length];
  const equippedDecoItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === cosmetics.decorationId) || null,
    [cosmetics.decorationId]
  );
  const equippedNameplateItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === cosmetics.nameplateId) || null,
    [cosmetics.nameplateId]
  );
  const equippedEffectItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === cosmetics.effectId) || null,
    [cosmetics.effectId]
  );
  const equippedBadgeItem = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === rewards.equippedBadge) || null,
    [rewards.equippedBadge]
  );
  const equippedCount =
    (equippedDecoItem ? 1 : 0) +
    (equippedNameplateItem ? 1 : 0) +
    (equippedEffectItem ? 1 : 0);

  const handleBuyAndEquip = async (item: ShopItem, selectedVariant: string) => {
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
  };

  const handleToggleEquip = async (item: ShopItem, selectedVariant: string, equipped: boolean) => {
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
  };

  const renderCard = (item: ShopItem, compact = false) => {
    const owned = isOwned(item);
    const equipped = isEquipped(item);
    const canAfford = rewards.coins >= item.price;
    const busy = busyId === item.id;
    const liked = wishlist.includes(item.id);
    const selectedVariant = variantMap[item.id] || item.variants?.[0]?.id || '';
    const isNewItem = (item.addedOrder || 0) >= 95;
    const isBundle = item.category === 'bundle';

    return (
      <div
        key={item.id}
        onClick={() => setPreviewItem(item)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setPreviewItem(item);
          }
        }}
        className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-[24px] border border-white/[0.07] bg-[#1a1b20] text-right transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-white/[0.2] hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865f2]"
      >
        {/* Artwork Preview Stage */}
        <div
          className={`relative flex w-full shrink-0 items-center justify-center overflow-hidden border-b border-white/[0.06] ${
            compact ? 'h-[118px]' : isBundle ? 'h-[190px]' : 'h-[164px]'
          } ${
            item.category === 'nameplate' ? 'bg-[#131418] px-3' : item.previewBg || 'bg-[#18191e]'
          }`}
        >
          {item.category === 'bundle' && <BundleShowcasePreview bundleId={item.id} />}

          {item.category === 'decoration' && (
            <div className="relative h-22 w-22 rounded-full bg-[#35373d] shadow-2xl ring-1 ring-white/10 transition-transform duration-200 group-hover:scale-105">
              <div className="flex h-full w-full items-center justify-center rounded-full text-xl font-bold text-[#c9cdd3]">
                {profile.displayName.trim().slice(0, 1) || 'م'}
              </div>
              <AvatarDecorationOverlay decorationId={item.id} variant={selectedVariant} />
            </div>
          )}

          {item.category === 'nameplate' && (
            <div
              className={`flex h-13 w-full items-center gap-2.5 rounded-xl border border-white/15 px-3 shadow-lg transition-transform duration-200 group-hover:scale-[1.02] ${
                item.previewBg || 'bg-[#1f2026]'
              }`}
            >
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
            <div className="flex h-28 w-24 flex-col items-center justify-center rounded-xl border border-white/20 bg-black/35 p-2 shadow-2xl transition-transform duration-200 group-hover:scale-105">
              <Avatar src={profile.photoURL} name={profile.displayName} size="md" />
              <div className="mt-2 h-1.5 w-14 rounded bg-white/40" />
              <div className="mt-1 h-1.5 w-9 rounded bg-white/20" />
            </div>
          )}

          {item.category === 'theme' && (
            <div className="flex w-[78%] flex-col gap-2 rounded-xl border border-white/10 bg-black/45 p-3 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <span className="h-5 w-5 rounded-full bg-white/25" />
                <span className="h-2 w-16 rounded-full bg-white/50" />
              </div>
              <div className="h-2 w-full rounded-full bg-white/20" />
              <div className="h-2 w-2/3 rounded-full bg-white/15" />
            </div>
          )}

          {item.category === 'badge' && (
            <div
              style={{
                borderColor: `${item.color}66`,
                backgroundColor: `${item.color}20`,
                color: item.color,
              }}
              className="flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg transition-transform duration-200 group-hover:scale-105"
            >
              <MajlisEmojiGlyph id={item.id} className="h-7 w-7" />
            </div>
          )}

          {item.category === 'emoji' && (
            <span
              style={{
                borderColor: `${item.color}66`,
                backgroundColor: `${item.color}22`,
                color: item.color,
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-bold shadow-lg transition-transform duration-200 group-hover:scale-105"
            >
              <MajlisEmojiGlyph id={item.id} className="h-4 w-4" />
              <span>{item.shortLabel || item.name}</span>
            </span>
          )}

          {/* Hover Preview Prompt */}
          {!compact && (
            <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/70 px-2 py-1 text-[10px] font-semibold text-white/95 opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
              <Eye className="h-3 w-3" />
              <span>معاينة</span>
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
            className={`absolute top-2 left-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 backdrop-blur-sm transition-all ${
              liked
                ? 'text-rose-400 opacity-100'
                : 'text-white/75 opacity-0 hover:text-white group-hover:opacity-100'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
          </button>

          {/* Single Quiet State Label */}
          {equipped ? (
            <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-[#5865f2] px-2 py-0.5 text-[10px] font-bold text-white shadow">
              <Check className="h-3 w-3" />
              <span>مفعّل</span>
            </span>
          ) : isNewItem && !owned && !compact ? (
            <span className="absolute top-2 right-2 rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-[#121214] shadow">
              جديد
            </span>
          ) : null}
        </div>

        {/* Clean Uniform Card Body */}
        <div className={`flex flex-1 flex-col justify-between ${compact ? 'p-2.5' : 'p-3.5'}`}>
          <div>
            {!compact && (
              <div className="flex items-center gap-1.5 text-[11px] text-[#949ba4]">
                <span className="truncate">{CATEGORY_LABELS[item.category]}</span>
                {item.pieceCount && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0 tabular-nums">{item.pieceCount} قطع</span>
                  </>
                )}
              </div>
            )}
            <h3
              className={`truncate font-bold text-white ${
                compact ? 'text-xs' : 'mt-0.5 text-[14px]'
              }`}
            >
              {item.name}
            </h3>

            {/* Price & Variant Row */}
            <div className="mt-1.5 flex items-center justify-between gap-2">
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
                {item.originalPrice && !compact && (
                  <span className="text-[11px] text-[#72767d] line-through tabular-nums">
                    {item.originalPrice}
                  </span>
                )}
                {item.discountPercent && !compact && (
                  <span className="text-[11px] font-bold text-[#23a55a] tabular-nums">
                    -{item.discountPercent}%
                  </span>
                )}
              </div>

              {item.variants && item.variants.length > 0 && !compact && (
                <div className="flex items-center gap-1 rounded-full bg-[#121216] p-0.5">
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

          {/* Primary Action */}
          <div className="mt-3">
            {!owned ? (
              <button
                type="button"
                disabled={busy || !canAfford}
                onClick={(e) => {
                  e.stopPropagation();
                  handleBuyAndEquip(item, selectedVariant);
                }}
                className="flex w-full items-center justify-center rounded-lg bg-[#5865f2] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#2a2b31] disabled:text-[#72767d]"
              >
                {busy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : canAfford ? (
                  'شراء'
                ) : (
                  compact ? 'رصيد غير كافٍ' : `ينقصك ${item.price - rewards.coins} كوينز`
                )}
              </button>
            ) : item.category === 'emoji' ? (
              <span className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#23a55a]/15 px-3 py-2 text-xs font-bold text-[#23a55a]">
                <Check className="h-3.5 w-3.5" />
                <span>مملوك</span>
              </span>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleEquip(item, selectedVariant, equipped);
                }}
                className={`flex w-full items-center justify-center rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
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
                  : 'تفعيل'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Dedicated "مظهري الحالي" (My Equipped Look) Modal
  const renderMyLookModal = () => {
    if (!showMyLook) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        onClick={() => setShowMyLook(false)}
        role="dialog"
        aria-modal="true"
        aria-label="مظهري الحالي"
      >
        <div
          className="relative w-full max-w-lg overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#18191d] shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3.5">
            <h3 className="text-sm font-bold text-white">مظهري الحالي في مجلس</h3>
            <button
              type="button"
              onClick={() => setShowMyLook(false)}
              aria-label="إغلاق"
              className="rounded-lg p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-5 p-5 sm:grid-cols-2">
            {/* Live Preview Card */}
            <div
              className={`flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/[0.1] p-4 ${
                equippedEffectItem?.previewBg || 'bg-[#121216]'
              }`}
            >
              <Avatar
                src={profile.photoURL}
                name={profile.displayName}
                size="xl"
                status={profile.status}
                ringColor="border-[#121216]"
                decorationId={cosmetics.decorationId}
                decorationVariant={cosmetics.decorationVariant}
              />
              <div
                className={`mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 px-3 py-1.5 ${
                  equippedNameplateItem?.previewBg || 'bg-white/[0.05]'
                }`}
              >
                <span className="truncate text-sm font-bold text-white drop-shadow">
                  {profile.displayName}
                </span>
                {equippedBadgeItem && (
                  <span style={{ color: equippedBadgeItem.color }}>
                    <MajlisEmojiGlyph id={equippedBadgeItem.id} className="h-4 w-4" />
                  </span>
                )}
              </div>
              <div className="mt-1.5 text-xs text-[#949ba4]">@{profile.username}</div>
            </div>

            {/* Individual Equipped Slots */}
            <div className="flex flex-col justify-between gap-2.5">
              {[
                {
                  kind: 'decoration' as const,
                  label: 'إطار الأفاتار',
                  item: equippedDecoItem,
                },
                {
                  kind: 'nameplate' as const,
                  label: 'شريط الاسم',
                  item: equippedNameplateItem,
                },
                {
                  kind: 'effect' as const,
                  label: 'تأثير الملف',
                  item: equippedEffectItem,
                },
              ].map((slot) => (
                <div
                  key={slot.kind}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-[#131418] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#949ba4]">{slot.label}</div>
                    <div className="truncate text-xs font-bold text-white">
                      {slot.item ? slot.item.name : 'لا يوجد'}
                    </div>
                  </div>
                  {slot.item ? (
                    <button
                      type="button"
                      onClick={() => onUnequipCosmetic(slot.kind)}
                      className="shrink-0 rounded-lg bg-[#da373c]/15 px-2.5 py-1 text-[11px] font-semibold text-red-300 transition-colors hover:bg-[#da373c]/30"
                    >
                      إزالة
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMyLook(false);
                        setTopNav('browse');
                        setQuickCategory(slot.kind);
                      }}
                      className="shrink-0 rounded-lg bg-white/[0.07] px-2.5 py-1 text-[11px] font-semibold text-[#dbdee1] transition-colors hover:bg-[#5865f2] hover:text-white"
                    >
                      اختر
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() => {
                  setShowMyLook(false);
                  setTopNav('owned');
                  setQuickCategory('all');
                }}
                className="mt-1 flex w-full items-center justify-center rounded-xl bg-[#5865f2] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#4752c4]"
              >
                عرض كل مملوكاتي ({ownedCount})
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Resolve live profile preview modal for any clicked item
  const renderPreviewModal = () => {
    if (!previewItem) return null;
    const item = previewItem;
    const owned = isOwned(item);
    const equipped = isEquipped(item);
    const canAfford = rewards.coins >= item.price;
    const busy = busyId === item.id;
    const liked = wishlist.includes(item.id);
    const selectedVariant = variantMap[item.id] || item.variants?.[0]?.id || '';

    const bundlePieces = (item.bundleItems || [])
      .map((id) => SHOP_ITEMS.find((x) => x.id === id))
      .filter(Boolean) as ShopItem[];

    let previewDeco = cosmetics.decorationId;
    let previewDecoVariant = cosmetics.decorationVariant;
    let previewPlate = cosmetics.nameplateId;
    let previewEffect = cosmetics.effectId;
    let previewBadge = rewards.equippedBadge;

    if (item.category === 'decoration') {
      previewDeco = item.id;
      previewDecoVariant = selectedVariant;
    } else if (item.category === 'nameplate') {
      previewPlate = item.id;
    } else if (item.category === 'effect') {
      previewEffect = item.id;
    } else if (item.category === 'badge') {
      previewBadge = item.id;
    } else if (item.category === 'bundle' && item.bundleItems) {
      for (const pid of item.bundleItems) {
        if (pid.startsWith('deco_')) {
          previewDeco = pid;
          previewDecoVariant = '';
        } else if (pid.startsWith('plate_')) {
          previewPlate = pid;
        } else if (pid.startsWith('effect_')) {
          previewEffect = pid;
        }
      }
    }

    const previewPlateItem = SHOP_ITEMS.find((i) => i.id === previewPlate);
    const previewEffectItem = SHOP_ITEMS.find((i) => i.id === previewEffect);
    const previewBadgeItem = SHOP_ITEMS.find((i) => i.id === previewBadge);

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        onClick={() => setPreviewItem(null)}
        role="dialog"
        aria-modal="true"
        aria-label={`معاينة ${item.name}`}
      >
        <div
          className="relative flex w-full max-w-2xl flex-col overflow-hidden rounded-[28px] border border-white/[0.1] bg-[#18191d] shadow-2xl md:flex-row"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => setPreviewItem(null)}
            aria-label="إغلاق المعاينة"
            className="absolute top-3 left-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white/80 transition-colors hover:bg-black/85 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Right/Main: Live Profile Preview Stage */}
          <div
            className={`relative flex min-h-[270px] flex-1 flex-col items-center justify-center p-6 ${
              item.category === 'theme'
                ? item.previewBg || 'bg-[#1a1a1e]'
                : previewEffectItem?.previewBg || 'bg-[#121216]'
            }`}
          >
            <div className="mb-3 text-[11px] font-semibold text-white/75">
              معاينة مباشرة على حسابك
            </div>

            {item.category === 'emoji' ? (
              <div className="w-full max-w-[270px] rounded-xl border border-white/10 bg-[#1a1b20]/90 p-3.5 shadow-2xl">
                <div className="flex items-start gap-2.5">
                  <Avatar
                    src={profile.photoURL}
                    name={profile.displayName}
                    size="sm"
                    decorationId={cosmetics.decorationId}
                    decorationVariant={cosmetics.decorationVariant}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white">{profile.displayName}</div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-[#e2e8f0]">
                      <span>أهلاً بالجميع!</span>
                      <span
                        style={{
                          borderColor: `${item.color}66`,
                          backgroundColor: `${item.color}22`,
                          color: item.color,
                        }}
                        className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-bold"
                      >
                        <MajlisEmojiGlyph id={item.id} className="h-3.5 w-3.5" />
                        <span>{item.shortLabel || item.name}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-[270px] overflow-hidden rounded-2xl border border-white/[0.12] bg-[#1b1c21]/92 shadow-2xl backdrop-blur-sm">
                <div
                  className={`h-16 w-full ${
                    previewEffectItem?.previewBg ||
                    previewPlateItem?.previewBg ||
                    'bg-gradient-to-l from-[#5865f2]/45 to-[#1e1f24]'
                  }`}
                />
                <div className="px-4 pb-4">
                  <div className="-mt-9 mb-2.5 flex items-end justify-between">
                    <Avatar
                      src={profile.photoURL}
                      name={profile.displayName}
                      size="xl"
                      status={profile.status}
                      ringColor="border-[#1b1c21]"
                      decorationId={previewDeco}
                      decorationVariant={previewDecoVariant}
                    />
                  </div>
                  <div
                    className={`flex items-center gap-2 rounded-xl border border-white/[0.08] px-2.5 py-1.5 ${
                      previewPlateItem?.previewBg || 'bg-white/[0.04]'
                    }`}
                  >
                    <span className="truncate text-sm font-bold text-white drop-shadow">
                      {profile.displayName}
                    </span>
                    {previewBadgeItem && (
                      <span
                        style={{ color: previewBadgeItem.color }}
                        title={previewBadgeItem.name}
                        className="shrink-0"
                      >
                        <MajlisEmojiGlyph id={previewBadgeItem.id} className="h-4 w-4" />
                      </span>
                    )}
                  </div>
                  <div className="mt-2 truncate text-xs text-[#949ba4]">
                    @{profile.username}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Left: Details & Purchase Module */}
          <div className="flex w-full flex-col justify-between border-t border-white/[0.06] p-5 md:w-[270px] md:border-t-0 md:border-r">
            <div>
              <div className="text-[11px] font-semibold text-[#949ba4]">
                {CATEGORY_LABELS[item.category]}
                {item.isCollab ? ' · إصدار خاص' : ''}
              </div>
              <h3 className="mt-1 text-lg font-bold text-white">{item.name}</h3>
              <p className="mt-2 text-xs leading-6 text-[#cbd5e1]">{item.description}</p>

              <div className="mt-4 flex items-center gap-2 border-y border-white/[0.06] py-3">
                {item.price === 0 ? (
                  <span className="text-base font-bold text-[#23a55a]">مجاني</span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-lg font-bold text-white">
                    <Coins className="h-5 w-5 text-amber-400" />
                    <span className="tabular-nums">{item.price}</span>
                  </span>
                )}
                {item.originalPrice && (
                  <span className="text-xs text-[#72767d] line-through tabular-nums">
                    {item.originalPrice}
                  </span>
                )}
                {item.discountPercent && (
                  <span className="text-xs font-bold text-[#23a55a] tabular-nums">
                    وفّر {item.discountPercent}%
                  </span>
                )}
              </div>

              {item.variants && item.variants.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 text-xs font-semibold text-[#dbdee1]">الخيارات المتاحة:</div>
                  <div className="flex flex-wrap gap-2">
                    {item.variants.map((v) => {
                      const active = (selectedVariant || item.variants![0].id) === v.id;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setVariantMap((prev) => ({ ...prev, [item.id]: v.id }));
                            if (equipped) {
                              onEquipShopItem(item.id, item.category, v.id);
                            }
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-white bg-white/10 text-white'
                              : 'border-white/10 bg-[#121216] text-[#949ba4] hover:text-white'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{ backgroundColor: v.color }}
                          />
                          <span>{v.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {bundlePieces.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 text-xs font-semibold text-[#dbdee1]">
                    محتويات الحزمة ({bundlePieces.length} قطع):
                  </div>
                  <div className="space-y-1.5">
                    {bundlePieces.map((piece) => {
                      const pieceOwned = isOwned(piece);
                      return (
                        <div
                          key={piece.id}
                          className="flex items-center justify-between gap-2 text-xs text-[#cbd5e1]"
                        >
                          <span className="truncate">{piece.name}</span>
                          {pieceOwned ? (
                            <span className="shrink-0 text-[10px] font-bold text-[#23a55a]">
                              مملوك
                            </span>
                          ) : (
                            <span className="shrink-0 text-[10px] text-[#949ba4] tabular-nums">
                              {piece.price}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-5 space-y-2">
              {!owned ? (
                <button
                  type="button"
                  disabled={busy || !canAfford}
                  onClick={() => handleBuyAndEquip(item, selectedVariant)}
                  className="flex w-full items-center justify-center rounded-xl bg-[#5865f2] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#2a2b31] disabled:text-[#72767d]"
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : canAfford ? (
                    item.price === 0 ? 'احصل عليه مجاناً' : `شراء مقابل ${item.price} كوينز`
                  ) : (
                    `ينقصك ${item.price - rewards.coins} كوينز`
                  )}
                </button>
              ) : item.category === 'emoji' ? (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#23a55a]/15 px-4 py-2.5 text-xs font-bold text-[#23a55a]">
                  <Check className="h-4 w-4" />
                  <span>مملوك — متاح في منتقي الإيموجي</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleToggleEquip(item, selectedVariant, equipped)}
                  className={`flex w-full items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition-colors ${
                    equipped
                      ? 'bg-[#23a55a]/20 text-[#6ee7b7] hover:bg-[#da373c]/25 hover:text-red-300'
                      : 'bg-[#5865f2] text-white hover:bg-[#4752c4]'
                  }`}
                >
                  {equipped
                    ? item.category === 'decoration' ||
                      item.category === 'nameplate' ||
                      item.category === 'effect'
                      ? 'إزالة من الحساب'
                      : 'مفعّل حالياً'
                    : 'لبس وتفعيل الآن'}
                </button>
              )}

              <button
                type="button"
                onClick={() => toggleWishlist(item.id)}
                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  liked
                    ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                    : 'border-white/[0.1] bg-white/[0.04] text-[#dbdee1] hover:bg-white/[0.08]'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
                <span>{liked ? 'في المفضلة' : 'أضف للمفضلة'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Removable active filter chips
  const renderActiveFilterChips = () => {
    const chips: Array<{ key: string; label: string; onRemove: () => void }> = [];
    if (quickCategory !== 'all') {
      chips.push({
        key: `q-${quickCategory}`,
        label: CATEGORY_LABELS[quickCategory],
        onRemove: () => setQuickCategory('all'),
      });
    }
    selectedTypes.forEach((t) =>
      chips.push({
        key: `t-${t}`,
        label: CATEGORY_LABELS[t],
        onRemove: () => setSelectedTypes((prev) => prev.filter((x) => x !== t)),
      })
    );
    selectedThemes.forEach((th) => {
      const found = THEME_TAGS.find((x) => x.key === th);
      chips.push({
        key: `th-${th}`,
        label: found?.label || th,
        onRemove: () => setSelectedThemes((prev) => prev.filter((x) => x !== th)),
      });
    });
    selectedColors.forEach((c) => {
      const found = COLOR_SWATCHES.find((x) => x.key === c);
      chips.push({
        key: `c-${c}`,
        label: found?.label || c,
        onRemove: () => setSelectedColors((prev) => prev.filter((x) => x !== c)),
      });
    });
    if (onlyAffordable) {
      chips.push({
        key: 'affordable',
        label: 'ضمن رصيدي',
        onRemove: () => setOnlyAffordable(false),
      });
    }
    if (onlyCollabs) {
      chips.push({
        key: 'collabs',
        label: 'التعاونات',
        onRemove: () => setOnlyCollabs(false),
      });
    }
    if (onlyWishlist) {
      chips.push({
        key: 'wishlist',
        label: 'المفضلة',
        onRemove: () => setOnlyWishlist(false),
      });
    }
    if (chips.length === 0 && !searchQuery.trim()) return null;

    return (
      <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-white/[0.06] pb-3.5">
        <span className="text-xs text-[#949ba4] tabular-nums">
          {displayedItems.length} نتيجة
        </span>
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={chip.onRemove}
            className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#1e1f24] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:border-white/30 hover:bg-[#2a2b31]"
          >
            <span>{chip.label}</span>
            <X className="h-3 w-3 text-[#949ba4]" />
          </button>
        ))}
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-[#949ba4] transition-colors hover:text-white"
        >
          <RotateCcw className="h-3 w-3" />
          <span>مسح الكل</span>
        </button>
      </div>
    );
  };

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#121214] md:rounded-[24px] md:border md:border-white/[0.06]">
      {/* Clean Single-Row Top Header */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#121214] px-3 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto sm:gap-5">
          <div className="flex shrink-0 items-center gap-2 text-white">
            <Store className="h-5 w-5" />
            <span className="hidden text-sm font-bold whitespace-nowrap sm:inline">المتجر</span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            {(
              [
                { key: 'browse', label: 'تصفّح' },
                { key: 'featured', label: 'المميز' },
                { key: 'owned', label: `مملوكاتي (${ownedCount})` },
                { key: 'games', label: 'الألعاب والتعاونات' },
              ] as const
            ).map((tab) => {
              const active = topNav === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setTopNav(tab.key);
                    setQuickCategory('all');
                  }}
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
          {/* Owner Coins Shortcut */}
          {isSiteOwner && onOpenGiveCoins && (
            <button
              type="button"
              onClick={onOpenGiveCoins}
              title="منح أو سحب الكوينز والنيترو"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#1e1f24] px-2.5 text-xs font-semibold text-amber-300 transition-colors hover:bg-[#2a2b31]"
            >
              <Coins className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">إدارة الرصيد</span>
            </button>
          )}

          {/* Coupons */}
          {onOpenCoupons && (
            <button
              type="button"
              onClick={onOpenCoupons}
              title="تفعيل كوبون هدية"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#1e1f24] px-2.5 text-xs font-semibold text-[#dbdee1] transition-colors hover:bg-[#2a2b31] hover:text-white"
            >
              <Ticket className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">كوبون</span>
            </button>
          )}

          {/* Wishlist */}
          <button
            type="button"
            onClick={() => setOnlyWishlist((v) => !v)}
            title="المفضلة"
            aria-label="المفضلة"
            className={`relative flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              onlyWishlist
                ? 'border-rose-400/50 bg-rose-500/20 text-rose-300'
                : 'border-white/[0.08] bg-[#1e1f24] text-[#dbdee1] hover:bg-[#2a2b31]'
            }`}
          >
            <Heart className={`h-4 w-4 ${onlyWishlist ? 'fill-current' : ''}`} />
            {wishlist.length > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white tabular-nums">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Balance */}
          <div className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1e1f24] px-2.5 text-xs font-bold text-amber-400">
            <Coins className="h-3.5 w-3.5" />
            <span className="tabular-nums">{rewards.coins}</span>
          </div>
        </div>
      </header>

      {/* Main Content Split */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Scrollable Storefront Area */}
        <div className="custom-scroll flex-1 overflow-y-auto px-4 py-4 pb-16 sm:px-6">
          <div className="mx-auto max-w-[1280px]">
            {/* Workspace Toolbar: Search + My Look + Sort + Filter Button */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {/* Search Input */}
                <div className="relative min-w-0 flex-1 max-w-sm">
                  <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#949ba4]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث عن إطار، حزمة، شريط اسم..."
                    className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#1a1b20] pr-9 pl-8 text-xs text-white placeholder-[#72767d] outline-none focus:border-[#5865f2]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="مسح البحث"
                      className="absolute top-1/2 left-2.5 -translate-y-1/2 text-[#949ba4] hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Interactive "مظهري الحالي" Button */}
                <button
                  type="button"
                  onClick={() => setShowMyLook(true)}
                  className="hidden h-9 shrink-0 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#1a1b20] px-2.5 transition-colors hover:border-white/20 hover:bg-[#222329] sm:inline-flex"
                >
                  <Avatar
                    src={profile.photoURL}
                    name={profile.displayName}
                    size="xs"
                    decorationId={cosmetics.decorationId}
                    decorationVariant={cosmetics.decorationVariant}
                  />
                  <span className="text-xs font-semibold text-white">مظهري</span>
                  {equippedCount > 0 && (
                    <span className="text-[11px] text-[#949ba4] tabular-nums">
                      ({equippedCount})
                    </span>
                  )}
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="ترتيب العناصر"
                  className="h-9 rounded-lg border border-white/[0.08] bg-[#1a1b20] px-3 text-xs font-semibold text-white outline-none focus:border-[#5865f2]"
                >
                  <option value="recent">الأحدث إضافة</option>
                  <option value="price_asc">السعر: الأقل أولاً</option>
                  <option value="price_desc">السعر: الأعلى أولاً</option>
                  <option value="discount">الأعلى خصماً</option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowFilters((v) => !v)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                    showFilters || activeFilterCount > 0
                      ? 'border-[#5865f2]/60 bg-[#5865f2]/15 text-white'
                      : 'border-white/[0.08] bg-[#1a1b20] text-[#dbdee1] hover:bg-[#24252b] hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>الفلاتر</span>
                  {activeFilterCount > 0 && (
                    <span className="rounded bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Split Hero Banner with Live SVG Showcase Artwork */}
            {topNav !== 'owned' && !searchQuery.trim() && (
              <div
                className={`relative mb-5 overflow-hidden rounded-[28px] border border-white/[0.08] shadow-xl ${activeSlide.surfaceClass}`}
              >
                <div className="grid grid-cols-1 items-center gap-6 px-6 py-6 sm:px-10 md:grid-cols-[1.25fr_1fr] md:py-8">
                  <div>
                    <div className="text-[11px] font-semibold text-[#949ba4]">
                      {activeSlide.eyebrow}
                    </div>
                    <h2 className="mt-1.5 max-w-md font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
                      {activeSlide.title}
                    </h2>
                    <p className="mt-2 max-w-md text-xs leading-6 text-[#cbd5e1]">
                      {activeSlide.subtitle}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedThemes([activeSlide.filterTag]);
                          setTopNav('browse');
                          setQuickCategory('all');
                        }}
                        className="rounded-lg bg-white px-4 py-2 text-xs font-bold text-[#121214] transition-colors hover:bg-white/90"
                      >
                        {activeSlide.actionLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = SHOP_ITEMS.find(
                            (i) => i.id === activeSlide.featuredItemId
                          );
                          if (target) setPreviewItem(target);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/[0.12]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>معاينة الحزمة</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Avatar Decoration Trio Preview */}
                  <div className="hidden items-center justify-center gap-6 md:flex">
                    {activeSlide.previewDecos.map((decoId, idx) => (
                      <div
                        key={decoId}
                        className={`relative flex items-center justify-center rounded-full bg-[#2a2b31] shadow-2xl ring-1 ring-white/10 transition-transform duration-300 ${
                          idx === 1 ? 'h-22 w-22 scale-110' : 'h-16 w-16 opacity-90'
                        }`}
                      >
                        <span className="font-display text-lg font-bold text-[#d1d5db]">
                          {profile.displayName.trim().slice(0, 1) || 'م'}
                        </span>
                        <AvatarDecorationOverlay decorationId={decoId} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Carousel Controls */}
                <div className="flex items-center justify-between border-t border-white/[0.05] px-4 py-2 sm:px-6">
                  <div className="flex items-center gap-1.5">
                    {HERO_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={s.title}
                        className={`h-1.5 rounded-full transition-all ${
                          heroIndex % HERO_SLIDES.length === idx
                            ? 'w-6 bg-white'
                            : 'w-1.5 bg-white/30 hover:bg-white/55'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                      }
                      aria-label="الشريحة السابقة"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#cbd5e1] transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length)}
                      aria-label="الشريحة التالية"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#cbd5e1] transition-colors hover:bg-white/[0.08] hover:text-white"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Category Segmented Strip */}
            <div className="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1">
              {QUICK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = quickCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setQuickCategory(cat.key)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-white/25 bg-white text-[#121214]'
                        : 'border-white/[0.07] bg-[#1a1b20] text-[#cbd5e1] hover:border-white/[0.16] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Filter Chips */}
            {renderActiveFilterChips()}

            {/* Content: Sectioned Storefront Shelves OR Filtered Grid */}
            {displayedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#18191e] p-12 text-center">
                {topNav === 'owned' ? (
                  <Package className="mx-auto mb-3 h-10 w-10 text-[#949ba4]" />
                ) : (
                  <Store className="mx-auto mb-3 h-10 w-10 text-[#949ba4]" />
                )}
                <div className="text-sm font-bold text-white">
                  {topNav === 'owned' && !hasActiveFilters
                    ? 'لا توجد عناصر مملوكة إضافية بعد'
                    : 'لا توجد عناصر مطابقة لبحثك أو فلاترك'}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearFilters();
                    if (topNav === 'owned') setTopNav('browse');
                  }}
                  className="mt-4 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-bold text-white hover:bg-[#4752c4]"
                >
                  {topNav === 'owned' && !hasActiveFilters ? 'تصفّح المتجر' : 'إعادة ضبط الفلاتر'}
                </button>
              </div>
            ) : showSectionedShelves ? (
              <div className="space-y-9">
                {shelves.map((shelf) => (
                  <section key={shelf.id}>
                    <div className="mb-3.5 flex items-end justify-between gap-3 border-b border-white/[0.06] pb-2.5">
                      <div>
                        <h3 className="text-base font-bold text-white">{shelf.title}</h3>
                        <p className="mt-0.5 text-xs text-[#949ba4]">{shelf.subtitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setQuickCategory(shelf.id)}
                        className="shrink-0 text-xs font-semibold text-[#cbd5e1] transition-colors hover:text-white"
                      >
                        عرض الكل ({shelf.items.length})
                      </button>
                    </div>
                    <div className={`grid ${shelf.gridClass}`}>
                      {shelf.items.map((item) =>
                        renderCard(item, shelf.id === 'emoji' || shelf.id === 'badge')
                      )}
                    </div>
                  </section>
                ))}
              </div>
            ) : (
              <div
                className={`grid gap-4 ${
                  quickCategory === 'emoji' || quickCategory === 'badge'
                    ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'
                    : quickCategory === 'bundle'
                      ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                }`}
              >
                {displayedItems.map((item) =>
                  renderCard(
                    item,
                    quickCategory === 'emoji' || quickCategory === 'badge'
                  )
                )}
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Filter Drawer */}
        {showFilters && (
          <>
            <div
              className="fixed inset-0 z-30 bg-black/60 lg:hidden"
              onClick={() => setShowFilters(false)}
              aria-hidden="true"
            />
            <aside className="custom-scroll fixed inset-y-0 left-0 z-40 w-[268px] max-w-[85vw] shrink-0 overflow-y-auto border-s border-white/[0.08] bg-[#141518] p-4 shadow-2xl lg:static lg:z-auto lg:w-[244px] lg:border-white/[0.06] lg:shadow-none">
              <div className="mb-4 flex items-center justify-between border-b border-white/[0.06] pb-3">
                <span className="text-xs font-bold text-white">تصفية النتائج</span>
                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="text-[11px] font-semibold text-[#949ba4] hover:text-white"
                    >
                      مسح
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    aria-label="إغلاق الفلاتر"
                    className="rounded-lg p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-6">
                {/* Item Type */}
                <div>
                  <div className="mb-2.5 text-xs font-bold text-white">نوع العنصر</div>
                  <div className="space-y-2">
                    {ITEM_TYPE_FILTERS.map((t) => {
                      const checked = selectedTypes.includes(t.key);
                      const count = SHOP_ITEMS.filter((i) => i.category === t.key).length;
                      return (
                        <label
                          key={t.key}
                          className="flex cursor-pointer items-center justify-between gap-2 text-xs text-[#dbdee1] hover:text-white"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                toggleArrayValue(selectedTypes, t.key, setSelectedTypes)
                              }
                              className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                            />
                            <span>{t.label}</span>
                          </span>
                          <span className="text-[11px] text-[#72767d] tabular-nums">{count}</span>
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
                        checked={onlyAffordable}
                        onChange={(e) => setOnlyAffordable(e.target.checked)}
                        className="h-4 w-4 rounded border-white/25 bg-[#121214] accent-[#5865f2]"
                      />
                      <span>ضمن رصيدي الحالي</span>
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
                          onClick={() =>
                            toggleArrayValue(selectedColors, sw.key, setSelectedColors)
                          }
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
                  <div className="mb-2.5 text-xs font-bold text-white">الطابع</div>
                  <div className="flex flex-wrap gap-1.5">
                    {THEME_TAGS.map((tag) => {
                      const Icon = tag.icon;
                      const active = selectedThemes.includes(tag.key);
                      return (
                        <button
                          key={tag.key}
                          type="button"
                          onClick={() =>
                            toggleArrayValue(selectedThemes, tag.key, setSelectedThemes)
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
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

      {/* Live Preview & My Look Modals */}
      {renderPreviewModal()}
      {renderMyLookModal()}
    </div>
  );
};
