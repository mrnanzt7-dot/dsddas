import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Download,
  Eye,
  Gift,
  Globe,
  Headphones,
  Image as ImageIcon,
  Keyboard,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  Palette,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Ticket,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from 'firebase/auth';
import {
  disableBackgroundPush,
  enableBackgroundPush,
  getSavedPushToken,
  hasVapidKey,
} from '../lib/fcm';
import { auth, normalizeAuthPassword } from '../lib/firebase';
import { getLanguageDir, SUPPORTED_LANGUAGES, tr } from '../lib/i18n';
import {
  AppPreferences,
  AVATAR_PRESETS,
  DEFAULT_PREFERENCES,
  InventoryGift,
  THEME_PRESETS,
} from '../lib/preferences';
import { ringtone, sendDesktopNotification } from '../lib/ringtone';
import {
  formatRemainingTime,
  SHOP_ITEMS,
  ShopCategory,
  UserRewardsDoc,
} from '../lib/shopCatalog';
import {
  DmThreadDoc,
  LIMITS,
  STATUS_LABELS,
  UserPublicProfile,
  UserStatus,
} from '../types/chat';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';

export type SettingsTabId =
  | 'account'
  | 'profiles'
  | 'password'
  | 'gifts'
  | 'boost'
  | 'appearance'
  | 'accessibility'
  | 'voice'
  | 'messages'
  | 'notifications'
  | 'keybinds'
  | 'language'
  | 'system';

