import React from 'react';
import {
  Plus,
  Sparkles,
  Store,
  Trophy,
  Users,
} from 'lucide-react';
import { useSiteAdmin } from '../lib/adminContext';
import { AppLanguage, tr } from '../lib/i18n';
import { DmThreadDoc, UserPublicProfile } from '../types/chat';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { PWAInstallButton } from './PWAInstallButton';
import { UserControlBar } from './UserControlBar';

export type HomeSection = 'friends' | 'nitro' | 'shop' | 'quests';

interface DmSidebarProps {
  profile: UserPublicProfile;
  threads: DmThreadDoc[];
  activeThreadId: string | null;
  homeSection: HomeSection;
  muted: boolean;
  deafened: boolean;
  lang?: AppLanguage;
  decorationId?: string;
  decorationVariant?: string;
  nameplateBgClass?: string;
  onSelectHomeSection: (section: HomeSection) => void;
  onSelectThread: (threadId: string) => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onOpenProfileSettings: () => void;
  onOpenFindUser: () => void;
  unreadThreadIds?: Set<string>;
  onOpenQuickSwitcher?: () => void;
}

export const DmSidebar: React.FC<DmSidebarProps> = ({
  profile,
  threads,
  activeThreadId,
  homeSection,
  muted,
  deafened,
  lang = 'ar',
  decorationId,
  decorationVariant,
  nameplateBgClass,
  onSelectHomeSection,
  onSelectThread,
  onToggleMute,
  onToggleDeafen,
  onOpenProfileSettings,
  onOpenFindUser,
  unreadThreadIds,
  onOpenQuickSwitcher,
}) => {
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();
  const isSectionActive = (sec: HomeSection) => !activeThreadId && homeSection === sec;

  return (
    <aside
      aria-label={tr(lang, 'friends')}
      className="flex h-full w-[256px] max-w-[calc(100vw-72px)] shrink-0 flex-col overflow-hidden border-l border-white/[0.06] bg-[var(--bg-sidebar)] md:rounded-[24px] md:border md:border-white/[0.06]"
    >
      {/* Top Search / Start Conversation button */}
      <div className="shrink-0 p-3 pb-2">
        <button
          type="button"
          onClick={onOpenQuickSwitcher || onOpenFindUser}
          className="flex h-9 w-full items-center justify-between gap-2 rounded-2xl bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-active)] hover:text-[var(--text-primary)]"
        >
          <span className="truncate">{tr(lang, 'searchOrStart')}</span>
          <kbd className="hidden shrink-0 rounded-lg bg-black/25 px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline">
            Ctrl+K
          </kbd>
        </button>
      </div>

      {/* Main Nav Links (exact Discord Onyx structure) */}
      <div className="shrink-0 space-y-1 px-2.5">
        <button
          type="button"
          onClick={() => onSelectHomeSection('friends')}
          className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
            isSectionActive('friends')
              ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-body)]'
          }`}
        >
          <Users className="h-5 w-5 shrink-0" />
          <span className="truncate">{tr(lang, 'friends')}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectHomeSection('nitro')}
          className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
            isSectionActive('nitro')
              ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-body)]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Sparkles className="h-5 w-5 shrink-0" />
            <span className="truncate">{tr(lang, 'nitro')}</span>
          </span>
          <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#121214]">
            {tr(lang, 'newBadge')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectHomeSection('shop')}
          className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition-colors ${
            isSectionActive('shop')
              ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-body)]'
          }`}
        >
          <Store className="h-5 w-5 shrink-0" />
          <span className="truncate">{tr(lang, 'shop')}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectHomeSection('quests')}
          className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-sm font-medium transition-all ${
            isSectionActive('quests')
              ? 'bg-gradient-to-l from-[#5b238a]/80 via-[#371f52]/80 to-[#242429] text-white ring-1 ring-[#a855f7]/35'
              : 'bg-gradient-to-l from-[#4b1f6f]/50 via-[#2a1d3d]/45 to-[#1b1b1f] text-[#f2f3f5] hover:from-[#5b238a]/70 hover:to-[#242429]'
          }`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Trophy className="h-5 w-5 shrink-0 text-[#e879f9]" />
            <span className="truncate">{tr(lang, 'quests')}</span>
          </span>
          <span className="shrink-0 rounded-full bg-[#5865f2] px-2 py-0.5 text-[10px] font-bold text-white">
            {tr(lang, 'newBadge')}
          </span>
        </button>
      </div>

      <div className="mx-3 my-3 h-px bg-white/[0.06]" aria-hidden="true" />

      {/* Direct Messages Header */}
      <div className="flex shrink-0 items-center justify-between px-4 pb-1.5">
        <span className="text-[11px] font-semibold tracking-wide text-[var(--text-secondary)]">
          {tr(lang, 'directMessages')}
        </span>
        <button
          type="button"
          onClick={onOpenFindUser}
          title={tr(lang, 'searchOrStart')}
          aria-label={tr(lang, 'searchOrStart')}
          className="rounded p-0.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Direct Messages List */}
      <div className="custom-scroll flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-2">
        {threads.length === 0 ? (
          <div className="px-3 py-6 text-center text-xs leading-5 text-[var(--text-muted)]">
            {tr(lang, 'noDmsYet')}
          </div>
        ) : (
          threads.map((thread) => {
            const isA = thread.userAId === profile.uid;
            const otherId = isA ? thread.userBId : thread.userAId;
            const otherName = isA ? thread.userBName : thread.userAName;
            const otherAvatar = isA ? thread.userBAvatar : thread.userAAvatar;
            const isActive = activeThreadId === thread.id;
            const isUnread = !isActive && Boolean(unreadThreadIds?.has(thread.id));
            const isOtherAdmin = Boolean(siteAdminUid && otherId === siteAdminUid);

            return (
              <button
                key={thread.id}
                onClick={() => onSelectThread(thread.id)}
                className={`group relative flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-right transition-colors focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
                  isActive
                    ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                    : isUnread
                      ? 'bg-[#5865f2]/[0.08] text-white hover:bg-[#5865f2]/[0.14]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-body)]'
                }`}
              >
                <Avatar
                  src={otherAvatar}
                  name={otherName}
                  size="sm"
                  status="online"
                  ringColor="border-[#121214]"
                  isAdmin={isOtherAdmin}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate text-sm ${
                        isUnread ? 'font-bold text-white' : 'font-medium'
                      } ${isOtherAdmin ? 'text-amber-200' : ''}`}
                    >
                      {otherName}
                    </span>
                    {isOtherAdmin && <AdminCrownBadge label={siteAdminLabel} compact />}
                  </div>
                  {thread.lastMessageText && (
                    <div
                      className={`truncate text-[11px] ${
                        isUnread ? 'font-medium text-[#cbd5e1]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {thread.lastMessageText}
                    </div>
                  )}
                </div>
                {isUnread && (
                  <span
                    className="h-2 w-2 shrink-0 rounded-full bg-[#5865f2]"
                    aria-label="رسائل غير مقروءة"
                  />
                )}
              </button>
            );
          })
        )}
      </div>

      {/* Big Download Majlis App Card */}
      <div className="shrink-0 px-2.5 pb-1.5">
        <PWAInstallButton variant="card" />
      </div>

      {/* Floating User Control Dock */}
      <UserControlBar
        profile={profile}
        muted={muted}
        deafened={deafened}
        lang={lang}
        decorationId={decorationId}
        decorationVariant={decorationVariant}
        nameplateBgClass={nameplateBgClass}
        onToggleMute={onToggleMute}
        onToggleDeafen={onToggleDeafen}
        onOpenProfileSettings={onOpenProfileSettings}
      />
    </aside>
  );
};
