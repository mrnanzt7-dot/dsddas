import React, { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Compass,
  Cpu,
  Gamepad2,
  Gift,
  GraduationCap,
  LayoutGrid,
  MonitorUp,
  Music2,
  Plus,
  Search,
  Sparkles,
  Store,
  Trophy,
  Tv,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { SERVER_ICON_PRESETS, ServerDoc, UserPublicProfile } from '../types/chat';
import { Avatar } from './Avatar';
import { UserControlBar } from './UserControlBar';

export type DiscoverCategory =
  | 'home'
  | 'gaming'
  | 'music'
  | 'entertainment'
  | 'tech'
  | 'education'
  | 'students';

export type DiscoverSidebarTab = 'servers' | 'apps';

interface DiscoverTemplate {
  id: string;
  name: string;
  description: string;
  category: Exclude<DiscoverCategory, 'home'>;
  tag: string;
  iconPresetUrl: string;
  iconEmoji: string;
  bannerGradient: string;
  accentColor: string;
  badgeColor: string;
  pattern: 'arena' | 'prism' | 'sky' | 'voxel' | 'nebula' | 'cyber' | 'stage' | 'campus';
}

const CATEGORY_TABS: {
  id: DiscoverCategory;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'home', label: 'الرئيسية', icon: Compass },
  { id: 'gaming', label: 'الألعاب', icon: Gamepad2 },
  { id: 'music', label: 'الموسيقى', icon: Music2 },
  { id: 'entertainment', label: 'الترفيه', icon: Tv },
  { id: 'tech', label: 'العلوم والتقنية', icon: Cpu },
  { id: 'education', label: 'التعليم', icon: BookOpen },
  { id: 'students', label: 'مجتمعات الطلاب', icon: GraduationCap },
];

