import React from 'react';
import { ChevronDown, HeadphoneOff, Headphones, Mic, MicOff, Settings } from 'lucide-react';
import { AppLanguage, tr } from '../lib/i18n';
import { STATUS_LABELS, UserPublicProfile } from '../types/chat';
import { Avatar } from './Avatar';

interface UserControlBarProps {
  profile: UserPublicProfile;
  muted: boolean;
  deafened: boolean;
  lang?: AppLanguage;
  decorationId?: string;
  decorationVariant?: string;
  nameplateBgClass?: string;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onOpenProfileSettings: () => void;
}

export const UserControlBar: React.FC<UserControlBarProps> = ({
  profile,
  muted,
  deafened,
  lang = 'ar',
  decorationId,
  decorationVariant,
  nameplateBgClass,
  onToggleMute,
  onToggleDeafen,
  onOpenProfileSettings,
}) => {
  return (
    <div className="shrink-0 p-2 pt-1">
      <div
        className={`relative flex h-[56px] items-center justify-between gap-1 overflow-hidden rounded-xl border border-white/[0.06] px-2 shadow-lg ${
          nameplateBgClass || 'bg-[var(--bg-control)]'
        }`}
      >
        <button
          onClick={onOpenProfileSettings}
          className="relative z-10 flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-right transition-colors hover:bg-black/25 focus-visible:outline-2 focus-visible:outline-[#5865f2]"
          title={tr(lang, 'settings')}
        >
          <Avatar
            src={profile.photoURL}
            name={profile.displayName}
            size="sm"
            status={profile.status}
            ringColor="border-[#1f1f23]"
            decorationId={decorationId}
            decorationVariant={decorationVariant}
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold leading-tight text-[var(--text-primary)] drop-shadow">
              {profile.displayName}
            </div>
            <div className="truncate text-[11px] leading-tight text-[var(--text-secondary)]">
              {profile.customStatus || STATUS_LABELS[profile.status]}
            </div>
          </div>
        </button>

        <div className="relative z-10 flex shrink-0 items-center gap-0.5 rounded-lg bg-black/25 p-0.5 backdrop-blur-xs">
          <button
            onClick={onToggleMute}
            title={muted || deafened ? tr(lang, 'unmute') : tr(lang, 'mute')}
            aria-label={muted || deafened ? tr(lang, 'unmute') : tr(lang, 'mute')}
            className={`flex h-8 items-center justify-center gap-0.5 rounded-lg px-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
              muted || deafened
                ? 'bg-[#da373c]/20 text-[#f23f43] hover:bg-[#da373c]/30'
                : 'text-[#b5bac1] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            {muted || deafened ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            <ChevronDown className="h-3 w-3 opacity-70" />
          </button>

          <button
            onClick={onToggleDeafen}
            title={deafened ? tr(lang, 'undeafen') : tr(lang, 'deafen')}
            aria-label={deafened ? tr(lang, 'undeafen') : tr(lang, 'deafen')}
            className={`flex h-8 items-center justify-center gap-0.5 rounded-lg px-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#5865f2] ${
              deafened
                ? 'bg-[#da373c]/20 text-[#f23f43] hover:bg-[#da373c]/30'
                : 'text-[#b5bac1] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            {deafened ? <HeadphoneOff className="h-4 w-4" /> : <Headphones className="h-4 w-4" />}
            <ChevronDown className="h-3 w-3 opacity-70" />
          </button>

          <button
            onClick={onOpenProfileSettings}
            title={tr(lang, 'settings')}
            aria-label={tr(lang, 'settings')}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#b5bac1] transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-2 focus-visible:outline-[#5865f2]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
