import React from 'react';
import {
  Crown,
  Flame,
  Frown,
  Gamepad2,
  Gem,
  Heart,
  Laugh,
  Moon,
  Rocket,
  Shield,
  Sparkles,
  Star,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import { CUSTOM_EMOJIS } from '../lib/shopCatalog';

export const MajlisEmojiGlyph: React.FC<{ id: string; className?: string }> = ({
  id,
  className = 'h-3.5 w-3.5',
}) => {
  switch (id) {
    case 'hi':
    case 'emoji_hi':
      return <Sparkles className={className} />;
    case 'like':
    case 'emoji_like':
    case 'clap':
    case 'emoji_clap':
      return <ThumbsUp className={className} />;
    case 'fire':
    case 'emoji_fire':
    case 'badge_flame':
      return <Flame className={className} />;
    case 'heart':
    case 'emoji_heart':
      return <Heart className={className} />;
    case 'lol':
    case 'emoji_lol':
      return <Laugh className={className} />;
    case 'sad':
    case 'emoji_sad':
      return <Frown className={className} />;
    case 'cool':
    case 'emoji_cool':
      return <Gem className={className} />;
    case 'gg':
    case 'emoji_gg':
      return <Rocket className={className} />;
    case 'crown':
    case 'emoji_crown':
    case 'badge_crown':
      return <Crown className={className} />;
    case 'vip':
    case 'emoji_vip':
    case 'star':
    case 'emoji_star':
    case 'badge_star':
      return <Star className={className} />;
    case 'badge_bolt':
      return <Zap className={className} />;
    case 'badge_shield':
      return <Shield className={className} />;
    case 'badge_diamond':
      return <Gem className={className} />;
    case 'badge_gamepad':
      return <Gamepad2 className={className} />;
    case 'badge_moon':
      return <Moon className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};

const RICH_TOKEN_REGEX =
  /(\[majlis:[a-z0-9_]+\]|`[^`\n]+`|\*\*[^*\n]+\*\*|https?:\/\/[^\s<>"']+|@[a-zA-Z0-9_\u0600-\u06FF.]+)/gi;

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const MessageContent: React.FC<{ text: string; className?: string }> = ({
  text,
  className = 'chat-msg-text whitespace-pre-wrap break-words leading-[1.6] text-[#e2e8f0]',
}) => {
  const cleaned = text
    ? text.replace(/\[majlis:gift:(nitro5|nitro10|coins50):[a-zA-Z0-9_-]{4,24}\]/gi, '').trim()
    : '';
  if (!cleaned) return null;
  const parts = cleaned.split(RICH_TOKEN_REGEX);

  return (
    <p className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;

        const emojiMatch = part.match(/^\[majlis:([a-z0-9_]+)\]$/i);
        if (emojiMatch) {
          const code = emojiMatch[1].toLowerCase();
          const item = CUSTOM_EMOJIS.find((e) => e.token === `[majlis:${code}]`);
          if (!item) return <React.Fragment key={idx}>{part}</React.Fragment>;
          return (
            <span
              key={idx}
              title={item.name}
              style={{
                borderColor: `${item.color}55`,
                backgroundColor: `${item.color}22`,
                color: item.color,
              }}
              className="mx-0.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 align-middle text-[12px] font-bold"
            >
              <MajlisEmojiGlyph id={code} className="h-3.5 w-3.5" />
              <span>{item.shortLabel || item.name}</span>
            </span>
          );
        }

        if (part.startsWith('`') && part.endsWith('`') && part.length >= 3) {
          return (
            <code
              key={idx}
              dir="ltr"
              className="mx-0.5 inline-block rounded-md border border-white/[0.08] bg-[#121216] px-1.5 py-0.5 font-mono text-[12.5px] text-[#cbd5e1]"
            >
              {part.slice(1, -1)}
            </code>
          );
        }

        if (part.startsWith('**') && part.endsWith('**') && part.length >= 5) {
          return (
            <strong key={idx} className="font-bold text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }

        if (/^https?:\/\//i.test(part) && isSafeHttpUrl(part)) {
          const trimmed = part.replace(/[.,!?;:)\]]+$/, '');
          const trailing = part.slice(trimmed.length);
          return (
            <React.Fragment key={idx}>
              <a
                href={trimmed}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="inline text-[#7dd3fc] underline decoration-[#7dd3fc]/40 underline-offset-2 transition-colors hover:text-[#bae6fd] hover:decoration-[#bae6fd]"
              >
                {trimmed}
              </a>
              {trailing}
            </React.Fragment>
          );
        }

        if (part.startsWith('@') && part.length >= 2) {
          return (
            <span
              key={idx}
              className="mx-0.5 rounded bg-[#5865f2]/20 px-1 py-0.5 font-semibold text-[#c7d2fe]"
            >
              {part}
            </span>
          );
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </p>
  );
};
