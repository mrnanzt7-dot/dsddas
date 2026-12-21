import { AppLanguage } from './i18n';

export type AppThemeId = 'onyx' | 'midnight' | 'slate' | 'navy' | 'forest' | 'amoled' | 'light';
export type MessageDensity = 'cozy' | 'compact';

export interface AppPreferences {
  language: AppLanguage;
  theme: AppThemeId;
  fontSize: number; // 13..18
  density: MessageDensity;
  reducedMotion: boolean;
  highContrast: boolean;
  saturation: number; // 50..130
  enterToSend: boolean;
  showLinkPreviews: boolean;
  desktopNotifications: boolean;
  callNotifications: boolean;
  dmNotifications: boolean;
  ringtoneEnabled: boolean;
  messageSoundEnabled: boolean;
  ringtoneVolume: number; // 0..100
  inputDeviceId: string;
  outputDeviceId: string;
  inputVolume: number; // 0..100
  outputVolume: number; // 0..100
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: 'ar',
  theme: 'onyx',
  fontSize: 15,
  density: 'cozy',
  reducedMotion: false,
  highContrast: false,
  saturation: 100,
  enterToSend: true,
  showLinkPreviews: true,
  desktopNotifications: true,
  callNotifications: true,
  dmNotifications: true,
  ringtoneEnabled: true,
  messageSoundEnabled: true,
  ringtoneVolume: 75,
  inputDeviceId: '',
  outputDeviceId: '',
  inputVolume: 100,
  outputVolume: 100,
  noiseSuppression: true,
  echoCancellation: true,
  autoGainControl: true,
};

const PREFS_KEY = 'majlis_user_preferences_v1';

export function loadPreferences(): AppPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return { ...DEFAULT_PREFERENCES, ...parsed };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota issues
  }
}

export function applyPreferencesToDocument(prefs: AppPreferences): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.theme);
  root.setAttribute('lang', prefs.language);
  root.setAttribute('dir', prefs.language === 'ar' ? 'rtl' : 'ltr');
  root.style.setProperty('--chat-font-size', `${prefs.fontSize}px`);
  root.style.setProperty('--app-saturation', `${prefs.saturation}%`);
  root.classList.toggle('reduced-motion', prefs.reducedMotion);
  root.classList.toggle('high-contrast', prefs.highContrast);
  root.classList.toggle('density-compact', prefs.density === 'compact');
}

export interface ThemePresetMeta {
  id: AppThemeId;
  labelAr: string;
  labelEn: string;
  swatches: [string, string, string];
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  { id: 'onyx', labelAr: 'ديسكورد أونيكس', labelEn: 'Discord Onyx', swatches: ['#121214', '#1a1a1e', '#5865f2'] },
  { id: 'midnight', labelAr: 'ميدنايت أوبسيديان', labelEn: 'Midnight Obsidian', swatches: ['#090b10', '#131722', '#6366f1'] },
  { id: 'slate', labelAr: 'رمادي فحمي', labelEn: 'Charcoal Slate', swatches: ['#1e1f22', '#2b2d31', '#5865f2'] },
  { id: 'navy', labelAr: 'كحلي ليلي', labelEn: 'Deep Navy', swatches: ['#0d1321', '#162035', '#3b82f6'] },
  { id: 'forest', labelAr: 'غابة زمردية', labelEn: 'Forest Night', swatches: ['#0e1714', '#16241f', '#10b981'] },
  { id: 'amoled', labelAr: 'أسود AMOLED', labelEn: 'AMOLED Black', swatches: ['#000000', '#0a0a0c', '#5865f2'] },
  { id: 'light', labelAr: 'نهاري ناعم', labelEn: 'Soft Light', swatches: ['#e3e5e8', '#ffffff', '#5865f2'] },
];

