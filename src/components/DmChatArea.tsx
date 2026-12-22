import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  FileText,
  Gift,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Mic,
  Paperclip,
  PhoneCall,
  Search,
  SendHorizontal,
  SmilePlus,
  Sparkles,
  Square,
  Trash2,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { useSiteAdmin } from '../lib/adminContext';
import { formatFileSize, prepareAttachmentFile, PreparedAttachment } from '../lib/attachments';
import { loadDmAttachmentDataUrl } from '../lib/firestoreActions';
import { getGiftMeta, GiftKind, loadClaimedGiftCodes, parseGiftToken } from '../lib/preferences';
import { containsExternalEmoji, stripExternalEmojis } from '../lib/shopCatalog';
import {
  DmMessageDoc,
  DmThreadDoc,
  formatDayDividerLabel,
  formatMessageTime,
  formatShortTime,
  getMessageDayKey,
  LIMITS,
} from '../types/chat';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { MessageContent } from './MessageContent';
import { ShopEmojiPicker } from './ShopEmojiPicker';

interface DmChatAreaProps {
  thread: DmThreadDoc | null;
  messages: DmMessageDoc[];
  currentUserId: string;
  isCallingThisFriend?: boolean;
  onSendMessage: (content: string) => Promise<void>;
  onSendAttachment: (content: string, attachment: PreparedAttachment) => Promise<void>;
  onCallFriend: (target: {
    uid: string;
    displayName: string;
    photoURL: string;
    threadId: string;
    video?: boolean;
  }) => Promise<void>;
  onJoinCallInvite: (invite: {
    serverId: string;
    channelId: string;
    inviteCode?: string;
  }) => Promise<void>;
  ownedItems?: string[];
  themeClass?: string;
  onOpenShop?: () => void;
  enterToSend?: boolean;
  onClaimGift?: (kind: GiftKind, code: string) => Promise<void>;
  isSiteOwner?: boolean;
  onGiveCoinsToFriend?: (target: {
    uid: string;
    displayName: string;
    photoURL: string;
  }) => void;
}

interface AttachmentViewProps {
  msg: DmMessageDoc;
  onOpenLightbox: (url: string, name: string) => void;
}

