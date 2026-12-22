import React from 'react';
import { Compass, KeyRound, Plus } from 'lucide-react';
import { AppLanguage, tr } from '../lib/i18n';
import { JoinedServerRef } from '../types/chat';
import { Avatar } from './Avatar';

interface ServerRailProps {
  servers: JoinedServerRef[];
  activeView: 'dm' | 'server' | 'discover';
  activeServerId: string | null;
  lang?: AppLanguage;
  onSelectDm: () => void;
  onSelectServer: (serverId: string) => void;
  onOpenCreateServer: () => void;
  onOpenDiscover: () => void;
  onOpenJoinInvite: () => void;
  unreadDmCount?: number;
}

const MajlisHomeGlyph: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09-.01-.02-.04-.03-.07-.03-1.5.26-2.93.71-4.27 1.33-.01 0-.02.01-.03.02-2.72 4.07-3.47 8.03-3.1 11.95 0 .02.01.04.03.05 1.8 1.32 3.53 2.12 5.24 2.65.03.01.06 0 .07-.02.4-.55.76-1.13 1.07-1.74.02-.04 0-.08-.04-.09-.57-.22-1.11-.48-1.64-.78-.04-.02-.04-.08-.01-.11.11-.08.22-.17.33-.25.02-.02.05-.02.07-.01 3.44 1.57 7.15 1.57 10.55 0 .02-.01.05-.01.07.01.11.09.22.17.33.26.04.03.04.09-.01.11-.52.31-1.07.56-1.64.78-.04.01-.05.06-.04.09.32.61.68 1.19 1.07 1.74.03.01.06.02.09.01 1.72-.53 3.45-1.33 5.25-2.65.02-.01.03-.03.03-.05.44-4.53-.73-8.46-3.1-11.95-.01-.01-.02-.02-.04-.02zM8.52 14.91c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.84 2.12-1.89 2.12zm6.97 0c-1.03 0-1.89-.95-1.89-2.12s.84-2.12 1.89-2.12c1.06 0 1.9.96 1.89 2.12 0 1.17-.83 2.12-1.89 2.12z" />
  </svg>
);

