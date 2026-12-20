import React from 'react';
import {
  Crown,
  Flame,
  Heart,
  Laugh,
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
    case 'gg':
    case 'emoji_gg':
      return <Rocket className={className} />;
    case 'crown':
    case 'emoji_crown':
    case 'badge_crown':
      return <Crown className={className} />;
    case 'vip':
    case 'emoji_vip':
    case 'badge_star':
      return <Star className={className} />;
    case 'badge_bolt':
      return <Zap className={className} />;
    case 'badge_shield':
      return <Shield className={className} />;
    default:
      return <Sparkles className={className} />;
  }
};

export const MessageContent: React.FC<{ text: string; className?: string }> = ({
  text,
  className = 'chat-msg-text whitespace-pre-wrap break-words leading-[1.6] text-[#e2e8f0]',
}) => {
  const cleaned = text ? text.replace(/\[majlis:gift:(nitro5|nitro10|coins50):[a-zA-Z0-9_-]{4,24}\]/gi, '').trim() : '';
  if (!cleaned) return null;
  const parts = cleaned.split(/(\[majlis:[a-z0-9_]+\])/gi);

  return (
    <p className={className}>
      {parts.map((part, idx) => {
        const match = part.match(/^\[majlis:([a-z0-9_]+)\]$/i);
        if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
        const code = match[1].toLowerCase();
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
            className="mx-0.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 align-middle text-[12px] font-bold"
          >
            <MajlisEmojiGlyph id={code} className="h-3.5 w-3.5" />
            <span>{item.shortLabel || item.name}</span>
          </span>
        );
      })}
    </p>
  );
};