interface SettingsModalProps {
  profile: UserPublicProfile;
  prefs: AppPreferences;
  onUpdatePrefs: (patch: Partial<AppPreferences>) => void;
  rewards: UserRewardsDoc;
  cosmetics?: {
    decorationId: string;
    decorationVariant: string;
    nameplateId: string;
    effectId: string;
  };
  nitroStatus: {
    active: boolean;
    source: 'owner' | 'grant' | 'quest' | 'none';
    expiresAtMs: number;
  };
  isSiteOwner: boolean;
  inventoryGifts: InventoryGift[];
  threads: DmThreadDoc[];
  joinedServerCount: number;
  initialTab?: SettingsTabId;
  onOpenCoupons?: () => void;
  onClose: () => void;
  onSaveProfile: (updates: {
    displayName: string;
    username: string;
    photoURL?: string;
    status: UserStatus;
    customStatus: string;
  }) => Promise<void>;
  onEquipShopItem: (itemId: string, category: ShopCategory) => Promise<void>;
  onRedeemGift: (gift: InventoryGift) => Promise<void>;
  onSendGiftToFriend: (
    gift: InventoryGift,
    target: { uid: string; displayName: string; photoURL: string }
  ) => Promise<void>;
  onJumpToHomeSection: (section: 'friends' | 'nitro' | 'shop' | 'quests') => void;
  onRemoveAllServers: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}> = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#1b1c20] px-4 py-3">
    <div className="min-w-0">
      <div className="text-sm font-semibold text-[#f2f3f5]">{label}</div>
      {description && <div className="mt-0.5 text-xs leading-5 text-[#949ba4]">{description}</div>}
    </div>
    <button
      type="button"
      role="switch"
      dir="ltr"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[#23a55a]' : 'bg-[#4e5058]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  </div>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  profile,
  prefs,
  onUpdatePrefs,
  rewards,
  cosmetics,
  nitroStatus,
  isSiteOwner,
  inventoryGifts,
  threads,
  joinedServerCount,
  initialTab = 'account',
  onOpenCoupons,
  onClose,
  onSaveProfile,
  onEquipShopItem,
  onRedeemGift,
  onSendGiftToFriend,
  onJumpToHomeSection,
  onRemoveAllServers,
  onSignOut,
}) => {
  const dir = getLanguageDir(prefs.language);
  const lang = prefs.language;

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [mobileShowContent, setMobileShowContent] = useState(false);
  const [search, setSearch] = useState('');

  // Account & Profile state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [status, setStatus] = useState<UserStatus>(profile.status);
  const [customStatus, setCustomStatus] = useState(profile.customStatus);
  const [photoURL, setPhotoURL] = useState(profile.photoURL || '');
  const [avatarUrlInput, setAvatarUrlInput] = useState(
    profile.photoURL && !profile.photoURL.startsWith('data:') ? profile.photoURL : ''
  );
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password state
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);

  // Gifts state
  const [giftPickerId, setGiftPickerId] = useState<string | null>(null);
  const [giftBusyId, setGiftBusyId] = useState<string | null>(null);

  // Voice & Mic test state
  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [testingMic, setTestingMic] = useState(false);
  const [testLevel, setTestLevel] = useState(0);
  const [micTestError, setMicTestError] = useState<string | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const micRafRef = useRef<number | null>(null);

  // Notification permission & FCM background push state
  const [notifPerm, setNotifPerm] = useState<NotificationPermission>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'denied'
  );
  const [pushTokenActive, setPushTokenActive] = useState<boolean>(() => Boolean(getSavedPushToken()));
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMessage, setPushMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const vapidReady = hasVapidKey();

  // Sync profile fields when profile updates externally
  useEffect(() => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setStatus(profile.status);
    setCustomStatus(profile.customStatus);
    setPhotoURL(profile.photoURL || '');
  }, [profile]);

  // ESC key handler (handled here with stopPropagation so it feels snappy like Discord)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const stopMicTest = () => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micCtxRef.current) {
      micCtxRef.current.close().catch(() => {});
      micCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setTestingMic(false);
    setTestLevel(0);
  };

  useEffect(() => {
    return () => stopMicTest();
  }, []);

  useEffect(() => {
    if (activeTab !== 'voice') {
      stopMicTest();
      return;
    }
    if (navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          setInputDevices(devices.filter((d) => d.kind === 'audioinput'));
          setOutputDevices(devices.filter((d) => d.kind === 'audiooutput'));
        })
        .catch(() => {});
    }
  }, [activeTab]);

  const startMicTest = async () => {
    setMicTestError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicTestError('متصفحك لا يدعم الوصول إلى الميكروفون.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          deviceId: prefs.inputDeviceId ? { exact: prefs.inputDeviceId } : undefined,
          noiseSuppression: prefs.noiseSuppression,
          echoCancellation: prefs.echoCancellation,
          autoGainControl: prefs.autoGainControl,
        },
      });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stopMicTest();
        setMicTestError('AudioContext غير مدعوم.');
        return;
      }
      const ctx = new AudioCtx();
      micCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setTestingMic(true);

      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setTestLevel(Math.min(100, Math.round(rms * 550 * (prefs.inputVolume / 100))));
        micRafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      stopMicTest();
      setMicTestError('تعذر تشغيل الميكروفون. تحقق من إذن المتصفح.');
    }
  };

  const providers = useMemo(
    () => auth.currentUser?.providerData?.map((p) => p.providerId) || [],
    []
  );
  const hasPasswordProvider = providers.includes('password');
  const isGoogleUser = providers.includes('google.com');
  const isPhoneUser = providers.includes('phone');

  const friendsList = useMemo(() => {
    return threads.map((t) => {
      const isA = t.userAId === profile.uid;
      return {
        uid: isA ? t.userBId : t.userAId,
        displayName: isA ? t.userBName : t.userAName,
        photoURL: isA ? t.userBAvatar : t.userAAvatar,
      };
    });
  }, [threads, profile.uid]);

  const shopThemes = useMemo(
    () => SHOP_ITEMS.filter((i) => i.category === 'theme'),
    []
  );

  const navGroups: Array<{
    label: string;
    items: Array<{ id: SettingsTabId; label: string; icon: React.FC<{ className?: string }>; badge?: string }>;
  }> = useMemo(
    () => [
      {
        label: tr(lang, 'catUser'),
        items: [
          { id: 'account', label: tr(lang, 'tabAccount'), icon: User },
          { id: 'profiles', label: tr(lang, 'tabProfiles'), icon: ImageIcon },
          { id: 'password', label: tr(lang, 'tabPassword'), icon: Shield },
        ],
      },
      {
        label: tr(lang, 'catBilling'),
        items: [
          {
            id: 'gifts',
            label: tr(lang, 'tabGifts'),
            icon: Gift,
            badge: inventoryGifts.length > 0 ? String(inventoryGifts.length) : undefined,
          },
          { id: 'boost', label: tr(lang, 'tabBoost'), icon: Sparkles },
        ],
      },
      {
        label: tr(lang, 'catApp'),
        items: [
          { id: 'appearance', label: tr(lang, 'tabAppearance'), icon: Palette },
          { id: 'accessibility', label: tr(lang, 'tabAccessibility'), icon: Eye },
          { id: 'voice', label: tr(lang, 'tabVoice'), icon: Headphones },
          { id: 'messages', label: tr(lang, 'tabMessages'), icon: MessageSquare },
          { id: 'notifications', label: tr(lang, 'tabNotifications'), icon: Bell },
          { id: 'keybinds', label: tr(lang, 'tabKeybinds'), icon: Keyboard },
          { id: 'language', label: tr(lang, 'tabLanguage'), icon: Globe },
          { id: 'system', label: tr(lang, 'tabSystem'), icon: RefreshCw },
        ],
      },
    ],
    [lang, inventoryGifts.length]
  );

  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => item.label.toLowerCase().includes(q)),
      }))
      .filter((g) => g.items.length > 0);
  }, [navGroups, search]);

  const handleSaveAccount = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setProfileNotice(null);
    setProfileError(null);
    try {
      await onSaveProfile({
        displayName: displayName.trim() || profile.displayName,
        username: username.trim() || profile.username,
        photoURL: photoURL.trim(),
        status,
        customStatus: customStatus.trim(),
      });
      setProfileNotice(tr(lang, 'saved'));
      window.setTimeout(() => setProfileNotice(null), 2500);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'تعذر حفظ التغييرات.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAvatarOnly = async (nextUrl: string) => {
    const clean = nextUrl.trim();
    if (clean && clean.length > LIMITS.photoURLMax) {
      setProfileError(`رابط الصورة طويل جداً (الحد الأقصى ${LIMITS.photoURLMax} حرف).`);
      return;
    }
    if (clean && !clean.startsWith('https://') && !clean.startsWith('data:image/svg+xml,')) {
      setProfileError('يرجى إدخال رابط يبدأ بـ https:// أو اختيار إحدى الصور الجاهزة.');
      return;
    }
    setPhotoURL(clean);
    setSavingProfile(true);
    setProfileError(null);
    setProfileNotice(null);
    try {
      await onSaveProfile({
        displayName: profile.displayName,
        username: profile.username,
        photoURL: clean,
        status: profile.status,
        customStatus: profile.customStatus,
      });
      setProfileNotice(tr(lang, 'saved'));
      window.setTimeout(() => setProfileNotice(null), 2500);
    } catch {
      setProfileError('تعذر تحديث الصورة الشخصية.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError(null);
    setPwdSuccess(null);
    const fbUser = auth.currentUser;
    if (!fbUser || !fbUser.email) {
      setPwdError('هذا الحساب لا يستخدم كلمة مرور مباشرة.');
      return;
    }
    if (newPwd.length < 6) {
      setPwdError('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('كلمة المرور الجديدة غير متطابقة مع التأكيد.');
      return;
    }
    setPwdBusy(true);
    try {
      const [normCurrent, normNext] = await Promise.all([
        normalizeAuthPassword(currentPwd),
        normalizeAuthPassword(newPwd),
      ]);
      const cred = EmailAuthProvider.credential(fbUser.email, normCurrent);
      await reauthenticateWithCredential(fbUser, cred);
      await updatePassword(fbUser, normNext);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdSuccess('تم تحديث كلمة المرور بنجاح.');
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setPwdError('كلمة المرور الحالية غير صحيحة.');
      } else if (code === 'auth/too-many-requests') {
        setPwdError('محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.');
      } else {
        setPwdError('تعذر تحديث كلمة المرور. تأكد من كلمة المرور الحالية وحاول مجدداً.');
      }
    } finally {
      setPwdBusy(false);
    }
  };

  const handleRequestNotifPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
      if (res === 'granted') {
        onUpdatePrefs({ desktopNotifications: true });
        sendDesktopNotification('مجلس', 'تم تفعيل إشعارات المكالمات والرسائل بنجاح.');
      }
    } catch {
      // Ignore permission prompt failures inside restricted contexts
    }
  };

  const handleEnableBackgroundPush = async () => {
    setPushBusy(true);
    setPushMessage(null);
    try {
      const res = await enableBackgroundPush(profile.uid);
      if (res.ok) {
        setNotifPerm('granted');
        setPushTokenActive(true);
        onUpdatePrefs({ desktopNotifications: true, callNotifications: true, dmNotifications: true });
        setPushMessage({
          ok: true,
          text: 'تم تسجيل هذا الجهاز لاستقبال إشعارات المكالمات والرسائل في الخلفية.',
        });
      } else {
        setPushMessage({ ok: false, text: res.message });
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleDisableBackgroundPush = async () => {
    setPushBusy(true);
    setPushMessage(null);
    try {
      await disableBackgroundPush(profile.uid);
      setPushTokenActive(false);
      setPushMessage({ ok: true, text: 'تم إيقاف إشعارات الخلفية على هذا الجهاز.' });
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <div
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={tr(lang, 'settings')}
      className="fixed inset-0 z-50 flex bg-[var(--bg-canvas)] text-[var(--text-primary)]"
    >
      {/* Settings Sidebar */}
      <aside
        className={`w-full shrink-0 flex-col border-l border-white/[0.06] bg-[var(--bg-rail)] md:flex md:w-[260px] ${
          mobileShowContent ? 'hidden' : 'flex'
        }`}
      >
        <div className="p-3">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-sm font-bold text-[#f2f3f5]">{tr(lang, 'settings')}</span>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr(lang, 'closeEsc')}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] hover:bg-white/[0.08] hover:text-white md:hidden"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#949ba4]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr(lang, 'searchSettings')}
              className="w-full rounded-lg border border-white/[0.08] bg-[#202024] py-2 pr-8 pl-3 text-xs text-white placeholder-[#72767d] outline-none focus:border-[#5865f2]"
            />
          </div>
        </div>

        <nav className="custom-scroll flex-1 space-y-4 overflow-y-auto px-2.5 pb-4">
          {filteredGroups.map((group) => (
            <div key={group.label}>
              <div className="mb-1 px-2.5 text-[10px] font-bold tracking-wider text-[#949ba4]">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileShowContent(true);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-[#2a2a2f] text-white'
                          : 'text-[#949ba4] hover:bg-[#202024] hover:text-[#dbdee1]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="rounded-full bg-[#5865f2] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="my-2 h-px bg-white/[0.06]" />
          <button
            type="button"
            onClick={async () => {
              onClose();
              await onSignOut();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-semibold text-[#f23f43] transition-colors hover:bg-[#da373c]/15"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{tr(lang, 'signOut')}</span>
          </button>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main
        className={`custom-scroll relative flex-1 overflow-y-auto bg-[var(--bg-canvas)] ${
          mobileShowContent ? 'block' : 'hidden md:block'
        }`}
      >
        {/* Mobile Back & Close Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-white/[0.06] bg-[var(--bg-rail)]/95 px-4 py-3 backdrop-blur-sm md:hidden">
          <button
            type="button"
            onClick={() => setMobileShowContent(false)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white"
          >
            <ArrowRight className="h-4 w-4" />
            <span>الإعدادات</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'closeEsc')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Top-corner ESC close button (Desktop) */}
        <div
          className={`fixed top-5 z-10 hidden flex-col items-center gap-1 md:flex ${
            dir === 'rtl' ? 'left-6' : 'right-6'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label={tr(lang, 'closeEsc')}
            className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#949ba4]/50 bg-[#1e1f22]/90 text-[#dbdee1] transition-colors hover:border-white hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="text-[10px] font-bold text-[#949ba4]">ESC</span>
        </div>

        <div className="mx-auto max-w-2xl px-4 py-6 pb-20 sm:px-10 sm:py-8">
          {profileNotice && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#23a55a]/30 bg-[#23a55a]/15 px-4 py-2.5 text-xs font-semibold text-[#6ee7b7]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{profileNotice}</span>
            </div>
          )}
          {profileError && (
            <div className="mb-4 rounded-xl border border-[#da373c]/30 bg-[#da373c]/15 px-4 py-2.5 text-xs font-semibold text-red-300">
              {profileError}
            </div>
          )}

          {/* 1. My Account */}
          {activeTab === 'account' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabAccount')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  إدارة اسمك الظاهر، اسم المستخدم، حالتك، وتفاصيل الحساب.
                </p>
              </div>

              {/* Preview Card */}
              <div
                className={`overflow-hidden rounded-2xl border border-white/[0.08] ${
                  (cosmetics?.effectId &&
                    SHOP_ITEMS.find((i) => i.id === cosmetics.effectId)?.previewBg) ||
                  'bg-[#111214]'
                }`}
              >
                <div
                  className={`h-20 ${
                    (cosmetics?.nameplateId &&
                      SHOP_ITEMS.find((i) => i.id === cosmetics.nameplateId)?.previewBg) ||
                    'bg-gradient-to-l from-[#5865f2] via-[#4752c4] to-[#312e81]'
                  }`}
                />
                <div className="px-5 pb-5">
                  <div className="-mt-9 flex items-end justify-between gap-4">
                    <Avatar
                      src={photoURL}
                      name={displayName || profile.displayName}
                      size="xl"
                      status={status}
                      ringColor="border-[#111214]"
                      decorationId={cosmetics?.decorationId}
                      decorationVariant={cosmetics?.decorationVariant}
                      isAdmin={isSiteOwner}
                    />
                    <button
                      type="button"
                      onClick={() => setActiveTab('profiles')}
                      className="rounded-lg bg-[#5865f2] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4]"
                    >
                      {tr(lang, 'changeAvatar')}
                    </button>
                  </div>
                  <div className="mt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-lg font-bold ${
                          isSiteOwner ? 'text-amber-200' : 'text-white'
                        }`}
                      >
                        {displayName || profile.displayName}
                      </span>
                      {isSiteOwner && <AdminCrownBadge label="أدمن" />}
                    </div>
                    <div className="font-mono text-xs text-[#949ba4]">
                      @{username || profile.username}
                      {isSiteOwner ? ' · صاحب الموقع والأدمن' : ''}
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveAccount} className="space-y-4 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                      {tr(lang, 'displayName')}
                    </label>
                    <input
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={LIMITS.displayNameMax}
                      className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                      {tr(lang, 'username')}
                    </label>
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      maxLength={LIMITS.usernameMax}
                      dir="ltr"
                      className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 font-mono text-sm text-white outline-none focus:border-[#5865f2]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                    {tr(lang, 'status')}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['online', 'offline'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatus(s)}
                        className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          (status === 'offline' ? 'offline' : 'online') === s
                            ? 'border-[#5865f2] bg-[#5865f2]/20 text-white'
                            : 'border-white/[0.06] bg-[#121214] text-[#949ba4] hover:text-white'
                        }`}
                      >
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            s === 'online' ? 'bg-[#23a55a]' : 'bg-[#80848e]'
                          }`}
                        />
                        <span>{STATUS_LABELS[s]}</span>
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#7c8496]">
                    تُضبط الحالة تلقائياً إلى «متصل» عند فتح التطبيق و«غير متصل» عند إغلاقه.
                  </p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                    {tr(lang, 'customStatus')}
                  </label>
                  <input
                    value={customStatus}
                    onChange={(e) => setCustomStatus(e.target.value)}
                    maxLength={LIMITS.customStatusMax}
                    placeholder="مثال: متاح للدردشة واللعب"
                    className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-sm text-white placeholder-[#72767d] outline-none focus:border-[#5865f2]"
                  />
                </div>

                <div className="flex items-center justify-end pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#23a55a] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#1d8e4c] disabled:opacity-50"
                  >
                    {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>{tr(lang, 'saveChanges')}</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 2. Profile & Avatar */}
          {activeTab === 'profiles' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabProfiles')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  اختر صورة رمزية جاهزة أو ضع رابط صورة مباشر (HTTPS) ليظهر لجميع أصدقائك فوراً.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5">
                <Avatar
                  src={photoURL}
                  name={profile.displayName}
                  size="xl"
                  status={profile.status}
                  isAdmin={isSiteOwner}
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-sm font-bold ${isSiteOwner ? 'text-amber-200' : 'text-white'}`}>
                      {profile.displayName}
                    </span>
                    {isSiteOwner && <AdminCrownBadge label="أدمن" compact />}
                  </div>
                  <div className="text-xs text-[#949ba4]">
                    يدعم الصور الرمزية الفورية أو روابط الصور الخارجية الآمنة (حتى {LIMITS.photoURLMax} حرف).
                  </div>
                  <button
                    type="button"
                    disabled={savingProfile || !photoURL}
                    onClick={() => handleSaveAvatarOnly('')}
                    className="rounded-lg border border-white/[0.1] bg-[#2a2a2f] px-3 py-1.5 text-xs font-semibold text-[#dbdee1] hover:bg-[#35353c] disabled:opacity-40"
                  >
                    إعادة تعيين للأحرف الأولى
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-3 text-xs font-bold text-[#dbdee1]">صور رمزية جاهزة</div>
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = photoURL === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={savingProfile}
                        onClick={() => handleSaveAvatarOnly(preset.url)}
                        title={preset.label}
                        className={`group flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all ${
                          selected
                            ? 'border-[#5865f2] bg-[#5865f2]/20 ring-1 ring-[#5865f2]'
                            : 'border-white/[0.06] bg-[#1b1c20] hover:border-white/[0.2]'
                        }`}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                        <span className="text-[10px] font-medium text-[#dbdee1]">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5">
                <label className="mb-2 block text-xs font-bold text-[#dbdee1]">
                  {tr(lang, 'avatarUrlPlaceholder')}
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="url"
                    dir="ltr"
                    value={avatarUrlInput}
                    onChange={(e) => setAvatarUrlInput(e.target.value)}
                    placeholder="https://example.com/my-avatar.png"
                    maxLength={LIMITS.photoURLMax}
                    className="flex-1 rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 font-mono text-xs text-white outline-none focus:border-[#5865f2]"
                  />
                  <button
                    type="button"
                    disabled={savingProfile || !avatarUrlInput.trim()}
                    onClick={() => handleSaveAvatarOnly(avatarUrlInput)}
                    className="rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-bold text-white hover:bg-[#4752c4] disabled:opacity-50"
                  >
                    تطبيق الصورة
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 3. Password & Security */}
          {activeTab === 'password' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabPassword')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  حماية حسابك وتغيير كلمة المرور لحسابات اسم المستخدم وكلمة المرور.
                </p>
              </div>

              {!hasPasswordProvider ? (
                <div className="rounded-2xl border border-[#5865f2]/30 bg-[#5865f2]/10 p-5">
                  <div className="flex items-start gap-3">
                    <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#818cf8]" />
                    <div className="space-y-1.5">
                      <div className="text-sm font-bold text-white">
                        حسابك محمي عبر {isGoogleUser ? 'حساب Google' : isPhoneUser ? 'رقم الهاتف (SMS)' : 'مزوّد خارجي'}
                      </div>
                      <p className="text-xs leading-6 text-[#cbd5e1]">
                        لا يحتاج هذا الحساب إلى كلمة مرور داخل مجلس، لأن تسجيل الدخول يتم مباشرة وبشكل آمن عبر{' '}
                        {isGoogleUser ? 'Google' : isPhoneUser ? 'رمز التحقق SMS' : 'مزود المصادقة'}.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleChangePassword}
                  className="space-y-4 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5"
                >
                  {pwdError && (
                    <div className="rounded-lg border border-[#da373c]/30 bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
                      {pwdError}
                    </div>
                  )}
                  {pwdSuccess && (
                    <div className="rounded-lg border border-[#23a55a]/30 bg-[#23a55a]/15 px-3 py-2 text-xs text-[#6ee7b7]">
                      {pwdSuccess}
                    </div>
                  )}
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                      {tr(lang, 'currentPassword')}
                    </label>
                    <input
                      type="password"
                      required
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                        {tr(lang, 'newPassword')}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                        {tr(lang, 'confirmPassword')}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={pwdBusy}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-bold text-white hover:bg-[#4752c4] disabled:opacity-50"
                    >
                      {pwdBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>{tr(lang, 'updatePassword')}</span>
                    </button>
                  </div>
                </form>
              )}

              <div className="rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-4 text-xs leading-6 text-[#949ba4]">
                <div className="mb-1 font-semibold text-[#dbdee1]">معلومات الأمان</div>
                <div>معرّف الحساب: <span className="font-mono text-[#cbd5e1]">{profile.uid.slice(0, 12)}...</span></div>
                {auth.currentUser?.email && (
                  <div>البريد المرتبط: <span dir="ltr" className="font-mono text-[#cbd5e1]">{auth.currentUser.email}</span></div>
                )}
              </div>
            </div>
          )}

          {/* 4. Gift Inventory */}
          {activeTab === 'gifts' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'giftInventory')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  الهدايا التي كسبتها من المهام — يمكنك تفعيلها لنفسك أو إرسالها لصديق كبطاقة هدية في الرسائل الخاصة!
                </p>
              </div>

              {onOpenCoupons && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
                      <Ticket className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">لديك رمز كوبون هدية؟</div>
                      <div className="text-xs text-[#cbd5e1]">
                        أدخل الرمز الآن لتحصل على كوينز أو نيترو أو عناصر متجر فوراً.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenCoupons}
                    className="rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#121214] hover:bg-amber-400"
                  >
                    تفعيل كوبون
                  </button>
                </div>
              )}

              {inventoryGifts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/[0.12] bg-[#1b1c20] p-8 text-center">
                  <Gift className="mx-auto mb-3 h-10 w-10 text-[#949ba4]" />
                  <div className="text-sm font-bold text-white">مخزون الهدايا فارغ حالياً</div>
                  <p className="mx-auto mt-1.5 max-w-sm text-xs leading-6 text-[#949ba4]">
                    أكمل مهمة «تكلم مع صديقك لمدة 5 دقائق» أو المهام اليومية لتحصل على بطاقات نيترو أو كوينز يمكنك استخدامها أو إهداؤها لأصدقائك.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToHomeSection('quests');
                      onClose();
                    }}
                    className="mt-4 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-bold text-white hover:bg-[#4752c4]"
                  >
                    عرض المهام
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {inventoryGifts.map((gift) => (
                    <div
                      key={gift.id}
                      className="rounded-2xl border border-white/[0.08] bg-gradient-to-l from-[#2b1f47]/60 to-[#1b1c20] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#a855f7]/20 text-[#d8b4fe]">
                            {gift.kind === 'coins50' ? (
                              <Coins className="h-5 w-5" />
                            ) : (
                              <Sparkles className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-bold text-white">{gift.title}</div>
                            <div className="text-xs text-[#949ba4]">{gift.description}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={giftBusyId === gift.id}
                            onClick={async () => {
                              setGiftBusyId(gift.id);
                              try {
                                await onRedeemGift(gift);
                              } finally {
                                setGiftBusyId(null);
                              }
                            }}
                            className="rounded-lg bg-[#23a55a] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1d8e4c] disabled:opacity-50"
                          >
                            {tr(lang, 'redeemNow')}
                          </button>
                          <button
                            type="button"
                            disabled={giftBusyId === gift.id}
                            onClick={() =>
                              setGiftPickerId((prev) => (prev === gift.id ? null : gift.id))
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#4752c4] disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>{tr(lang, 'sendToFriend')}</span>
                          </button>
                        </div>
                      </div>

                      {giftPickerId === gift.id && (
                        <div className="mt-3 border-t border-white/[0.08] pt-3">
                          <div className="mb-2 text-[11px] font-semibold text-[#cbd5e1]">
                            اختر صديقاً لإرسال بطاقة الهدية له:
                          </div>
                          {friendsList.length === 0 ? (
                            <div className="text-xs text-[#949ba4]">
                              لا توجد محادثات خاصة بعد. أضف صديقاً أولاً ثم أعد المحاولة.
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {friendsList.map((f) => (
                                <button
                                  key={f.uid}
                                  type="button"
                                  disabled={giftBusyId === gift.id}
                                  onClick={async () => {
                                    setGiftBusyId(gift.id);
                                    try {
                                      await onSendGiftToFriend(gift, f);
                                      setGiftPickerId(null);
                                      onClose();
                                    } finally {
                                      setGiftBusyId(null);
                                    }
                                  }}
                                  className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#121214] px-2.5 py-1.5 text-xs font-semibold text-white hover:border-[#5865f2] hover:bg-[#5865f2]/20"
                                >
                                  <Avatar src={f.photoURL} name={f.displayName} size="xs" />
                                  <span>{f.displayName}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. Server Boost & Nitro */}
          {activeTab === 'boost' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabBoost')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  حالة اشتراك نيترو ومزايا تعزيز السيرفر وبث الشاشة بدقة 1080p.
                </p>
              </div>

              <div className="rounded-2xl border border-[#a855f7]/30 bg-gradient-to-l from-[#3b1d5a] via-[#221933] to-[#1b1c20] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#a855f7]/25 text-[#e9d5ff]">
                      {nitroStatus.active ? <Crown className="h-6 w-6 text-[#fbbf24]" /> : <Lock className="h-6 w-6" />}
                    </div>
                    <div>
                      <div className="text-lg font-bold text-white">
                        {nitroStatus.active ? 'نيترو مجلس مفعّل!' : 'لا يوجد نيترو مفعّل حالياً'}
                      </div>
                      <div className="text-xs text-[#cbd5e1]">
                        {nitroStatus.source === 'owner'
                          ? 'مفعّل دائماً لمالك الموقع'
                          : nitroStatus.source === 'grant'
                            ? `منحة خاصة — المتبقي: ${formatRemainingTime(nitroStatus.expiresAtMs)}`
                            : nitroStatus.source === 'quest'
                              ? `مكافأة مهمة — المتبقي: ${formatRemainingTime(nitroStatus.expiresAtMs)}`
                              : 'احصل عليه من المهام اليومية أو عبر منحة مالك الموقع'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToHomeSection('nitro');
                        onClose();
                      }}
                      className="rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#121214] hover:bg-white/90"
                    >
                      {isSiteOwner ? 'لوحة إدارة النيترو' : 'صفحة نيترو'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToHomeSection('quests');
                        onClose();
                      }}
                      className="rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
                    >
                      المهام
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-white/[0.06] bg-[#1b1c20] p-4">
                  <div className="text-xs font-bold text-white">بث شاشة Full HD 1080p</div>
                  <div className="mt-1 text-xs leading-5 text-[#949ba4]">
                    فتح جودة 1080p مع معدل إطارات سلس داخل جميع الغرف الصوتية.
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-[#1b1c20] p-4">
                  <div className="text-xs font-bold text-white">رصيد الكوينز الحالي</div>
                  <div className="mt-1 flex items-center gap-1.5 font-mono text-base font-bold text-[#fbbf24]">
                    <Coins className="h-4 w-4" />
                    <span>{rewards.coins}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. Appearance & Wallpaper */}
          {activeTab === 'appearance' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabAppearance')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  خصص ثيم التطبيق، خلفية الدردشة، كثافة الرسائل، وحجم الخط.
                </p>
              </div>

              <div>
                <div className="mb-3 text-xs font-bold text-[#dbdee1]">ثيمات التطبيق</div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {THEME_PRESETS.map((theme) => {
                    const selected = prefs.theme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => onUpdatePrefs({ theme: theme.id })}
                        className={`rounded-xl border p-3 text-right transition-all ${
                          selected
                            ? 'border-[#5865f2] bg-[#5865f2]/15 ring-1 ring-[#5865f2]'
                            : 'border-white/[0.06] bg-[#1b1c20] hover:border-white/[0.2]'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <div className="flex gap-1">
                            {theme.swatches.map((hex) => (
                              <span
                                key={hex}
                                style={{ backgroundColor: hex }}
                                className="h-5 w-5 rounded-full border border-white/15"
                              />
                            ))}
                          </div>
                          {selected && <Check className="h-4 w-4 text-[#5865f2]" />}
                        </div>
                        <div className="text-xs font-bold text-white">
                          {lang === 'ar' ? theme.labelAr : theme.labelEn}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#dbdee1]">خلفيات الدردشة من المتجر</span>
                  <button
                    type="button"
                    onClick={() => {
                      onJumpToHomeSection('shop');
                      onClose();
                    }}
                    className="text-xs font-semibold text-[#818cf8] hover:underline"
                  >
                    فتح المتجر
                  </button>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {shopThemes.map((item) => {
                    const owned = item.freeStarter || rewards.ownedItems.includes(item.id);
                    const equipped = rewards.equippedTheme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!owned}
                        onClick={() => onEquipShopItem(item.id, 'theme')}
                        className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-right transition-colors ${
                          equipped
                            ? 'border-[#23a55a] bg-[#23a55a]/10'
                            : owned
                              ? 'border-white/[0.08] bg-[#1b1c20] hover:border-white/[0.2]'
                              : 'cursor-not-allowed border-white/[0.04] bg-[#18191c] opacity-55'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className={`h-9 w-9 shrink-0 rounded-lg border border-white/15 ${item.previewBg}`} />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-white">{item.name}</div>
                            <div className="text-[10px] text-[#949ba4]">
                              {equipped ? 'مفعّلة الآن' : owned ? 'مملوكة' : `في المتجر (${item.price} كوينز)`}
                            </div>
                          </div>
                        </div>
                        {!owned && <Lock className="h-3.5 w-3.5 shrink-0 text-[#949ba4]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid gap-4 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5 sm:grid-cols-2">
                <div>
                  <div className="mb-2 text-xs font-bold text-[#dbdee1]">كثافة الرسائل</div>
                  <div className="grid grid-cols-2 gap-2">
                    {(['cozy', 'compact'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onUpdatePrefs({ density: d })}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                          prefs.density === d
                            ? 'border-[#5865f2] bg-[#5865f2]/20 text-white'
                            : 'border-white/[0.06] bg-[#121214] text-[#949ba4]'
                        }`}
                      >
                        {d === 'cozy' ? 'مريح (Cozy)' : 'مضغوط (Compact)'}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#dbdee1]">
                    <span>حجم خط الدردشة</span>
                    <span className="font-mono text-[#818cf8]">{prefs.fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={13}
                    max={18}
                    step={1}
                    value={prefs.fontSize}
                    onChange={(e) => onUpdatePrefs({ fontSize: Number(e.target.value) })}
                    className="stream-slider w-full"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 7. Accessibility */}
          {activeTab === 'accessibility' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabAccessibility')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  إعدادات الراحة البصرية وتقليل الحركة والتباين العالي.
                </p>
              </div>
              <ToggleSwitch
                checked={prefs.reducedMotion}
                onChange={(v) => onUpdatePrefs({ reducedMotion: v })}
                label="تقليل الحركة والتأثيرات"
                description="تعطيل الحركات والانتقالات السريعة لإراحة العين."
              />
              <ToggleSwitch
                checked={prefs.highContrast}
                onChange={(v) => onUpdatePrefs({ highContrast: v })}
                label="تباين عالٍ للحدود"
                description="زيادة وضوح الفواصل والحدود بين القوائم والرسائل."
              />
              <div className="rounded-xl border border-white/[0.06] bg-[#1b1c20] px-4 py-3.5">
                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-white">
                  <span>توازن وتشبع الألوان</span>
                  <span className="font-mono text-xs text-[#818cf8]">{prefs.saturation}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={130}
                  step={5}
                  value={prefs.saturation}
                  onChange={(e) => onUpdatePrefs({ saturation: Number(e.target.value) })}
                  className="stream-slider w-full"
                />
              </div>
            </div>
          )}

          {/* 8. Voice & Video */}
          {activeTab === 'voice' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabVoice')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  اختر الميكروفون والسماعات واختبر مستوى صوتك مباشرة قبل دخول الغرفة الصوتية.
                </p>
              </div>

              <div className="grid gap-4 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#dbdee1]">جهاز الإدخال (الميكروفون)</label>
                  <select
                    value={prefs.inputDeviceId}
                    onChange={(e) => onUpdatePrefs({ inputDeviceId: e.target.value })}
                    className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-xs text-white outline-none focus:border-[#5865f2]"
                  >
                    <option value="">الافتراضي</option>
                    {inputDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `ميكروفون ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#dbdee1]">جهاز الإخراج (السماعات)</label>
                  <select
                    value={prefs.outputDeviceId}
                    onChange={(e) => onUpdatePrefs({ outputDeviceId: e.target.value })}
                    className="w-full rounded-lg border border-white/[0.08] bg-[#121214] px-3 py-2 text-xs text-white outline-none focus:border-[#5865f2]"
                  >
                    <option value="">الافتراضي</option>
                    {outputDevices.map((d, i) => (
                      <option key={d.deviceId || i} value={d.deviceId}>
                        {d.label || `سماعة ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold text-[#dbdee1]">
                    <span>مستوى صوت الميكروفون</span>
                    <span className="font-mono">{prefs.inputVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.inputVolume}
                    onChange={(e) => onUpdatePrefs({ inputVolume: Number(e.target.value) })}
                    className="stream-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-2 flex justify-between text-xs font-semibold text-[#dbdee1]">
                    <span>مستوى صوت السماعة</span>
                    <span className="font-mono">{prefs.outputVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={prefs.outputVolume}
                    onChange={(e) => onUpdatePrefs({ outputVolume: Number(e.target.value) })}
                    className="stream-slider w-full"
                  />
                </div>
              </div>

              {/* Live Mic Test */}
              <div className="rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white">اختبار الميكروفون المباشر</div>
                    <div className="text-xs text-[#949ba4]">تحدث بعد الضغط للتأكد من التقاط الصوت.</div>
                  </div>
                  <button
                    type="button"
                    onClick={testingMic ? stopMicTest : startMicTest}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white ${
                      testingMic ? 'bg-[#da373c] hover:bg-[#b82d31]' : 'bg-[#5865f2] hover:bg-[#4752c4]'
                    }`}
                  >
                    {testingMic ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                    <span>{testingMic ? tr(lang, 'stopTestMic') : tr(lang, 'testMic')}</span>
                  </button>
                </div>
                <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#121214]">
                  <div
                    style={{ width: `${testLevel}%` }}
                    className="h-full rounded-full bg-gradient-to-l from-[#23a55a] to-[#4ade80] transition-all duration-75"
                  />
                </div>
                {micTestError && <div className="mt-2 text-xs text-red-300">{micTestError}</div>}
              </div>

              <div className="space-y-3">
                <ToggleSwitch
                  checked={prefs.noiseSuppression}
                  onChange={(v) => onUpdatePrefs({ noiseSuppression: v })}
                  label="عزل الضوضاء (Noise Suppression)"
                  description="تقليل صوت المراوح واللوحة المفاتيح أثناء المكالمات."
                />
                <ToggleSwitch
                  checked={prefs.echoCancellation}
                  onChange={(v) => onUpdatePrefs({ echoCancellation: v })}
                  label="إلغاء الصدى (Echo Cancellation)"
                  description="منع تكرار صوت أصدقائك عبر السماعات."
                />
                <ToggleSwitch
                  checked={prefs.autoGainControl}
                  onChange={(v) => onUpdatePrefs({ autoGainControl: v })}
                  label="موازنة الصوت التلقائية"
                  description="ضبط علو الصوت تلقائياً ليبقى واضحاً."
                />
              </div>
            </div>
          )}

          {/* 9. Messages & Chat */}
          {activeTab === 'messages' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabMessages')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">خيارات الإرسال وعرض المحتوى داخل المحادثات.</p>
              </div>
              <ToggleSwitch
                checked={prefs.enterToSend}
                onChange={(v) => onUpdatePrefs({ enterToSend: v })}
                label="إرسال الرسالة بزر Enter"
                description="عند إيقافه يمكنك استخدام Ctrl+Enter للإرسال و Enter لسطر جديد."
              />
              <ToggleSwitch
                checked={prefs.showLinkPreviews}
                onChange={(v) => onUpdatePrefs({ showLinkPreviews: v })}
                label="عرض معاينات الصور والمرفقات تلقائياً"
                description="إظهار الصور والملفات مباشرة داخل سجل المحادثة."
              />
              <div className="rounded-xl border border-[#5865f2]/25 bg-[#5865f2]/10 p-4 text-xs leading-6 text-[#cbd5e1]">
                إيموجيات مجلس الحصرية: يستخدم مجلس نظام الإيموجيات الخاصة بالمتجر فقط وتُمنع الإيموجيات الخارجية تلقائياً للحفاظ على هوية الموقع.
              </div>
            </div>
          )}

          {/* 10. Notifications */}
          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabNotifications')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  تحكم بإشعارات المتصفح، رنين المكالمات الواردة، وتنبيهات الرسائل الخاصة.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#1b1c20] p-5">
                <div>
                  <div className="text-sm font-bold text-white">إذن إشعارات النظام / المتصفح</div>
                  <div className="mt-0.5 text-xs text-[#949ba4]">
                    الحالة الحالية:{' '}
                    <span className="font-semibold text-white">
                      {notifPerm === 'granted'
                        ? 'مفعّل'
                        : notifPerm === 'denied'
                          ? 'مرفوض من المتصفح'
                          : 'لم يُطلب بعد'}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRequestNotifPermission}
                    className="rounded-lg bg-[#5865f2] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4752c4]"
                  >
                    {tr(lang, 'enableDesktopNotif')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      ringtone.configure({ enabled: true, volumePercent: prefs.ringtoneVolume });
                      ringtone.playTestTone();
                      sendDesktopNotification('مجلس', 'هذا إشعار تجريبي للمكالمات والرسائل.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#2a2a2f] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#35353c]"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>{tr(lang, 'testNotif')}</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#23a55a]/25 bg-[#1b1c20] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white">
                      إشعارات الخلفية للأندرويد (FCM)
                    </div>
                    <div className="mt-0.5 text-xs leading-5 text-[#949ba4]">
                      الحالة:{' '}
                      <span
                        className={`font-semibold ${
                          pushTokenActive
                            ? 'text-[#23a55a]'
                            : vapidReady
                              ? 'text-amber-300'
                              : 'text-[#cbd5e1]'
                        }`}
                      >
                        {pushTokenActive
                          ? 'مفعّل على هذا الجهاز'
                          : vapidReady
                            ? 'جاهز للتفعيل'
                            : 'بانتظار مفتاح Web Push (VAPID)'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-5 text-[#8b96ad]">
                      يُسجّل هاتفك في Firebase Cloud Messaging لاستقبال رنين المكالمات وإشعارات الرسائل حتى بعد إغلاق التطبيق بالكامل.
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {pushTokenActive ? (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={handleDisableBackgroundPush}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/15 px-3.5 py-2 text-xs font-bold text-red-200 hover:bg-red-500/25 disabled:opacity-60"
                      >
                        {pushBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>إيقاف على هذا الجهاز</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={pushBusy}
                        onClick={handleEnableBackgroundPush}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#23a55a] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1d8e4c] disabled:opacity-60"
                      >
                        {pushBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        <span>تفعيل إشعارات الخلفية</span>
                      </button>
                    )}
                  </div>
                </div>
                {pushMessage && (
                  <div
                    className={`mt-3 rounded-lg px-3 py-2 text-xs ${
                      pushMessage.ok
                        ? 'bg-[#23a55a]/15 text-[#6ee7b7]'
                        : 'bg-amber-500/15 text-amber-200'
                    }`}
                  >
                    {pushMessage.text}
                  </div>
                )}
              </div>

              <ToggleSwitch
                checked={prefs.desktopNotifications}
                onChange={(v) => onUpdatePrefs({ desktopNotifications: v })}
                label="إشعارات سطح المكتب"
                description="عرض إشعار خارجي عند وصول مكالمة أو رسالة وأنت خارج الصفحة."
              />
              <ToggleSwitch
                checked={prefs.callNotifications}
                onChange={(v) => onUpdatePrefs({ callNotifications: v })}
                label="إشعارات المكالمات الواردة"
                description="تنبيه فوري عندما يتصل بك صديق أو يدعوك لغرفة صوتية."
              />
              <ToggleSwitch
                checked={prefs.dmNotifications}
                onChange={(v) => onUpdatePrefs({ dmNotifications: v })}
                label="إشعارات الرسائل الخاصة"
                description="تنبيه عند استلام رسالة جديدة في المحادثات الخاصة."
              />
              <ToggleSwitch
                checked={prefs.ringtoneEnabled}
                onChange={(v) => onUpdatePrefs({ ringtoneEnabled: v })}
                label="تشغيل صوت الرنين للمكالمات"
                description="إصدار نغمة رنين لطيفة عند تلقي مكالمة أو انتظار الرد."
              />
              <ToggleSwitch
                checked={prefs.messageSoundEnabled}
                onChange={(v) => onUpdatePrefs({ messageSoundEnabled: v })}
                label="نغمة وصول الرسائل"
                description="صوت تنبيه خفيف عند وصول رسالة خاصة جديدة."
              />

              <div className="rounded-xl border border-white/[0.06] bg-[#1b1c20] px-4 py-3.5">
                <div className="mb-2 flex items-center justify-between text-sm font-semibold text-white">
                  <span>{tr(lang, 'ringtoneVolume')}</span>
                  <span className="font-mono text-xs text-[#818cf8]">{prefs.ringtoneVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={prefs.ringtoneVolume}
                  onChange={(e) => onUpdatePrefs({ ringtoneVolume: Number(e.target.value) })}
                  className="stream-slider w-full"
                />
              </div>
            </div>
          )}

          {/* 11. Keybinds */}
          {activeTab === 'keybinds' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabKeybinds')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  اختصارات مفعّلة مباشرة في أي مكان داخل مجلس لتسريع الاستخدام.
                </p>
              </div>
              <div className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1b1c20]">
                {[
                  { action: 'البحث السريع عن شخص / محادثة', keys: 'Ctrl + K' },
                  { action: 'كتم / إلغاء كتم الميكروفون', keys: 'Ctrl + Shift + M' },
                  { action: 'كتم / تشغيل الصوت (Deafen)', keys: 'Ctrl + Shift + D' },
                  { action: 'فتح إعدادات المستخدم', keys: 'Alt + S' },
                  { action: 'إغلاق النافذة أو الإعدادات', keys: 'Esc' },
                ].map((row) => (
                  <div key={row.keys} className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <span className="text-sm font-medium text-[#f2f3f5]">{row.action}</span>
                    <kbd
                      dir="ltr"
                      className="rounded-lg border border-white/[0.12] bg-[#121214] px-2.5 py-1 font-mono text-xs font-bold text-[#dbdee1]"
                    >
                      {row.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 12. Language */}
          {activeTab === 'language' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabLanguage')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  اختر لغة واجهة مجلس — تتغير الواجهة واتجاه النصوص (RTL / LTR) فوراً.
                </p>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {SUPPORTED_LANGUAGES.map((l) => {
                  const selected = prefs.language === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => onUpdatePrefs({ language: l.code })}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3.5 text-right transition-all ${
                        selected
                          ? 'border-[#5865f2] bg-[#5865f2]/20 ring-1 ring-[#5865f2]'
                          : 'border-white/[0.06] bg-[#1b1c20] hover:border-white/[0.2]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-white">{l.nativeName}</div>
                        <div className="text-[11px] text-[#949ba4]">
                          {l.englishName} · {l.dir.toUpperCase()}
                        </div>
                      </div>
                      {selected && <Check className="h-4 w-4 text-[#5865f2]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 13. System & App */}
          {activeTab === 'system' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">{tr(lang, 'tabSystem')}</h2>
                <p className="mt-1 text-xs text-[#949ba4]">
                  تنزيل تطبيق مجلس للأجهزة وإدارة البيانات المحلية والمجموعات.
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#1b1c20] p-5">
                <div className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
                  <Download className="h-4 w-4 text-[#5865f2]" />
                  <span>{tr(lang, 'downloadApp')}</span>
                </div>
                <PWAInstallButton variant="card" />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-[#1b1c20] p-5">
                <div>
                  <div className="text-sm font-bold text-white">إعادة ضبط تفضيلات الواجهة</div>
                  <div className="text-xs text-[#949ba4]">
                    إعادة الثيم واللغة وحجم الخط والإشعارات إلى الإعدادات الافتراضية.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdatePrefs(DEFAULT_PREFERENCES)}
                  className="rounded-lg border border-white/[0.1] bg-[#2a2a2f] px-4 py-2 text-xs font-bold text-white hover:bg-[#35353c]"
                >
                  إعادة ضبط
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#da373c]/30 bg-[#da373c]/10 p-5">
                <div>
                  <div className="text-sm font-bold text-red-200">{tr(lang, 'removeAllServers')}</div>
                  <div className="text-xs text-red-200/80">
                    لديك حالياً {joinedServerCount} مجموعات منضم إليها. سيتم حذف ما تملكه ومغادرة الباقي.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={joinedServerCount === 0}
                  onClick={onRemoveAllServers}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#da373c] px-4 py-2 text-xs font-bold text-white hover:bg-[#b82d31] disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{tr(lang, 'removeAllServers')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