export const ServerRail: React.FC<ServerRailProps> = ({
  servers,
  activeView,
  activeServerId,
  lang = 'ar',
  onSelectDm,
  onSelectServer,
  onOpenCreateServer,
  onOpenDiscover,
  onOpenJoinInvite,
  unreadDmCount = 0,
}) => {
  const isRtl = lang === 'ar';
  const indicatorPos = isRtl ? 'right-0 rounded-l-full' : 'left-0 rounded-r-full';
  const tooltipPos = isRtl ? 'right-[72px]' : 'left-[72px]';

  return (
    <nav
      aria-label="قائمة المساحات"
      className="flex h-full w-[72px] shrink-0 flex-col items-center gap-2 bg-[var(--bg-sidebar)] py-3 md:rounded-[24px] md:border md:border-white/[0.06]"
    >
      {/* Discord-style Blurple Home Button */}
      <div className="group relative flex w-full items-center justify-center">
        <span
          aria-hidden="true"
          className={`absolute ${indicatorPos} w-[4px] bg-white transition-all duration-150 ${
            activeView === 'dm'
              ? 'h-9 opacity-100'
              : 'h-0 opacity-0 group-hover:h-5 group-hover:opacity-100'
          }`}
        />
        <button
          onClick={onSelectDm}
          title={tr(lang, 'friends')}
          aria-label={tr(lang, 'friends')}
          className={`relative flex h-12 w-12 items-center justify-center transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2] ${
            activeView === 'dm'
              ? 'rounded-[18px] bg-[#5865f2] text-white shadow-md shadow-[#5865f2]/25'
              : 'rounded-[24px] bg-[var(--bg-input)] text-[var(--text-body)] hover:rounded-[18px] hover:bg-[#5865f2] hover:text-white'
          }`}
        >
          <MajlisHomeGlyph className="h-6 w-6" />
          {unreadDmCount > 0 && (
            <span
              aria-label={`${unreadDmCount} محادثات غير مقروءة`}
              className="absolute -bottom-0.5 left-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#da373c] px-1 font-mono text-[10px] font-bold text-white ring-[3px] ring-[var(--bg-sidebar)] tabular-nums"
            >
              {unreadDmCount > 99 ? '99+' : unreadDmCount}
            </span>
          )}
        </button>
        <span
          className={`pointer-events-none absolute ${tooltipPos} z-40 hidden whitespace-nowrap rounded-xl border border-white/[0.08] bg-[#111214] px-3 py-1.5 text-xs font-bold text-white shadow-xl group-hover:block`}
        >
          {tr(lang, 'friends')}
        </span>
      </div>

      <div className="my-0.5 h-[2px] w-8 rounded-full bg-white/[0.06]" aria-hidden="true" />

      {/* Joined Servers */}
      <div className="custom-scroll flex w-full flex-1 flex-col items-center gap-2 overflow-y-auto px-1">
        {servers.map((srv) => {
          const isActive = activeView === 'server' && activeServerId === srv.serverId;
          return (
            <div key={srv.serverId} className="group relative flex w-full items-center justify-center">
              <span
                aria-hidden="true"
                className={`absolute ${indicatorPos} w-[4px] bg-white transition-all duration-150 ${
                  isActive
                    ? 'h-9 opacity-100'
                    : 'h-0 opacity-0 group-hover:h-5 group-hover:opacity-100'
                }`}
              />
              <button
                onClick={() => onSelectServer(srv.serverId)}
                title={srv.serverName}
                aria-label={srv.serverName}
                className={`overflow-hidden transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2] ${
                  isActive
                    ? 'rounded-[16px] ring-2 ring-[#5865f2]'
                    : 'rounded-[24px] opacity-90 hover:rounded-[16px] hover:opacity-100'
                }`}
              >
                <Avatar
                  src={srv.iconURL}
                  name={srv.serverName}
                  size="lg"
                  square
                  className={isActive ? 'rounded-[16px]' : 'rounded-[24px]'}
                />
              </button>
              <span
                className={`pointer-events-none absolute ${tooltipPos} z-40 hidden whitespace-nowrap rounded-lg border border-white/[0.08] bg-[#111214] px-2.5 py-1.5 text-xs font-bold text-white shadow-xl group-hover:block`}
              >
                {srv.serverName}
              </span>
            </div>
          );
        })}

        {/* Create Server (+) */}
        <div className="group relative flex w-full items-center justify-center">
          <button
            onClick={onOpenCreateServer}
            title="إنشاء سيرفر جديد"
            aria-label="إنشاء سيرفر جديد"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[24px] bg-[var(--bg-input)] text-[#23a55a] transition-all duration-150 hover:rounded-[16px] hover:bg-[#23a55a] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23a55a]"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Discover / Explore (Compass) */}
        <div className="group relative flex w-full items-center justify-center">
          <span
            aria-hidden="true"
            className={`absolute ${indicatorPos} w-[4px] bg-white transition-all duration-150 ${
              activeView === 'discover'
                ? 'h-9 opacity-100'
                : 'h-0 opacity-0 group-hover:h-5 group-hover:opacity-100'
            }`}
          />
          <button
            onClick={onOpenDiscover}
            title="استكشاف السيرفرات العامة"
            aria-label="استكشاف السيرفرات العامة"
            className={`flex h-12 w-12 shrink-0 items-center justify-center transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#23a55a] ${
              activeView === 'discover'
                ? 'rounded-[16px] bg-[#23a55a] text-white shadow-md shadow-[#23a55a]/25'
                : 'rounded-[24px] bg-[var(--bg-input)] text-[#23a55a] hover:rounded-[16px] hover:bg-[#23a55a] hover:text-white'
            }`}
          >
            <Compass className="h-5 w-5" />
          </button>
          <span
            className={`pointer-events-none absolute ${tooltipPos} z-40 hidden whitespace-nowrap rounded-lg border border-white/[0.08] bg-[#111214] px-2.5 py-1.5 text-xs font-bold text-white shadow-xl group-hover:block`}
          >
            استكشاف
          </span>
        </div>

        {/* Join by Invite */}
        <div className="group relative flex w-full items-center justify-center">
          <button
            onClick={onOpenJoinInvite}
            title="الانضمام برمز دعوة"
            aria-label="الانضمام برمز دعوة"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[24px] bg-[var(--bg-input)] text-[var(--text-body)] transition-all duration-150 hover:rounded-[16px] hover:bg-[#5865f2] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2]"
          >
            <KeyRound className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </nav>
  );
};