const CURATED_TEMPLATES: DiscoverTemplate[] = [
  {
    id: 'tpl_arena_legends',
    name: 'ساحة الأبطال',
    description: 'مجتمع لاعبي التحدي والبطولات اليومية. شارك لقطاتك وتكوّن مع فريقك للعب الجماعي.',
    category: 'gaming',
    tag: 'بطولات وألعاب جماعية',
    iconPresetUrl: SERVER_ICON_PRESETS[1].url,
    iconEmoji: '⚔️',
    bannerGradient: 'from-[#0f2e1f] via-[#2f4d18] to-[#b89b1a]',
    accentColor: '#facc15',
    badgeColor: '#22c55e',
    pattern: 'arena',
  },
  {
    id: 'tpl_creative_prism',
    name: 'استوديو الإبداع والفن',
    description: 'مساحة مفتوحة للمصممين والرسامين ومبتكري الصور والواجهات لتبادل الأعمال والأفكار.',
    category: 'tech',
    tag: 'تصميم وفن رقمي',
    iconPresetUrl: SERVER_ICON_PRESETS[2].url,
    iconEmoji: '🎨',
    bannerGradient: 'from-[#2e1065] via-[#db2777] to-[#f59e0b]',
    accentColor: '#38bdf8',
    badgeColor: '#22c55e',
    pattern: 'prism',
  },
  {
    id: 'tpl_sky_realm',
    name: 'عالم المغامرات والخيال',
    description: 'تجمع محبي ألعاب العالم المفتوح والأنمي والقصص الخيالية والغرف الصوتية المسائية.',
    category: 'entertainment',
    tag: 'أنمي وعالم مفتوح',
    iconPresetUrl: SERVER_ICON_PRESETS[0].url,
    iconEmoji: '🌌',
    bannerGradient: 'from-[#0f172a] via-[#1d4ed8] to-[#38bdf8]',
    accentColor: '#7dd3fc',
    badgeColor: '#22c55e',
    pattern: 'sky',
  },
  {
    id: 'tpl_voxel_builders',
    name: 'عالم البناء والمكعبات',
    description: 'شارك خرائطك وإبداعاتك الهندسية وابحث عن أصدقاء لبناء مدن وعوالم مشتركة.',
    category: 'gaming',
    tag: 'بناء ومغامرة',
    iconPresetUrl: SERVER_ICON_PRESETS[1].url,
    iconEmoji: '🧱',
    bannerGradient: 'from-[#0c4a6e] via-[#0284c7] to-[#16a34a]',
    accentColor: '#4ade80',
    badgeColor: '#22c55e',
    pattern: 'voxel',
  },
  {
    id: 'tpl_star_express',
    name: 'رحلة النجوم',
    description: 'نقاشات ألعاب الفضاء والأدوار، نصائح الفرق، ومراجعات التحديثات الجديدة أولاً بأول.',
    category: 'entertainment',
    tag: 'فضاء وخيال علمي',
    iconPresetUrl: SERVER_ICON_PRESETS[0].url,
    iconEmoji: '🚀',
    bannerGradient: 'from-[#1e1b4b] via-[#7e22ce] to-[#f43f5e]',
    accentColor: '#f9a8d4',
    badgeColor: '#22c55e',
    pattern: 'nebula',
  },
  {
    id: 'tpl_tactical_ops',
    name: 'الفرقة التكتيكية',
    description: 'سيرفر منسّق لألعاب التصويب والتكتيك مع قنوات صوتية للفرق وبطولات نهاية الأسبوع.',
    category: 'gaming',
    tag: 'تصويب وتكتيك',
    iconPresetUrl: SERVER_ICON_PRESETS[1].url,
    iconEmoji: '🎯',
    bannerGradient: 'from-[#450a0a] via-[#991b1b] to-[#ea580c]',
    accentColor: '#fb923c',
    badgeColor: '#22c55e',
    pattern: 'cyber',
  },
  {
    id: 'tpl_night_beats',
    name: 'ليالي الموسيقى والبودكاست',
    description: 'غرف استماع هادئة، مشاركة قوائم التشغيل، وجلسات دردشة صوتية لعشاق الموسيقى.',
    category: 'music',
    tag: 'موسيقى واستماع',
    iconPresetUrl: SERVER_ICON_PRESETS[0].url,
    iconEmoji: '🎧',
    bannerGradient: 'from-[#090d24] via-[#4338ca] to-[#a855f7]',
    accentColor: '#c084fc',
    badgeColor: '#22c55e',
    pattern: 'stage',
  },
  {
    id: 'tpl_code_lab',
    name: 'مختبر البرمجة والتقنية',
    description: 'مجتمع للمبرمجين والمهتمين بالذكاء الاصطناعي وتطوير المواقع وتبادل الخبرات العملية.',
    category: 'tech',
    tag: 'برمجة وتطوير',
    iconPresetUrl: SERVER_ICON_PRESETS[2].url,
    iconEmoji: '💻',
    bannerGradient: 'from-[#042f2e] via-[#0f766e] to-[#2563eb]',
    accentColor: '#2dd4bf',
    badgeColor: '#22c55e',
    pattern: 'cyber',
  },
  {
    id: 'tpl_study_hub',
    name: 'قاعة الدراسة والطلاب',
    description: 'جلسات مذاكرة جماعية، ملخصات جامعية، ودعم دراسي متبادل في جميع التخصصات.',
    category: 'students',
    tag: 'دراسة وتخصصات',
    iconPresetUrl: SERVER_ICON_PRESETS[2].url,
    iconEmoji: '🎓',
    bannerGradient: 'from-[#172554] via-[#1e40af] to-[#0891b2]',
    accentColor: '#67e8f9',
    badgeColor: '#22c55e',
    pattern: 'campus',
  },
  {
    id: 'tpl_learn_languages',
    name: 'أكاديمية اللغات والمهارات',
    description: 'تعلّم الإنجليزية والمهارات الحديثة عبر محادثات يومية ودروس تفاعلية مبسّطة.',
    category: 'education',
    tag: 'لغات ومهارات',
    iconPresetUrl: SERVER_ICON_PRESETS[0].url,
    iconEmoji: '📚',
    bannerGradient: 'from-[#1e293b] via-[#3730a3] to-[#0d9488]',
    accentColor: '#5eead4',
    badgeColor: '#22c55e',
    pattern: 'campus',
  },
  {
    id: 'tpl_sound_studio',
    name: 'صنّاع الصوت والإيقاع',
    description: 'شارك مقاطعك الصوتية وتوزيعاتك وتعلّم أساسيات الهندسة الصوتية مع مجتمع متعاون.',
    category: 'music',
    tag: 'إنتاج صوتي',
    iconPresetUrl: SERVER_ICON_PRESETS[2].url,
    iconEmoji: '🎹',
    bannerGradient: 'from-[#18181b] via-[#6d28d9] to-[#db2777]',
    accentColor: '#f472b6',
    badgeColor: '#22c55e',
    pattern: 'prism',
  },
  {
    id: 'tpl_movie_club',
    name: 'نادي السينما والترفيه',
    description: 'مراجعات الأفلام والمسلسلات، ليالي مشاهدة جماعية عبر مشاركة الشاشة ونقاشات شيّقة.',
    category: 'entertainment',
    tag: 'أفلام ونقاشات',
    iconPresetUrl: SERVER_ICON_PRESETS[0].url,
    iconEmoji: '🎬',
    bannerGradient: 'from-[#27101f] via-[#7c2d12] to-[#b45309]',
    accentColor: '#fbbf24',
    badgeColor: '#22c55e',
    pattern: 'stage',
  },
];

