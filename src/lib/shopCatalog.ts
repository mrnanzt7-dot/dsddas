import { Timestamp } from 'firebase/firestore';

export const SITE_OWNER_EMAIL = 'mrnanzt7@gmail.com';
export const QUEST_NITRO_DURATION_MS = 10 * 60 * 1000; // 10 minutes free Nitro reward

export type ShopCategory =
  | 'theme'
  | 'badge'
  | 'emoji'
  | 'decoration'
  | 'nameplate'
  | 'effect'
  | 'bundle';

export type ShopColorGroup =
  | 'purple'
  | 'blue'
  | 'green'
  | 'brown'
  | 'yellow'
  | 'orange'
  | 'red'
  | 'pink'
  | 'white'
  | 'dark';

export type ShopThemeTag =
  | 'anime'
  | 'gaming'
  | 'cute'
  | 'scifi'
  | 'fantasy'
  | 'animals'
  | 'nature'
  | 'movies'
  | 'dark';

export interface ShopVariant {
  id: string;
  label: string;
  color: string;
}

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  previewBg?: string;
  token?: string;
  color: string;
  colorGroup?: ShopColorGroup;
  themeTags?: ShopThemeTag[];
  shortLabel?: string;
  freeStarter?: boolean;
  section?: 'featured' | 'ears' | 'classic';
  bundleItems?: string[]; // IDs granted when buying a bundle
  variants?: ShopVariant[];
  pieceCount?: number;
  isCollab?: boolean;
  orbsEligible?: boolean;
  addedOrder?: number;
}

export interface UserRewardsDoc {
  uid: string;
  coins: number;
  callSeconds: number;
  messagesSent: number;
  invitesSent: number;
  claimedQuests: string[];
  ownedItems: string[];
  equippedTheme: string;
  equippedBadge: string;
  tempNitroUntilMs: number;
  updatedAt?: Timestamp;
}

export interface NitroGrantDoc {
  uid: string;
  active: boolean;
  expiresAtMs: number; // 0 = permanent
  grantedBy: string;
  updatedAt?: Timestamp;
}

export function defaultUserRewards(uid: string): UserRewardsDoc {
  return {
    uid,
    coins: 0,
    callSeconds: 0,
    messagesSent: 0,
    invitesSent: 0,
    claimedQuests: [],
    ownedItems: ['theme_default', 'emoji_hi'],
    equippedTheme: 'theme_default',
    equippedBadge: '',
    tempNitroUntilMs: 0,
  };
}

