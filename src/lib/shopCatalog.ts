import { Timestamp } from 'firebase/firestore';

export const SITE_OWNER_EMAIL = 'mrnanzt7@gmail.com';
export const QUEST_NITRO_DURATION_MS = 10 * 60 * 1000; // 10 minutes free Nitro reward

export type ShopCategory = 'theme' | 'badge' | 'emoji';

export interface ShopItem {
  id: string;
  category: ShopCategory;
  name: string;
  description: string;
  price: number;
  previewBg?: string;
  token?: string;
  color: string;
  shortLabel?: string;
  freeStarter?: boolean;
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