const BannerArtwork: React.FC<{ pattern: DiscoverTemplate['pattern']; accent: string }> = ({
  pattern,
  accent,
}) => {
  switch (pattern) {
    case 'arena':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-45" aria-hidden="true">
          <polygon points="0,128 90,20 175,128" fill={accent} fillOpacity="0.2" />
          <polygon points="150,128 240,12 320,128" fill="#ffffff" fillOpacity="0.14" />
          <circle cx="255" cy="36" r="24" fill={accent} fillOpacity="0.28" />
          <path d="M18 96 L96 58 L174 88 L252 44 L310 72" stroke={accent} strokeWidth="2.5" fill="none" strokeOpacity="0.55" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-55" aria-hidden="true">
          <circle cx="70" cy="40" r="56" fill="#22d3ee" fillOpacity="0.3" />
          <circle cx="170" cy="75" r="62" fill="#f43f5e" fillOpacity="0.3" />
          <circle cx="260" cy="30" r="48" fill="#facc15" fillOpacity="0.35" />
          <path d="M0 100 Q80 20 160 80 T320 50" stroke="#ffffff" strokeWidth="2" fill="none" strokeOpacity="0.35" />
        </svg>
      );
    case 'voxel':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-45" aria-hidden="true">
          <rect x="24" y="42" width="38" height="38" rx="6" fill="#ffffff" fillOpacity="0.16" />
          <rect x="68" y="22" width="30" height="30" rx="5" fill={accent} fillOpacity="0.38" />
          <rect x="190" y="54" width="44" height="44" rx="6" fill="#15803d" fillOpacity="0.55" />
          <rect x="244" y="26" width="52" height="52" rx="8" fill="#ffffff" fillOpacity="0.14" />
          <rect x="122" y="72" width="34" height="34" rx="6" fill={accent} fillOpacity="0.3" />
        </svg>
      );
    case 'nebula':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-55" aria-hidden="true">
          <circle cx="230" cy="52" r="50" fill={accent} fillOpacity="0.22" />
          <ellipse cx="145" cy="76" rx="120" ry="26" transform="rotate(-14 145 76)" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="2" fill="none" />
          <circle cx="52" cy="28" r="2.5" fill="#ffffff" />
          <circle cx="98" cy="18" r="1.8" fill="#ffffff" />
          <circle cx="195" cy="24" r="2" fill="#ffffff" />
          <circle cx="275" cy="84" r="2.5" fill="#ffffff" />
          <circle cx="292" cy="30" r="1.5" fill="#ffffff" />
        </svg>
      );
    case 'cyber':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-40" aria-hidden="true">
          <path d="M0 32 H320 M0 64 H320 M0 96 H320 M64 0 V128 M128 0 V128 M192 0 V128 M256 0 V128" stroke={accent} strokeOpacity="0.35" strokeWidth="1" />
          <polygon points="160,18 220,64 160,110 100,64" fill={accent} fillOpacity="0.2" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="1.5" />
        </svg>
      );
    case 'stage':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-50" aria-hidden="true">
          <path d="M0 100 Q45 50 90 92 T180 76 T270 86 T320 62 V128 H0 Z" fill={accent} fillOpacity="0.24" />
          <circle cx="160" cy="40" r="34" fill="#ffffff" fillOpacity="0.14" />
          <path d="M40 0 L130 128 M280 0 L190 128" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="16" />
        </svg>
      );
    case 'campus':
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-45" aria-hidden="true">
          <rect x="26" y="48" width="28" height="80" fill="#ffffff" fillOpacity="0.14" rx="4" />
          <rect x="64" y="30" width="44" height="98" fill={accent} fillOpacity="0.22" rx="4" />
          <rect x="200" y="40" width="52" height="88" fill="#ffffff" fillOpacity="0.12" rx="4" />
          <rect x="262" y="20" width="34" height="108" fill={accent} fillOpacity="0.24" rx="4" />
        </svg>
      );
    case 'sky':
    default:
      return (
        <svg viewBox="0 0 320 128" className="absolute inset-0 h-full w-full opacity-50" aria-hidden="true">
          <circle cx="240" cy="40" r="36" fill={accent} fillOpacity="0.3" />
          <path d="M0 95 Q80 58 160 88 T320 74 V128 H0 Z" fill="#ffffff" fillOpacity="0.16" />
          <path d="M0 110 Q90 80 180 102 T320 90 V128 H0 Z" fill="#0f172a" fillOpacity="0.3" />
        </svg>
      );
  }
};