// Ultra-compact (<320 bytes) SVG data URIs so they ALWAYS fit inside Firestore photoURL maxLength: 500
export const AVATAR_PRESETS = [
  {
    id: 'av_indigo',
    label: 'نيلي',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#5865f2"/><circle cx="40" cy="31" r="14" fill="#fff"/><path d="M16 70c4-16 44-16 48 0" fill="#fff"/></svg>')}`,
  },
  {
    id: 'av_emerald',
    label: 'زمردي',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#10b981"/><circle cx="40" cy="31" r="14" fill="#ecfdf5"/><path d="M16 70c4-16 44-16 48 0" fill="#ecfdf5"/></svg>')}`,
  },
  {
    id: 'av_purple',
    label: 'بنفسجي',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#9333ea"/><circle cx="40" cy="31" r="14" fill="#faf5ff"/><path d="M16 70c4-16 44-16 48 0" fill="#faf5ff"/></svg>')}`,
  },
  {
    id: 'av_rose',
    label: 'وردي',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#e11d48"/><circle cx="40" cy="31" r="14" fill="#fff1f2"/><path d="M16 70c4-16 44-16 48 0" fill="#fff1f2"/></svg>')}`,
  },
  {
    id: 'av_amber',
    label: 'عنبر',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#d97706"/><circle cx="40" cy="31" r="14" fill="#fffbeb"/><path d="M16 70c4-16 44-16 48 0" fill="#fffbeb"/></svg>')}`,
  },
  {
    id: 'av_sky',
    label: 'سماوي',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#0284c7"/><circle cx="40" cy="31" r="14" fill="#f0f9ff"/><path d="M16 70c4-16 44-16 48 0" fill="#f0f9ff"/></svg>')}`,
  },
  {
    id: 'av_crown',
    label: 'تاج',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#1f2937"/><path d="M18 54l4-24 12 10 6-14 6 14 12-10 4 24z" fill="#fbbf24"/></svg>')}`,
  },
  {
    id: 'av_star',
    label: 'نجمة',
    url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#312e81"/><path d="M40 16l7 18 19 1-15 12 5 18-16-10-16 10 5-18-15-12 19-1z" fill="#c084fc"/></svg>')}`,
  },
];

// ==================== Gift Inventory ====================
export type GiftKind = 'nitro5' | 'nitro10' | 'coins50';

export interface InventoryGift {
  id: string;
  kind: GiftKind;
  title: string;
  description: string;
  createdAt: number;
}

const INVENTORY_KEY_PREFIX = 'majlis_gift_inventory_v1_';
const CLAIMED_GIFTS_KEY_PREFIX = 'majlis_claimed_gifts_v1_';

export function loadGiftInventory(uid: string): InventoryGift[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(`${INVENTORY_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGiftInventory(uid: string, items: InventoryGift[]): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${INVENTORY_KEY_PREFIX}${uid}`, JSON.stringify(items));
  } catch {
    // Ignore storage error
  }
}

export function loadClaimedGiftCodes(uid: string): string[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(`${CLAIMED_GIFTS_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markGiftCodeClaimed(uid: string, code: string): void {
  if (typeof window === 'undefined' || !uid || !code) return;
  const list = loadClaimedGiftCodes(uid);
  if (!list.includes(code)) {
    const next = [...list, code].slice(-200);
    try {
      window.localStorage.setItem(`${CLAIMED_GIFTS_KEY_PREFIX}${uid}`, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  }
}

export function createGiftToken(kind: GiftKind, code: string): string {
  return `[majlis:gift:${kind}:${code}]`;
}

export function parseGiftToken(text: string): { kind: GiftKind; code: string } | null {
  const m = text.match(/\[majlis:gift:(nitro5|nitro10|coins50):([a-zA-Z0-9_-]{4,24})\]/i);
  if (!m) return null;
  return { kind: m[1].toLowerCase() as GiftKind, code: m[2] };
}

export function getGiftMeta(kind: GiftKind): { title: string; subtitle: string; minutes: number; coins: number } {
  if (kind === 'nitro10') {
    return { title: 'هدية نيترو 10 دقائق', subtitle: 'بث شاشة بجودة 1080p لمدة 10 دقائق', minutes: 10, coins: 0 };
  }
  if (kind === 'coins50') {
    return { title: 'هدية 50 كوينز', subtitle: 'رصيد مجاني لمتجر مجلس', minutes: 0, coins: 50 };
  }
  return { title: 'هدية نيترو 5 دقائق', subtitle: 'بث شاشة بجودة 1080p لمدة 5 دقائق', minutes: 5, coins: 0 };
}

// ==================== Equipped Shop Cosmetics ====================
export interface EquippedCosmetics {
  decorationId: string;
  decorationVariant: string;
  nameplateId: string;
  effectId: string;
}

export const DEFAULT_COSMETICS: EquippedCosmetics = {
  decorationId: '',
  decorationVariant: '',
  nameplateId: '',
  effectId: '',
};

const COSMETICS_KEY_PREFIX = 'majlis_equipped_cosmetics_v1_';

export function loadEquippedCosmetics(uid: string): EquippedCosmetics {
  if (typeof window === 'undefined' || !uid) return DEFAULT_COSMETICS;
  try {
    const raw = window.localStorage.getItem(`${COSMETICS_KEY_PREFIX}${uid}`);
    if (!raw) return DEFAULT_COSMETICS;
    const parsed = JSON.parse(raw) as Partial<EquippedCosmetics>;
    return { ...DEFAULT_COSMETICS, ...parsed };
  } catch {
    return DEFAULT_COSMETICS;
  }
}

export function saveEquippedCosmetics(uid: string, cosmetics: EquippedCosmetics): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${COSMETICS_KEY_PREFIX}${uid}`, JSON.stringify(cosmetics));
  } catch {
    // Ignore storage error
  }
}

