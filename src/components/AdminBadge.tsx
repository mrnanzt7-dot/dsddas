import React from 'react';
import { Crown } from 'lucide-react';

interface AdminCrownBadgeProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Crisp golden Admin badge with a crown icon displayed next to the site owner's name.
 */
export const AdminCrownBadge: React.FC<AdminCrownBadgeProps> = ({
  label = 'أدمن',
  compact = false,
  className = '',
}) => (
  <span
    title="حساب الأدمن (صاحب الموقع)"
    className={`inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/60 bg-gradient-to-l from-amber-500/30 via-yellow-400/20 to-amber-500/25 font-bold text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.28)] select-none ${
      compact ? 'px-1.5 py-[1px] text-[9.5px] leading-tight' : 'px-2 py-0.5 text-[10.5px] leading-tight'
    } ${className}`}
  >
    <Crown
      className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} shrink-0 fill-amber-400 text-amber-300`}
    />
    <span>{label}</span>
  </span>
);

/**
 * Royal golden crown resting gently atop the admin's avatar.
 */
export const AdminAvatarCrown: React.FC<{ size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' }> = ({
  size = 'md',
}) => {
  const posClass: Record<typeof size, string> = {
    xs: '-top-2 left-1/2 h-3 w-3.5 -translate-x-1/2',
    sm: '-top-2.5 left-1/2 h-3.5 w-4.5 -translate-x-1/2',
    md: '-top-3 left-1/2 h-4 w-5 -translate-x-1/2',
    lg: '-top-3.5 left-1/2 h-4.5 w-6 -translate-x-1/2',
    xl: '-top-4 left-1/2 h-6 w-7 -translate-x-1/2',
  };

  return (
    <svg
      viewBox="0 0 32 24"
      aria-hidden="true"
      className={`pointer-events-none absolute z-30 drop-shadow-[0_1px_4px_rgba(251,191,36,0.75)] ${posClass[size]}`}
    >
      <defs>
        <linearGradient id="majlisAdminCrownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path
        d="M3 19L1.5 6.5L9.5 12L16 3L22.5 12L30.5 6.5L29 19C28.8 20.5 27.6 21.5 26 21.5H6C4.4 21.5 3.2 20.5 3 19Z"
        fill="url(#majlisAdminCrownGrad)"
        stroke="#78350f"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="3" r="1.8" fill="#fef08a" stroke="#92400e" strokeWidth="0.8" />
      <circle cx="1.8" cy="6.2" r="1.4" fill="#fef08a" stroke="#92400e" strokeWidth="0.7" />
      <circle cx="30.2" cy="6.2" r="1.4" fill="#fef08a" stroke="#92400e" strokeWidth="0.7" />
      <rect x="6" y="16.8" width="20" height="2.4" rx="1" fill="#fef9c3" opacity="0.65" />
    </svg>
  );
};