interface BuiltInAppItem {
  id: string;
  name: string;
  description: string;
  category: string;
  gradient: string;
  icon: React.FC<{ className?: string }>;
  actionLabel: string;
  action: 'shop' | 'quests' | 'nitro' | 'createServer';
}

const BUILTIN_APPS: BuiltInAppItem[] = [
  {
    id: 'app_shop',
    name: 'متجر الزينات والمظاهر',
    description: 'خصّص صورتك الشخصية بإطارات وحزم ولوحات أسماء مميزة تظهر في كل المحادثات.',
    category: 'التخصيص',
    gradient: 'from-[#5865f2] to-[#a855f7]',
    icon: Store,
    actionLabel: 'فتح المتجر',
    action: 'shop',
  },
  {
    id: 'app_quests',
    name: 'مركز المهام والكوينز',
    description: 'أكمل مهام التفاعل اليومية واجمع الكوينز لفتح مزايا وعناصر مجانية من المتجر.',
    category: 'المكافآت',
    gradient: 'from-[#f59e0b] to-[#ea580c]',
    icon: Trophy,
    actionLabel: 'استعراض المهام',
    action: 'quests',
  },
  {
    id: 'app_nitro',
    name: 'مجلس نيترو وهدايا الأصدقاء',
    description: 'أرسل هدايا تفاعلية فورية لأصدقائك في الرسائل الخاصة واستمتع بمزايا إضافية.',
    category: 'المزايا',
    gradient: 'from-[#ec4899] to-[#8b5cf6]',
    icon: Gift,
    actionLabel: 'فتح نيترو',
    action: 'nitro',
  },
  {
    id: 'app_voice',
    name: 'غرف الصوت ومشاركة الشاشة',
    description: 'أنشئ سيرفراً جاهزاً بقنوات صوتية عالية الوضوح مع دعم مشاركة الشاشة المباشرة.',
    category: 'الصوت والفيديو',
    gradient: 'from-[#10b981] to-[#0ea5e9]',
    icon: MonitorUp,
    actionLabel: 'إنشاء سيرفر',
    action: 'createServer',
  },
];

