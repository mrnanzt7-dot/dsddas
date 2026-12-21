import React, { useEffect, useState } from 'react';
import { Check, Copy, Hash, LogOut, MessageCircle, RefreshCw, Search, Trash2, Volume2, X } from 'lucide-react';
import {
  ChannelType,
  LIMITS,
  SERVER_ICON_PRESETS,
  ServerDoc,
  ServerMemberDoc,
  STATUS_LABELS,
  UserPublicProfile,
  UserStatus,
} from '../types/chat';
import { Avatar } from './Avatar';

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({ title, subtitle, onClose, children }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
    onClick={onClose}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
      className="w-full max-w-md rounded-2xl border border-white/[0.08] bg-[#1a1a1e] p-6 text-[#e2e8f0] shadow-2xl"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#f1f5f9]">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-[#8b96ad]">{subtitle}</p>}
        </div>
        <button
          onClick={onClose}
          aria-label="إغلاق"
          className="rounded-lg p-1 text-[#64748b] transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

/* --- Create Server Modal --- */
interface CreateServerModalProps {
  onClose: () => void;
  onCreate: (input: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  }) => Promise<void>;
}

export const CreateServerModal: React.FC<CreateServerModalProps> = ({ onClose, onCreate }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconURL, setIconURL] = useState<string>(SERVER_ICON_PRESETS[0].url);
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreate({ name: name.trim(), description: description.trim(), iconURL, isPublic });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="إنشاء سيرفر جديد"
      subtitle="أنشئ مساحة خاصة أو عامة لمجتمعك مع قنوات نصية وصوتية جاهزة."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-medium text-[#9aa3b5]">شعار السيرفر</label>
          <div className="flex items-center gap-3">
            {SERVER_ICON_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setIconURL(preset.url)}
                className={`overflow-hidden rounded-xl border-2 transition-all ${
                  iconURL === preset.url
                    ? 'border-[#5865f2] scale-105'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
                title={preset.label}
              >
                <Avatar src={preset.url} name={preset.label} size="lg" square />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">اسم السيرفر</label>
          <input
            type="text"
            required
            maxLength={LIMITS.serverNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: مجتمع المطورين"
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">وصف مختصر</label>
          <textarea
            rows={2}
            maxLength={LIMITS.serverDescMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ما هدف هذا المجتمع؟"
            className="w-full resize-none rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.06] bg-[#121214] px-3 py-2.5">
          <div>
            <div className="text-xs font-semibold text-white">سيرفر عام</div>
            <div className="text-[11px] text-[#6c7589]">
              يظهر في قائمة الاستكشاف ويمكن للجميع الانضمام إليه
            </div>
          </div>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 accent-[#5865f2]"
          />
        </label>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-[#9aa3b5] hover:text-white"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!name.trim() || submitting}
            className="rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:opacity-50"
          >
            {submitting ? 'جاري الإنشاء...' : 'إنشاء السيرفر'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Discover Public Servers Modal --- */
interface DiscoverServersModalProps {
  onClose: () => void;
  joinedIds: Set<string>;
  onLoadServers: () => Promise<ServerDoc[]>;
  onJoin: (server: ServerDoc) => Promise<void>;
}

export const DiscoverServersModal: React.FC<DiscoverServersModalProps> = ({
  onClose,
  joinedIds,
  onLoadServers,
  onJoin,
}) => {
  const [servers, setServers] = useState<ServerDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    onLoadServers()
      .then((list) => {
        if (active) setServers(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [onLoadServers]);

  return (
    <ModalShell
      title="استكشاف المجتمعات العامة"
      subtitle="انضم إلى أي مجتمع عام بضغطة واحدة."
      onClose={onClose}
    >
      <div className="custom-scroll max-h-80 space-y-2.5 overflow-y-auto pl-1">
        {loading ? (
          <div className="py-8 text-center text-xs text-[#6c7589]">جاري تحميل المجتمعات...</div>
        ) : servers.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#6c7589]">
            لا توجد مجتمعات عامة متاحة حالياً. يمكنك إنشاء أول مجتمع عام!
          </div>
        ) : (
          servers.map((srv) => {
            const joined = joinedIds.has(srv.id);
            return (
              <div
                key={srv.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#121214] p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar src={srv.iconURL} name={srv.name} size="md" square />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{srv.name}</div>
                    <div className="truncate text-xs text-[#8f98ab]">
                      {srv.description || 'مجتمع عام على مجلس'}
                    </div>
                  </div>
                </div>
                <button
                  disabled={joined || joiningId === srv.id}
                  onClick={async () => {
                    setJoiningId(srv.id);
                    try {
                      await onJoin(srv);
                      onClose();
                    } finally {
                      setJoiningId(null);
                    }
                  }}
                  className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    joined
                      ? 'bg-white/[0.06] text-[#8f98ab]'
                      : 'bg-[#5865f2] text-white hover:bg-[#4752c4]'
                  }`}
                >
                  {joined ? 'منضم' : joiningId === srv.id ? 'جاري...' : 'انضمام'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </ModalShell>
  );
};