export const SHOP_ITEMS: ShopItem[] = [
  // ==================== FEATURED BUNDLES & HERO DECORATIONS ====================
  {
    id: 'bundle_doom',
    category: 'bundle',
    section: 'featured',
    name: 'حزمة اللهب الأخضر (3 قطع)',
    description: 'إطار اللهب الأخضر بالسلاسل + شريط اسم زمردي + تأثير ملف ملكي.',
    price: 320,
    originalPrice: 360,
    discountPercent: 11,
    pieceCount: 3,
    bundleItems: ['deco_doom_flame', 'plate_doom_flame', 'effect_doom_flame'],
    color: '#22c55e',
    colorGroup: 'green',
    themeTags: ['fantasy', 'movies', 'dark'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 100,
    previewBg: 'bg-[radial-gradient(circle_at_60%_45%,rgba(34,197,94,0.28),transparent_62%),linear-gradient(135deg,#0f1c14_0%,#15171a_100%)]',
  },
  {
    id: 'bundle_shield',
    category: 'bundle',
    section: 'featured',
    name: 'حزمة الدرع الفولاذي (قطعتان)',
    description: 'إطار الأجنحة الفولاذية المضيئة + شريط اسم بالدرع النجمي.',
    price: 220,
    originalPrice: 235,
    discountPercent: 6,
    pieceCount: 2,
    bundleItems: ['deco_shield', 'plate_shield'],
    color: '#3b82f6',
    colorGroup: 'blue',
    themeTags: ['movies', 'gaming', 'scifi'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 99,
    previewBg: 'bg-[radial-gradient(circle_at_50%_42%,rgba(59,130,246,0.24),transparent_62%),linear-gradient(135deg,#181c26_0%,#15161a_100%)]',
  },
  {
    id: 'bundle_thunder',
    category: 'bundle',
    section: 'featured',
    name: 'حزمة مطرقة الرعد (قطعتان)',
    description: 'صواعق كهربائية زرقاء مع مطرقة مضيئة + شريط اسم البرق.',
    price: 220,
    originalPrice: 235,
    discountPercent: 6,
    pieceCount: 2,
    bundleItems: ['deco_thunder', 'plate_thunder'],
    color: '#38bdf8',
    colorGroup: 'blue',
    themeTags: ['fantasy', 'movies', 'gaming'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 98,
    previewBg: 'bg-[radial-gradient(circle_at_50%_42%,rgba(56,189,248,0.28),transparent_62%),linear-gradient(135deg,#12202c_0%,#14161a_100%)]',
  },
  {
    id: 'bundle_nightcrawler',
    category: 'bundle',
    section: 'featured',
    name: 'حزمة السديم البنفسجي (قطعتان)',
    description: 'هالة الضباب البنفسجي المتحركة + شريط اسم مجري متوهج.',
    price: 220,
    originalPrice: 235,
    discountPercent: 6,
    pieceCount: 2,
    bundleItems: ['deco_night_mist', 'plate_night_mist'],
    color: '#a855f7',
    colorGroup: 'purple',
    themeTags: ['fantasy', 'scifi', 'dark'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 97,
    previewBg: 'bg-[radial-gradient(circle_at_50%_40%,rgba(168,85,247,0.3),transparent_62%),linear-gradient(135deg,#191326_0%,#141418_100%)]',
  },
  {
    id: 'deco_doom_flame',
    category: 'decoration',
    section: 'featured',
    name: 'إطار اللهب الأخضر',
    description: 'هالة نار زمردية مشتعلة مع ميداليات معدنية متدلية.',
    price: 140,
    color: '#22c55e',
    colorGroup: 'green',
    themeTags: ['fantasy', 'dark', 'movies'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 96,
    variants: [
      { id: 'emerald', label: 'أخضر زمردي', color: '#22c55e' },
      { id: 'silver', label: 'فضي معدني', color: '#94a3b8' },
    ],
    previewBg: 'bg-[#161918]',
  },
  {
    id: 'deco_shield',
    category: 'decoration',
    section: 'featured',
    name: 'إطار الدرع الفولاذي',
    description: 'درع فضي لامع مع أجنحة زرقاء وحمراء متناسقة.',
    price: 135,
    color: '#ef4444',
    colorGroup: 'red',
    themeTags: ['movies', 'gaming', 'scifi'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 95,
    previewBg: 'bg-[#191a1f]',
  },
  {
    id: 'deco_thunder',
    category: 'decoration',
    section: 'featured',
    name: 'إطار مطرقة الرعد',
    description: 'صواعق رعدية سماوية تحيط بصورتك مع مطرقة الأساطير.',
    price: 135,
    color: '#38bdf8',
    colorGroup: 'blue',
    themeTags: ['fantasy', 'movies', 'gaming'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 94,
    previewBg: 'bg-[#161a20]',
  },
  {
    id: 'deco_royal_panther',
    category: 'decoration',
    section: 'featured',
    name: 'التاج البنفسجي الملكي',
    description: 'إطار مخالب ملكية فضية بتوهج أرجواني وذهبي فخم.',
    price: 145,
    color: '#a855f7',
    colorGroup: 'purple',
    themeTags: ['fantasy', 'dark', 'animals'],
    isCollab: true,
    orbsEligible: true,
    addedOrder: 93,
    previewBg: 'bg-[#1a1820]',
  },
  {
    id: 'deco_cyber_visor',
    category: 'decoration',
    section: 'featured',
    name: 'نظارة الليزر الذهبية',
    description: 'إطار رأس ذهبي بتوهج قرمزي مستقبلي فوق صورتك الشخصية.',
    price: 160,
    color: '#f59e0b',
    colorGroup: 'yellow',
    themeTags: ['scifi', 'gaming', 'movies'],
    orbsEligible: true,
    addedOrder: 92,
    previewBg: 'bg-[#1a1a1f]',
  },
  {
    id: 'deco_gambit_cards',
    category: 'decoration',
    section: 'featured',
    name: 'بطاقات الساحر المتوهجة',
    description: 'بطاقات وردية مضيئة تدور بهالة سحرية حول صورتك الشخصية.',
    price: 160,
    color: '#ec4899',
    colorGroup: 'pink',
    themeTags: ['anime', 'fantasy', 'gaming'],
    orbsEligible: true,
    addedOrder: 91,
    previewBg: 'bg-[#1a1a1f]',
  },
  {
    id: 'deco_night_mist',
    category: 'decoration',
    section: 'featured',
    name: 'هالة السديم البنفسجي',
    description: 'دخان كوني بنفسجي وأزرق يلتف بانسيابية حول صورتك.',
    price: 130,
    color: '#9333ea',
    colorGroup: 'purple',
    themeTags: ['dark', 'fantasy', 'scifi'],
    orbsEligible: true,
    addedOrder: 90,
    previewBg: 'bg-[#17161e]',
  },
  {
    id: 'deco_golden_rings',
    category: 'decoration',
    section: 'featured',
    name: 'حلقات الطاقة الذهبية',
    description: 'عشر حلقات طاقة ذهبية مضيئة تحيط بصورتك بدوران متوازن.',
    price: 140,
    color: '#eab308',
    colorGroup: 'yellow',
    themeTags: ['fantasy', 'anime', 'movies'],
    orbsEligible: true,
    addedOrder: 89,
    previewBg: 'bg-[#191817]',
  },

  // ==================== ALL EARS / CUTE & ANIMAL COLLECTION ====================
  {
    id: 'bundle_raccoon',
    category: 'bundle',
    section: 'ears',
    name: 'حزمة الراكون اللطيف (3 قطع)',
    description: 'أذني وذيل الراكون مع حلقات + شريط اسم بقلب فضي + إطار ملف.',
    price: 250,
    originalPrice: 280,
    discountPercent: 11,
    pieceCount: 3,
    bundleItems: ['deco_raccoon', 'plate_raccoon', 'effect_raccoon'],
    color: '#a1a1aa',
    colorGroup: 'dark',
    themeTags: ['cute', 'animals'],
    orbsEligible: true,
    addedOrder: 85,
    previewBg: 'bg-[radial-gradient(circle_at_35%_35%,rgba(161,161,170,0.22),transparent_60%),linear-gradient(135deg,#242327_0%,#151518_100%)]',
  },
  {
    id: 'bundle_snow_leopard',
    category: 'bundle',
    section: 'ears',
    name: 'حزمة نمر الثلج (3 قطع)',
    description: 'أذني وذيل نمر الثلج المرقط + شريط اسم متلألئ + إطار ثلجي.',
    price: 250,
    originalPrice: 280,
    discountPercent: 11,
    pieceCount: 3,
    bundleItems: ['deco_snow_leopard', 'plate_snow_leopard', 'effect_snow_leopard'],
    color: '#e2e8f0',
    colorGroup: 'white',
    themeTags: ['cute', 'animals', 'nature'],
    orbsEligible: true,
    addedOrder: 84,
    previewBg: 'bg-[radial-gradient(circle_at_45%_40%,rgba(226,232,240,0.2),transparent_62%),linear-gradient(135deg,#27262a_0%,#141417_100%)]',
  },
  {
    id: 'deco_ribbon_kitten',
    category: 'decoration',
    section: 'ears',
    name: 'القطة ذات الفيونكات',
    description: 'أذنا قطة ناعمتان مع شرائط وردية وكفوف لطيفة وجرس ذهبي.',
    price: 110,
    color: '#f472b6',
    colorGroup: 'pink',
    themeTags: ['cute', 'animals', 'anime'],
    orbsEligible: true,
    addedOrder: 83,
    previewBg: 'bg-[#1a1a1f]',
  },
  {
    id: 'deco_fox',
    category: 'decoration',
    section: 'ears',
    name: 'الثعلب السريع',
    description: 'أذنا ثعلب حادتان مع ذيل كثيف — اختر لونك المفضل!',
    price: 110,
    color: '#f97316',
    colorGroup: 'orange',
    themeTags: ['cute', 'animals', 'nature'],
    orbsEligible: true,
    addedOrder: 82,
    previewBg: 'bg-[#1a1a1f]',
    variants: [
      { id: 'amber', label: 'برتقالي', color: '#f97316' },
      { id: 'peach', label: 'خوخي', color: '#fdba74' },
    ],
  },
  {
    id: 'deco_raccoon',
    category: 'decoration',
    section: 'ears',
    name: 'أذنا الراكون',
    description: 'أذنا راكون مخططتان مع حلقات فضية وذيل صغير لطيف.',
    price: 115,
    color: '#9ca3af',
    colorGroup: 'dark',
    themeTags: ['cute', 'animals'],
    orbsEligible: true,
    addedOrder: 81,
    previewBg: 'bg-[#1a1a1f]',
  },
  {
    id: 'deco_snow_leopard',
    category: 'decoration',
    section: 'ears',
    name: 'نمر الثلج',
    description: 'إطار نمر الثلج الفضي المنقط مع ذيل أبيض أنيق.',
    price: 115,
    color: '#cbd5e1',
    colorGroup: 'white',
    themeTags: ['cute', 'animals', 'nature'],
    orbsEligible: true,
    addedOrder: 80,
    previewBg: 'bg-[#1a1a1f]',
  },

  // ==================== NAMEPLATES & PROFILE EFFECTS ====================
  {
    id: 'plate_doom_flame',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم اللهب الأخضر',
    description: 'خلفية شريط اسم متوهجة بنار خضراء وشرارات زمردية.',
    price: 95,
    color: '#22c55e',
    colorGroup: 'green',
    themeTags: ['fantasy', 'dark', 'movies'],
    orbsEligible: true,
    addedOrder: 75,
    previewBg: 'bg-[radial-gradient(circle_at_70%_50%,rgba(34,197,94,0.65),transparent_58%),linear-gradient(90deg,#08150d_0%,#11381f_55%,#0a1f12_100%)]',
  },
  {
    id: 'plate_shield',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم الدرع النجمي',
    description: 'خلفية معدنية مع توهج أزرق وأحمر للدرع الفولاذي.',
    price: 95,
    color: '#ef4444',
    colorGroup: 'red',
    themeTags: ['movies', 'gaming'],
    orbsEligible: true,
    addedOrder: 74,
    previewBg: 'bg-[radial-gradient(circle_at_80%_50%,rgba(239,68,68,0.65),transparent_48%),radial-gradient(circle_at_40%_50%,rgba(59,130,246,0.5),transparent_55%),linear-gradient(90deg,#111827_0%,#1e293b_100%)]',
  },
  {
    id: 'plate_thunder',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم الرعد الأزرق',
    description: 'شرارات كهربائية سماوية متوهجة خلف اسمك.',
    price: 95,
    color: '#38bdf8',
    colorGroup: 'blue',
    themeTags: ['fantasy', 'movies', 'gaming'],
    orbsEligible: true,
    addedOrder: 73,
    previewBg: 'bg-[radial-gradient(circle_at_75%_45%,rgba(56,189,248,0.75),transparent_55%),linear-gradient(90deg,#0c192c_0%,#1d4ed8_100%)]',
  },
  {
    id: 'plate_night_mist',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم السديم البنفسجي',
    description: 'خلفية كونية بنفسجية وزرقاء خلف اسمك في شريط الحساب.',
    price: 95,
    color: '#a855f7',
    colorGroup: 'purple',
    themeTags: ['fantasy', 'scifi', 'dark'],
    orbsEligible: true,
    addedOrder: 72,
    previewBg: 'bg-[radial-gradient(circle_at_72%_45%,rgba(192,132,252,0.7),transparent_56%),radial-gradient(circle_at_28%_65%,rgba(59,130,246,0.45),transparent_55%),linear-gradient(90deg,#120d21_0%,#251345_100%)]',
  },
  {
    id: 'plate_raccoon',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم الراكون',
    description: 'خطوط فرو الراكون الرمادية مع لمسة قلب فضي لامع.',
    price: 85,
    color: '#a1a1aa',
    colorGroup: 'dark',
    themeTags: ['cute', 'animals'],
    orbsEligible: true,
    addedOrder: 71,
    previewBg: 'bg-[repeating-linear-gradient(115deg,#2a2a2e_0px,#2a2a2e_14px,#4a4a52_14px,#4a4a52_28px)]',
  },
  {
    id: 'plate_snow_leopard',
    category: 'nameplate',
    section: 'classic',
    name: 'شريط اسم نمر الثلج',
    description: 'نقشة نمر الثلج الفضية مع بريق أبيض هادئ.',
    price: 85,
    color: '#e2e8f0',
    colorGroup: 'white',
    themeTags: ['cute', 'animals', 'nature'],
    orbsEligible: true,
    addedOrder: 70,
    previewBg: 'bg-[radial-gradient(circle_at_20%_40%,#1e1e24_5px,transparent_6px),radial-gradient(circle_at_55%_65%,#27272e_6px,transparent_7px),radial-gradient(circle_at_80%_30%,#1e1e24_5px,transparent_6px),linear-gradient(90deg,#94a3b8_0%,#d4d4d8_50%,#64748b_100%)]',
  },
  {
    id: 'effect_doom_flame',
    category: 'effect',
    section: 'classic',
    name: 'تأثير ملف اللهب الأخضر',
    description: 'هالة خضراء متوهجة تزيّن بطاقة ملفك الشخصي في الإعدادات.',
    price: 100,
    color: '#22c55e',
    colorGroup: 'green',
    themeTags: ['fantasy', 'dark', 'movies'],
    orbsEligible: true,
    addedOrder: 69,
    previewBg: 'bg-[radial-gradient(circle_at_50%_20%,rgba(34,197,94,0.45),transparent_60%),linear-gradient(180deg,#0c1f13_0%,#121214_100%)]',
  },
  {
    id: 'effect_raccoon',
    category: 'effect',
    section: 'classic',
    name: 'تأثير ملف الراكون',
    description: 'إطار رمادي لطيف مع نجوم هادئة لبطاقة الحساب.',
    price: 90,
    color: '#a1a1aa',
    colorGroup: 'dark',
    themeTags: ['cute', 'animals'],
    orbsEligible: true,
    addedOrder: 68,
    previewBg: 'bg-[radial-gradient(circle_at_80%_15%,rgba(212,212,216,0.35),transparent_55%),linear-gradient(180deg,#252529_0%,#141416_100%)]',
  },
  {
    id: 'effect_snow_leopard',
    category: 'effect',
    section: 'classic',
    name: 'تأثير ملف نمر الثلج',
    description: 'توهج ثلجي مرقط أنيق حول بطاقة الحساب.',
    price: 90,
    color: '#e2e8f0',
    colorGroup: 'white',
    themeTags: ['cute', 'animals', 'nature'],
    orbsEligible: true,
    addedOrder: 67,
    previewBg: 'bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.35),transparent_55%),linear-gradient(180deg,#303238_0%,#141417_100%)]',
  },

  // Backgrounds / Themes
  {
    id: 'theme_default',
    category: 'theme',
    name: 'داكن مجلس الكلاسيكي',
    description: 'الخلفية الأساسية الداكنة لمجلس.',
    price: 0,
    previewBg: 'bg-[#1a1a1e]',
    color: '#5865f2',
    freeStarter: true,
  },
  {
    id: 'theme_aurora',
    category: 'theme',
    name: 'خلفية الشفق البنفسجي',
    description: 'تدرج لوني ليلي بنفسجي وأزرق هادئ لصفحة المحادثة.',
    price: 80,
    previewBg: 'bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.22),transparent_60%),linear-gradient(180deg,#181426_0%,#141418_100%)]',
    color: '#a855f7',
  },
  {
    id: 'theme_emerald',
    category: 'theme',
    name: 'خلفية الزمرد الليلي',
    description: 'لمسة خضراء زمردية مريحة للعين داخل الغرف والرسائل.',
    price: 100,
    previewBg: 'bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.20),transparent_60%),linear-gradient(180deg,#111d1a_0%,#131517_100%)]',
    color: '#23a55a',
  },
  {
    id: 'theme_sunset',
    category: 'theme',
    name: 'خلفية الغروب الملكي',
    description: 'تدرج دافئ بألوان العنبر والقرمزي الداكن.',
    price: 120,
    previewBg: 'bg-[radial-gradient(ellipse_at_top_right,rgba(244,63,94,0.22),transparent_58%),linear-gradient(180deg,#211319_0%,#151417_100%)]',
    color: '#f43f5e',
  },
  {
    id: 'theme_ocean',
    category: 'theme',
    name: 'خلفية المحيط العميق',
    description: 'أزرق محيطي عميق يعطي طابعاً فخماً للدردشة.',
    price: 150,
    previewBg: 'bg-[radial-gradient(ellipse_at_bottom_left,rgba(14,165,233,0.22),transparent_60%),linear-gradient(180deg,#101a24_0%,#131519_100%)]',
    color: '#0ea5e9',
  },

  // Profile Icons / Badges
  {
    id: 'badge_bolt',
    category: 'badge',
    name: 'أيقونة البرق',
    description: 'شارة برق سريعة تظهر بجانب اسمك.',
    price: 70,
    color: '#38bdf8',
    shortLabel: 'برق',
  },
  {
    id: 'badge_flame',
    category: 'badge',
    name: 'أيقونة الشعلة',
    description: 'شارة حماسية للمتفاعلين في المكالمات.',
    price: 90,
    color: '#fb923c',
    shortLabel: 'شعلة',
  },
  {
    id: 'badge_crown',
    category: 'badge',
    name: 'تاج مجلس الذهبي',
    description: 'أيقونة تاج ملكي لامع بجانب اسمك.',
    price: 120,
    color: '#fbbf24',
    shortLabel: 'تاج',
  },
  {
    id: 'badge_star',
    category: 'badge',
    name: 'نجمة النخبة',
    description: 'شارة نجمة ماسية مميزة.',
    price: 110,
    color: '#e879f9',
    shortLabel: 'نجمة',
  },
  {
    id: 'badge_shield',
    category: 'badge',
    name: 'درع الحارس',
    description: 'أيقونة درع فخم لحسابك.',
    price: 100,
    color: '#23a55a',
    shortLabel: 'درع',
  },

  // Custom Site Emojis (exclusive to Majlis — external keyboard emojis are blocked!)
  {
    id: 'emoji_hi',
    category: 'emoji',
    name: 'ترحيب مجلس',
    description: 'إيموجي موقع مجاني للترحيب بأصدقائك.',
    price: 0,
    token: '[majlis:hi]',
    color: '#5865f2',
    shortLabel: 'أهلاً',
    freeStarter: true,
  },
  {
    id: 'emoji_like',
    category: 'emoji',
    name: 'موافقة مجلس',
    description: 'إيموجي خاص لإبداء الإعجاب والموافقة.',
    price: 30,
    token: '[majlis:like]',
    color: '#23a55a',
    shortLabel: 'تمام',
  },
  {
    id: 'emoji_fire',
    category: 'emoji',
    name: 'شعلة مجلس',
    description: 'إيموجي ناري خاص للقطات الحماسية.',
    price: 40,
    token: '[majlis:fire]',
    color: '#f97316',
    shortLabel: 'نار',
  },
  {
    id: 'emoji_heart',
    category: 'emoji',
    name: 'قلب النخبة',
    description: 'إيموجي قلب خاص بموقع مجلس.',
    price: 40,
    token: '[majlis:heart]',
    color: '#ec4899',
    shortLabel: 'حب',
  },
  {
    id: 'emoji_lol',
    category: 'emoji',
    name: 'ضحكة مجلس',
    description: 'إيموجي ضحك خاص بالرسائل.',
    price: 40,
    token: '[majlis:lol]',
    color: '#facc15',
    shortLabel: 'هههه',
  },
  {
    id: 'emoji_gg',
    category: 'emoji',
    name: 'GG الأسطورية',
    description: 'شارة GG الخاصة باللاعبين.',
    price: 60,
    token: '[majlis:gg]',
    color: '#38bdf8',
    shortLabel: 'GG',
  },
  {
    id: 'emoji_crown',
    category: 'emoji',
    name: 'تاج الملك',
    description: 'إيموجي تاج ذهبي خاص.',
    price: 70,
    token: '[majlis:crown]',
    color: '#fbbf24',
    shortLabel: 'ملك',
  },
  {
    id: 'emoji_vip',
    category: 'emoji',
    name: 'ختم VIP',
    description: 'إيموجي VIP حصري لمتجر مجلس.',
    price: 90,
    token: '[majlis:vip]',
    color: '#a855f7',
    shortLabel: 'VIP',
  },
];

export const SHOP_THEME_CLASSES: Record<string, string> = SHOP_ITEMS.filter(
  (i) => i.category === 'theme'
).reduce(
  (acc, item) => {
    acc[item.id] = item.previewBg || 'bg-[#1a1a1e]';
    return acc;
  },
  {} as Record<string, string>
);

export const CUSTOM_EMOJIS = SHOP_ITEMS.filter((i) => i.category === 'emoji');

export const QUEST_DEFINITIONS = [
  {
    id: 'quest_call_5m',
    title: 'تكلم مع صديقك لمدة 5 دقائق',
    description: 'ابقَ متصلاً في مكالمة خاصة أو غرفة صوتية مع صديق لمدة 5 دقائق متراكمة.',
    target: 300,
    unit: 'ثانية',
    rewardCoins: 150,
    rewardNitroMinutes: 10,
  },
  {
    id: 'quest_messages_5',
    title: 'أرسل 5 رسائل لأصدقائك',
    description: 'أرسل 5 رسائل في الدردشة الخاصة أو داخل السيرفر.',
    target: 5,
    unit: 'رسائل',
    rewardCoins: 60,
    rewardNitroMinutes: 0,
  },
  {
    id: 'quest_invite_1',
    title: 'ادعُ صديقاً إلى مكالمة',
    description: 'اضغط على «دعوة صديق» داخل غرفة صوتية وأرسل دعوة لصديق.',
    target: 1,
    unit: 'دعوة',
    rewardCoins: 100,
    rewardNitroMinutes: 0,
  },
] as const;

// Detects standard Unicode keyboard emojis while allowing Majlis [majlis:...] tokens and plain Arabic/English text
const EXTERNAL_EMOJI_REGEX =
  /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u200d|\ufe0f)/u;

export function containsExternalEmoji(text: string): boolean {
  if (!text) return false;
  const withoutSiteTokens = text.replace(/\[majlis:[a-z0-9_]+\]/gi, '');
  return EXTERNAL_EMOJI_REGEX.test(withoutSiteTokens);
}

export function stripExternalEmojis(text: string): string {
  if (!text) return '';
  return text.replace(
    /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u200d|\ufe0f)/gu,
    ''
  );
}

export function isNitroActive(
  grant: NitroGrantDoc | null,
  rewards: UserRewardsDoc | null,
  isOwnerEmail: boolean
): { active: boolean; source: 'owner' | 'grant' | 'quest' | 'none'; expiresAtMs: number } {
  const now = Date.now();
  if (isOwnerEmail) {
    return { active: true, source: 'owner', expiresAtMs: 0 };
  }
  if (grant && grant.active && (grant.expiresAtMs === 0 || grant.expiresAtMs > now)) {
    return { active: true, source: 'grant', expiresAtMs: grant.expiresAtMs };
  }
  if (rewards && rewards.tempNitroUntilMs > now) {
    return { active: true, source: 'quest', expiresAtMs: rewards.tempNitroUntilMs };
  }
  return { active: false, source: 'none', expiresAtMs: 0 };
}

export function formatRemainingTime(expiresAtMs: number): string {
  if (!expiresAtMs) return 'دائم';
  const diffSec = Math.max(0, Math.floor((expiresAtMs - Date.now()) / 1000));
  if (diffSec === 0) return 'منتهي';
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  if (d > 0) return `${d} يوم ${h} ساعة`;
  if (h > 0) return `${h} ساعة ${m} دقيقة`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
