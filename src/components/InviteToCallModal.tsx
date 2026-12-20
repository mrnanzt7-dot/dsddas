import React, { useMemo, useState } from 'react';
import { Check, Copy, Loader2, PhoneCall, Search, UserPlus, X } from 'lucide-react';
import { FoundUserSummary } from '../lib/firestoreActions';
import { DmThreadDoc } from '../types/chat';
import { Avatar } from './Avatar';

interface InviteToCallModalProps {
  open: boolean;
  serverName: string;
  channelName: string;
  inviteCode?: string;
  currentUserId: string;
  threads: DmThreadDoc[];
  onClose: () => void;
  onLookupByUsername: (username: string) => Promise<FoundUserSummary | null>;
  onInviteFriend: (target: { uid: string; displayName: string; photoURL: string }) => Promise<void>;
}

export const InviteToCallModal: React.FC<InviteToCallModalProps> = ({
  open,
  serverName,
  channelName,
  inviteCode,
  currentUserId,
  threads,
  onClose,
  onLookupByUsername,
  onInviteFriend,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [foundUser, setFoundUser] = useState<FoundUserSummary | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const friends = useMemo(() => {
    return threads.map((t) => {
      const isA = t.userAId === currentUserId;
      return {
        uid: isA ? t.userBId : t.userAId,
        displayName: isA ? t.userBName : t.userAName,
        photoURL: isA ? t.userBAvatar : t.userAAvatar,
      };
    });
  }, [threads, currentUserId]);

  if (!open) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setSearching(true);
    setFoundUser(null);
    setSearchError(null);
    try {
      const res = await onLookupByUsername(q);
      if (!res) {
        setSearchError('لم يتم العثور على مستخدم بهذا الاسم بالضبط.');
      } else if (res.uid === currentUserId) {
        setSearchError('لا يمكنك دعوة نفسك.');
      } else {
        setFoundUser(res);
      }
    } catch {
      setSearchError('تعذر البحث الآن، حاول مرة أخرى.');
    } finally {
      setSearching(false);
    }
  };

  const handleInvite = async (target: { uid: string; displayName: string; photoURL: string }) => {
    setBusyUid(target.uid);
    try {
      await onInviteFriend(target);
      setInvitedIds((prev) => ({ ...prev, [target.uid]: true }));
    } finally {
      setBusyUid(null);
    }
  };

  const handleCopyCode = async () => {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#1a1a1e] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <UserPlus className="h-5 w-5 text-[#5865f2]" />
              <span>دعوة صديق إلى المكالمة</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#949ba4]">
              {serverName} · {channelName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search by exact username */}
        <form onSubmit={handleSearch} className="mt-4 flex items-center gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-white/[0.08] bg-[#222226] px-3 py-2 focus-within:border-[#5865f2]">
            <Search className="h-4 w-4 shrink-0 text-[#949ba4]" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ابحث باسم المستخدم لدعوته..."
              className="w-full bg-transparent text-sm text-white placeholder-[#72767d] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !searchInput.trim()}
            className="shrink-0 rounded-xl bg-[#5865f2] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'بحث'}
          </button>
        </form>

        {searchError && (
          <div className="mt-2 rounded-lg bg-[#da373c]/15 px-3 py-2 text-xs text-red-300">
            {searchError}
          </div>
        )}

        {foundUser && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#5865f2]/30 bg-[#5865f2]/10 p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Avatar src={foundUser.photoURL} name={foundUser.displayName} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{foundUser.displayName}</div>
                <div className="truncate text-xs text-[#949ba4]">@{foundUser.username}</div>
              </div>
            </div>
            <button
              type="button"
              disabled={busyUid === foundUser.uid || invitedIds[foundUser.uid]}
              onClick={() =>
                handleInvite({
                  uid: foundUser.uid,
                  displayName: foundUser.displayName,
                  photoURL: foundUser.photoURL,
                })
              }
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                invitedIds[foundUser.uid]
                  ? 'bg-[#23a55a]/20 text-[#23a55a]'
                  : 'bg-[#23a55a] text-white hover:bg-[#1d8e4c]'
              }`}
            >
              {busyUid === foundUser.uid ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : invitedIds[foundUser.uid] ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>تمت الدعوة</span>
                </>
              ) : (
                <>
                  <PhoneCall className="h-3.5 w-3.5" />
                  <span>دعوة</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Friends List */}
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-bold tracking-wide text-[#949ba4]">
            الأصدقاء والمحادثات الخاصة
          </div>
          <div className="custom-scroll max-h-56 space-y-1 overflow-y-auto pl-1">
            {friends.length === 0 ? (
              <div className="rounded-xl bg-[#202024] p-4 text-center text-xs text-[#72767d]">
                لا يوجد أصدقاء في قائمتك بعد — ابحث باسم المستخدم بالأعلى لدعوة صديقك.
              </div>
            ) : (
              friends.map((f) => {
                const invited = Boolean(invitedIds[f.uid]);
                const busy = busyUid === f.uid;
                return (
                  <div
                    key={f.uid}
                    className="flex items-center justify-between gap-2.5 rounded-xl bg-[#202024] px-3 py-2 transition-colors hover:bg-[#242429]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar src={f.photoURL} name={f.displayName} size="sm" status="online" ringColor="border-[#202024]" />
                      <span className="truncate text-sm font-medium text-white">
                        {f.displayName}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={busy || invited}
                      onClick={() => handleInvite(f)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                        invited
                          ? 'bg-[#23a55a]/20 text-[#23a55a]'
                          : 'bg-[#5865f2] text-white hover:bg-[#4752c4]'
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : invited ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>تم الإرسال</span>
                        </>
                      ) : (
                        <>
                          <PhoneCall className="h-3.5 w-3.5" />
                          <span>دعوة</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Invite code copy footer */}
        {inviteCode && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-[#121214] px-3 py-2.5">
            <div className="min-w-0">
              <div className="text-[11px] text-[#949ba4]">أو أرسل رمز دعوة السيرفر</div>
              <div className="font-mono text-sm font-bold tracking-wider text-white">
                {inviteCode}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#2a2a2f] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#35353b]"
            >
              {copiedCode ? <Check className="h-3.5 w-3.5 text-[#23a55a]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCode ? 'تم النسخ' : 'نسخ'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