/* --- Join by Invite Code Modal --- */
interface JoinInviteModalProps {
  onClose: () => void;
  onJoinByCode: (code: string) => Promise<boolean>;
}

export const JoinInviteModal: React.FC<JoinInviteModalProps> = ({ onClose, onJoinByCode }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setSubmitting(true);
    try {
      const ok = await onJoinByCode(cleaned);
      if (ok) {
        onClose();
      } else {
        setError('لم يتم العثور على سيرفر مطابق لهذا الرمز.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر استخدام رمز الدعوة.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      title="الانضمام برمز دعوة"
      subtitle="أدخل رمز الدعوة الخاص بالسيرفر للانضمام مباشرة."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          dir="ltr"
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="مثال: AB34XY9"
          maxLength={LIMITS.inviteCodeMax}
          className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2.5 text-center font-mono text-base tracking-widest text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
        />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs text-[#9aa3b5] hover:text-white"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!code.trim() || submitting}
            className="rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
          >
            {submitting ? 'جاري الانضمام...' : 'انضمام'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Invite Friends Modal --- */
interface InviteFriendsModalProps {
  server: ServerDoc;
  canRegenerate: boolean;
  onClose: () => void;
  onRegenerate: () => Promise<string>;
}

export const InviteFriendsModal: React.FC<InviteFriendsModalProps> = ({
  server,
  canRegenerate,
  onClose,
  onRegenerate,
}) => {
  const [code, setCode] = useState(server.inviteCode);
  const [copied, setCopied] = useState(false);
  const [regenerating, setRegenerating] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <ModalShell
      title={`دعوة أصدقاء إلى ${server.name}`}
      subtitle="شارك هذا الرمز مع أصدقائك لينضموا عبر زر الانضمام برمز دعوة."
      onClose={onClose}
    >
      <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#222226] p-2">
        <span
          dir="ltr"
          className="flex-1 text-center font-mono text-lg font-medium tracking-widest text-white"
        >
          {code}
        </span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
        </button>
      </div>

      {canRegenerate && (
        <button
          disabled={regenerating}
          onClick={async () => {
            setRegenerating(true);
            try {
              const next = await onRegenerate();
              setCode(next);
            } finally {
              setRegenerating(false);
            }
          }}
          className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#8f98ab] hover:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
          <span>توليد رمز دعوة جديد</span>
        </button>
      )}
    </ModalShell>
  );
};

/* --- Create Channel Modal --- */
interface CreateChannelModalProps {
  defaultType: ChannelType;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    type: ChannelType;
    category: string;
    topic: string;
  }) => Promise<void>;
}

export const CreateChannelModal: React.FC<CreateChannelModalProps> = ({
  defaultType,
  onClose,
  onCreate,
}) => {
  const [type, setType] = useState<ChannelType>(defaultType);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(
    defaultType === 'voice' ? 'القنوات الصوتية' : 'القنوات النصية'
  );
  const [topic, setTopic] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreate({ name: name.trim(), type, category: category.trim(), topic: topic.trim() });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="إنشاء قناة جديدة" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setType('text');
              setCategory('القنوات النصية');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium transition-colors ${
              type === 'text'
                ? 'border-[#5865f2] bg-[#5865f2]/15 text-white'
                : 'border-white/[0.08] bg-[#121214] text-[#9aa3b5] hover:text-white'
            }`}
          >
            <Hash className="h-4 w-4" />
            <span>قناة نصية</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setType('voice');
              setCategory('القنوات الصوتية');
            }}
            className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-xs font-medium transition-colors ${
              type === 'voice'
                ? 'border-[#5865f2] bg-[#5865f2]/15 text-white'
                : 'border-white/[0.08] bg-[#121214] text-[#9aa3b5] hover:text-white'
            }`}
          >
            <Volume2 className="h-4 w-4" />
            <span>غرفة صوتية</span>
          </button>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">اسم القناة</label>
          <input
            type="text"
            required
            maxLength={LIMITS.channelNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={type === 'voice' ? 'مثال: سوالف-المساء' : 'مثال: أخبار-التقنية'}
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">القسم</label>
          <input
            type="text"
            maxLength={LIMITS.channelCategoryMax}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">وصف القناة (اختياري)</label>
          <input
            type="text"
            maxLength={LIMITS.channelTopicMax}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="موضوع مختصر يظهر أعلى المحادثة"
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs text-[#9aa3b5] hover:text-white"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!name.trim() || submitting}
            className="rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
          >
            {submitting ? 'جاري الإنشاء...' : 'إنشاء القناة'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Server Settings Modal --- */
interface ServerSettingsModalProps {
  server: ServerDoc;
  onClose: () => void;
  onSave: (updates: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  }) => Promise<void>;
}

export const ServerSettingsModal: React.FC<ServerSettingsModalProps> = ({
  server,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(server.name);
  const [description, setDescription] = useState(server.description);
  const [iconURL, setIconURL] = useState(server.iconURL);
  const [isPublic, setIsPublic] = useState(server.isPublic);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSave({ name: name.trim(), description: description.trim(), iconURL, isPublic });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="إعدادات السيرفر" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-2 block text-xs font-medium text-[#9aa3b5]">الشعار</label>
          <div className="flex items-center gap-3">
            {SERVER_ICON_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setIconURL(preset.url)}
                className={`overflow-hidden rounded-xl border-2 transition-all ${
                  iconURL === preset.url
                    ? 'border-[#5865f2]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <Avatar src={preset.url} name={preset.label} size="lg" square />
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">اسم السيرفر</label>
          <input
            type="text"
            required
            maxLength={LIMITS.serverNameMax}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">الوصف</label>
          <textarea
            rows={2}
            maxLength={LIMITS.serverDescMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
          />
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-white/[0.06] bg-[#121214] px-3 py-2.5">
          <span className="text-xs font-medium text-white">سيرفر عام قابل للاستكشاف</span>
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 accent-[#5865f2]"
          />
        </label>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs text-[#9aa3b5] hover:text-white"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={!name.trim() || submitting}
            className="rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
          >
            {submitting ? 'جاري الحفظ...' : 'حفظ التغييرات'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- User Profile & Status Modal --- */
interface ProfileSettingsModalProps {
  profile: UserPublicProfile;
  joinedServerCount?: number;
  onRemoveAllServers?: () => Promise<void>;
  onClose: () => void;
  onSave: (updates: {
    displayName: string;
    username: string;
    status: UserStatus;
    customStatus: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const STATUS_OPTIONS: Array<'online' | 'offline'> = ['online', 'offline'];

const STATUS_COLOR_DOT: Record<UserStatus, string> = {
  online: 'bg-[#23a55a]',
  idle: 'bg-[#23a55a]',
  dnd: 'bg-[#23a55a]',
  offline: 'bg-[#64748b]',
};

export const ProfileSettingsModal: React.FC<ProfileSettingsModalProps> = ({
  profile,
  joinedServerCount = 0,
  onRemoveAllServers,
  onClose,
  onSave,
  onSignOut,
}) => {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [status, setStatus] = useState<UserStatus>(
    profile.status === 'offline' ? 'offline' : 'online'
  );
  const [customStatus, setCustomStatus] = useState(profile.customStatus);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        username: username.trim(),
        status,
        customStatus: customStatus.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="إعدادات الحساب والحالة" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/[0.06] bg-[#121214] p-3">
          <Avatar
            src={profile.photoURL}
            name={displayName || profile.displayName}
            size="lg"
            status={status}
            ringColor="border-[#11141c]"
          />
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{displayName || profile.displayName}</div>
            <div className="truncate text-xs text-[#8f98ab]">@{username || profile.username}</div>
          </div>
        </div>

        <div>
          <div className="grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                  status === st
                    ? 'border-[#5865f2] bg-[#5865f2]/15 text-white'
                    : 'border-white/[0.07] bg-[#121214] text-[#9aa3b5] hover:text-white'
                }`}
              >
                <span className={`h-2.5 w-2.5 rounded-full ${STATUS_COLOR_DOT[st]}`} />
                <span>{STATUS_LABELS[st]}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-[11px] text-[#7c8496]">
            تتحدّث الحالة تلقائياً: متصل عند فتح التطبيق وغير متصل عند إغلاقه.
          </p>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">الاسم المعروض</label>
          <input
            type="text"
            required
            maxLength={LIMITS.displayNameMax}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">اسم المستخدم</label>
          <input
            type="text"
            dir="ltr"
            maxLength={LIMITS.usernameMax}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-left font-mono text-sm text-white outline-none focus:border-[#5865f2]"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#9aa3b5]">حالة مخصصة</label>
          <input
            type="text"
            maxLength={LIMITS.customStatusMax}
            value={customStatus}
            onChange={(e) => setCustomStatus(e.target.value)}
            placeholder="مثال: أعمل على مشروع جديد..."
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] px-3 py-2 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>

        {joinedServerCount > 0 && onRemoveAllServers && (
          <div className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-red-200">المجموعات المنضم إليها</div>
                <div className="mt-0.5 text-[11px] text-red-200/70">
                  إزالة أو مغادرة جميع المجموعات ({joinedServerCount}) دفعة واحدة
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  onClose();
                  await onRemoveAllServers();
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-red-500/90 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>إزالة جميع المجموعات</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-white/[0.07] pt-3">
          <button
            type="button"
            onClick={async () => {
              await onSignOut();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/15"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>تسجيل الخروج</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-xs text-[#9aa3b5] hover:text-white"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={!displayName.trim() || submitting}
              className="rounded-lg bg-[#5865f2] px-5 py-2 text-xs font-semibold text-white hover:bg-[#4752c4] disabled:opacity-50"
            >
              {submitting ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
};

/* --- Find User & Start DM Modal --- */
interface FindUserModalProps {
  currentUserId: string;
  serverMembers: ServerMemberDoc[];
  onClose: () => void;
  onLookupByUsername: (username: string) => Promise<{
    uid: string;
    displayName: string;
    username: string;
    photoURL: string;
  } | null>;
  onStartDm: (target: { uid: string; displayName: string; photoURL: string }) => Promise<void>;
}

export const FindUserModal: React.FC<FindUserModalProps> = ({
  currentUserId,
  serverMembers,
  onClose,
  onLookupByUsername,
  onStartDm,
}) => {
  const [queryText, setQueryText] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<{
    uid: string;
    displayName: string;
    username: string;
    photoURL: string;
  } | null>(null);
  const [notFound, setNotFound] = useState(false);

  const matchingMembers = serverMembers.filter((m) => {
    if (m.uid === currentUserId) return false;
    const q = queryText.trim().toLowerCase();
    if (!q) return true;
    return (
      m.displayName.toLowerCase().includes(q) || m.username.toLowerCase().includes(q)
    );
  });

  const handleExactSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = queryText.trim();
    if (!clean || searching) return;
    setSearching(true);
    setNotFound(false);
    setResult(null);
    try {
      const found = await onLookupByUsername(clean);
      if (!found || found.uid === currentUserId) {
        setNotFound(true);
      } else {
        setResult(found);
      }
    } finally {
      setSearching(false);
    }
  };

  return (
    <ModalShell
      title="البحث عن شخص"
      subtitle="اكتب اسم المستخدم (عربي أو إنجليزي) للعثور على أي حساب وبدء محادثة خاصة فوراً."
      onClose={onClose}
    >
      <form onSubmit={handleExactSearch} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6c7589]" />
          <input
            type="text"
            dir="auto"
            autoFocus
            value={queryText}
            onChange={(e) => {
              setQueryText(e.target.value);
              setNotFound(false);
              setResult(null);
            }}
            placeholder="مثال: علي أو ahmed..."
            className="w-full rounded-lg border border-white/[0.08] bg-[#222226] py-2 pr-9 pl-3 text-sm text-white placeholder-[#6c7589] outline-none focus:border-[#5865f2]"
          />
        </div>
        <button
          type="submit"
          disabled={!queryText.trim() || searching}
          className="shrink-0 rounded-lg bg-[#5865f2] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:opacity-50 whitespace-nowrap"
        >
          {searching ? 'جاري...' : 'بحث'}
        </button>
      </form>

      {result && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#5865f2]/40 bg-[#5865f2]/10 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar src={result.photoURL} name={result.displayName} size="md" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{result.displayName}</div>
              <div className="truncate text-xs text-[#9aa3b5]">@{result.username}</div>
            </div>
          </div>
          <button
            onClick={async () => {
              await onStartDm(result);
              onClose();
            }}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#5865f2] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4752c4] whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>مراسلة</span>
          </button>
        </div>
      )}

      {notFound && (
        <p className="mt-3 rounded-lg border border-white/[0.06] bg-[#121214] px-3 py-2 text-xs text-[#9aa3b5]">
          لم يتم العثور على حساب بهذا الاسم. تأكد من كتابة اسم المستخدم بدقة (وأن الحساب سجّل الدخول بعد التحديث الأخير).
        </p>
      )}

      {matchingMembers.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-[11px] font-semibold text-[#8f98ab]">
            أعضاء في السيرفر الحالي
          </div>
          <div className="custom-scroll max-h-48 space-y-1.5 overflow-y-auto pl-1">
            {matchingMembers.map((m) => (
              <div
                key={m.uid}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#121214] p-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar src={m.photoURL} name={m.displayName} size="sm" status={m.status} ringColor="border-[#11141c]" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">{m.displayName}</div>
                    <div className="truncate text-[11px] text-[#6c7589]">@{m.username}</div>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    await onStartDm(m);
                    onClose();
                  }}
                  className="shrink-0 rounded-md bg-white/[0.07] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#5865f2]"
                >
                  مراسلة
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </ModalShell>
  );
};

