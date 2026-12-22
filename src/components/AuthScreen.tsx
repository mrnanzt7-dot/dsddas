import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LogIn,
  MessageCircle,
  MonitorUp,
  Phone,
  ShieldCheck,
  UserPlus,
  Video,
} from 'lucide-react';
import { LIMITS } from '../types/chat';
import { PWAInstallButton } from './PWAInstallButton';

interface AuthScreenProps {
  onSignIn: (username: string, password: string) => Promise<void>;
  onRegister: (displayName: string, username: string, password: string) => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  onPhoneSendCode: (phoneE164: string, containerEl: HTMLElement) => Promise<boolean>;
  onPhoneVerifyCode: (code: string, preferredDisplayName?: string) => Promise<void>;
  onPhoneReset: () => void;
  loading: boolean;
  error: string | null;
  onClearError: () => void;
}

const COUNTRY_CODES = [
  { code: '+962', label: 'الأردن +962' },
  { code: '+966', label: 'السعودية +966' },
  { code: '+971', label: 'الإمارات +971' },
  { code: '+20', label: 'مصر +20' },
  { code: '+970', label: 'فلسطين +970' },
  { code: '+965', label: 'الكويت +965' },
  { code: '+974', label: 'قطر +974' },
  { code: '+973', label: 'البحرين +973' },
  { code: '+968', label: 'عُمان +968' },
  { code: '+964', label: 'العراق +964' },
  { code: '+961', label: 'لبنان +961' },
  { code: '+963', label: 'سوريا +963' },
  { code: '+212', label: 'المغرب +212' },
  { code: '+213', label: 'الجزائر +213' },
  { code: '+216', label: 'تونس +216' },
  { code: '+90', label: 'تركيا +90' },
  { code: '+49', label: 'ألمانيا +49' },
  { code: '+44', label: 'بريطانيا +44' },
  { code: '+1', label: 'أمريكا +1' },
] as const;

