import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Download,
  FileText,
  Gift,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  Paperclip,
  PhoneCall,
  SendHorizontal,
  SmilePlus,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { formatFileSize, prepareAttachmentFile, PreparedAttachment } from '../lib/attachments';
import { loadDmAttachmentDataUrl } from '../lib/firestoreActions';
import { getGiftMeta, GiftKind, loadClaimedGiftCodes, parseGiftToken } from '../lib/preferences';
import { containsExternalEmoji, stripExternalEmojis } from '../lib/shopCatalog';
import { DmMessageDoc, DmThreadDoc, formatMessageTime, LIMITS } from '../types/chat';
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
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<PreparedAttachment | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<{ url: string; name: string } | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [claimedCodes, setClaimedCodes] = useState<string[]>(() => loadClaimedGiftCodes(currentUserId));
  const [claimingCode, setClaimingCode] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, thread?.id]);

  useEffect(() => {
    setPendingAttachment(null);
    setUploadError(null);
  }, [thread?.id]);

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
      className={`relative flex min-w-0 flex-1 flex-col ${themeClass}`}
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
          <Avatar src={otherAvatar} name={otherName} size="xs" status="online" ringColor="border-[#1a1a1e]" />
          <h1 className="truncate font-display text-[15px] font-bold text-[#f1f5f9]">{otherName}</h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={isCallingThisFriend}
            onClick={() =>
              onCallFriend({
                uid: otherId,
                displayName: otherName,
                photoURL: otherAvatar,
                threadId: thread.id,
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

      {/* Messages */}
      <div className="custom-scroll flex-1 overflow-y-auto px-5 py-5">
        <div className="mb-6 border-b border-white/[0.06] pb-5">
          <Avatar src={otherAvatar} name={otherName} size="xl" />
          <h2 className="mt-3 font-display text-2xl font-bold text-[#f1f5f9]">{otherName}</h2>
          <p className="mt-1 text-sm text-[#8b96ad]">
            هذه بداية محادثتك الخاصة مع {otherName}. يمكنك إرسال الصور والملفات أو الاتصال به صوتياً.
          </p>
        </div>

        <div className="space-y-3">
          {messages.map((msg) => {
            const gift = msg.content ? parseGiftToken(msg.content) : null;
            const giftMeta = gift ? getGiftMeta(gift.kind) : null;
            const isGiftMine = msg.authorId === currentUserId;
            const isGiftClaimed = gift ? claimedCodes.includes(gift.code) : false;

            return (
            <div
              key={msg.id}
              className="chat-msg-row animate-message-in flex items-start gap-3 rounded-xl px-2 py-1 hover:bg-[#242429]/60"
            >
              <Avatar src={msg.authorAvatar} name={msg.authorName} size="md" className="mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[14px] font-semibold text-[#f1f5f9]">{msg.authorName}</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#64748b]">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>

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
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="relative shrink-0 px-5 pt-1 pb-5">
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

        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 rounded-2xl border border-white/[0.08] bg-[#222226] px-3 py-2 transition-colors focus-within:border-[#5865f2]/50"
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
          </div>

          <textarea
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