const AttachmentView: React.FC<AttachmentViewProps> = ({ msg, onOpenLightbox }) => {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!msg.attachmentId || !msg.threadId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    loadDmAttachmentDataUrl(msg.threadId, msg.attachmentId, msg.attachmentType || '')
      .then((res) => {
        if (!cancelled) setUrl(res);
      })
      .catch(() => {
        if (!cancelled) setError('تعذر تحميل المرفق.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [msg.attachmentId, msg.threadId, msg.attachmentType]);

  if (!msg.attachmentId) return null;

  const name = msg.attachmentName || 'ملف مرفق';
  const sizeLabel = formatFileSize(msg.attachmentSize || 0);

  if (msg.attachmentKind === 'image') {
    if (loading && !url) {
      return (
        <div className="mt-2 flex h-44 w-64 items-center justify-center rounded-xl border border-white/[0.06] bg-[#202024] text-xs text-[#949ba4]">
          <Loader2 className="ml-2 h-4 w-4 animate-spin text-[#5865f2]" />
          <span>جارٍ تحميل الصورة...</span>
        </div>
      );
    }
    if (error || !url) {
      return (
        <div className="mt-2 inline-flex items-center gap-2 rounded-xl border border-[#da373c]/30 bg-[#da373c]/10 px-3 py-2 text-xs text-red-300">
          {error || 'الصورة غير متوفرة.'}
        </div>
      );
    }
    return (
      <div className="group/img relative mt-2 inline-block max-w-sm overflow-hidden rounded-xl border border-white/[0.08] bg-[#121214]">
        <img
          src={url}
          alt={name}
          onClick={() => onOpenLightbox(url, name)}
          className="max-h-72 w-auto cursor-zoom-in object-contain"
        />
        <a
          href={url}
          download={name}
          onClick={(e) => e.stopPropagation()}
          title="تحميل الصورة"
          aria-label="تحميل الصورة"
          className="absolute top-2 left-2 flex h-8 w-8 items-center justify-center rounded-lg bg-black/70 text-white opacity-0 transition-opacity hover:bg-[#5865f2] group-hover/img:opacity-100"
        >
          <Download className="h-4 w-4" />
        </a>
      </div>
    );
  }

  if (msg.attachmentType?.startsWith('audio/')) {
    return (
      <div className="mt-2 flex max-w-sm items-center gap-3 rounded-2xl border border-[#5865f2]/25 bg-[#202024] p-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5865f2]/20 text-[#a5b4fc]">
          <Mic className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#cbd5e1]">
            <span>رسالة صوتية</span>
            <span className="font-mono text-[10px] text-[#64748b] tabular-nums">{sizeLabel}</span>
          </div>
          {loading ? (
            <div className="flex items-center gap-1.5 text-[11px] text-[#949ba4]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5865f2]" />
              <span>جارٍ تحميل الصوت...</span>
            </div>
          ) : url ? (
            <audio
              controls
              preload="metadata"
              src={url}
              className="h-8 w-full max-w-[240px]"
            />
          ) : (
            <span className="text-[11px] text-red-300">{error || 'تعذر تحميل الرسالة الصوتية'}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mt-2 flex max-w-xs items-center gap-3 rounded-xl border border-white/[0.08] bg-[#202024] p-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#5865f2]/20 text-[#99a5ff]">
        <FileText className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-white">{name}</div>
        <div className="text-[11px] text-[#949ba4]">{sizeLabel}</div>
      </div>
      {loading ? (
        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#949ba4]" />
      ) : url ? (
        <a
          href={url}
          download={name}
          title="تحميل الملف"
          aria-label="تحميل الملف"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2a2a2f] text-white transition-colors hover:bg-[#5865f2]"
        >
          <Download className="h-4 w-4" />
        </a>
      ) : (
        <span className="text-[11px] text-red-300">خطأ</span>
      )}
    </div>
  );
};

export const DmChatArea: React.FC<DmChatAreaProps> = ({
  thread,
  messages,
  currentUserId,
  isCallingThisFriend = false,
  onSendMessage,
  onSendAttachment,
  onCallFriend,
  onJoinCallInvite,
  ownedItems = ['emoji_hi'],
  themeClass = 'bg-[#1a1a1e]',
  onOpenShop,
  enterToSend = true,
  onClaimGift,
  isSiteOwner = false,
  onGiveCoinsToFriend,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<PreparedAttachment | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [claimedCodes, setClaimedCodes] = useState<string[]>(() => loadClaimedGiftCodes(currentUserId));
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();
  const [claimingCode, setClaimingCode] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);

  const feedRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordStreamRef = useRef<MediaStream | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const cancelRecordRef = useRef(false);

  const stopRecordingTracks = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recordStreamRef.current) {
      recordStreamRef.current.getTracks().forEach((t) => t.stop());
      recordStreamRef.current = null;
    }
    recorderRef.current = null;
    recordChunksRef.current = [];
    setRecording(false);
    setRecordSeconds(0);
  };

  useEffect(() => {
    return () => {
      cancelRecordRef.current = true;
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      stopRecordingTracks();
    };
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) {
      const el = feedRef.current;
      const isNearBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 180;
      if (isNearBottom) {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [messages.length, thread?.id, searchQuery]);

  useEffect(() => {
    setPendingAttachment(null);
    setUploadError(null);
    setShowSearch(false);
    setSearchQuery('');
    setShowScrollBottom(false);
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      cancelRecordRef.current = true;
      try {
        recorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    stopRecordingTracks();
    if (!thread?.id) {
      setDraft('');
      return;
    }
    try {
      const saved = window.localStorage.getItem(`majlis_draft_dm_${thread.id}`) || '';
      setDraft(saved);
    } catch {
      setDraft('');
    }
  }, [thread?.id]);

  useEffect(() => {
    if (!thread?.id) return;
    try {
      const key = `majlis_draft_dm_${thread.id}`;
      if (draft.trim()) {
        window.localStorage.setItem(key, draft);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore quota errors
    }
  }, [thread?.id, draft]);

  useEffect(() => {
    const ta = composerRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 128)}px`;
  }, [draft]);

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      window.setTimeout(() => {
        setCopiedId((cur) => (cur === msgId ? null : cur));
      }, 1500);
    } catch {
      // clipboard unavailable
    }
  };

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    setShowScrollBottom(el.scrollHeight - el.scrollTop - el.clientHeight > 220);
  };

  if (!thread) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-[#1a1a1e] p-8 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5865f2]/15 text-[#a5b4fc] ring-1 ring-[#5865f2]/25">
          <MessageCircle className="h-8 w-8" />
        </div>
        <h2 className="font-display text-xl font-bold text-[#f1f5f9]">الرسائل الخاصة</h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-[#8b96ad]">
          اختر محادثة من القائمة اليمنى، أو اضغط على أيقونة البحث عن شخص لبدء محادثة جديدة.
        </p>
      </div>
    );
  }

  const isA = thread.userAId === currentUserId;
  const otherId = isA ? thread.userBId : thread.userAId;
  const otherName = isA ? thread.userBName : thread.userAName;
  const otherAvatar = isA ? thread.userBAvatar : thread.userAAvatar;

  const startVoiceNote = async () => {
    if (recording || sending || preparing) return;
    setUploadError(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setUploadError('متصفحك لا يدعم تسجيل الرسائل الصوتية.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const mimeType = preferredTypes.find((t) => {
        try {
          return MediaRecorder.isTypeSupported(t);
        } catch {
          return false;
        }
      });
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      recordStreamRef.current = stream;
      recorderRef.current = rec;
      recordChunksRef.current = [];
      cancelRecordRef.current = false;

      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      rec.onstop = async () => {
        const shouldCancel = cancelRecordRef.current;
        const resolvedType = (rec.mimeType || mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(recordChunksRef.current, { type: resolvedType });
        stopRecordingTracks();
        if (shouldCancel || blob.size < 200) return;
        const ext = resolvedType.includes('mp4') ? 'm4a' : resolvedType.includes('ogg') ? 'ogg' : 'webm';
        const file = new File([blob], `voice-note-${Date.now()}.${ext}`, { type: resolvedType });
        setPreparing(true);
        try {
          const prepared = await prepareAttachmentFile(file);
          setSending(true);
          await onSendAttachment('', prepared);
        } catch (err) {
          setUploadError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة الصوتية.');
        } finally {
          setPreparing(false);
          setSending(false);
        }
      };

      rec.start(250);
      setRecording(true);
      setRecordSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => {
          const next = s + 1;
          if (next >= 60) {
            if (recorderRef.current && recorderRef.current.state !== 'inactive') {
              recorderRef.current.stop();
            }
          }
          return next;
        });
      }, 1000);
    } catch {
      stopRecordingTracks();
      setUploadError('يرجى السماح بالوصول للميكروفون لتسجيل رسالة صوتية.');
    }
  };

  const stopAndSendVoiceNote = () => {
    cancelRecordRef.current = false;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      stopRecordingTracks();
    }
  };

  const cancelVoiceNote = () => {
    cancelRecordRef.current = true;
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    } else {
      stopRecordingTracks();
    }
  };

  const filteredMessages = searchQuery.trim()
    ? messages.filter((m) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          (m.content || '').toLowerCase().includes(q) ||
          (m.authorName || '').toLowerCase().includes(q) ||
          (m.attachmentName || '').toLowerCase().includes(q)
        );
      })
    : messages;

  const handleFilePicked = async (file: File | null | undefined) => {
    if (!file) return;
    setUploadError(null);
    setPreparing(true);
    try {
      const prepared = await prepareAttachmentFile(file);
      setPendingAttachment(prepared);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر تجهيز الملف.');
    } finally {
      setPreparing(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = draft.trim();
    if ((!clean && !pendingAttachment) || sending || preparing) return;
    if (containsExternalEmoji(clean)) {
      setUploadError('مسموح فقط بإيموجيات موقع مجلس الخاصة! الإيموجيات الخارجية من لوحة المفاتيح ممنوعة.');
      return;
    }
    setSending(true);
    setUploadError(null);
    try {
      if (pendingAttachment) {
        await onSendAttachment(clean, pendingAttachment);
        setPendingAttachment(null);
      } else {
        await onSendMessage(clean);
      }
      setDraft('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'تعذر إرسال الرسالة، حاول مرة أخرى.');
    } finally {
      setSending(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((it) => it.type.startsWith('image/'));
    if (imgItem) {
      const file = imgItem.getAsFile();
      if (file) {
        e.preventDefault();
        handleFilePicked(file);
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFilePicked(file);
    }
  };

  return (
    <div
      className={`relative flex min-w-0 flex-1 flex-col overflow-hidden md:rounded-[24px] md:border md:border-white/[0.06] ${themeClass}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!dragging) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      {/* Hidden file inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleFilePicked(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          handleFilePicked(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {/* Drag & drop overlay */}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-[#5865f2]/20 backdrop-blur-[2px]">
          <div className="rounded-2xl border-2 border-dashed border-[#5865f2] bg-[#1a1a1e]/95 px-8 py-6 text-center shadow-2xl">
            <Paperclip className="mx-auto mb-2 h-8 w-8 text-[#5865f2]" />
            <div className="text-sm font-bold text-white">أفلت الملف أو الصورة هنا للإرسال</div>
          </div>
        </div>
      )}

      {/* Header with Call button */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#1a1a1e]/95 px-5 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <Avatar
            src={otherAvatar}
            name={otherName}
            size="xs"
            status="online"
            ringColor="border-[#1a1a1e]"
            isAdmin={Boolean(siteAdminUid && otherId === siteAdminUid)}
          />
          <h1
            className={`truncate font-display text-[15px] font-bold ${
              siteAdminUid && otherId === siteAdminUid ? 'text-amber-200' : 'text-[#f1f5f9]'
            }`}
          >
            {otherName}
          </h1>
          {siteAdminUid && otherId === siteAdminUid && (
            <AdminCrownBadge label={siteAdminLabel} compact />
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowSearch((v) => {
                if (v) setSearchQuery('');
                return !v;
              });
            }}
            title="بحث في المحادثة"
            aria-label="بحث في المحادثة"
            className={`flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
              showSearch
                ? 'bg-[#5865f2] text-white'
                : 'bg-[#202024] text-[#949ba4] hover:bg-[#2a2a2f] hover:text-white'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          {isSiteOwner && onGiveCoinsToFriend && (
            <button
              type="button"
              onClick={() =>
                onGiveCoinsToFriend({
                  uid: otherId,
                  displayName: otherName,
                  photoURL: otherAvatar,
                })
              }
              title="إدارة الكوينز والنيترو لهذا العضو"
              aria-label="إدارة الكوينز والنيترو لهذا العضو"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 text-xs font-semibold text-amber-300 ring-1 ring-amber-400/30 transition-colors hover:bg-amber-400 hover:text-[#121214]"
            >
              <Coins className="h-4 w-4" />
              <span className="hidden sm:inline">كوينز / نيترو</span>
            </button>
          )}
          <button
            type="button"
            disabled={isCallingThisFriend}
            onClick={() =>
              onCallFriend({
                uid: otherId,
                displayName: otherName,
                photoURL: otherAvatar,
                threadId: thread.id,
                video: true,
              })
            }
            title="بدء مكالمة فيديو"
            aria-label="بدء مكالمة فيديو"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#5865f2]/20 px-3 text-xs font-semibold text-[#a5b4fc] ring-1 ring-[#5865f2]/40 transition-colors hover:bg-[#5865f2] hover:text-white disabled:opacity-50"
          >
            <Video className="h-4 w-4" />
            <span className="hidden sm:inline">فيديو</span>
          </button>
          <button
            type="button"
            disabled={isCallingThisFriend}
            onClick={() =>
              onCallFriend({
                uid: otherId,
                displayName: otherName,
                photoURL: otherAvatar,
                threadId: thread.id,
                video: false,
              })
            }
            title="بدء مكالمة صوتية"
            aria-label="بدء مكالمة صوتية"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#23a55a]/15 px-3 text-xs font-semibold text-[#23a55a] ring-1 ring-[#23a55a]/30 transition-colors hover:bg-[#23a55a] hover:text-white disabled:opacity-50"
          >
            <PhoneCall className="h-4 w-4" />
            <span className="hidden sm:inline">{isCallingThisFriend ? 'جارٍ الاتصال...' : 'اتصال'}</span>
          </button>
        </div>
      </header>

      {showSearch && (
        <div className="flex shrink-0 items-center gap-2 border-b border-white/[0.06] bg-[#161619] px-5 py-2">
          <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في رسائل هذه المحادثة..."
            className="flex-1 bg-transparent text-xs text-[#f1f5f9] placeholder-[#64748b] outline-none"
          />
          {searchQuery.trim() && (
            <span className="font-mono text-[10px] text-[#949ba4] tabular-nums">
              {filteredMessages.length} نتيجة
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setShowSearch(false);
            }}
            aria-label="إغلاق البحث"
            className="rounded-lg p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Messages */}
      <div
        ref={feedRef}
        onScroll={handleFeedScroll}
        className="custom-scroll relative flex-1 overflow-y-auto px-4 py-5 sm:px-5"
      >
        <div className="mb-6 border-b border-white/[0.06] pb-5">
          <Avatar
            src={otherAvatar}
            name={otherName}
            size="xl"
            isAdmin={Boolean(siteAdminUid && otherId === siteAdminUid)}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <h2
              className={`font-display text-2xl font-bold ${
                siteAdminUid && otherId === siteAdminUid ? 'text-amber-200' : 'text-[#f1f5f9]'
              }`}
            >
              {otherName}
            </h2>
            {siteAdminUid && otherId === siteAdminUid && (
              <AdminCrownBadge label={siteAdminLabel} />
            )}
          </div>
          <p className="mt-1 text-sm text-[#8b96ad]">
            هذه بداية محادثتك الخاصة مع {otherName}. يمكنك إرسال الصور والملفات والرسائل الصوتية أو الاتصال به صوتياً وبالفيديو.
          </p>
        </div>

        <div className="space-y-0.5">
          {searchQuery.trim() && filteredMessages.length === 0 && (
            <div className="rounded-xl border border-white/[0.06] bg-[#202024] p-6 text-center text-xs text-[#949ba4]">
              لا توجد رسائل مطابقة لعبارة «{searchQuery.trim()}».
            </div>
          )}
          {filteredMessages.map((msg, idx) => {
            const prev = idx > 0 ? filteredMessages[idx - 1] : null;
            const prevTime = prev?.createdAt?.toMillis?.() || 0;
            const curTime = msg.createdAt?.toMillis?.() || 0;
            const dayKey = getMessageDayKey(msg.createdAt);
            const prevDayKey = prev ? getMessageDayKey(prev.createdAt) : '';
            const showDayDivider = Boolean(dayKey && dayKey !== prevDayKey);
            const gift = msg.content ? parseGiftToken(msg.content) : null;
            const giftMeta = gift ? getGiftMeta(gift.kind) : null;
            const isGrouped =
              !showDayDivider &&
              !gift &&
              Boolean(prev) &&
              prev?.authorId === msg.authorId &&
              curTime > 0 &&
              prevTime > 0 &&
              curTime - prevTime < 5 * 60 * 1000;
            const isGiftMine = msg.authorId === currentUserId;
            const isGiftClaimed = gift ? claimedCodes.includes(gift.code) : false;
            const isAuthorAdmin = Boolean(siteAdminUid && msg.authorId === siteAdminUid);

            return (
            <React.Fragment key={msg.id}>
              {showDayDivider && (
                <div className="my-4 flex items-center gap-3 px-2" role="separator">
                  <div className="h-px flex-1 bg-white/[0.08]" />
                  <span className="shrink-0 text-[11px] font-semibold text-[#8b96ad]">
                    {formatDayDividerLabel(msg.createdAt)}
                  </span>
                  <div className="h-px flex-1 bg-white/[0.08]" />
                </div>
              )}
              <div
                className={`chat-msg-row group animate-message-in relative flex items-start gap-3 rounded-2xl px-2.5 py-1 transition-colors hover:bg-[#242429]/60 ${
                  isGrouped ? 'pt-0.5' : 'mt-2.5 pt-1.5'
                }`}
              >
                {msg.content && !gift && (
                  <button
                    type="button"
                    onClick={() => handleCopyMessage(msg.id, msg.content)}
                    title="نسخ النص"
                    aria-label="نسخ النص"
                    className="pointer-events-none absolute -top-3 left-3 z-10 flex h-7 w-7 items-center justify-center rounded-xl border border-white/[0.08] bg-[#202024] text-[#94a3b8] opacity-0 shadow-lg transition-opacity hover:bg-[#2c2c34] hover:text-white group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
                  >
                    {copiedId === msg.id ? (
                      <Check className="h-3.5 w-3.5 text-[#23a55a]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}

                {isGrouped ? (
                  <span className="w-10 shrink-0 pt-0.5 text-center font-mono text-[10px] tabular-nums text-[#64748b] opacity-0 transition-opacity group-hover:opacity-100">
                    {formatShortTime(msg.createdAt)}
                  </span>
                ) : (
                  <Avatar
                    src={msg.authorAvatar}
                    name={msg.authorName}
                    size="md"
                    className="mt-0.5"
                    isAdmin={isAuthorAdmin}
                  />
                )}
                <div className="min-w-0 flex-1">
                  {!isGrouped && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[14px] font-semibold ${
                          isAuthorAdmin ? 'text-amber-200' : 'text-[#f1f5f9]'
                        }`}
                      >
                        {msg.authorName}
                      </span>
                      {isAuthorAdmin && <AdminCrownBadge label={siteAdminLabel} compact />}
                      <span className="font-mono text-[11px] tabular-nums text-[#64748b]">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  {msg.content && (
                    <MessageContent text={msg.content} />
                  )}

                {gift && giftMeta && (
                  <div className="mt-2 flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-[#a855f7]/35 bg-gradient-to-l from-[#3b1d5a]/80 to-[#202024] p-3.5 shadow-lg">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#a855f7]/25 text-[#e9d5ff]">
                        {gift.kind === 'coins50' ? (
                          <Coins className="h-5 w-5 text-[#fbbf24]" />
                        ) : (
                          <Sparkles className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#d8b4fe]">
                          <Gift className="h-3 w-3" />
                          <span>هدية من مجلس</span>
                        </div>
                        <div className="truncate text-sm font-bold text-white">{giftMeta.title}</div>
                        <div className="truncate text-[11px] text-[#cbd5e1]">{giftMeta.subtitle}</div>
                      </div>
                    </div>

                    {isGiftMine ? (
                      <span className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#e2e8f0]">
                        تم الإرسال
                      </span>
                    ) : isGiftClaimed ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#23a55a]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#6ee7b7]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>مستلمة</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!onClaimGift || claimingCode === gift.code}
                        onClick={async () => {
                          if (!onClaimGift) return;
                          setClaimingCode(gift.code);
                          try {
                            await onClaimGift(gift.kind, gift.code);
                            setClaimedCodes((prev) =>
                              prev.includes(gift.code) ? prev : [...prev, gift.code]
                            );
                          } finally {
                            setClaimingCode(null);
                          }
                        }}
                        className="shrink-0 rounded-lg bg-[#23a55a] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1d8e4c] disabled:opacity-50"
                      >
                        {claimingCode === gift.code ? '...' : 'استلام الهدية'}
                      </button>
                    )}
                  </div>
                )}

                {msg.attachmentId && (
                  <AttachmentView
                    msg={msg}
                    onOpenLightbox={(url, name) => setLightbox({ url, name })}
                  />
                )}

                {msg.callInviteChannelId && msg.callInviteServerId && (
                  <div className="mt-2 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-[#23a55a]/30 bg-[#202024] p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#23a55a]/20 text-[#23a55a]">
                        <Volume2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-white">
                          {msg.callInviteChannelName || 'غرفة صوتية'}
                        </div>
                        <div className="truncate text-[11px] text-[#949ba4]">
                          {msg.callInviteServerName || 'سيرفر مجلس'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onJoinCallInvite({
                          serverId: msg.callInviteServerId!,
                          channelId: msg.callInviteChannelId!,
                          inviteCode: msg.callInviteCode,
                        })
                      }
                      className="shrink-0 rounded-lg bg-[#23a55a] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1d8e4c]"
                    >
                      انضمام
                    </button>
                  </div>
                )}
              </div>
            </div>
            </React.Fragment>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Scroll to Latest Button */}
      {showScrollBottom && (
        <button
          type="button"
          onClick={() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="الانتقال إلى آخر الرسائل"
          className="absolute bottom-24 left-6 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/[0.12] bg-[#202024]/95 px-3 py-1.5 text-xs font-semibold text-[#f1f5f9] shadow-xl backdrop-blur-xs transition-transform hover:scale-105 hover:bg-[#5865f2]"
        >
          <ArrowDown className="h-3.5 w-3.5" />
          <span>أحدث الرسائل</span>
        </button>
      )}

      {/* Composer */}
      <div className="relative shrink-0 px-4 pt-1 pb-4 sm:px-5 sm:pb-5">
        {showEmojiPicker && (
          <ShopEmojiPicker
            ownedItems={ownedItems}
            onClose={() => setShowEmojiPicker(false)}
            onOpenShop={onOpenShop}
            onPick={(token) => setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token} `)}
          />
        )}
        {uploadError && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#da373c]/30 bg-[#da373c]/10 px-3 py-2 text-xs text-red-300">
            <span>{uploadError}</span>
            <button type="button" onClick={() => setUploadError(null)} className="text-red-200 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {preparing && (
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-[#202024] px-3 py-2 text-xs text-[#949ba4]">
            <Loader2 className="h-4 w-4 animate-spin text-[#5865f2]" />
            <span>جارٍ تجهيز الملف...</span>
          </div>
        )}

        {pendingAttachment && (
          <div className="mb-2 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#202024] p-2.5">
            {pendingAttachment.kind === 'image' ? (
              <img
                src={pendingAttachment.dataUrl}
                alt={pendingAttachment.name}
                className="h-14 w-14 shrink-0 rounded-lg object-cover ring-1 ring-white/[0.08]"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#5865f2]/20 text-[#99a5ff]">
                <FileText className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-white">
                {pendingAttachment.name}
              </div>
              <div className="text-[11px] text-[#949ba4]">
                {formatFileSize(pendingAttachment.size)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPendingAttachment(null)}
              aria-label="إزالة المرفق"
              className="rounded-lg p-1.5 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {recording ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-500/40 bg-[#22191c] px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
              <span className="text-xs font-bold text-red-200">جارٍ تسجيل رسالة صوتية...</span>
              <span className="font-mono text-xs font-semibold text-white tabular-nums">
                {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, '0')} / 1:00
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cancelVoiceNote}
                title="إلغاء التسجيل"
                aria-label="إلغاء التسجيل"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={stopAndSendVoiceNote}
                title="إرسال الرسالة الصوتية"
                aria-label="إرسال الرسالة الصوتية"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#23a55a] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#1d8e4c]"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>إرسال</span>
              </button>
            </div>
          </div>
        ) : (
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-[24px] border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 transition-colors focus-within:border-[#5865f2]/50"
        >
          <div className="flex shrink-0 items-center gap-1 pb-0.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="إرسال ملف (حتى 2 ميجابايت)"
              aria-label="إرسال ملف"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="إرسال صورة"
              aria-label="إرسال صورة"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowEmojiPicker((v) => !v)}
              title="إيموجيات مجلس الخاصة"
              aria-label="إيموجيات مجلس الخاصة"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <SmilePlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={startVoiceNote}
              disabled={sending || preparing}
              title="تسجيل رسالة صوتية"
              aria-label="تسجيل رسالة صوتية"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-[#23a55a] disabled:opacity-40"
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>

          <textarea
            ref={composerRef}
            value={draft}
            onChange={(e) => {
              const val = e.target.value;
              if (containsExternalEmoji(val)) {
                setUploadError('مسموح فقط بإيموجيات موقع مجلس الخاصة! الإيموجيات الخارجية ممنوعة.');
                setDraft(stripExternalEmojis(val));
                return;
              }
              setUploadError(null);
              setDraft(val);
            }}
            onPaste={handlePaste}
            maxLength={LIMITS.messageContentMax}
            rows={1}
            placeholder={`مراسلة @${otherName}`}
            onKeyDown={(e) => {
              if (enterToSend && e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              } else if (!enterToSend && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            className="chat-msg-text max-h-32 flex-1 resize-none bg-transparent py-1.5 leading-relaxed text-[#f1f5f9] placeholder-[#64748b] outline-none"
          />

          {draft.length > LIMITS.messageContentMax * 0.8 && (
            <span
              className={`mb-2 shrink-0 font-mono text-[10px] tabular-nums ${
                draft.length >= LIMITS.messageContentMax ? 'text-red-400' : 'text-[#8b96ad]'
              }`}
            >
              {LIMITS.messageContentMax - draft.length}
            </span>
          )}

          <button
            type="submit"
            disabled={(!draft.trim() && !pendingAttachment) || sending || preparing}
            aria-label="إرسال الرسالة"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5865f2] text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#202024] disabled:text-[#475569]"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <SendHorizontal className="h-4 w-4 rotate-180" />
            )}
          </button>
        </form>
        )}
      </div>

      {/* Image Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-h-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightbox.url}
              alt={lightbox.name}
              className="max-h-[82vh] w-auto rounded-xl shadow-2xl"
            />
            <div className="mt-3 flex items-center justify-between gap-4 text-xs text-[#dbdee1]">
              <span className="truncate">{lightbox.name}</span>
              <div className="flex items-center gap-2">
                <a
                  href={lightbox.url}
                  download={lightbox.name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#5865f2] px-3 py-1.5 font-semibold text-white hover:bg-[#4752c4]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تحميل</span>
                </a>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="rounded-lg bg-[#2a2a2f] px-3 py-1.5 font-semibold text-white hover:bg-[#35353b]"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
