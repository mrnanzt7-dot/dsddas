import { Timestamp } from 'firebase/firestore';
import serverIconDesign from '../assets/images/server_icon_design_1797679977367.jpg';
import serverIconGaming from '../assets/images/server_icon_gaming_1797679976007.jpg';
import serverIconMajlis from '../assets/images/server_icon_majlis_1797679977009.jpg';
import welcomeHeroBanner from '../assets/images/welcome_hero_banner_1797679977726.jpg';

export type UserStatus = 'online' | 'idle' | 'dnd' | 'offline';
export type MemberRole = 'owner' | 'admin' | 'member';
export type ChannelType = 'text' | 'voice';
export type ReactionKey = 'thumbsUp' | 'heart' | 'fire' | 'laugh' | 'eyes' | 'check';

export const REACTION_KEYS: ReactionKey[] = ['thumbsUp', 'heart', 'fire', 'laugh', 'eyes', 'check'];

export const REACTION_EMOJIS: Record<ReactionKey, string> = {
  thumbsUp: '👍',
  heart: '❤️',
  fire: '🔥',
  laugh: '😂',
  eyes: '👀',
  check: '✅',
};

export const PRESENCE_ONLINE_THRESHOLD_MS = 3 * 60 * 1000;

export const SELECTABLE_STATUSES: Array<'online' | 'offline'> = ['online', 'offline'];

export const STATUS_LABELS: Record<UserStatus, string> = {
  online: 'متصل',
  idle: 'متصل',
  dnd: 'متصل',
  offline: 'غير متصل',
};

export function getEffectiveStatus(
  status?: UserStatus | null,
  updatedAt?: Timestamp | null,
  nowMs: number = Date.now()
): 'online' | 'offline' {
  if (!status || status === 'offline') return 'offline';
  if (updatedAt && typeof updatedAt.toMillis === 'function') {
    const ageMs = nowMs - updatedAt.toMillis();
    if (ageMs > PRESENCE_ONLINE_THRESHOLD_MS) {
      return 'offline';
    }
  }
  return 'online';
}

export const ROLE_LABELS: Record<MemberRole, string> = {
  owner: 'المالك',
  admin: 'مشرف',
  member: 'عضو',
};

export const SERVER_ICON_PRESETS = [
  {
    id: 'majlis',
    label: 'مجلس',
    url: serverIconMajlis,
  },
  {
    id: 'gaming',
    label: 'ألعاب',
    url: serverIconGaming,
  },
  {
    id: 'design',
    label: 'تصميم وبرمجة',
    url: serverIconDesign,
  },
] as const;

export const WELCOME_HERO_IMAGE = welcomeHeroBanner;

export const LIMITS = {
  displayNameMax: 50,
  usernameMin: 1,
  usernameMax: 32,
  customStatusMax: 100,
  photoURLMax: 500,
  serverNameMax: 60,
  serverDescMax: 240,
  inviteCodeMin: 4,
  inviteCodeMax: 16,
  channelNameMax: 48,
  channelTopicMax: 160,
  channelCategoryMax: 40,
  messageContentMax: 2000,
  replyPreviewMax: 120,
  attachmentNameMax: 160,
  attachmentTypeMax: 120,
  attachmentMaxBytes: 2 * 1024 * 1024,
  attachmentChunkChars: 240_000,
  attachmentMaxChunks: 16,
} as const;

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  username: string;
  photoURL: string;
  status: UserStatus;
  customStatus: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface JoinedServerRef {
  serverId: string;
  serverName: string;
  iconURL: string;
  joinedAt?: Timestamp;
}

export interface ServerDoc {
  id: string;
  name: string;
  description: string;
  iconURL: string;
  ownerId: string;
  inviteCode: string;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ServerMemberDoc {
  uid: string;
  displayName: string;
  username: string;
  photoURL: string;
  role: MemberRole;
  status: UserStatus;
  customStatus: string;
  joinInviteCode?: string;
  joinedAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChannelDoc {
  id: string;
  serverId: string;
  name: string;
  type: ChannelType;
  topic: string;
  category: string;
  order: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ChannelMessageDoc {
  id: string;
  serverId: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  replyToId?: string;
  replyToAuthor?: string;
  replyToPreview?: string;
  pinned: boolean;
  edited: boolean;
  reactions: Partial<Record<ReactionKey, string[]>>;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface VoiceParticipantDoc {
  uid: string;
  displayName: string;
  photoURL: string;
  muted: boolean;
  deafened: boolean;
  speaking: boolean;
  screenSharing?: boolean;
  joinedAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type VoiceSignalType = 'request' | 'offer' | 'answer' | 'ice' | 'sound';

export interface VoiceSignalDoc {
  id: string;
  fromUid: string;
  toUid: string;
  streamSessionId: string;
  type: VoiceSignalType;
  payload: string;
  createdAt?: Timestamp;
}

export interface ServerInviteDoc {
  code: string;
  serverId: string;
  serverName: string;
  iconURL: string;
  createdBy: string;
  createdAt?: Timestamp;
}

export interface DmThreadDoc {
  id: string;
  participantIds: string[];
  userAId: string;
  userAName: string;
  userAAvatar: string;
  userBId: string;
  userBName: string;
  userBAvatar: string;
  lastMessageText: string;
  lastMessageAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type AttachmentKind = 'image' | 'file';

export interface DmMessageDoc {
  id: string;
  threadId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  attachmentId?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
  attachmentKind?: AttachmentKind;
  attachmentChunkCount?: number;
  callInviteServerId?: string;
  callInviteServerName?: string;
  callInviteChannelId?: string;
  callInviteChannelName?: string;
  callInviteCode?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export type CallType = 'dm' | 'server_invite';
export type CallStatus = 'ringing' | 'accepted' | 'declined' | 'ended' | 'missed';

export interface CallSessionDoc {
  id: string;
  type: CallType;
  status: CallStatus;
  callerId: string;
  callerName: string;
  callerAvatar: string;
  calleeId: string;
  calleeName: string;
  calleeAvatar: string;
  participantIds: string[];
  threadId?: string;
  serverId?: string;
  serverName?: string;
  channelId?: string;
  channelName?: string;
  inviteCode?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function sanitizeUsername(raw: string): string {
  const cleaned = raw.trim().slice(0, LIMITS.usernameMax);
  if (cleaned.length >= 1) return cleaned;
  return `user_${Math.floor(1000 + Math.random() * 9000)}`;
}

export function makeSafeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function makeInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 7; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function formatMessageTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'الآن';
  const date = ts.toDate();
  const now = new Date();
  const isToday =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const time = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (isToday) return `اليوم ${time}`;
  const dayStr = date.toLocaleDateString('ar-SA', {
    month: 'short',
    day: 'numeric',
  });
  return `${dayStr} · ${time}`;
}

export function formatShortTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  return ts.toDate().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getMessageDayKey(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const d = ts.toDate();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function formatDayDividerLabel(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '';
  const date = ts.toDate();
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));
  if (diffDays === 0) return 'اليوم';
  if (diffDays === 1) return 'أمس';
  return date.toLocaleDateString('ar-SA', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function getDmThreadId(uidA: string, uidB: string): string {
  return [uidA, uidB].sort().join('__');
}
