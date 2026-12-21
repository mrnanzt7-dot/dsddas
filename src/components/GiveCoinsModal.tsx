import React, { useEffect, useMemo, useState } from 'react';
import {
  Coins,
  Equal,
  Loader2,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { FoundUserSummary, getUserRewardsAndNitro } from '../lib/firestoreActions';
import { formatRemainingTime } from '../lib/shopCatalog';
import { DmThreadDoc, UserPublicProfile } from '../types/chat';
import { Avatar } from './Avatar';

export interface CoinTargetUser {
  uid: string;
  displayName: string;
  username?: string;
  photoURL: string;
}

interface GiveCoinsModalProps {
  currentUser: UserPublicProfile;
  threads: DmThreadDoc[];
  initialTarget?: CoinTargetUser | null;
  onClose: () => void;
  onLookupByUsername: (username: string) => Promise<FoundUserSummary | null>;
  onGrantCoins: (params: {
    target: CoinTargetUser;
    amount: number;
    mode: 'add' | 'subtract' | 'set';
  }) => Promise<number>;
  onGrantNitro: (targetUid: string, active: boolean, durationMs: number) => Promise<void>;
}

const QUICK_AMOUNTS = [50, 100, 250, 500, 1000, 5000];
const MAX_COINS = 100000;

export const GiveCoinsModal: React.FC<GiveCoinsModalProps> = ({
  currentUser,
  threads,
  initialTarget = null,
  onClose,
  onLookupByUsername,
  onGrantCoins,
  onGrantNitro,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<CoinTargetUser | null>(initialTarget);
  const [currentBalance, setCurrentBalance] = useState<number | null>(null);
  const [tempNitroUntilMs, setTempNitroUntilMs] = useState<number>(0);
  const [grantActive, setGrantActive] = useState<boolean>(false);
  const [grantExpiresAtMs, setGrantExpiresAtMs] = useState<number>(0);
  const [loadingState, setLoadingState] = useState(false);

  const [activeTab, setActiveTab] = useState<'coins' | 'nitro'>('coins');
  const [mode, setMode] = useState<'add' | 'subtract' | 'set'>('subtract');
  const [amountInput, setAmountInput] = useState<string>('100');
  const [nitroDuration, setNitroDuration] = useState<number>(24 * 60 * 60 * 1000);
  const [submitting, setSubmitting] = useState(false);
  const [nitroBusy, setNitroBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const friendsList = useMemo<CoinTargetUser[]>(() => {
    const map = new Map<string, CoinTargetUser>();
    for (const t of threads) {
      const isA = t.userAId === currentUser.uid;
      const uid = isA ? t.userBId : t.userAId;
      if (!uid || map.has(uid)) continue;
      map.set(uid, {
        uid,
        displayName: isA ? t.userBName : t.userAName,
        photoURL: isA ? t.userBAvatar : t.userAAvatar,
      });
    }
    return Array.from(map.values());
  }, [threads, currentUser.uid]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const refreshSelectedState = async (targetUid: string) => {
    setLoadingState(true);
    setSubmitError(null);
    try {
      const state = await getUserRewardsAndNitro(targetUid);
      setCurrentBalance(state.coins);
      setTempNitroUntilMs(state.tempNitroUntilMs);
      setGrantActive(state.grantActive);
      setGrantExpiresAtMs(state.grantExpiresAtMs);
    } catch {
      setCurrentBalance(0);
      setTempNitroUntilMs(0);
      setGrantActive(false);
      setGrantExpiresAtMs(0);
    } finally {
      setLoadingState(false);
    }
  };

  useEffect(() => {
    if (!selectedUser) {
      setCurrentBalance(null);
      setTempNitroUntilMs(0);
      setGrantActive(false);
      setGrantExpiresAtMs(0);
      return;
    }
    refreshSelectedState(selectedUser.uid);
  }, [selectedUser?.uid]);

  const now = Date.now();
  const hasActiveGrant = grantActive && (grantExpiresAtMs === 0 || grantExpiresAtMs > now);
  const hasActiveTempNitro = tempNitroUntilMs > now;
  const hasAnyNitro = hasActiveGrant || hasActiveTempNitro;

  const parsedAmount = useMemo(() => {
    const n = Number(amountInput);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(MAX_COINS, Math.round(n));
  }, [amountInput]);

  const previewBalance = useMemo(() => {
    const base = currentBalance ?? 0;
    if (mode === 'set') return Math.max(0, Math.min(MAX_COINS, parsedAmount));
    if (mode === 'subtract') return Math.max(0, Math.min(MAX_COINS, base - parsedAmount));
    return Math.max(0, Math.min(MAX_COINS, base + parsedAmount));
  }, [currentBalance, mode, parsedAmount]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    try {
      const res = await onLookupByUsername(q);
      if (!res) {
        setSearchError('لم يتم العثور على مستخدم بهذا الاسم بالضبط. تأكد من الإملاء.');
      } else {
        setSelectedUser({
          uid: res.uid,
          displayName: res.displayName,
          username: res.username,
          photoURL: res.photoURL,
        });
      }
    } catch {
      setSearchError('حدث خطأ أثناء البحث. حاول مرة أخرى.');
    } finally {
      setSearching(false);
    }
  };

  const handleSubmitCoins = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (mode !== 'set' && parsedAmount <= 0) {
      setSubmitError('أدخل عدداً أكبر من صفر.');
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const next = await onGrantCoins({
        target: selectedUser,
        amount: parsedAmount,
        mode,
      });
      setCurrentBalance(next);
    } catch {
      setSubmitError('تعذّر تحديث رصيد الكوينز. يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleZeroCoins = async () => {
    if (!selectedUser) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const next = await onGrantCoins({
        target: selectedUser,
        amount: 0,
        mode: 'set',
      });
      setCurrentBalance(next);
    } catch {
      setSubmitError('تعذّر تصفير رصيد الكوينز. يرجى المحاولة مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleNitro = async (enable: boolean) => {
    if (!selectedUser) return;
    setNitroBusy(true);
    setSubmitError(null);
    try {
      await onGrantNitro(selectedUser.uid, enable, enable ? nitroDuration : 0);
      await refreshSelectedState(selectedUser.uid);
    } catch {
      setSubmitError('تعذّر تحديث حالة النيترو. يرجى المحاولة مرة أخرى.');
    } finally {
      setNitroBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="إدارة الكوينز والنيترو للأعضاء"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-amber-400/25 bg-[#1a1a1e] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.07] bg-gradient-to-l from-amber-500/15 via-[#1e1f24] to-[#1a1a1e] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 text-amber-400 ring-1 ring-amber-400/30">
              <Coins className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-white">
                منح وسحب الكوينز والنيترو
              </h2>
              <p className="flex items-center gap-1 text-[11px] text-amber-300/85">
                <ShieldCheck className="h-3 w-3" />
                <span>تحكم كامل لصاحب الموقع فقط</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="custom-scroll max-h-[82vh] space-y-4 overflow-y-auto p-5">
          {/* Search by username */}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#dbdee1]">
              ابحث عن أي مستخدم باسم المستخدم
            </label>
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#121214] px-3 py-2 focus-within:border-amber-400/70">
                <Search className="h-4 w-4 shrink-0 text-[#949ba4]" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="اكتب اسم المستخدم بالضبط..."
                  className="w-full bg-transparent text-sm text-white placeholder-[#72767d] outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searching || !searchInput.trim()}
                className="inline-flex h-[38px] items-center justify-center rounded-xl bg-[#5865f2] px-4 text-xs font-bold text-white transition-colors hover:bg-[#4752c4] disabled:opacity-50"
              >
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'بحث'}
              </button>
            </form>
            {searchError && (
              <div className="mt-2 rounded-lg bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
                {searchError}
              </div>
            )}
          </div>

          {/* Quick Pick: Self + Friends */}
          <div>
            <div className="mb-2 text-[11px] font-bold text-[#949ba4]">
              اختيار سريع (حسابك أو أصدقاؤك)
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedUser({
                    uid: currentUser.uid,
                    displayName: currentUser.displayName,
                    username: currentUser.username,
                    photoURL: currentUser.photoURL,
                  })
                }
                className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  selectedUser?.uid === currentUser.uid
                    ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                    : 'border-white/[0.08] bg-[#121214] text-[#dbdee1] hover:border-white/[0.2]'
                }`}
              >
                <Avatar src={currentUser.photoURL} name={currentUser.displayName} size="xs" />
                <span>أنا ({currentUser.displayName})</span>
              </button>
              {friendsList.map((f) => {
                const active = selectedUser?.uid === f.uid;
                return (
                  <button
                    key={f.uid}
                    type="button"
                    onClick={() => setSelectedUser(f)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                        : 'border-white/[0.08] bg-[#121214] text-[#dbdee1] hover:border-white/[0.2]'
                    }`}
                  >
                    <Avatar src={f.photoURL} name={f.displayName} size="xs" />
                    <span className="max-w-[120px] truncate">{f.displayName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected User Card */}
          {selectedUser && (
            <div className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#121214] p-4">
              {/* Target Summary */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar src={selectedUser.photoURL} name={selectedUser.displayName} size="sm" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-bold text-white">
                        {selectedUser.displayName}
                      </span>
                      <UserCheck className="h-3.5 w-3.5 shrink-0 text-[#23a55a]" />
                    </div>
                    {selectedUser.username && (
                      <div className="truncate text-xs text-[#949ba4]">@{selectedUser.username}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 px-2.5 py-1 text-right">
                    <div className="text-[10px] text-amber-300/80">الكوينز</div>
                    <div className="flex items-center justify-end gap-1 font-mono text-xs font-bold text-amber-400">
                      <Coins className="h-3 w-3" />
                      {loadingState ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <span>{currentBalance ?? 0}</span>
                      )}
                    </div>
                  </div>
                  <div
                    className={`rounded-lg border px-2.5 py-1 text-right ${
                      hasAnyNitro
                        ? 'border-[#e879f9]/40 bg-[#a855f7]/15'
                        : 'border-white/[0.08] bg-[#1a1a1e]'
                    }`}
                  >
                    <div className="text-[10px] text-[#b5bac1]">النيترو</div>
                    <div
                      className={`flex items-center justify-end gap-1 text-[11px] font-bold ${
                        hasAnyNitro ? 'text-[#e879f9]' : 'text-[#72767d]'
                      }`}
                    >
                      {loadingState ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : hasAnyNitro ? (
                        <>
                          <Unlock className="h-3 w-3" />
                          <span>مفعّل</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          <span>موقوف</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs: Coins / Nitro */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#1a1a1e] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('coins')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                    activeTab === 'coins'
                      ? 'bg-amber-500 text-[#121214]'
                      : 'text-[#949ba4] hover:text-white'
                  }`}
                >
                  <Coins className="h-3.5 w-3.5" />
                  <span>الكوينز (إضافة / سحب)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('nitro')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                    activeTab === 'nitro'
                      ? 'bg-[#a855f7] text-white'
                      : 'text-[#949ba4] hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>النيترو (منح / سحب)</span>
                </button>
              </div>

              {activeTab === 'coins' ? (
                <form onSubmit={handleSubmitCoins} className="space-y-3.5">
                  {/* Mode Selector */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setMode('add')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors ${
                        mode === 'add'
                          ? 'border-[#23a55a] bg-[#23a55a]/20 text-[#6ee7b7]'
                          : 'border-white/[0.08] bg-[#1e1f24] text-[#949ba4] hover:text-white'
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إضافة</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('subtract')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors ${
                        mode === 'subtract'
                          ? 'border-[#da373c] bg-[#da373c]/20 text-red-300'
                          : 'border-white/[0.08] bg-[#1e1f24] text-[#949ba4] hover:text-white'
                      }`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                      <span>خصم / سحب</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('set')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition-colors ${
                        mode === 'set'
                          ? 'border-[#5865f2] bg-[#5865f2]/20 text-[#c7d2fe]'
                          : 'border-white/[0.08] bg-[#1e1f24] text-[#949ba4] hover:text-white'
                      }`}
                    >
                      <Equal className="h-3.5 w-3.5" />
                      <span>تعيين</span>
                    </button>
                  </div>

                  {/* Amount Input + Quick Chips */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#dbdee1]">
                      {mode === 'set'
                        ? 'الرصيد الجديد'
                        : mode === 'subtract'
                          ? 'عدد الكوينز للسحب'
                          : 'عدد الكوينز للإضافة'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={MAX_COINS}
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#1e1f24] px-3.5 py-2.5 font-mono text-sm font-bold text-amber-300 outline-none focus:border-amber-400"
                    />
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {QUICK_AMOUNTS.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setAmountInput(String(val))}
                          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition-colors ${
                            parsedAmount === val
                              ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                              : 'border-white/[0.08] bg-[#1e1f24] text-[#dbdee1] hover:border-amber-400/40 hover:text-amber-300'
                          }`}
                        >
                          {val.toLocaleString('en-US')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live Preview */}
                  <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#1a1a1e] px-3.5 py-2.5 text-xs">
                    <span className="text-[#949ba4]">الرصيد بعد العملية:</span>
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-amber-400">
                      <Coins className="h-3.5 w-3.5" />
                      <span>{previewBalance.toLocaleString('en-US')}</span>
                    </span>
                  </div>

                  {submitError && (
                    <div className="rounded-lg bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={submitting || loadingState || (currentBalance ?? 0) === 0}
                      onClick={handleZeroCoins}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#da373c]/40 bg-[#da373c]/15 px-3 py-2 text-xs font-bold text-red-300 transition-colors hover:bg-[#da373c] hover:text-white disabled:opacity-40"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>تصفير الكوينز (0)</span>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl px-3.5 py-2 text-xs font-semibold text-[#949ba4] hover:text-white"
                      >
                        إغلاق
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || loadingState}
                        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                          mode === 'subtract'
                            ? 'bg-[#da373c] text-white hover:bg-[#b82d31]'
                            : 'bg-amber-500 text-[#121214] hover:bg-amber-400'
                        }`}
                      >
                        {submitting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Coins className="h-4 w-4" />
                        )}
                        <span>
                          {mode === 'set'
                            ? 'حفظ الرصيد'
                            : mode === 'subtract'
                              ? 'سحب الكوينز'
                              : 'إرسال الكوينز'}
                        </span>
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <div className="space-y-3.5">
                  {/* Live Nitro Status Breakdown */}
                  <div className="space-y-2 rounded-xl border border-white/[0.06] bg-[#1a1a1e] p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#949ba4]">نيترو منحة المالك:</span>
                      <span className={hasActiveGrant ? 'font-bold text-[#23a55a]' : 'text-[#72767d]'}>
                        {hasActiveGrant
                          ? `مفعّل · ${formatRemainingTime(grantExpiresAtMs)}`
                          : 'غير مفعّل'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#949ba4]">نيترو مؤقت (مهمة / هدية):</span>
                      <span className={hasActiveTempNitro ? 'font-bold text-[#e879f9]' : 'text-[#72767d]'}>
                        {hasActiveTempNitro
                          ? `مفعّل · ${formatRemainingTime(tempNitroUntilMs)}`
                          : 'غير مفعّل'}
                      </span>
                    </div>
                  </div>

                  {/* Grant Duration Picker */}
                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#dbdee1]">
                      مدة التفعيل عند منح النيترو
                    </label>
                    <select
                      value={nitroDuration}
                      onChange={(e) => setNitroDuration(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/[0.1] bg-[#1e1f24] px-3 py-2.5 text-xs font-semibold text-white outline-none focus:border-[#a855f7]"
                    >
                      <option value={10 * 60 * 1000}>10 دقائق</option>
                      <option value={60 * 60 * 1000}>ساعة واحدة</option>
                      <option value={24 * 60 * 60 * 1000}>يوم واحد</option>
                      <option value={7 * 24 * 60 * 60 * 1000}>7 أيام</option>
                      <option value={0}>دائم</option>
                    </select>
                  </div>

                  {submitError && (
                    <div className="rounded-lg bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
                      {submitError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={nitroBusy || loadingState}
                      onClick={() => handleToggleNitro(false)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#da373c] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#b82d31] disabled:opacity-50"
                    >
                      {nitroBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                      <span>سحب وإيقاف النيترو بالكامل</span>
                    </button>

                    <button
                      type="button"
                      disabled={nitroBusy || loadingState}
                      onClick={() => handleToggleNitro(true)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#23a55a] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#1d8e4c] disabled:opacity-50"
                    >
                      {nitroBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Unlock className="h-4 w-4" />
                      )}
                      <span>تفعيل النيترو (1080p)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
