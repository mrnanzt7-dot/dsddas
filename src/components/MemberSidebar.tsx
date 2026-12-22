import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Crown, MessageCircle, Search, Shield, UserMinus, X } from 'lucide-react';
import { useSiteAdmin } from '../lib/adminContext';
import {
  getEffectiveStatus,
  MemberRole,
  ROLE_LABELS,
  ServerMemberDoc,
  STATUS_LABELS,
} from '../types/chat';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';

interface MemberSidebarProps {
  members: ServerMemberDoc[];
  currentUserId: string;
  myRole: MemberRole | null;
  onStartDm: (member: ServerMemberDoc) => void;
  onChangeRole: (memberUid: string, nextRole: 'admin' | 'member') => void;
  onKickMember: (memberUid: string) => void;
  onCloseMobile?: () => void;
}

export const MemberSidebar: React.FC<MemberSidebarProps> = ({
  members,
  currentUserId,
  myRole,
  onStartDm,
  onChangeRole,
  onKickMember,
  onCloseMobile,
}) => {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedUid, setCopiedUid] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();
  const isOwner = myRole === 'owner';

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.displayName.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q) ||
        (m.customStatus || '').toLowerCase().includes(q)
    );
  }, [members, searchQuery]);

  const onlineCount = useMemo(
    () =>
      members.filter((m) =>
        m.uid === currentUserId
          ? true
          : getEffectiveStatus(m.status, m.updatedAt, nowMs) === 'online'
      ).length,
    [members, currentUserId, nowMs]
  );

  const groups = useMemo(() => {
    const owners = filteredMembers.filter((m) => m.role === 'owner');
    const admins = filteredMembers.filter((m) => m.role === 'admin');
    const regulars = filteredMembers.filter((m) => m.role === 'member');
    return [
      { key: 'owner', label: 'المالك', list: owners },
      { key: 'admin', label: 'المشرفون', list: admins },
      { key: 'member', label: 'الأعضاء', list: regulars },
    ].filter((g) => g.list.length > 0);
  }, [filteredMembers]);

  const handleCopyUsername = async (uid: string, username: string) => {
    try {
      await navigator.clipboard.writeText(username);
      setCopiedUid(uid);
      window.setTimeout(() => {
        setCopiedUid((cur) => (cur === uid ? null : cur));
      }, 1500);
    } catch {
      // ignore
    }
  };

  return (
    <aside
      aria-label="أعضاء السيرفر"
      className="custom-scroll fixed inset-y-0 left-0 z-40 flex h-full w-[264px] max-w-[85vw] shrink-0 flex-col overflow-y-auto border-r border-white/[0.06] bg-[#121214] px-3 py-3.5 shadow-2xl xl:static xl:z-auto xl:w-[248px] xl:max-w-none xl:rounded-[24px] xl:border xl:border-white/[0.06] xl:py-4 xl:shadow-none"
    >
      <div className="mb-3 space-y-2 px-1">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-bold text-[#94a3b8] tabular-nums">
            متصل {onlineCount} / {members.length}
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="إغلاق قائمة الأعضاء"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#94a3b8] hover:bg-white/[0.08] hover:text-white xl:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-[#1b1b20] px-2.5 py-1.5 focus-within:border-[#5865f2]/60">
          <Search className="h-3.5 w-3.5 shrink-0 text-[#64748b]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="بحث عن عضو..."
            className="w-full bg-transparent text-xs text-white placeholder-[#64748b] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="مسح البحث"
              className="text-[#64748b] hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {groups.length === 0 ? (
        <div className="px-3 py-8 text-center text-xs text-[#64748b]">
          لا يوجد أعضاء مطابقون لبحثك.
        </div>
      ) : (
      <div className="space-y-5">
        {groups.map((group) => (
          <section key={group.key}>
            <div className="mb-1.5 flex items-center gap-1.5 px-2 text-[11px] font-bold tracking-wide text-[#64748b]">
              <span>{group.label}</span>
              <span>—</span>
              <span className="font-mono tabular-nums">{group.list.length}</span>
            </div>

            <div className="space-y-0.5">
              {group.list.map((member) => {
                const isMe = member.uid === currentUserId;
                const isOpen = selectedUid === member.uid;
                const isSiteAdmin = Boolean(siteAdminUid && member.uid === siteAdminUid);
                const effectiveStatus = isMe
                  ? 'online'
                  : getEffectiveStatus(member.status, member.updatedAt, nowMs);

                return (
                  <div key={member.uid} className="relative">
                    <button
                      onClick={() => setSelectedUid(isOpen ? null : member.uid)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
                        isOpen ? 'bg-[#2a2a2f]' : 'hover:bg-[#242429]'
                      } ${effectiveStatus === 'offline' ? 'opacity-50' : ''}`}
                    >
                      <Avatar
                        src={member.photoURL}
                        name={member.displayName}
                        size="sm"
                        status={effectiveStatus}
                        ringColor="border-[#121214]"
                        isAdmin={isSiteAdmin}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`truncate text-[13.5px] font-medium ${
                              isSiteAdmin ? 'text-amber-200' : 'text-[#f1f5f9]'
                            }`}
                          >
                            {member.displayName}
                          </span>
                          {isSiteAdmin ? (
                            <AdminCrownBadge label={siteAdminLabel} compact />
                          ) : (
                            <>
                              {member.role === 'owner' && (
                                <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                              )}
                              {member.role === 'admin' && (
                                <Shield className="h-3.5 w-3.5 shrink-0 text-[#a5b4fc]" />
                              )}
                            </>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-[#64748b]">
                          {member.customStatus || (isSiteAdmin ? 'صاحب الموقع' : STATUS_LABELS[effectiveStatus])}
                        </div>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="mt-1.5 mb-2.5 overflow-hidden rounded-2xl border border-white/[0.1] bg-[#1a1a1e] text-xs shadow-2xl">
                        {/* Profile Card Banner */}
                        <div
                          className={`relative h-14 w-full bg-gradient-to-l ${
                            isSiteAdmin
                              ? 'from-amber-500/70 via-yellow-500/45 to-[#3d2b09]'
                              : member.role === 'owner'
                                ? 'from-amber-500/55 via-orange-500/30 to-[#2b2016]'
                                : member.role === 'admin'
                                  ? 'from-[#5865f2]/70 via-indigo-500/40 to-[#1f2242]'
                                  : 'from-[#334155]/70 via-[#1f2937]/60 to-[#1a1a1e]'
                          }`}
                        >
                          <div className="absolute -bottom-6 right-3">
                            <Avatar
                              src={member.photoURL}
                              name={member.displayName}
                              size="lg"
                              status={effectiveStatus}
                              ringColor="border-[#1a1a1e]"
                              isAdmin={isSiteAdmin}
                            />
                          </div>
                        </div>

                        <div className="px-3 pt-8 pb-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`truncate text-sm font-bold ${
                                isSiteAdmin ? 'text-amber-200' : 'text-[#f1f5f9]'
                              }`}
                            >
                              {member.displayName}
                            </span>
                            {isSiteAdmin && <AdminCrownBadge label={siteAdminLabel} compact />}
                          </div>

                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#94a3b8]">
                            <button
                              type="button"
                              onClick={() => handleCopyUsername(member.uid, member.username)}
                              title="نسخ اسم المستخدم"
                              className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-white/[0.06] hover:text-white"
                            >
                              <span dir="ltr" className="truncate font-mono text-[10.5px]">
                                @{member.username}
                              </span>
                              {copiedUid === member.uid ? (
                                <Check className="h-3 w-3 text-[#23a55a]" />
                              ) : (
                                <Copy className="h-2.5 w-2.5 opacity-60" />
                              )}
                            </button>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                isSiteAdmin
                                  ? 'bg-amber-400/20 text-amber-200'
                                  : member.role === 'owner'
                                    ? 'bg-amber-500/15 text-amber-300'
                                    : member.role === 'admin'
                                      ? 'bg-[#5865f2]/20 text-[#a5b4fc]'
                                      : 'bg-white/[0.06] text-[#cbd5e1]'
                              }`}
                            >
                              {isSiteAdmin ? 'الأدمن' : ROLE_LABELS[member.role]}
                            </span>
                          </div>

                          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-[#cbd5e1]">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                effectiveStatus === 'online' ? 'bg-[#23a55a]' : 'bg-[#80848e]'
                              }`}
                            />
                            <span>{STATUS_LABELS[effectiveStatus]}</span>
                          </div>

                          {member.customStatus && (
                            <div className="mt-2 rounded-lg bg-[#121214] px-2.5 py-1.5 text-[11px] leading-4 text-[#cbd5e1] ring-1 ring-white/[0.05]">
                              {member.customStatus}
                            </div>
                          )}

                          {!isMe ? (
                            <div className="mt-2.5 space-y-1 border-t border-white/[0.06] pt-2.5">
                              <button
                                onClick={() => {
                                  setSelectedUid(null);
                                  onStartDm(member);
                                }}
                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#5865f2] px-2.5 py-1.5 font-semibold text-white transition-colors hover:bg-[#4752c4]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                <span>إرسال رسالة خاصة</span>
                              </button>

                              {isOwner && member.role !== 'owner' && (
                                <div className="grid grid-cols-2 gap-1 pt-0.5">
                                  <button
                                    onClick={() => {
                                      setSelectedUid(null);
                                      onChangeRole(
                                        member.uid,
                                        member.role === 'admin' ? 'member' : 'admin'
                                      );
                                    }}
                                    className="flex items-center justify-center gap-1 rounded-lg bg-[#5865f2]/15 px-2 py-1.5 text-[11px] font-medium text-[#a5b4fc] transition-colors hover:bg-[#5865f2]/30"
                                  >
                                    <Shield className="h-3 w-3" />
                                    <span className="truncate">
                                      {member.role === 'admin' ? 'إزالة إشراف' : 'ترقية'}
                                    </span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedUid(null);
                                      onKickMember(member.uid);
                                    }}
                                    className="flex items-center justify-center gap-1 rounded-lg bg-red-500/15 px-2 py-1.5 text-[11px] font-medium text-red-300 transition-colors hover:bg-red-500 hover:text-white"
                                  >
                                    <UserMinus className="h-3 w-3" />
                                    <span>طرد</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="mt-2.5 border-t border-white/[0.06] pt-2 text-[11px] text-[#64748b]">
                              هذا هو حسابك الحالي.
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      )}
    </aside>
  );
};
