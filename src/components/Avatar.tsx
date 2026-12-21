import React, { useState } from 'react';
import { STATUS_LABELS, UserStatus } from '../types/chat';
import { AdminAvatarCrown } from './AdminBadge';
import { AvatarDecorationOverlay } from './AvatarDecoration';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  status?: UserStatus;
  ringColor?: string;
  square?: boolean;
  className?: string;
  decorationId?: string;
  decorationVariant?: string;
  isAdmin?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-xl',
};

const DOT_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-2 w-2 border-[1.5px]',
  sm: 'h-2.5 w-2.5 border-2',
  md: 'h-3 w-3 border-2',
  lg: 'h-3.5 w-3.5 border-2',
  xl: 'h-4 w-4 border-2',
};

const STATUS_BG: Record<UserStatus, string> = {
  online: 'bg-[#23a55a]',
  idle: 'bg-[#23a55a]',
  dnd: 'bg-[#23a55a]',
  offline: 'bg-[#6c7589]',
};

const FALLBACK_PALETTE = [
  'bg-[#394270] text-[#d6dcff]',
  'bg-[#2e4c56] text-[#cceef7]',
  'bg-[#4f3b58] text-[#ecd8f5]',
  'bg-[#364d3e] text-[#cfead8]',
  'bg-[#564334] text-[#f5dfcb]',
  'bg-[#423f5e] text-[#dbd8f5]',
];

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return '؟';
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function getToneClass(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % FALLBACK_PALETTE.length;
  }
  return FALLBACK_PALETTE[Math.abs(hash) % FALLBACK_PALETTE.length];
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  status,
  ringColor = 'border-[#11141c]',
  square = false,
  className = '',
  decorationId,
  decorationVariant,
  isAdmin = false,
}) => {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src && src.trim().length > 0 && !failed);
  const shapeClass = square ? 'rounded-2xl' : 'rounded-full';
  const adminRingClass = isAdmin && !square ? 'ring-2 ring-amber-400/80 ring-offset-1 ring-offset-[#121214]' : '';

  return (
    <div className={`relative inline-flex shrink-0 ${SIZE_CLASSES[size]} ${className}`}>
      {isAdmin && !square && <AdminAvatarCrown size={size} />}
      {showImage ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${shapeClass} ${adminRingClass}`}
        />
      ) : (
        <div
          className={`flex h-full w-full items-center justify-center font-display font-bold select-none ${shapeClass} ${adminRingClass} ${getToneClass(
            name
          )}`}
          aria-label={name}
        >
          {getInitials(name)}
        </div>
      )}
      {!square && decorationId && (
        <AvatarDecorationOverlay decorationId={decorationId} variant={decorationVariant} />
      )}
      {status && (
        <span
          title={STATUS_LABELS[status]}
          aria-label={STATUS_LABELS[status]}
          className={`absolute -bottom-0.5 -left-0.5 z-20 rounded-full ${ringColor} ${DOT_CLASSES[size]} ${STATUS_BG[status]}`}
        />
      )}
    </div>
  );
};
