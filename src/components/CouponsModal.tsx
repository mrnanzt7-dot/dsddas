import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Gift,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CouponDoc,
  CouponGiftKind,
  CouponRedemptionDoc,
  createCoupon,
  deleteCoupon,
  listCouponRedemptions,
  listCoupons,
  normalizeCouponCode,
  RedeemCouponResult,
  redeemCouponCode,
  toggleCouponActive,
} from '../lib/firestoreActions';
import { SHOP_ITEMS } from '../lib/shopCatalog';
import { UserPublicProfile } from '../types/chat';

interface CouponsModalProps {
  profile: UserPublicProfile;
  isSiteOwner: boolean;
  initialTab?: 'redeem' | 'manage';
  onRedeemed: (result: RedeemCouponResult) => void;
  onClose: () => void;
}

const GIFT_LABELS: Record<CouponGiftKind, string> = {
  none: 'بدون بطاقة هدية',
  nitro5: 'بطاقة نيترو 5 دقائق (للمخزون/الإهداء)',
  nitro10: 'بطاقة نيترو 10 دقائق (للمخزون/الإهداء)',
  coins50: 'بطاقة 50 كوينز (للمخزون/الإهداء)',
};

function generateRandomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part1 = '';
  let part2 = '';
  const arr = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < 4; i++) part1 += alphabet[arr[i] % alphabet.length];
  for (let i = 4; i < 8; i++) part2 += alphabet[arr[i] % alphabet.length];
  return `MJL-${part1}-${part2}`;
}

