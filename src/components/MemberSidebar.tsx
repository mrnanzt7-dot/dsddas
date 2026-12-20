import React, { useMemo, useState } from 'react';
import { Crown, MessageCircle, Shield, UserMinus } from 'lucide-react';
import { MemberRole, ROLE_LABELS, ServerMemberDoc, STATUS_LABELS } from '../types/chat';
import { Avatar } from './Avatar';

interface MemberSidebarProps {
  members: ServerMemberDoc[];
  currentUserId: string;
  myRole: MemberRole | null;
  onStartDm: (member: ServerMemberDoc) => void;
  onChangeRole: (memberUid: string, nextRole: 'admin' | 'member') => void;
  onKickMember: (memberUid: string) => void;
}

export const MemberSidebar: React.FC<MemberSidebarProps> = ({
  members,
  currentUserId,
  myRole,
  onStartDm,
  onChangeRole,
  onKickMember,
}) => {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const isOwner = myRole === 'owner';

  const groups = useMemo(() => {
    const owners = members.filter((m) => m.role === 'owner');
    const admins = members.filter((m) => m.role === 'admin');
    const regulars = members.filter((m) => m.role === 'member');
    return [
      { key: 'owner', label: 'المالك', list: owners },
      { key: 'admin', label: 'المشرفون', list: admins },
      { key: 'member', label: 'الأعضاء', list: regulars },
    ].filter((g) => g.list.length > 0);
  }, [members]);

  return (
    <aside
      aria-label="أعضاء السيرفر"
      className="custom-scroll hidden h-full w-[248px] shrink-0 overflow-y-auto border-r border-white/[0.06] bg-[#121214] px-2.5 py-4 xl:block"
    >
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

                return (
                  <div key={member.uid} className="relative">
                    <button
                      onClick={() => setSelectedUid(isOpen ? null : member.uid)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
                        isOpen ? 'bg-[#2a2a2f]' : 'hover:bg-[#242429]'
                      } ${member.status === 'offline' ? 'opacity-50' : ''}`}
                    >
                      <Avatar
                        src={member.photoURL}
                        name={member.displayName}
                        size="sm"
                        status={member.status}
                        ringColor="border-[#121214]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13.5px] font-medium text-[#f1f5f9]">
                            {member.displayName}
                          </span>
                          {member.role === 'owner' && (
                            <Crown className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                          )}
                          {member.role === 'admin' && (
                            <Shield className="h-3.5 w-3.5 shrink-0 text-[#a5b4fc]" />
                          )}
                        </div>
                        <div className="truncate text-[11px] text-[#64748b]">
                          {member.customStatus || STATUS_LABELS[member.status]}
                        </div>
                      </div>
                    </button>

                    {isOpen && (
                      <div className="mt-1.5 mb-2 rounded-xl border border-white/[0.08] bg-[#1f1f23] p-2.5 text-xs shadow-xl">
                        <div className="mb-2">
                          <div className="font-bold text-[#f1f5f9]">{member.displayName}</div>
                          <div className="mt-0.5 text-[11px] text-[#64748b]">
                            @{member.username} · {ROLE_LABELS[member.role]}
                          </div>
                        </div>

                        {!isMe ? (
                          <div className="space-y-1 border-t border-white/[0.06] pt-2">
                            <button
                              onClick={() => {
                                setSelectedUid(null);
                                onStartDm(member);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[#e2e8f0] transition-colors hover:bg-[#5865f2] hover:text-white"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              <span>إرسال رسالة خاصة</span>
                            </button>

                            {isOwner && member.role !== 'owner' && (
                              <>
                                <button
                                  onClick={() => {
                                    setSelectedUid(null);
                                    onChangeRole(
                                      member.uid,
                                      member.role === 'admin' ? 'member' : 'admin'
                                    );
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-[#a5b4fc] transition-colors hover:bg-[#5865f2]/20"
                                >
                                  <Shield className="h-3.5 w-3.5" />
                                  <span>
                                    {member.role === 'admin' ? 'إلغاء الإشراف' : 'ترقية إلى مشرف'}
                                  </span>
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedUid(null);
                                    onKickMember(member.uid);
                                  }}
                                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-red-400 transition-colors hover:bg-red-500 hover:text-white"
                                >
                                  <UserMinus className="h-3.5 w-3.5" />
                                  <span>إزالة من السيرفر</span>
                                </button>
                              </>
                            )}
                          </div>
                        ) : (
                          <div className="border-t border-white/[0.06] pt-2 text-[11px] text-[#64748b]">
                            هذا هو حسابك الحالي.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
};
