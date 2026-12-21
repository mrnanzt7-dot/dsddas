import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  Info,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DownloadAppModalProps {
  onClose: () => void;
}

type PlatformId = 'macos' | 'windows' | 'linux' | 'quest' | 'ios' | 'android';

const WINDOWS_EXE_URL =
  'https://github.com/mrnanzt7-dot/YANAL2/releases/download/v1.0.0/Majlis.Setup.1.0.0.exe';
const ANDROID_APK_URL =
  'https://github.com/mrnanzt7-dot/YANAL2/releases/download/v1.0.0/Majlis.apk';
const RELEASES_PAGE_URL = 'https://github.com/mrnanzt7-dot/YANAL2/releases';

function detectUserPlatform(): PlatformId {
  if (typeof navigator === 'undefined') return 'windows';
  const ua = navigator.userAgent.toLowerCase();
  if (/quest|oculus/.test(ua)) return 'quest';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/macintosh|mac os x/.test(ua)) return 'macos';
  if (/linux/.test(ua)) return 'linux';
  return 'windows';
}

const MacOSIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <div
    className={`flex h-20 w-20 flex-col items-center justify-center rounded-full transition-colors ${
      active ? 'bg-[#6b78f8] text-[#14162b]' : 'bg-[#a9acb3] text-[#1e1f22]'
    }`}
    aria-hidden="true"
  >
    <span className="text-[15px] font-semibold leading-none tracking-tight">mac</span>
    <span className="text-[28px] font-bold leading-[0.95] tracking-tight">OS</span>
  </div>
);

const WindowsIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 88 88"
    className={`h-20 w-20 transition-colors ${active ? 'text-[#6b78f8]' : 'text-[#a9acb3]'}`}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M0 12.402l35.687-4.86.016 34.423-35.67.203zm35.67 33.529l.028 34.453L.028 75.48.026 45.7zm4.326-39.025L87.314 0v41.527l-47.318.376zm47.329 39.349l-.011 41.34-47.318-6.678-.066-34.739z" />
  </svg>
);

const LinuxIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 64 64"
    className={`h-20 w-20 transition-colors ${active ? 'text-[#6b78f8]' : 'text-[#a9acb3]'}`}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M32 5c-5.8 0-9.6 4.4-9.6 10.6 0 2.5.4 5.1-.4 7.5-1.2 3.5-4.8 8.3-6.6 13.7-1.4 4.2-1.8 8.6-.4 11.4-.9.9-2.2 1.8-2.9 3.1-.8 1.5-.3 3.4 1.3 4.2 2.4 1.2 6.8 1.5 9.8.8 1.7-.4 3-.9 4.3-1.7 1.4.4 3 .6 4.5.6s3.1-.2 4.5-.6c1.3.8 2.6 1.3 4.3 1.7 3 .7 7.4.4 9.8-.8 1.6-.8 2.1-2.7 1.3-4.2-.7-1.3-2-2.2-2.9-3.1 1.4-2.8 1-7.2-.4-11.4-1.8-5.4-5.4-10.2-6.6-13.7-.8-2.4-.4-5-.4-7.5C41.6 9.4 37.8 5 32 5zm-3.6 10.5c1 0 1.8 1.1 1.8 2.4s-.8 2.4-1.8 2.4-1.8-1.1-1.8-2.4.8-2.4 1.8-2.4zm7.2 0c1 0 1.8 1.1 1.8 2.4s-.8 2.4-1.8 2.4-1.8-1.1-1.8-2.4.8-2.4 1.8-2.4zM32 20.6c2.6 0 4.6 1.3 4.6 2.5 0 1.4-2.2 2.9-4.6 2.9s-4.6-1.5-4.6-2.9c0-1.2 2-2.5 4.6-2.5zm0 8.2c4.4 0 8.6 3.7 9.9 9.7.9 4.1.6 8.3-1 11.2-2.1 1.8-5.3 2.7-8.9 2.7s-6.8-.9-8.9-2.7c-1.6-2.9-1.9-7.1-1-11.2 1.3-6 5.5-9.7 9.9-9.7z" />
  </svg>
);

const MetaQuestIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 100 64"
    className={`h-20 w-24 transition-colors ${active ? 'text-[#6b78f8]' : 'text-[#a9acb3]'}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="9.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M50 32c-7.5-12-15.5-19-25.5-19C14.8 13 8 21.5 8 32s6.8 19 16.5 19C34.5 51 42.5 44 50 32zm0 0c7.5-12 15.5-19 25.5-19C85.2 13 92 21.5 92 32s-6.8 19-16.5 19C65.5 51 57.5 44 50 32z" />
  </svg>
);

const AppleIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 64 64"
    className={`h-20 w-20 transition-colors ${active ? 'text-[#6b78f8]' : 'text-[#a9acb3]'}`}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M48.5 34.4c-.1-6.5 5.3-9.6 5.5-9.8-3-4.4-7.7-5-9.4-5.1-4-.4-7.8 2.4-9.8 2.4-2 0-5.1-2.3-8.4-2.2-4.3.1-8.3 2.5-10.5 6.4-4.5 7.8-1.2 19.3 3.2 25.6 2.1 3.1 4.7 6.5 8 6.4 3.2-.1 4.5-2.1 8.4-2.1 3.9 0 5 2.1 8.4 2 3.5-.1 5.7-3.1 7.8-6.2 2.5-3.6 3.5-7.1 3.5-7.3-.1-.1-6.6-2.5-6.7-10.1zM41.9 15.3c1.8-2.2 3-5.2 2.7-8.3-2.6.1-5.8 1.7-7.7 3.9-1.7 1.9-3.1 5-2.7 8 2.9.2 5.9-1.4 7.7-3.6z" />
  </svg>
);

const AndroidIcon: React.FC<{ active: boolean }> = ({ active }) => (
  <svg
    viewBox="0 0 80 52"
    className={`h-16 w-24 transition-colors ${active ? 'text-[#6b78f8]' : 'text-[#a9acb3]'}`}
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M55.2 13.7l5.4-9.4a1.6 1.6 0 0 0-2.8-1.6l-5.5 9.5a34.8 34.8 0 0 0-24.6 0L22.2 2.7a1.6 1.6 0 0 0-2.8 1.6l5.4 9.4C15.5 18.8 9.2 28 8.3 39h63.4c-.9-11-7.2-20.2-16.5-25.3zM26.5 29.8a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8zm27 0a2.9 2.9 0 1 1 0-5.8 2.9 2.9 0 0 1 0 5.8z" />
  </svg>
);

interface NoticeState {
  title: string;
  body: string;
  showInstallButton?: boolean;
  externalHref?: string;
  externalLabel?: string;
}

export const DownloadAppModal: React.FC<DownloadAppModalProps> = ({ onClose }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(() => detectUserPlatform());
  const [linuxMenuOpen, setLinuxMenuOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const linuxMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (linuxMenuOpen) {
          setLinuxMenuOpen(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [linuxMenuOpen, onClose]);

  useEffect(() => {
    if (!linuxMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (linuxMenuRef.current && !linuxMenuRef.current.contains(e.target as Node)) {
        setLinuxMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [linuxMenuOpen]);

  const handleInstantInstall = async () => {
    const ok = await install();
    if (ok) {
      setNotice({
        title: 'تم تثبيت تطبيق مجلس بنجاح',
        body: 'يمكنك الآن فتح مجلس مباشرة من سطح المكتب أو الشاشة الرئيسية كتطبيق مستقل.',
      });
    }
  };

  const handlePlatformClick = async (platform: PlatformId) => {
    setSelectedPlatform(platform);
    setLinuxMenuOpen(false);

    if (platform === 'windows') {
      setNotice({
        title: 'جاري تحميل نسخة Windows (.exe)',
        body: 'بدأ تحميل ملف التثبيت Majlis.Setup.1.0.0.exe. يمكنك أيضاً التثبيت الفوري من المتصفح بتحديثات تلقائية.',
        showInstallButton: isInstallable && !isInstalled,
        externalHref: WINDOWS_EXE_URL,
        externalLabel: 'إعادة التحميل (.exe)',
      });
      return;
    }

    if (platform === 'android') {
      setNotice({
        title: 'جاري تحميل نسخة Android (.apk)',
        body: 'بدأ تحميل ملف التثبيت Majlis.apk. إذا رغبت، يمكنك تثبيت التطبيق مباشرة من المتصفح بدون ملف APK.',
        showInstallButton: isInstallable && !isInstalled,
        externalHref: ANDROID_APK_URL,
        externalLabel: 'إعادة التحميل (.apk)',
      });
      return;
    }

    if (platform === 'macos') {
      if (isInstallable && !isInstalled) {
        await handleInstantInstall();
        return;
      }
      setNotice({
        title: 'التثبيت على MacOS',
        body: 'في Safari اضغط قائمة "ملف (File)" ثم "إضافة إلى Dock". وفي Chrome أو Edge اضغط أيقونة التثبيت في شريط العنوان لتشغيل مجلس كتطبيق مستقل.',
        showInstallButton: isInstallable && !isInstalled,
      });
      return;
    }

    if (platform === 'quest') {
      if (isInstallable && !isInstalled) {
        await handleInstantInstall();
        return;
      }
      setNotice({
        title: 'التشغيل على Meta Quest',
        body: 'افتح رابط مجلس في متصفح Meta Quest، ثم افتح قائمة المتصفح (⋮) واختر "تثبيت التطبيق" أو "إضافة إلى المكتبة".',
        showInstallButton: isInstallable && !isInstalled,
      });
      return;
    }

    if (platform === 'ios') {
      setNotice({
        title: 'التثبيت على Apple iOS (iPhone / iPad)',
        body: 'من متصفح Safari اضغط زر المشاركة (↑) أسفل الشاشة، ثم اختر "إضافة إلى الشاشة الرئيسية" ثم "إضافة".',
      });
    }
  };

  const handleLinuxOption = async (option: 'pwa' | 'deb' | 'tar') => {
    setSelectedPlatform('linux');
    setLinuxMenuOpen(false);
    if (option === 'pwa') {
      if (isInstallable && !isInstalled) {
        await handleInstantInstall();
        return;
      }
      setNotice({
        title: 'تثبيت مجلس على Linux',
        body: 'من Chrome أو Brave أو Edge اضغط قائمة المتصفح (⋮) ثم "تثبيت تطبيق مجلس" للحصول على نافذة مستقلة وتحديث تلقائي.',
      });
      return;
    }
    setNotice({
      title: option === 'deb' ? 'حزمة Debian / Ubuntu (.deb)' : 'حزمة Linux (.tar.gz)',
      body: 'حزم Linux المستقلة تُنشر في صفحة الإصدارات الرسمية على GitHub فور رفعها. يمكنك استخدام التثبيت المباشر من المتصفح الآن.',
      showInstallButton: isInstallable && !isInstalled,
      externalHref: RELEASES_PAGE_URL,
      externalLabel: 'فتح صفحة الإصدارات',
    });
  };

  const handleBetaClick = () => {
    setNotice({
      title: 'النسخة التجريبية من مجلس',
      body: 'أنت تستخدم حالياً أحدث نسخة متاحة مباشرة عبر الويب مع تحديثات فورية فور نشر أي ميزة جديدة. يمكنك متابعة جميع الإصدارات والتغييرات على GitHub.',
      showInstallButton: isInstallable && !isInstalled,
      externalHref: RELEASES_PAGE_URL,
      externalLabel: 'استعراض الإصدارات',
    });
  };

  const cardBase =
    'group relative flex flex-col items-center justify-between rounded-[10px] border p-4 transition-all duration-150 cursor-pointer';
  const activeCard = 'border-[#5865f2] bg-[#2a2d47] shadow-lg shadow-[#5865f2]/15';
  const inactiveCard =
    'border-white/[0.08] bg-[#1e1f22] hover:border-white/[0.16] hover:bg-[#232428]';

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تحميل التطبيق"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[660px] rounded-[14px] border border-white/[0.08] bg-[#1e1f22] p-5 text-right shadow-2xl sm:p-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-xl font-bold text-white">تحميل التطبيق</h2>
            {isInstalled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#23a55a]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#6ee7b7]">
                <CheckCircle2 className="h-3.5 w-3.5" />
                مثبّت
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop & Home Section */}
        <p className="mt-5 mb-3 text-sm font-semibold text-[#b5bac1]">احصل على مجلس في المنزل</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {/* MacOS */}
          <div
            onClick={() => setSelectedPlatform('macos')}
            className={`${cardBase} min-h-[186px] ${
              selectedPlatform === 'macos' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <MacOSIcon active={selectedPlatform === 'macos'} />
            </div>
            <div className="w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">MacOS</div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handlePlatformClick('macos');
                }}
                className="w-full rounded-[6px] bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                تحميل
              </button>
            </div>
          </div>

          {/* Windows */}
          <div
            onClick={() => setSelectedPlatform('windows')}
            className={`${cardBase} min-h-[186px] ${
              selectedPlatform === 'windows' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <WindowsIcon active={selectedPlatform === 'windows'} />
            </div>
            <div className="w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">Windows</div>
              <a
                href={WINDOWS_EXE_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  void handlePlatformClick('windows');
                }}
                className="block w-full rounded-[6px] bg-[#5865f2] px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                تحميل
              </a>
            </div>
          </div>

          {/* Linux */}
          <div
            ref={linuxMenuRef}
            onClick={() => setSelectedPlatform('linux')}
            className={`${cardBase} min-h-[186px] ${
              selectedPlatform === 'linux' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <LinuxIcon active={selectedPlatform === 'linux'} />
            </div>
            <div className="relative w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">Linux</div>
              <button
                type="button"
                aria-expanded={linuxMenuOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedPlatform('linux');
                  setLinuxMenuOpen((v) => !v);
                }}
                className="inline-flex w-full items-center justify-center gap-1 rounded-[6px] bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                <span>تحميل</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    linuxMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {linuxMenuOpen && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 left-0 top-full z-20 mt-1.5 overflow-hidden rounded-lg border border-white/[0.1] bg-[#111214] p-1 text-right shadow-2xl"
                >
                  <button
                    type="button"
                    onClick={() => void handleLinuxOption('pwa')}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                  >
                    <span>تطبيق ويب</span>
                    <Download className="h-3 w-3 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLinuxOption('deb')}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                  >
                    <span dir="ltr">deb</span>
                    <span className="text-[10px] opacity-75">Ubuntu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleLinuxOption('tar')}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                  >
                    <span dir="ltr">tar.gz</span>
                    <span className="text-[10px] opacity-75">Linux</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Meta Quest */}
          <div
            onClick={() => setSelectedPlatform('quest')}
            className={`${cardBase} min-h-[186px] ${
              selectedPlatform === 'quest' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <MetaQuestIcon active={selectedPlatform === 'quest'} />
            </div>
            <div className="w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">Meta Quest</div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handlePlatformClick('quest');
                }}
                className="w-full rounded-[6px] bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                تحميل
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Section */}
        <p className="mt-5 mb-3 text-sm font-semibold text-[#b5bac1]">أو أثناء التنقّل</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Apple iOS */}
          <div
            onClick={() => setSelectedPlatform('ios')}
            className={`${cardBase} min-h-[172px] ${
              selectedPlatform === 'ios' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <AppleIcon active={selectedPlatform === 'ios'} />
            </div>
            <div className="w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">Apple iOS</div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void handlePlatformClick('ios');
                }}
                className="w-full rounded-[6px] bg-[#5865f2] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                تحميل
              </button>
            </div>
          </div>

          {/* Android */}
          <div
            onClick={() => setSelectedPlatform('android')}
            className={`${cardBase} min-h-[172px] ${
              selectedPlatform === 'android' ? activeCard : inactiveCard
            }`}
          >
            <div className="flex flex-1 items-center justify-center py-2">
              <AndroidIcon active={selectedPlatform === 'android'} />
            </div>
            <div className="w-full text-center">
              <div className="mb-2.5 text-[15px] font-bold text-white">Android</div>
              <a
                href={ANDROID_APK_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.stopPropagation();
                  void handlePlatformClick('android');
                }}
                className="block w-full rounded-[6px] bg-[#5865f2] px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[#4752c4]"
              >
                تحميل
              </a>
            </div>
          </div>
        </div>

        {/* Inline Platform Instructions / Feedback */}
        {notice && (
          <div className="mt-4 flex items-start gap-3 rounded-[10px] border border-[#5865f2]/35 bg-[#14151a] p-3.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5865f2]/20 text-[#99a5ff]">
              <Info className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-white">{notice.title}</div>
              <p className="mt-1 text-[11px] leading-5 text-[#b5bac1]">{notice.body}</p>
              {(notice.showInstallButton || notice.externalHref) && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  {notice.showInstallButton && (
                    <button
                      type="button"
                      onClick={() => void handleInstantInstall()}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#23a55a] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1d8d4c]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>تثبيت مباشر الآن</span>
                    </button>
                  )}
                  {notice.externalHref && (
                    <a
                      href={notice.externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-white/[0.08] px-3 py-1.5 text-[11px] font-semibold text-[#e2e8f0] transition-colors hover:bg-white/[0.14]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{notice.externalLabel ?? 'فتح الرابط'}</span>
                    </a>
                  )}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="إخفاء الرسالة"
              className="rounded p-1 text-[#6d7480] transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Footer */}
        <p className="mt-4 text-xs text-[#949ba4]">
          هل تريد تجربة أحدث الميزات فور صدورها؟{' '}
          <button
            type="button"
            onClick={handleBetaClick}
            className="font-semibold text-[#58a6ff] hover:underline"
          >
            احصل على النسخة التجريبية
          </button>
          .
        </p>
      </div>
    </div>
  );
};