type AuthMode = 'login' | 'register' | 'phone';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onSignIn,
  onRegister,
  onGoogleSignIn,
  onPhoneSendCode,
  onPhoneVerifyCode,
  onPhoneReset,
  loading,
  error,
  onClearError,
}) => {
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Phone auth state
  const [countryCode, setCountryCode] = useState('+962');
  const [phoneLocal, setPhoneLocal] = useState('');
  const [phoneDisplayName, setPhoneDisplayName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const recaptchaRef = useRef<HTMLDivElement | null>(null);

  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      onPhoneReset();
    };
  }, [onPhoneReset]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setLocalError(null);
    onClearError();
    if (next !== 'phone') {
      setOtpSent(false);
      setOtpCode('');
      onPhoneReset();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const cleanUser = username.trim();
    if (!cleanUser) {
      setLocalError('يرجى إدخال اسم المستخدم.');
      return;
    }

    if (!password) {
      setLocalError('يرجى إدخال كلمة المرور.');
      return;
    }

    if (mode === 'register') {
      const cleanName = displayName.trim() || cleanUser;
      if (password !== confirmPassword) {
        setLocalError('كلمتا المرور غير متطابقتين.');
        return;
      }
      await onRegister(cleanName, cleanUser, password);
    } else {
      await onSignIn(cleanUser, password);
    }
  };

  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const raw = phoneLocal.trim();
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 6) {
      setLocalError('يرجى إدخال رقم هاتف صحيح.');
      return;
    }

    const fullE164 = raw.startsWith('+')
      ? `+${digits}`
      : `${countryCode}${digits.replace(/^0+/, '')}`;

    if (!recaptchaRef.current) {
      setLocalError('تعذّر تجهيز التحقق الأمني. حدّث الصفحة وحاول مجدداً.');
      return;
    }

    const ok = await onPhoneSendCode(fullE164, recaptchaRef.current);
    if (ok) {
      setOtpSent(true);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    onClearError();

    const cleanedCode = otpCode.replace(/\D/g, '').trim();
    if (cleanedCode.length < 6) {
      setLocalError('يرجى إدخال رمز التحقق المكوّن من 6 أرقام.');
      return;
    }

    await onPhoneVerifyCode(cleanedCode, phoneDisplayName.trim() || undefined);
  };

  const activeError = localError || error;

  const passwordStrength = (() => {
    if (!password) return null;
    let score = 0;
    if (password.length >= 6) score += 1;
    if (password.length >= 10) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^a-zA-Z0-9]/.test(password)) score += 1;
    if (score <= 1) return { label: 'ضعيفة', width: 'w-1/4', color: 'bg-red-500', text: 'text-red-400' };
    if (score <= 2) return { label: 'متوسطة', width: 'w-2/4', color: 'bg-amber-400', text: 'text-amber-300' };
    if (score <= 3) return { label: 'جيدة', width: 'w-3/4', color: 'bg-[#5865f2]', text: 'text-[#a5b4fc]' };
    return { label: 'قوية', width: 'w-full', color: 'bg-[#23a55a]', text: 'text-[#6ee7b7]' };
  })();

  return (
    <div
      dir="rtl"
      className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-y-auto bg-[#121214] px-4 py-10 text-[#f1f5f9]"
    >
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#5865f2]/[0.12] blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-[420px]">
        {/* Brand Wordmark */}
        <div className="mb-7 flex flex-col items-center text-center">
          <img
            src="/pwa-192x192.png"
            alt="شعار تطبيق مجلس"
            className="mb-3 h-14 w-14 rounded-2xl object-cover shadow-lg shadow-[#5865f2]/25 ring-1 ring-white/[0.12]"
          />
          <h1 className="font-display text-3xl font-bold tracking-tight text-white">مجلس</h1>
          <p className="mt-1.5 text-sm text-[#8b95ad]">
            دردشة فورية، مكالمات صوتية، ومشاركة شاشة في مكان واحد.
          </p>
        </div>

        {/* Auth Card */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#121214]/95 p-6 shadow-2xl backdrop-blur-sm">
          {/* Quick Social / Google Sign-In */}
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              setLocalError(null);
              onClearError();
              onGoogleSignIn();
            }}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-white/[0.1] bg-[#202024] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2a2a2f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>المتابعة باستخدام Google</span>
          </button>

          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] text-[#5f6982]">أو</span>
            <span className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {/* Segmented Mode Toggle */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#121214] p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-[#5865f2] text-white'
                  : 'text-[#8b95ad] hover:text-white'
              }`}
            >
              دخول
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-[#5865f2] text-white'
                  : 'text-[#8b95ad] hover:text-white'
              }`}
            >
              حساب جديد
            </button>
            <button
              type="button"
              onClick={() => switchMode('phone')}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'phone'
                  ? 'bg-[#5865f2] text-white'
                  : 'text-[#8b95ad] hover:text-white'
              }`}
            >
              <Phone className="h-3.5 w-3.5" />
              <span>رقم الهاتف</span>
            </button>
          </div>

          {mode === 'phone' ? (
            otpSent ? (
              <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
                <div className="rounded-xl border border-[#5865f2]/25 bg-[#5865f2]/10 px-3.5 py-2.5 text-xs text-[#c7d2fe]">
                  أرسلنا رمز تحقق مكوّناً من 6 أرقام إلى{' '}
                  <span dir="ltr" className="font-mono font-bold text-white">
                    {phoneLocal.trim().startsWith('+')
                      ? phoneLocal.trim()
                      : `${countryCode}${phoneLocal.replace(/\D/g, '').replace(/^0+/, '')}`}
                  </span>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    رمز التحقق (OTP)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    inputMode="numeric"
                    autoFocus
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-center font-mono text-lg tracking-[0.4em] text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                </div>

                {activeError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs leading-5 text-red-300">
                    {activeError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || otpCode.length < 6}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4" />
                  <span>{loading ? 'جاري التحقق...' : 'تأكيد ودخول'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setLocalError(null);
                    onClearError();
                    onPhoneReset();
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 py-1 text-xs text-[#8b95ad] transition-colors hover:text-white"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>تغيير رقم الهاتف</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleSendPhoneOtp} className="mt-5 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    الاسم المعروض (اختياري)
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.displayNameMax}
                    value={phoneDisplayName}
                    onChange={(e) => setPhoneDisplayName(e.target.value)}
                    placeholder="كيف تريد أن يظهر اسمك؟"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    رمز الدولة
                  </label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#5865f2]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code} className="bg-[#121214] text-white">
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={phoneLocal}
                    onChange={(e) => setPhoneLocal(e.target.value)}
                    placeholder="79 123 4567"
                    autoComplete="tel"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-left font-mono text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                </div>

                <div ref={recaptchaRef} id="recaptcha-container" className="flex justify-center" />

                {activeError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs leading-5 text-red-300">
                    {activeError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Phone className="h-4 w-4" />
                  <span>{loading ? 'جاري إرسال الرمز...' : 'إرسال رمز التحقق SMS'}</span>
                </button>
              </form>
            )
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    الاسم المعروض (اختياري)
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.displayNameMax}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="اتركه فارغاً لاستخدام اسم المستخدم"
                    autoComplete="name"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  اسم المستخدم
                </label>
                <input
                  type="text"
                  dir="auto"
                  required
                  maxLength={LIMITS.usernameMax}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="عربي أو إنجليزي"
                  autoComplete="username"
                  className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={1}
                    maxLength={128}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] py-2.5 pr-10 pl-3.5 text-left text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#5f6982] transition-colors hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {mode === 'register' && passwordStrength && (
                  <div className="mt-2 flex items-center gap-2.5">
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${passwordStrength.width} ${passwordStrength.color}`}
                      />
                    </div>
                    <span className={`text-[11px] font-semibold ${passwordStrength.text}`}>
                      {passwordStrength.label}
                    </span>
                  </div>
                )}
              </div>

              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#cbd5e1]">
                    تأكيد كلمة المرور
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    required
                    minLength={1}
                    maxLength={128}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="أعد كتابة كلمة المرور"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-white/[0.08] bg-[#121214] px-3.5 py-2.5 text-left text-sm text-white placeholder-[#5f6982] outline-none transition-colors focus:border-[#5865f2]"
                  />
                </div>
              )}

              {activeError && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs leading-5 text-red-300">
                  {activeError}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#5865f2] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {mode === 'login' ? (
                  <LogIn className="h-4 w-4" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                <span>
                  {loading
                    ? mode === 'login'
                      ? 'جاري الدخول...'
                      : 'جاري إنشاء الحساب...'
                    : mode === 'login'
                      ? 'تسجيل الدخول'
                      : 'إنشاء الحساب'}
                </span>
              </button>
            </form>
          )}
        </div>

        {/* Quiet Feature Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#5f6982]">
          <span className="inline-flex items-center gap-1.5">
            <MessageCircle className="h-3.5 w-3.5 text-[#818cf8]" />
            رسائل خاصة
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Video className="h-3.5 w-3.5 text-[#818cf8]" />
            مكالمات فيديو
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MonitorUp className="h-3.5 w-3.5 text-[#818cf8]" />
            بث شاشة
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#818cf8]" />
            اتصال مباشر
          </span>
        </div>

        {/* Android / Mobile App Install Trigger */}
        <div className="mt-5">
          <PWAInstallButton variant="card" />
        </div>
      </div>
    </div>
  );
};
