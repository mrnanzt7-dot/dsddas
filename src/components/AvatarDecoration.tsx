import React from 'react';

interface AvatarDecorationOverlayProps {
  decorationId?: string;
  variant?: string;
  className?: string;
}

/**
 * Crisp original SVG avatar decorations inspired by Discord Shop aesthetics.
 * Scales proportionally over any circular avatar container.
 */
export const AvatarDecorationOverlay: React.FC<AvatarDecorationOverlayProps> = ({
  decorationId,
  variant,
  className = '',
}) => {
  if (!decorationId) return null;

  const baseCls = `pointer-events-none absolute -inset-[26%] z-10 h-[152%] w-[152%] select-none overflow-visible ${className}`;

  if (decorationId === 'deco_doom_flame' || decorationId === 'bundle_doom') {
    const isSilver = variant === 'silver';
    const c1 = isSilver ? '#cbd5e1' : '#22c55e';
    const c2 = isSilver ? '#e2e8f0' : '#4ade80';
    const c3 = isSilver ? '#f8fafc' : '#86efac';
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id={`doomGlow_${isSilver ? 's' : 'g'}`} cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor={c1} stopOpacity="0" />
            <stop offset="72%" stopColor={c1} stopOpacity="0.95" />
            <stop offset="86%" stopColor={c2} stopOpacity="0.4" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill={`url(#doomGlow_${isSilver ? 's' : 'g'})`} />
        <path
          d="M28 45c2-12 10-20 20-23-4 6-3 12 2 14-6-10 4-19 15-21-2 6 1 11 6 13 2-8 10-11 16-9-4 5-2 11 3 13 6 2 11 10 10 19-4-6-9-7-11-3 7 8 9 20 5 31-2-7-6-10-10-8 1 9-4 17-12 21 0-5-3-9-7-9-3 6-10 9-18 8 3-4 3-9-1-12-8-2-15-8-18-16 4 0 8-3 8-7-8-2-12-9-10-19 4 4 9 5 12 2z"
          fill="none"
          stroke={c2}
          strokeWidth="3.5"
          strokeLinejoin="round"
          opacity="0.92"
        />
        <circle cx="60" cy="60" r="38" fill="none" stroke={c3} strokeWidth="2.5" strokeDasharray="8 6" />
        <g transform="translate(27 78)">
          <circle r="7.5" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <circle r="3.5" fill="#475569" />
          <path d="M-3 0h6M0-3v6" stroke="#e2e8f0" strokeWidth="1.2" />
        </g>
        <g transform="translate(91 74)">
          <circle r="7.5" fill="#cbd5e1" stroke="#334155" strokeWidth="2" />
          <circle r="3.5" fill="#475569" />
          <path d="M-3 0h6M0-3v6" stroke="#e2e8f0" strokeWidth="1.2" />
        </g>
        <path
          d="M34 83c10 13 42 13 51-4"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="3"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (decorationId === 'deco_shield' || decorationId === 'bundle_shield') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Metallic steel side wings */}
        <path d="M22 68C14 52 16 32 30 22l4 10c-8 10-8 24 0 38z" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
        <path d="M98 68c8-16 6-36-8-46l-4 10c8 10 8 24 0 38z" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
        {/* Red/blue wing stripes */}
        <path d="M22 36l12-10M21 44l10-8" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M98 36L86 26M99 44l-10-8" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
        {/* Steel bottom arc */}
        <path d="M26 78c16 20 52 20 68 0" fill="none" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
        <path d="M26 78c16 20 52 20 68 0" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
        {/* Center metallic star */}
        <path d="M60 88l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z" fill="#f8fafc" stroke="#334155" strokeWidth="1" />
        <circle cx="60" cy="60" r="39" fill="none" stroke="#60a5fa" strokeWidth="1.8" opacity="0.65" />
      </svg>
    );
  }

  if (decorationId === 'deco_thunder' || decorationId === 'bundle_thunder') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id="thunderGlow" cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor="#38bdf8" stopOpacity="0" />
            <stop offset="72%" stopColor="#38bdf8" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="url(#thunderGlow)" />
        <circle cx="60" cy="60" r="39" fill="none" stroke="#7dd3fc" strokeWidth="2.5" strokeDasharray="10 5" />
        {/* Lightning bolts */}
        <path d="M60 12l-6 10h6l-4 10" fill="none" stroke="#e0f2fe" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M104 52l-10 4 4 6-10 4" fill="none" stroke="#e0f2fe" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M40 100l6-8h-6l4-10" fill="none" stroke="#e0f2fe" strokeWidth="2.2" strokeLinejoin="round" />
        {/* Stylized thunder hammer on left */}
        <g transform="translate(26 60) rotate(-14)">
          <rect x="-12" y="-32" width="24" height="15" rx="3" fill="#94a3b8" stroke="#e0f2fe" strokeWidth="1.8" />
          <rect x="-3" y="-17" width="6" height="44" rx="2" fill="#78350f" stroke="#451a03" strokeWidth="1.2" />
        </g>
      </svg>
    );
  }

  if (decorationId === 'deco_royal_panther') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id="pantherGlow" cx="50%" cy="50%" r="50%">
            <stop offset="58%" stopColor="#9333ea" stopOpacity="0" />
            <stop offset="75%" stopColor="#a855f7" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="url(#pantherGlow)" />
        {/* Metallic royal claws/spikes ring */}
        <circle cx="60" cy="60" r="40" fill="none" stroke="#cbd5e1" strokeWidth="3.5" />
        <path d="M24 40l8-16 14 8M96 40l-8-16-14 8" fill="none" stroke="#f1f5f9" strokeWidth="3.5" strokeLinejoin="round" />
        {/* Purple & gold tribal gems */}
        <circle cx="60" cy="19" r="3.8" fill="#fbbf24" stroke="#78350f" strokeWidth="1.2" />
        <circle cx="24" cy="40" r="3" fill="#c084fc" />
        <circle cx="96" cy="40" r="3" fill="#c084fc" />
        <path d="M36 96l24 8 24-8" fill="none" stroke="#a855f7" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (decorationId === 'deco_golden_rings') {
    const ringCount = 10;
    const rings = Array.from({ length: ringCount }, (_, i) => {
      const ang = (i * 360) / ringCount;
      const rad = (ang * Math.PI) / 180;
      const cx = 60 + Math.cos(rad) * 43;
      const cy = 60 + Math.sin(rad) * 43;
      return { cx, cy, ang };
    });
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <circle cx="60" cy="60" r="43" fill="none" stroke="#fbbf24" strokeWidth="2.5" opacity="0.55" />
        {rings.map((r, idx) => (
          <ellipse
            key={idx}
            cx={r.cx}
            cy={r.cy}
            rx="6"
            ry="3.5"
            transform={`rotate(${r.ang + 90} ${r.cx} ${r.cy})`}
            fill="none"
            stroke="#fde047"
            strokeWidth="2.4"
          />
        ))}
      </svg>
    );
  }

  if (decorationId === 'deco_night_mist' || decorationId === 'bundle_nightcrawler') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id="mistRing" cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor="#7c3aed" stopOpacity="0" />
            <stop offset="72%" stopColor="#7c3aed" stopOpacity="0.88" />
            <stop offset="86%" stopColor="#3b82f6" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="url(#mistRing)" />
        <circle cx="60" cy="60" r="40" fill="none" stroke="#c084fc" strokeWidth="3.5" strokeDasharray="16 8" opacity="0.8" />
        <circle cx="60" cy="60" r="44" fill="none" stroke="#60a5fa" strokeWidth="2" strokeDasharray="6 14" opacity="0.7" />
        {/* Smoke puffs */}
        <circle cx="28" cy="40" r="9" fill="#581c87" opacity="0.55" />
        <circle cx="94" cy="46" r="10" fill="#6b21a8" opacity="0.5" />
        <circle cx="48" cy="96" r="8" fill="#4c1d95" opacity="0.6" />
        <circle cx="80" cy="90" r="7" fill="#3b82f6" opacity="0.4" />
        <circle cx="60" cy="20" r="8" fill="#7e22ce" opacity="0.5" />
      </svg>
    );
  }

  if (decorationId === 'deco_gambit_cards') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id="gambitAura" cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor="#ec4899" stopOpacity="0" />
            <stop offset="72%" stopColor="#ec4899" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#db2777" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="47" fill="url(#gambitAura)" />
        {/* Top-right glowing card */}
        <g transform="translate(82 32) rotate(22)">
          <rect x="-11" y="-14" width="22" height="28" rx="3" fill="#f9a8d4" stroke="#fff" strokeWidth="1.6" />
          <path d="M0-5l4 5-4 5-4-5z" fill="#be185d" />
        </g>
        {/* Bottom-right card */}
        <g transform="translate(88 78) rotate(-18)">
          <rect x="-10" y="-13" width="20" height="26" rx="3" fill="#f472b6" stroke="#fdf2f8" strokeWidth="1.5" />
          <circle cx="0" cy="0" r="3.5" fill="#fff" />
        </g>
        {/* Bottom-left card */}
        <g transform="translate(30 82) rotate(16)">
          <rect x="-10" y="-13" width="20" height="26" rx="3" fill="#ec4899" stroke="#fce7f3" strokeWidth="1.5" />
          <path d="M0-5c3 0 5 4 0 8-5-4-3-8 0-8z" fill="#fff" />
        </g>
        {/* Sparkles */}
        <circle cx="34" cy="28" r="2.2" fill="#f9a8d4" />
        <circle cx="60" cy="18" r="2" fill="#fff" />
        <circle cx="96" cy="56" r="2.2" fill="#f472b6" />
      </svg>
    );
  }

  if (decorationId === 'deco_cyber_visor') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <linearGradient id="visorGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#fef08a" />
          </linearGradient>
          <linearGradient id="visorLens" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7f1d1d" />
            <stop offset="50%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
        </defs>
        <g transform="translate(60 22)">
          <rect x="-25" y="-6" width="50" height="12" rx="6" fill="url(#visorGold)" stroke="#78350f" strokeWidth="1.5" />
          <rect x="-19" y="-2.5" width="38" height="5" rx="2.5" fill="url(#visorLens)" />
          <rect x="-10" y="-1" width="20" height="2" rx="1" fill="#fecaca" opacity="0.9" />
          <circle cx="-22" cy="0" r="2" fill="#fde047" />
          <circle cx="22" cy="0" r="2" fill="#fde047" />
        </g>
        <circle cx="60" cy="60" r="39" fill="none" stroke="#eab308" strokeWidth="2" opacity="0.35" />
      </svg>
    );
  }

  if (decorationId === 'deco_ribbon_kitten') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Left Cat Ear */}
        <path d="M22 48L18 14l26 17z" fill="#27272a" stroke="#f9a8d4" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M25 41L23 22l16 11z" fill="#fbcfe8" />
        {/* Right Cat Ear */}
        <path d="M98 48l4-34-26 17z" fill="#27272a" stroke="#f9a8d4" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M95 41l2-19-16 11z" fill="#fbcfe8" />
        {/* Pink Bows */}
        <g transform="translate(24 44) rotate(-25)">
          <path d="M0 0c-8-7-12 0-9 5 3 4 9 0 9 0s6 4 9 0c3-5-1-12-9-5z" fill="#f9a8d4" stroke="#be185d" strokeWidth="1" />
          <circle r="2.8" fill="#ec4899" />
        </g>
        <g transform="translate(96 44) rotate(25)">
          <path d="M0 0c-8-7-12 0-9 5 3 4 9 0 9 0s6 4 9 0c3-5-1-12-9-5z" fill="#f9a8d4" stroke="#be185d" strokeWidth="1" />
          <circle r="2.8" fill="#ec4899" />
        </g>
        {/* Collar & Bell */}
        <path d="M36 92c12 10 36 10 48 0" fill="none" stroke="#f472b6" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="60" cy="99" r="5.5" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
        <line x1="60" y1="99" x2="60" y2="103" stroke="#92400e" strokeWidth="1.5" />
        {/* Cute Paws */}
        <g transform="translate(36 86)">
          <ellipse cx="0" cy="0" rx="10" ry="7.5" fill="#f5e6e8" stroke="#27272a" strokeWidth="2" />
          <circle cx="-4" cy="-1" r="1.5" fill="#f9a8d4" />
          <circle cx="0" cy="-2" r="1.5" fill="#f9a8d4" />
          <circle cx="4" cy="-1" r="1.5" fill="#f9a8d4" />
        </g>
        <g transform="translate(84 86)">
          <ellipse cx="0" cy="0" rx="10" ry="7.5" fill="#f5e6e8" stroke="#27272a" strokeWidth="2" />
          <circle cx="-4" cy="-1" r="1.5" fill="#f9a8d4" />
          <circle cx="0" cy="-2" r="1.5" fill="#f9a8d4" />
          <circle cx="4" cy="-1" r="1.5" fill="#f9a8d4" />
        </g>
      </svg>
    );
  }

  if (decorationId === 'deco_fox') {
    const isPeach = variant === 'peach';
    const main = isPeach ? '#fdba74' : '#ea580c';
    const dark = isPeach ? '#c2410c' : '#9a3412';
    const inner = '#fff7ed';
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Left Fox Ear */}
        <path d="M22 50L22 10l25 22z" fill={main} stroke="#1f1f23" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M26 43L26 20l15 14z" fill={inner} />
        <path d="M22 10l6 10-6 3z" fill={dark} />
        {/* Right Fox Ear */}
        <path d="M98 50l0-40-25 22z" fill={main} stroke="#1f1f23" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M94 43l0-23-15 14z" fill={inner} />
        <path d="M98 10l-6 10 6 3z" fill={dark} />
        {/* Bushy Fox Tail */}
        <path
          d="M36 92c12 18 40 16 48-4-12 6-26 6-40-4z"
          fill={main}
          stroke="#1f1f23"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M70 98c7-1 12-5 15-11-6 2-11 2-15 1 2 4 2 7 0 10z" fill={inner} />
      </svg>
    );
  }

  if (decorationId === 'deco_raccoon' || decorationId === 'bundle_raccoon') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Fluffy round ring */}
        <circle cx="60" cy="60" r="41" fill="none" stroke="#a1a1aa" strokeWidth="5" strokeDasharray="10 6" />
        {/* Left Raccoon Ear */}
        <path d="M24 44c-6-18 4-28 19-16" fill="#71717a" stroke="#18181b" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M28 40c-2-10 3-14 10-8" fill="#d4d4d8" />
        {/* Piercings */}
        <circle cx="22" cy="27" r="2.6" fill="none" stroke="#f4f4f5" strokeWidth="1.6" />
        <circle cx="27" cy="21" r="2.3" fill="none" stroke="#f4f4f5" strokeWidth="1.6" />
        {/* Right Raccoon Ear */}
        <path d="M96 44c6-18-4-28-19-16" fill="#71717a" stroke="#18181b" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M92 40c2-10-3-14-10-8" fill="#d4d4d8" />
        {/* Striped tail */}
        <path
          d="M36 94c14 14 38 14 48-2"
          fill="none"
          stroke="#27272a"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M36 94c14 14 38 14 48-2"
          fill="none"
          stroke="#a1a1aa"
          strokeWidth="10"
          strokeDasharray="6 8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (decorationId === 'deco_snow_leopard' || decorationId === 'bundle_snow_leopard') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Left Leopard Ear */}
        <path d="M25 44c-8-14 0-26 16-18" fill="#e2e8f0" stroke="#334155" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="30" cy="30" r="2.2" fill="#334155" />
        {/* Right Leopard Ear */}
        <path d="M95 44c8-14 0-26-16-18" fill="#e2e8f0" stroke="#334155" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="90" cy="30" r="2.2" fill="#334155" />
        {/* Spotted white tail */}
        <path
          d="M38 95c16 14 40 12 50-6"
          fill="none"
          stroke="#f1f5f9"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="48" cy="100" r="2.2" fill="#334155" />
        <circle cx="62" cy="102" r="2.5" fill="#475569" />
        <circle cx="76" cy="98" r="2.2" fill="#334155" />
        <circle cx="85" cy="91" r="2.4" fill="#1e293b" />
        <circle cx="60" cy="20" r="2.2" fill="#f8fafc" />
        <circle cx="96" cy="60" r="1.8" fill="#f8fafc" />
      </svg>
    );
  }

  if (decorationId === 'deco_sakura' || decorationId === 'bundle_sakura') {
    const isIvory = variant === 'ivory';
    const petal = isIvory ? '#f8fafc' : '#f9a8d4';
    const accent = isIvory ? '#fbcfe8' : '#ec4899';
    const core = isIvory ? '#f472b6' : '#fef08a';
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <circle cx="60" cy="60" r="41" fill="none" stroke="#831843" strokeWidth="3.5" opacity="0.55" />
        {/* Branch arcs */}
        <path d="M18 68c2-24 18-42 40-47" fill="none" stroke="#5b3428" strokeWidth="4" strokeLinecap="round" />
        <path d="M100 54c-4 24-19 41-42 46" fill="none" stroke="#5b3428" strokeWidth="3.2" strokeLinecap="round" />
        {/* Sakura blossoms */}
        {[
          { x: 26, y: 36, s: 1 },
          { x: 42, y: 21, s: 0.85 },
          { x: 88, y: 26, s: 0.72 },
          { x: 95, y: 74, s: 0.95 },
          { x: 76, y: 94, s: 0.82 },
          { x: 22, y: 76, s: 0.72 },
        ].map((f, i) => (
          <g key={i} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
            <circle cx="0" cy="-6" r="4.5" fill={petal} stroke={accent} strokeWidth="0.9" />
            <circle cx="5.7" cy="-1.8" r="4.5" fill={petal} stroke={accent} strokeWidth="0.9" />
            <circle cx="3.5" cy="4.8" r="4.5" fill={petal} stroke={accent} strokeWidth="0.9" />
            <circle cx="-3.5" cy="4.8" r="4.5" fill={petal} stroke={accent} strokeWidth="0.9" />
            <circle cx="-5.7" cy="-1.8" r="4.5" fill={petal} stroke={accent} strokeWidth="0.9" />
            <circle cx="0" cy="0" r="2.6" fill={core} />
          </g>
        ))}
        {/* Floating petals */}
        <ellipse cx="64" cy="14" rx="4" ry="2.2" transform="rotate(-24 64 14)" fill={petal} opacity="0.9" />
        <ellipse cx="105" cy="48" rx="3.8" ry="2" transform="rotate(35 105 48)" fill={petal} opacity="0.85" />
        <ellipse cx="44" cy="102" rx="4.2" ry="2.1" transform="rotate(18 44 102)" fill={petal} opacity="0.8" />
      </svg>
    );
  }

  if (decorationId === 'deco_dragon' || decorationId === 'bundle_dragon') {
    const isGold = variant === 'gold';
    const flame1 = isGold ? '#f59e0b' : '#ef4444';
    const flame2 = isGold ? '#fde047' : '#fb923c';
    const horn = isGold ? '#fef3c7' : '#f1f5f9';
    const hornDark = isGold ? '#b45309' : '#7f1d1d';
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id={`dragonGlow_${isGold ? 'g' : 'r'}`} cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor={flame1} stopOpacity="0" />
            <stop offset="74%" stopColor={flame1} stopOpacity="0.92" />
            <stop offset="100%" stopColor={flame2} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill={`url(#dragonGlow_${isGold ? 'g' : 'r'})`} />
        <circle cx="60" cy="60" r="39" fill="none" stroke={flame2} strokeWidth="2.8" strokeDasharray="12 5" />
        {/* Dragon Horns */}
        <path d="M27 42C14 34 10 20 16 10c4 8 10 14 22 18l-4 14z" fill={horn} stroke={hornDark} strokeWidth="2" strokeLinejoin="round" />
        <path d="M93 42c13-8 17-22 11-32-4 8-10 14-22 18l4 14z" fill={horn} stroke={hornDark} strokeWidth="2" strokeLinejoin="round" />
        {/* Flame tongues at bottom */}
        <path d="M30 88c6 12 18 18 30 18s24-6 30-18c-8 6-14 7-18 2-4 7-10 9-12 4-2 5-8 3-12-4-4 5-10 4-18-2z" fill={flame1} stroke={flame2} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="60" cy="19" r="3.2" fill={flame2} />
      </svg>
    );
  }

  if (decorationId === 'deco_galaxy' || decorationId === 'bundle_galaxy') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        <defs>
          <radialGradient id="galaxyRing" cx="50%" cy="50%" r="50%">
            <stop offset="56%" stopColor="#6366f1" stopOpacity="0" />
            <stop offset="72%" stopColor="#6366f1" stopOpacity="0.88" />
            <stop offset="86%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#312e81" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="url(#galaxyRing)" />
        {/* Orbit ellipses */}
        <ellipse cx="60" cy="60" rx="49" ry="18" transform="rotate(-22 60 60)" fill="none" stroke="#93c5fd" strokeWidth="2" opacity="0.8" />
        <circle cx="60" cy="60" r="40" fill="none" stroke="#818cf8" strokeWidth="1.8" strokeDasharray="6 6" />
        {/* Ringed Saturn planet */}
        <g transform="translate(94 31) rotate(-18)">
          <circle r="7.5" fill="#818cf8" stroke="#e0e7ff" strokeWidth="1.2" />
          <ellipse rx="13" ry="3.5" fill="none" stroke="#fde047" strokeWidth="1.8" />
        </g>
        {/* Small crescent/moon */}
        <circle cx="25" cy="84" r="5.5" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.2" />
        {/* Twinkling stars */}
        <path d="M22 28l1.6 3.6 3.6 1.6-3.6 1.6L22 40.4l-1.6-3.6-3.6-1.6 3.6-1.6z" fill="#f8fafc" />
        <path d="M84 92l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" fill="#fde047" />
        <circle cx="58" cy="14" r="2" fill="#e0f2fe" />
      </svg>
    );
  }

  if (decorationId === 'deco_angel') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Soft wings */}
        <path d="M24 54C10 42 8 28 20 22c4 10 10 16 18 18-8 6-10 10-14 14z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M24 68C10 62 8 50 18 46c4 8 8 12 14 14-6 4-8 6-8 8z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M96 54c14-12 16-26 4-32-4 10-10 16-18 18 8 6 10 10 14 14z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M96 68c14-6 16-18 6-22-4 8-8 12-14 14 6 4 8 6 8 8z" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1.4" strokeLinejoin="round" />
        {/* Golden Halo */}
        <ellipse cx="60" cy="15" rx="22" ry="6" fill="none" stroke="#fde047" strokeWidth="3.2" />
        <ellipse cx="60" cy="15" rx="22" ry="6" fill="none" stroke="#fef9c3" strokeWidth="1.2" opacity="0.9" />
        {/* Soft sparkles */}
        <circle cx="34" cy="96" r="2" fill="#fef08a" />
        <circle cx="86" cy="96" r="2" fill="#fef08a" />
      </svg>
    );
  }

  if (decorationId === 'deco_headphones') {
    const isViolet = variant === 'violet';
    const glow = isViolet ? '#a855f7' : '#38bdf8';
    const glowLight = isViolet ? '#e9d5ff' : '#bae6fd';
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Headband */}
        <path d="M22 58a38 38 0 0 1 76 0" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
        <path d="M24 57a36 36 0 0 1 72 0" fill="none" stroke={glow} strokeWidth="3" strokeLinecap="round" />
        {/* Left earcup */}
        <g transform="translate(19 62)">
          <rect x="-9" y="-15" width="16" height="30" rx="7" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="-4" y="-9" width="6" height="18" rx="3" fill={glow} />
          <circle cx="-1" cy="0" r="2" fill={glowLight} />
        </g>
        {/* Right earcup */}
        <g transform="translate(101 62)">
          <rect x="-7" y="-15" width="16" height="30" rx="7" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <rect x="-2" y="-9" width="6" height="18" rx="3" fill={glow} />
          <circle cx="1" cy="0" r="2" fill={glowLight} />
        </g>
        {/* Boom Mic */}
        <path d="M21 75c4 16 14 21 26 21" fill="none" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="44" y="93" width="9" height="6" rx="3" fill="#0f172a" stroke={glow} strokeWidth="1.5" />
      </svg>
    );
  }

  if (decorationId === 'deco_panda') {
    return (
      <svg viewBox="0 0 120 120" className={baseCls} aria-hidden="true">
        {/* Round dark panda ears */}
        <circle cx="30" cy="28" r="11" fill="#18181b" stroke="#f8fafc" strokeWidth="2.5" />
        <circle cx="30" cy="29" r="5" fill="#3f3f46" />
        <circle cx="90" cy="28" r="11" fill="#18181b" stroke="#f8fafc" strokeWidth="2.5" />
        <circle cx="90" cy="29" r="5" fill="#3f3f46" />
        {/* Soft white ring */}
        <circle cx="60" cy="60" r="40" fill="none" stroke="#f1f5f9" strokeWidth="3.2" />
        {/* Bamboo branch bottom-left */}
        <path d="M28 91c12 10 34 12 46 6" fill="none" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" />
        <path d="M40 96l-8-8M40 96l-2-10" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
        <path d="M62 98l6-9M62 98l12-4" fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }

  return null;
};