export const CouponsModal: React.FC<CouponsModalProps> = ({
  profile,
  isSiteOwner,
  initialTab = 'redeem',
  onRedeemed,
  onClose,
}) => {
  const [tab, setTab] = useState<'redeem' | 'manage'>(
    isSiteOwner && initialTab === 'manage' ? 'manage' : 'redeem'
  );

  // Redeem state
  const [inputCode, setInputCode] = useState('');
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<RedeemCouponResult | null>(null);

  // Owner manage state
  const [coupons, setCoupons] = useState<CouponDoc[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [newCode, setNewCode] = useState(() => generateRandomCode());
  const [newTitle, setNewTitle] = useState('هدية من صاحب الموقع');
  const [newCoins, setNewCoins] = useState(100);
  const [newNitroMin, setNewNitroMin] = useState(0);
  const [newItemId, setNewItemId] = useState('');
  const [newGiftKind, setNewGiftKind] = useState<CouponGiftKind>('none');
  const [newMaxUses, setNewMaxUses] = useState(10);
  const [newExpiryHours, setNewExpiryHours] = useState(0); // 0 = never
  const [createBusy, setCreateBusy] = useState(false);
  const [manageError, setManageError] = useState<string | null>(null);
  const [manageNotice, setManageNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [redemptionsMap, setRedemptionsMap] = useState<Record<string, CouponRedemptionDoc[]>>({});
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const shopItemMap = useMemo(() => {
    const map = new Map<string, string>();
    SHOP_ITEMS.forEach((item) => map.set(item.id, item.name));
    return map;
  }, []);

  const refreshCoupons = useCallback(async () => {
    if (!isSiteOwner) return;
    setLoadingList(true);
    const list = await listCoupons();
    setCoupons(list);
    setLoadingList(false);
  }, [isSiteOwner]);

  useEffect(() => {
    if (isSiteOwner && tab === 'manage') {
      refreshCoupons();
    }
  }, [isSiteOwner, tab, refreshCoupons]);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemError(null);
    setRedeemSuccess(null);

    const normalized = normalizeCouponCode(inputCode);
    if (normalized.length < 4) {
      setRedeemError('يرجى إدخال رمز كوبون صحيح (4 أحرف أو أرقام على الأقل).');
      return;
    }

    setRedeemBusy(true);
    const result = await redeemCouponCode({
      code: normalized,
      uid: profile.uid,
      displayName: profile.displayName,
    });
    setRedeemBusy(false);

    if (!result.ok) {
      setRedeemError(result.error || 'تعذّر تفعيل الكوبون.');
      return;
    }

    setRedeemSuccess(result);
    setInputCode('');
    onRedeemed(result);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setManageError(null);
    setManageNotice(null);

    const cleanCode = normalizeCouponCode(newCode);
    if (cleanCode.length < 4) {
      setManageError('رمز الكوبون يجب أن يكون 4 أحرف إنجليزية أو أرقام على الأقل.');
      return;
    }
    if (newCoins <= 0 && newNitroMin <= 0 && !newItemId && newGiftKind === 'none') {
      setManageError('اختر هدية واحدة على الأقل (كوينز أو نيترو أو عنصر متجر أو بطاقة هدية).');
      return;
    }

    const expiresAtMs = newExpiryHours > 0 ? Date.now() + newExpiryHours * 60 * 60 * 1000 : 0;

    setCreateBusy(true);
    try {
      await createCoupon({
        code: cleanCode,
        title: newTitle.trim() || 'هدية مجلس',
        coins: newCoins,
        nitroMinutes: newNitroMin,
        itemId: newItemId,
        giftKind: newGiftKind,
        maxUses: newMaxUses,
        expiresAtMs,
        createdBy: profile.uid,
      });
      setManageNotice(`تم إنشاء الكوبون ${cleanCode} بنجاح!`);
      setNewCode(generateRandomCode());
      await refreshCoupons();
    } catch (err) {
      setManageError(err instanceof Error ? err.message : 'تعذّر إنشاء الكوبون.');
    } finally {
      setCreateBusy(false);
    }
  };

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleActive = async (c: CouponDoc) => {
    setBusyCode(c.code);
    try {
      await toggleCouponActive(c.code, !c.active);
      setCoupons((prev) =>
        prev.map((row) => (row.code === c.code ? { ...row, active: !c.active } : row))
      );
    } finally {
      setBusyCode(null);
    }
  };

  const handleDelete = async (code: string) => {
    setBusyCode(code);
    try {
      await deleteCoupon(code);
      setCoupons((prev) => prev.filter((row) => row.code !== code));
      if (expandedCode === code) setExpandedCode(null);
    } finally {
      setBusyCode(null);
    }
  };

  const handleExpandRedemptions = async (code: string) => {
    if (expandedCode === code) {
      setExpandedCode(null);
      return;
    }
    setExpandedCode(code);
    const rows = await listCouponRedemptions(code);
    setRedemptionsMap((prev) => ({ ...prev, [code]: rows }));
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[115] flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1b1c20] text-[#f2f3f5] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/25 to-purple-500/25 text-amber-300 ring-1 ring-amber-400/35">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">كوبونات الهدايا</h2>
              <p className="text-xs text-[#949ba4]">
                {isSiteOwner
                  ? 'فعّل كوبوناً أو أنشئ رموز هدايا جديدة لتوزيعها على الأعضاء.'
                  : 'أدخل رمز الكوبون للحصول على هداياك فوراً.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs for site owner */}
        {isSiteOwner && (
          <div className="flex gap-1.5 border-b border-white/[0.06] bg-[#15161a] px-6 py-2.5">
            <button
              type="button"
              onClick={() => setTab('redeem')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                tab === 'redeem'
                  ? 'bg-[#5865f2] text-white'
                  : 'text-[#949ba4] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Gift className="h-3.5 w-3.5" />
              <span>تفعيل كوبون</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('manage')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                tab === 'manage'
                  ? 'bg-amber-500 text-[#121214]'
                  : 'text-[#949ba4] hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>إنشاء وإدارة الكوبونات ({coupons.length})</span>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="custom-scroll flex-1 overflow-y-auto p-6">
          {tab === 'redeem' ? (
            <div className="mx-auto max-w-md space-y-5">
              <form onSubmit={handleRedeem} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#dbdee1]">
                    أدخل رمز الكوبون
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    autoFocus
                    maxLength={24}
                    value={inputCode}
                    onChange={(e) =>
                      setInputCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="MJL-ABCD-1234"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#121214] px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.2em] text-white placeholder-[#5f6982] outline-none focus:border-amber-400"
                  />
                </div>

                {redeemError && (
                  <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
                    {redeemError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={redeemBusy || inputCode.trim().length < 4}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-amber-500 to-amber-400 px-4 py-3 text-sm font-bold text-[#121214] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {redeemBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Gift className="h-4 w-4" />
                  )}
                  <span>{redeemBusy ? 'جاري التفعيل...' : 'تفعيل الكوبون والحصول على الهدايا'}</span>
                </button>
              </form>

              {redeemSuccess && redeemSuccess.ok && (
                <div className="rounded-2xl border border-[#23a55a]/35 bg-[#23a55a]/10 p-5 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-9 w-9 text-[#23a55a]" />
                  <div className="text-base font-bold text-white">
                    مبروك! تم تفعيل «{redeemSuccess.coupon?.title}»
                  </div>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
                    {(redeemSuccess.addedCoins || 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-3 py-1 text-amber-300">
                        <Coins className="h-3.5 w-3.5" />+{redeemSuccess.addedCoins} كوينز
                      </span>
                    )}
                    {(redeemSuccess.addedNitroMinutes || 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/25 px-3 py-1 text-purple-200">
                        <Sparkles className="h-3.5 w-3.5" />
                        نيترو {redeemSuccess.addedNitroMinutes} دقائق
                      </span>
                    )}
                    {redeemSuccess.unlockedItemId && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#5865f2]/25 px-3 py-1 text-indigo-200">
                        <Gift className="h-3.5 w-3.5" />
                        عنصر: {shopItemMap.get(redeemSuccess.unlockedItemId) || redeemSuccess.unlockedItemId}
                      </span>
                    )}
                    {redeemSuccess.addedGiftKind && redeemSuccess.addedGiftKind !== 'none' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-emerald-200">
                        <Gift className="h-3.5 w-3.5" />
                        أُضيفت بطاقة هدية إلى مخزونك
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Create Form */}
              <form
                onSubmit={handleCreate}
                className="space-y-4 rounded-2xl border border-amber-400/25 bg-[#121214] p-4"
              >
                <div className="text-sm font-bold text-amber-300">إنشاء كوبون هدية جديد</div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      رمز الكوبون (إنجليزي/أرقام)
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        dir="ltr"
                        maxLength={24}
                        value={newCode}
                        onChange={(e) =>
                          setNewCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                        }
                        placeholder="EID-2026"
                        className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-3 py-2 font-mono text-xs font-bold text-white outline-none focus:border-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => setNewCode(generateRandomCode())}
                        title="توليد رمز عشوائي"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.1] bg-[#1b1c20] text-[#cbd5e1] hover:bg-[#2a2a2f] hover:text-white"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      وصف الهدية
                    </label>
                    <input
                      maxLength={60}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="مثال: هدية العيد"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      الكوينز
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={50000}
                      value={newCoins}
                      onChange={(e) => setNewCoins(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-3 py-2 font-mono text-xs text-amber-300 outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      نيترو فوري (دقائق)
                    </label>
                    <select
                      value={newNitroMin}
                      onChange={(e) => setNewNitroMin(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    >
                      <option value={0}>بدون نيترو</option>
                      <option value={5}>5 دقائق (1080p)</option>
                      <option value={10}>10 دقائق (1080p)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      أقصى عدد استخدامات
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={newMaxUses}
                      onChange={(e) => setNewMaxUses(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-3 py-2 font-mono text-xs text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      عنصر مجاني من المتجر (اختياري)
                    </label>
                    <select
                      value={newItemId}
                      onChange={(e) => setNewItemId(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    >
                      <option value="">بدون عنصر</option>
                      {SHOP_ITEMS.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      بطاقة هدية إضافية للمخزون
                    </label>
                    <select
                      value={newGiftKind}
                      onChange={(e) => setNewGiftKind(e.target.value as CouponGiftKind)}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    >
                      {(Object.keys(GIFT_LABELS) as CouponGiftKind[]).map((k) => (
                        <option key={k} value={k}>
                          {GIFT_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#cbd5e1]">
                      صلاحية الكوبون
                    </label>
                    <select
                      value={newExpiryHours}
                      onChange={(e) => setNewExpiryHours(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/[0.1] bg-[#1b1c20] px-2.5 py-2 text-xs text-white outline-none focus:border-amber-400"
                    >
                      <option value={0}>بدون انتهاء</option>
                      <option value={24}>24 ساعة</option>
                      <option value={24 * 7}>7 أيام</option>
                      <option value={24 * 30}>30 يوماً</option>
                    </select>
                  </div>
                </div>

                {manageError && (
                  <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                    {manageError}
                  </div>
                )}
                {manageNotice && (
                  <div className="rounded-lg border border-[#23a55a]/30 bg-[#23a55a]/10 px-3 py-2 text-xs text-[#6ee7b7]">
                    {manageNotice}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={createBusy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-[#121214] hover:bg-amber-400 disabled:opacity-50"
                >
                  {createBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  <span>إنشاء الكوبون</span>
                </button>
              </form>

              {/* Existing Coupons List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold text-[#dbdee1]">الكوبونات المنشأة</div>
                  <button
                    type="button"
                    onClick={refreshCoupons}
                    className="inline-flex items-center gap-1 text-[11px] text-[#949ba4] hover:text-white"
                  >
                    <RefreshCw className={`h-3 w-3 ${loadingList ? 'animate-spin' : ''}`} />
                    <span>تحديث</span>
                  </button>
                </div>

                {loadingList && coupons.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#949ba4]">جاري التحميل...</div>
                ) : coupons.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/[0.1] p-6 text-center text-xs text-[#949ba4]">
                    لا توجد كوبونات بعد. أنشئ أول كوبون هدية من الأعلى.
                  </div>
                ) : (
                  coupons.map((c) => {
                    const expired = c.expiresAtMs > 0 && Date.now() > c.expiresAtMs;
                    const full = c.usedCount >= c.maxUses;
                    const isExpanded = expandedCode === c.code;
                    const logs = redemptionsMap[c.code] || [];
                    return (
                      <div
                        key={c.code}
                        className="rounded-xl border border-white/[0.08] bg-[#121214] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span dir="ltr" className="font-mono text-sm font-bold text-amber-300">
                                {c.code}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(c.code)}
                                title="نسخ الرمز"
                                className="rounded p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
                              >
                                {copiedCode === c.code ? (
                                  <Check className="h-3.5 w-3.5 text-[#23a55a]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  !c.active
                                    ? 'bg-red-500/20 text-red-300'
                                    : expired || full
                                      ? 'bg-white/[0.08] text-[#949ba4]'
                                      : 'bg-[#23a55a]/20 text-[#6ee7b7]'
                                }`}
                              >
                                {!c.active ? 'موقوف' : expired ? 'منتهي' : full ? 'مكتمل' : 'نشط'}
                              </span>
                            </div>
                            <div className="mt-1 text-xs text-[#cbd5e1]">{c.title}</div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] text-[#949ba4]">
                              {c.coins > 0 && <span className="text-amber-300">+{c.coins} كوينز</span>}
                              {c.nitroMinutes > 0 && (
                                <span className="text-purple-300">نيترو {c.nitroMinutes} د</span>
                              )}
                              {c.itemId && (
                                <span className="text-indigo-300">
                                  {shopItemMap.get(c.itemId) || c.itemId}
                                </span>
                              )}
                              {c.giftKind !== 'none' && (
                                <span className="text-emerald-300">بطاقة هدية</span>
                              )}
                              <span>
                                · الاستخدام: {c.usedCount}/{c.maxUses}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleExpandRedemptions(c.code)}
                              title="عرض من استخدم الكوبون"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/[0.08] bg-[#1b1c20] px-2 text-[11px] text-[#cbd5e1] hover:bg-[#2a2a2f]"
                            >
                              <Users className="h-3.5 w-3.5" />
                              <span>{c.usedCount}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busyCode === c.code}
                              onClick={() => handleToggleActive(c)}
                              title={c.active ? 'إيقاف الكوبون' : 'تفعيل الكوبون'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#1b1c20] text-[#cbd5e1] hover:bg-[#2a2a2f] disabled:opacity-40"
                            >
                              {c.active ? (
                                <Pause className="h-3.5 w-3.5" />
                              ) : (
                                <Play className="h-3.5 w-3.5 text-[#23a55a]" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={busyCode === c.code}
                              onClick={() => handleDelete(c.code)}
                              title="حذف الكوبون"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/10 text-red-300 hover:bg-red-500/25 disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="mt-3 border-t border-white/[0.06] pt-2.5 text-[11px]">
                            <div className="mb-1 font-semibold text-[#949ba4]">
                              الأعضاء الذين فعّلوا هذا الكوبون:
                            </div>
                            {logs.length === 0 ? (
                              <div className="text-[#64748b]">لم يفعّله أحد بعد.</div>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {logs.map((r) => (
                                  <span
                                    key={r.uid}
                                    className="rounded-md bg-[#1b1c20] px-2 py-0.5 text-[#dbdee1]"
                                  >
                                    {r.displayName}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