interface DiscoverViewProps {
  profile: UserPublicProfile;
  joinedIds: Set<string>;
  muted: boolean;
  deafened: boolean;
  decorationId?: string | null;
  decorationVariant?: string;
  nameplateBgClass?: string;
  onLoadServers: () => Promise<ServerDoc[]>;
  onJoinServer: (server: ServerDoc) => Promise<void>;
  onOpenServer: (serverId: string) => void;
  onCreateFromTemplate: (input: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  }) => Promise<void>;
  onOpenCreateServer: () => void;
  onOpenHomeSection: (sec: 'shop' | 'quests' | 'nitro') => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onOpenProfileSettings: () => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  joinedIds,
  muted,
  deafened,
  decorationId,
  decorationVariant,
  nameplateBgClass,
  onLoadServers,
  onJoinServer,
  onOpenServer,
  onCreateFromTemplate,
  onOpenCreateServer,
  onOpenHomeSection,
  onToggleMute,
  onToggleDeafen,
  onOpenProfileSettings,
}) => {
  const [sidebarTab, setSidebarTab] = useState<DiscoverSidebarTab>('servers');
  const [category, setCategory] = useState<DiscoverCategory>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [publicServers, setPublicServers] = useState<ServerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    onLoadServers()
      .then((list) => {
        if (active) setPublicServers(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onLoadServers]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredPublicServers = useMemo(() => {
    if (!normalizedQuery) return publicServers;
    return publicServers.filter(
      (srv) =>
        srv.name.toLowerCase().includes(normalizedQuery) ||
        (srv.description || '').toLowerCase().includes(normalizedQuery)
    );
  }, [publicServers, normalizedQuery]);

  const filteredTemplates = useMemo(() => {
    return CURATED_TEMPLATES.filter((tpl) => {
      if (category !== 'home' && tpl.category !== category) return false;
      if (!normalizedQuery) return true;
      return (
        tpl.name.toLowerCase().includes(normalizedQuery) ||
        tpl.description.toLowerCase().includes(normalizedQuery) ||
        tpl.tag.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [category, normalizedQuery]);

  const filteredApps = useMemo(() => {
    if (!normalizedQuery) return BUILTIN_APPS;
    return BUILTIN_APPS.filter(
      (app) =>
        app.name.toLowerCase().includes(normalizedQuery) ||
        app.description.toLowerCase().includes(normalizedQuery) ||
        app.category.toLowerCase().includes(normalizedQuery)
    );
  }, [normalizedQuery]);

  const activeCategoryLabel =
    CATEGORY_TABS.find((c) => c.id === category)?.label || 'الرئيسية';

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden md:gap-2.5">
      {/* Secondary Discover Sidebar (Desktop) */}
      <aside className="hidden h-full w-[240px] shrink-0 flex-col overflow-hidden border-l border-white/[0.06] bg-[var(--bg-sidebar)] md:flex md:rounded-[24px] md:border md:border-white/[0.06]">
        <div className="px-4 pt-4 pb-3">
          <h1 className="font-display text-xl font-bold text-white">استكشاف</h1>
        </div>

        <nav className="flex-1 space-y-1 px-2.5" aria-label="أقسام الاستكشاف">
          <button
            type="button"
            onClick={() => setSidebarTab('apps')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              sidebarTab === 'apps'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#949ba4] hover:bg-white/[0.05] hover:text-[#e2e8f0]'
            }`}
          >
            <LayoutGrid className="h-4.5 w-4.5 shrink-0" />
            <span>التطبيقات</span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarTab('servers')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
              sidebarTab === 'servers'
                ? 'bg-white/[0.1] text-white'
                : 'text-[#949ba4] hover:bg-white/[0.05] hover:text-[#e2e8f0]'
            }`}
          >
            <Compass className="h-4.5 w-4.5 shrink-0" />
            <span>السيرفرات</span>
          </button>

          <div className="my-3 h-px bg-white/[0.06]" />

          <button
            type="button"
            onClick={onOpenCreateServer}
            className="flex w-full items-center gap-3 rounded-lg border border-dashed border-white/[0.12] px-3 py-2.5 text-xs font-semibold text-[#cbd5e1] transition-colors hover:border-[#5865f2] hover:bg-[#5865f2]/15 hover:text-white"
          >
            <Plus className="h-4 w-4 text-[#818cf8]" />
            <span>إنشاء سيرفرك الخاص</span>
          </button>
        </nav>

        <UserControlBar
          profile={profile}
          muted={muted}
          deafened={deafened}
          decorationId={decorationId ?? undefined}
          decorationVariant={decorationVariant}
          nameplateBgClass={nameplateBgClass}
          onToggleMute={onToggleMute}
          onToggleDeafen={onToggleDeafen}
          onOpenProfileSettings={onOpenProfileSettings}
        />
      </aside>

      {/* Main Discover Canvas */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#18191e] md:rounded-[24px] md:border md:border-white/[0.06]">
        {/* Mobile Section Switcher (Servers / Apps / Create) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] bg-[#14151a] px-3 py-2 md:hidden">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSidebarTab('servers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                sidebarTab === 'servers'
                  ? 'bg-[#5865f2] text-white'
                  : 'bg-white/[0.06] text-[#949ba4]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>السيرفرات</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab('apps')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                sidebarTab === 'apps'
                  ? 'bg-[#5865f2] text-white'
                  : 'bg-white/[0.06] text-[#949ba4]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>التطبيقات</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenCreateServer}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1.5 text-[11px] font-semibold text-[#cbd5e1]"
          >
            <Plus className="h-3.5 w-3.5 text-[#818cf8]" />
            <span>إنشاء</span>
          </button>
        </div>

        {/* Top Category Bar & Search */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] bg-[#16171d] px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
            <span className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#5865f2]/15 text-[#99a5ff]">
              {sidebarTab === 'apps' ? (
                <LayoutGrid className="h-4 w-4" />
              ) : (
                <Compass className="h-4 w-4" />
              )}
            </span>

            {sidebarTab === 'servers' ? (
              CATEGORY_TABS.map((tab) => {
                const active = category === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategory(tab.id)}
                    className={`relative shrink-0 px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active ? 'text-white' : 'text-[#949ba4] hover:text-[#e2e8f0]'
                    }`}
                  >
                    {tab.label}
                    {active && (
                      <span className="absolute right-2 bottom-0 left-2 h-[2px] rounded-full bg-white" />
                    )}
                  </button>
                );
              })
            ) : (
              <span className="px-2 text-sm font-bold text-white">أدوات وتطبيقات مجلس</span>
            )}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 right-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7c8496]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={sidebarTab === 'apps' ? 'ابحث في التطبيقات...' : 'ابحث عن سيرفر...'}
              className="w-full rounded-lg border border-white/[0.08] bg-[#111216] py-1.5 pr-8 pl-8 text-xs text-white placeholder-[#7c8496] outline-none transition-colors focus:border-[#5865f2]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute top-1/2 left-2 -translate-y-1/2 rounded p-0.5 text-[#7c8496] hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="custom-scroll flex-1 overflow-y-auto">
          {/* Hero Gradient Banner */}
          <div className="relative overflow-hidden bg-gradient-to-l from-[#10183a] via-[#1c2f7a] to-[#2e3da8] px-6 py-12 sm:px-10 sm:py-16">
            <div
              className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-[#5865f2]/35 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-16 -bottom-24 h-64 w-64 rounded-full bg-[#38bdf8]/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative mx-auto max-w-6xl">
              <h2 className="font-display text-3xl font-black tracking-tight text-white sm:text-5xl">
                {sidebarTab === 'apps'
                  ? 'أدوات وتطبيقات مجلس'
                  : 'اعثر على مجتمعك في مجلس'}
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                {sidebarTab === 'apps'
                  ? 'استكشف الأدوات المدمجة لتحسين تجربتك الصوتية والكتابية وتخصيص ملفك الشخصي.'
                  : 'من الألعاب والموسيقى إلى التعلّم والتقنية، ستجد مكاناً يناسبك دائماً أو أنشئ سيرفرك بضغطة واحدة.'}
              </p>
            </div>
          </div>

          <div className="mx-auto max-w-6xl space-y-8 px-4 py-7 sm:px-8">
            {sidebarTab === 'apps' ? (
              <div>
                <h3 className="mb-4 font-display text-lg font-bold text-white">
                  تطبيقات مدمجة متاحة الآن
                </h3>
                {filteredApps.length === 0 ? (
                  <div className="rounded-xl border border-white/[0.06] bg-[#1f2128] py-12 text-center text-sm text-[#949ba4]">
                    لا توجد تطبيقات مطابقة للبحث.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {filteredApps.map((app) => {
                      const Icon = app.icon;
                      return (
                        <div
                          key={app.id}
                          className="group flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#202229] transition-all hover:border-white/[0.15] hover:bg-[#252831]"
                        >
                          <div
                            className={`relative flex h-28 items-center justify-center bg-gradient-to-br ${app.gradient}`}
                          >
                            <Icon className="h-12 w-12 text-white/95 drop-shadow-lg transition-transform group-hover:scale-110" />
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <span className="text-[11px] font-semibold text-[#99a5ff]">
                              {app.category}
                            </span>
                            <h4 className="mt-1 font-display text-sm font-bold text-white">
                              {app.name}
                            </h4>
                            <p className="mt-1.5 flex-1 text-xs leading-5 text-[#9aa3b5]">
                              {app.description}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                if (app.action === 'createServer') {
                                  onOpenCreateServer();
                                } else {
                                  onOpenHomeSection(app.action);
                                }
                              }}
                              className="mt-4 w-full rounded-lg bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
                            >
                              {app.actionLabel}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Live Public Servers from Firestore */}
                {(loading || filteredPublicServers.length > 0) && (
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-white">
                        السيرفرات العامة النشطة
                      </h3>
                      {!loading && (
                        <span className="text-xs font-medium text-[#949ba4]">
                          {filteredPublicServers.length} سيرفر متاح
                        </span>
                      )}
                    </div>

                    {loading ? (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {[0, 1, 2, 3].map((i) => (
                          <div
                            key={i}
                            className="h-64 animate-pulse rounded-xl border border-white/[0.06] bg-[#202229]"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredPublicServers.map((srv) => {
                          const joined = joinedIds.has(srv.id);
                          const isBusy = busyId === srv.id;
                          return (
                            <div
                              key={srv.id}
                              onClick={async () => {
                                if (joined) {
                                  onOpenServer(srv.id);
                                  return;
                                }
                                if (isBusy) return;
                                setBusyId(srv.id);
                                try {
                                  await onJoinServer(srv);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#202229] transition-all hover:border-[#5865f2]/60 hover:bg-[#262933] hover:shadow-xl"
                            >
                              {/* Cover */}
                              <div className="relative h-28 bg-gradient-to-br from-[#1e293b] via-[#312e81] to-[#5865f2]/80">
                                <Sparkles className="absolute top-3 left-3 h-4 w-4 text-white/40" />
                              </div>

                              {/* Icon */}
                              <div className="relative -mt-6 px-4">
                                <div className="inline-flex rounded-xl border-4 border-[#202229] bg-[#202229] shadow-lg transition-colors group-hover:border-[#262933] group-hover:bg-[#262933]">
                                  <Avatar src={srv.iconURL} name={srv.name} size="lg" square />
                                </div>
                              </div>

                              {/* Body */}
                              <div className="flex flex-1 flex-col px-4 pt-2 pb-4">
                                <div className="flex items-center gap-1.5">
                                  <BadgeCheck className="h-4 w-4 shrink-0 text-[#23a55a]" />
                                  <h4 className="truncate font-display text-sm font-bold text-white">
                                    {srv.name}
                                  </h4>
                                </div>
                                <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-5 text-[#9aa3b5]">
                                  {srv.description || 'مجتمع عام على منصة مجلس.'}
                                </p>

                                <div className="mt-4 flex items-center justify-between gap-2 pt-1 text-[11px]">
                                  <span className="inline-flex items-center gap-1.5 text-[#949ba4]">
                                    <span className="h-2 w-2 rounded-full bg-[#23a55a]" />
                                    عام ومفتوح
                                  </span>
                                  <span
                                    className={`rounded-md px-2.5 py-1 font-semibold transition-colors ${
                                      joined
                                        ? 'bg-white/[0.08] text-white'
                                        : 'bg-[#5865f2] text-white group-hover:bg-[#4752c4]'
                                    }`}
                                  >
                                    {joined ? 'فتح' : isBusy ? 'جاري...' : 'انضمام'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Featured Community Starters */}
                <div>
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-white">
                      {category === 'home'
                        ? 'السيرفرات المميزة'
                        : `قوالب مجتمعات ${activeCategoryLabel}`}
                    </h3>
                    <span className="text-xs text-[#949ba4]">
                      اضغط على أي مجتمع لإطلاقه كسيرفر جاهز
                    </span>
                  </div>

                  {filteredTemplates.length === 0 ? (
                    <div className="rounded-xl border border-white/[0.06] bg-[#1f2128] py-12 text-center text-sm text-[#949ba4]">
                      لا توجد نتائج مطابقة للبحث في هذا القسم.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredTemplates.map((tpl) => {
                        const isBusy = busyId === tpl.id;
                        return (
                          <div
                            key={tpl.id}
                            onClick={async () => {
                              if (isBusy) return;
                              setBusyId(tpl.id);
                              try {
                                await onCreateFromTemplate({
                                  name: tpl.name,
                                  description: tpl.description,
                                  iconURL: tpl.iconPresetUrl,
                                  isPublic: true,
                                });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-[#202229] transition-all hover:border-white/[0.16] hover:bg-[#262933] hover:shadow-xl"
                          >
                            {/* Banner */}
                            <div
                              className={`relative h-32 overflow-hidden bg-gradient-to-br ${tpl.bannerGradient}`}
                            >
                              <BannerArtwork pattern={tpl.pattern} accent={tpl.accentColor} />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                            </div>

                            {/* Overlapping Server Icon */}
                            <div className="relative -mt-6 px-4">
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl border-4 border-[#202229] bg-[#15161b] text-xl shadow-lg transition-colors group-hover:border-[#262933]">
                                <span aria-hidden="true">{tpl.iconEmoji}</span>
                              </div>
                            </div>

                            {/* Content */}
                            <div className="flex flex-1 flex-col px-4 pt-2 pb-4">
                              <div className="flex items-center gap-1.5">
                                <BadgeCheck className="h-4 w-4 shrink-0 text-[#23a55a]" />
                                <h4 className="truncate font-display text-sm font-bold text-white">
                                  {tpl.name}
                                </h4>
                              </div>
                              <p className="mt-1.5 line-clamp-2 flex-1 text-xs leading-5 text-[#9aa3b5]">
                                {tpl.description}
                              </p>

                              {/* Bottom Metadata Row */}
                              <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
                                <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-[#949ba4]">
                                  <Users className="h-3 w-3 shrink-0 text-[#23a55a]" />
                                  <span className="truncate">{tpl.tag}</span>
                                </span>
                                <span className="shrink-0 inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 font-semibold text-[#cbd5e1] transition-colors group-hover:bg-[#5865f2] group-hover:text-white">
                                  <Volume2 className="h-3 w-3" />
                                  {isBusy ? 'جاري...' : 'إطلاق'}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