/**
 * Renders a mini 3-piece/2-piece Discord-style bundle showcase card inside the Shop.
 */
export const BundleShowcasePreview: React.FC<{ bundleId: string }> = ({ bundleId }) => {
  if (bundleId === 'bundle_doom') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        {/* Background green sparkles */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(34,197,94,0.3),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(16,185,129,0.22),transparent_50%)]" />
        {/* Profile Effect card angled on right */}
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border border-[#22c55e]/50 bg-gradient-to-b from-[#133822] to-[#0a140e] shadow-xl">
          <div className="mt-4 mx-auto h-10 w-10 rounded-full border-2 border-[#4ade80]/70 bg-[#22c55e]/20" />
          <div className="mx-3 mt-3 h-1.5 rounded bg-[#4ade80]/40" />
          <div className="mx-3 mt-1.5 h-1.5 w-8 rounded bg-white/15" />
        </div>
        {/* Nameplate strip bottom-left */}
        <div className="absolute right-3 bottom-3 h-8 w-32 rotate-[3deg] rounded-lg border border-[#4ade80]/40 bg-gradient-to-l from-[#14532d] via-[#15803d]/80 to-[#09180f] shadow-lg" />
        {/* Center Avatar with decoration */}
        <div className="absolute top-1/2 right-8 h-16 w-16 -translate-y-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_doom_flame" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_shield') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(59,130,246,0.22),transparent_60%)]" />
        <div className="absolute right-4 bottom-4 left-4 flex h-10 items-center justify-between gap-2 rounded-lg border border-white/15 bg-gradient-to-l from-[#7f1d1d]/80 via-[#1e293b] to-[#1e3a8a]/80 px-2.5 shadow-xl">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-[#4b5563]" />
            <div className="h-2 w-14 rounded-full bg-white/40" />
          </div>
          <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#ef4444] bg-[#1d4ed8] text-[9px] font-bold text-white">
            *
          </div>
        </div>
        <div className="absolute top-3 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_shield" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_thunder') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(56,189,248,0.3),transparent_60%)]" />
        <div className="absolute right-4 bottom-4 left-4 flex h-10 items-center justify-between gap-2 rounded-lg border border-[#7dd3fc]/35 bg-gradient-to-l from-[#0284c7]/80 via-[#1e3a8a] to-[#0f172a] px-2.5 shadow-xl">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded-full bg-[#4b5563]" />
            <div className="h-2 w-14 rounded-full bg-white/40" />
          </div>
          <div className="h-5 w-3 rounded-sm bg-[#e0f2fe]" />
        </div>
        <div className="absolute top-3 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_thunder" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_nightcrawler') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(168,85,247,0.32),transparent_60%)]" />
        {/* Nameplate banner at bottom */}
        <div className="absolute right-5 bottom-4 left-5 flex h-10 items-center gap-2 rounded-lg border border-[#c084fc]/35 bg-gradient-to-l from-[#2e1065] via-[#6b21a8]/80 to-[#1e1b4b] px-2.5 shadow-xl">
          <div className="h-6 w-6 rounded-full bg-[#4b5563]" />
          <div className="h-2 w-16 rounded-full bg-white/40" />
        </div>
        {/* Avatar with mist ring */}
        <div className="absolute top-4 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_night_mist" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_raccoon') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        {/* Mini profile card tilted */}
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border border-white/15 bg-[#232428] p-2 shadow-xl">
          <div className="h-6 w-6 rounded-full bg-[#52525b]" />
          <div className="mt-2 h-1.5 w-12 rounded bg-white/25" />
          <div className="mt-1 h-1.5 w-8 rounded bg-white/10" />
        </div>
        {/* Striped Nameplate */}
        <div className="absolute right-2 bottom-3 flex h-8 w-36 rotate-[-4deg] items-center justify-end rounded-lg border border-white/20 bg-[repeating-linear-gradient(115deg,#27272a_0px,#27272a_10px,#52525b_10px,#52525b_20px)] px-2 shadow-lg">
          <span className="inline-block h-4 w-4 rounded-full border-2 border-[#e4e4e7] bg-[#18181b]" />
        </div>
        {/* Center Avatar */}
        <div className="absolute top-4 right-9 h-16 w-16 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_raccoon" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_snow_leopard') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        {/* Spotted Profile frame */}
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border-4 border-[#e2e8f0] bg-[#26262b] p-2 shadow-xl">
          <div className="h-6 w-6 rounded-full bg-[#64748b]" />
          <div className="mt-2 h-1.5 w-11 rounded bg-white/30" />
        </div>
        {/* Spotted Nameplate */}
        <div className="absolute right-2 bottom-3 h-8 w-36 rotate-[-4deg] rounded-lg border border-white/25 bg-[radial-gradient(circle_at_18%_45%,#18181b_4px,transparent_5px),radial-gradient(circle_at_45%_65%,#27272a_5px,transparent_6px),radial-gradient(circle_at_72%_35%,#18181b_4px,transparent_5px),linear-gradient(90deg,#cbd5e1,#94a3b8)] shadow-lg" />
        {/* Center Avatar */}
        <div className="absolute top-4 right-9 h-16 w-16 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#949ba4]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_snow_leopard" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_sakura') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(244,114,182,0.34),transparent_55%),radial-gradient(circle_at_80%_75%,rgba(236,72,153,0.22),transparent_55%)]" />
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border border-[#f9a8d4]/45 bg-gradient-to-b from-[#4c1434] to-[#1a0d16] p-2 shadow-xl">
          <div className="mx-auto mt-3 h-9 w-9 rounded-full border-2 border-[#f472b6]/80 bg-[#ec4899]/20" />
          <div className="mx-1 mt-3 h-1.5 rounded bg-[#f9a8d4]/45" />
          <div className="mx-1 mt-1.5 h-1.5 w-8 rounded bg-white/15" />
        </div>
        <div className="absolute right-3 bottom-3 h-8 w-36 rotate-[-3deg] rounded-lg border border-[#f9a8d4]/45 bg-gradient-to-l from-[#831843] via-[#be185d]/75 to-[#26101e] shadow-lg" />
        <div className="absolute top-1/2 right-8 h-16 w-16 -translate-y-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#fbcfe8]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_sakura" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_dragon') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(239,68,68,0.36),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(249,115,22,0.24),transparent_55%)]" />
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border border-[#ef4444]/50 bg-gradient-to-b from-[#450a0a] to-[#140a0b] p-2 shadow-xl">
          <div className="mx-auto mt-3 h-9 w-9 rounded-full border-2 border-[#fb923c]/80 bg-[#ef4444]/20" />
          <div className="mx-1 mt-3 h-1.5 rounded bg-[#f87171]/45" />
          <div className="mx-1 mt-1.5 h-1.5 w-8 rounded bg-white/15" />
        </div>
        <div className="absolute right-3 bottom-3 h-8 w-36 rotate-[3deg] rounded-lg border border-[#fb923c]/45 bg-gradient-to-l from-[#991b1b] via-[#b91c1c]/80 to-[#1c0a0b] shadow-lg" />
        <div className="absolute top-1/2 right-8 h-16 w-16 -translate-y-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#fecaca]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_dragon" />
        </div>
      </div>
    );
  }

  if (bundleId === 'bundle_galaxy') {
    return (
      <div className="relative h-full w-full overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(99,102,241,0.38),transparent_55%),radial-gradient(circle_at_80%_70%,rgba(56,189,248,0.25),transparent_55%)]" />
        <div className="absolute top-3 left-3 h-28 w-20 -rotate-6 rounded-xl border border-[#818cf8]/50 bg-gradient-to-b from-[#1e1b4b] to-[#0a0c1a] p-2 shadow-xl">
          <div className="mx-auto mt-3 h-9 w-9 rounded-full border-2 border-[#38bdf8]/80 bg-[#6366f1]/25" />
          <div className="mx-1 mt-3 h-1.5 rounded bg-[#93c5fd]/45" />
          <div className="mx-1 mt-1.5 h-1.5 w-8 rounded bg-white/15" />
        </div>
        <div className="absolute right-3 bottom-3 h-8 w-36 rotate-[-2deg] rounded-lg border border-[#93c5fd]/40 bg-gradient-to-l from-[#1e1b4b] via-[#312e81]/85 to-[#090d21] shadow-lg" />
        <div className="absolute top-1/2 right-8 h-16 w-16 -translate-y-1/2 rounded-full bg-[#3f4147] shadow-2xl">
          <div className="flex h-full w-full items-center justify-center rounded-full text-sm font-bold text-[#e0e7ff]">
            م
          </div>
          <AvatarDecorationOverlay decorationId="deco_galaxy" />
        </div>
      </div>
    );
  }

  return null;
};
