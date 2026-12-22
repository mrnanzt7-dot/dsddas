import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Bold,
  Check,
  Code2,
  Copy,
  Hash,
  Pencil,
  Pin,
  PinOff,
  Reply,
  Search,
  SendHorizontal,
  SmilePlus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ChannelDoc,
  ChannelMessageDoc,
  formatDayDividerLabel,
  formatMessageTime,
  formatShortTime,
  getMessageDayKey,
  LIMITS,
  MemberRole,
  REACTION_EMOJIS,
  REACTION_KEYS,
  ReactionKey,
} from '../types/chat';
import { useSiteAdmin } from '../lib/adminContext';
import { containsExternalEmoji, stripExternalEmojis } from '../lib/shopCatalog';
import { AdminCrownBadge } from './AdminBadge';
import { Avatar } from './Avatar';
import { MessageContent } from './MessageContent';
import { ShopEmojiPicker } from './ShopEmojiPicker';

interface ChatAreaProps {
  channel: ChannelDoc;
  messages: ChannelMessageDoc[];
  currentUserId: string;
  myRole: MemberRole | null;
  showMemberList: boolean;
  onToggleMemberList: () => void;
  onSendMessage: (content: string, replyTo?: { id: string; author: string; preview: string }) => Promise<void>;
  onEditMessage: (messageId: string, content: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onTogglePin: (messageId: string, nextPinned: boolean) => Promise<void>;
  onToggleReaction: (messageId: string, key: ReactionKey, currentlyReacted: boolean) => Promise<void>;
  loading: boolean;
  ownedItems?: string[];
  themeClass?: string;
  onOpenShop?: () => void;
  enterToSend?: boolean;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  channel,
  messages,
  currentUserId,
  myRole,
  showMemberList,
  onToggleMemberList,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onTogglePin,
  onToggleReaction,
  loading,
  ownedItems = ['emoji_hi'],
  themeClass = 'bg-[#1a1a1e]',
  onOpenShop,
  enterToSend = true,
}) => {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChannelMessageDoc | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [pickerForId, setPickerForId] = useState<string | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiWarning, setEmojiWarning] = useState<string | null>(null);
  const [showPins, setShowPins] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [showFormatBar, setShowFormatBar] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const { siteAdminUid, siteAdminLabel } = useSiteAdmin();

  const canModerate = myRole === 'owner' || myRole === 'admin';

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.pinned),
    [messages]
  );

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return messages;
    return messages.filter(
      (m) =>
        m.content.toLowerCase().includes(q) ||
        m.authorName.toLowerCase().includes(q)
    );
  }, [messages, searchQuery]);

  useEffect(() => {
    const el = feedRef.current;
    const isNearBottom = !el || el.scrollHeight - el.scrollTop - el.clientHeight < 180;
    if (isNearBottom) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, channel.id]);

  useEffect(() => {
    setReplyTo(null);
    setEditingId(null);
    setPickerForId(null);
    setSearchQuery('');
    setShowScrollBottom(false);
    try {
      const saved = window.localStorage.getItem(`majlis_draft_ch_${channel.id}`) || '';
      setDraft(saved);
    } catch {
      setDraft('');
    }
  }, [channel.id]);

  useEffect(() => {
    try {
      const key = `majlis_draft_ch_${channel.id}`;
      if (draft.trim()) {
        window.localStorage.setItem(key, draft);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // ignore quota errors
    }
  }, [channel.id, draft]);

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

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    if (containsExternalEmoji(text)) {
      setEmojiWarning('مسموح فقط بإيموجيات موقع مجلس الخاصة! الإيموجيات الخارجية من لوحة المفاتيح غير مسموح بها.');
      return;
    }
    setEmojiWarning(null);
    setSending(true);
    try {
      await onSendMessage(
        text,
        replyTo
          ? {
              id: replyTo.id,
              author: replyTo.authorName,
              preview: replyTo.content.slice(0, LIMITS.replyPreviewMax),
            }
          : undefined
      );
      setDraft('');
      setReplyTo(null);
    } finally {
      setSending(false);
    }
  };

  const handleSaveEdit = async (messageId: string) => {
    const text = editDraft.trim();
    if (!text) return;
    if (containsExternalEmoji(text)) {
      setEmojiWarning('مسموح فقط بإيموجيات موقع مجلس الخاصة!');
      return;
    }
    await onEditMessage(messageId, text);
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <div className={`relative flex min-w-0 flex-1 flex-col overflow-hidden md:rounded-[24px] md:border md:border-white/[0.06] ${themeClass}`}>
      {/* Channel Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#1a1a1e]/80 px-5 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#5865f2]/15 text-[#a5b4fc]">
            <Hash className="h-4 w-4" />
          </span>
          <h1 className="truncate font-display text-[15px] font-bold text-[#f1f5f9] whitespace-nowrap shrink-0">
            {channel.name}
          </h1>
          {channel.topic && (
            <>
              <span className="hidden h-4 w-px bg-white/[0.1] sm:inline-block" aria-hidden="true" />
              <p className="hidden truncate text-xs text-[#64748b] sm:block">{channel.topic}</p>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => {
              setShowPins((v) => !v);
              setShowSearch(false);
            }}
            title="الرسائل المثبتة"
            aria-label="الرسائل المثبتة"
            className={`relative flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs transition-colors whitespace-nowrap shrink-0 ${
              showPins
                ? 'bg-[#2a2a2f] text-white'
                : 'text-[#8b96ad] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Pin className="h-4 w-4" />
            {pinnedMessages.length > 0 && (
              <span className="font-mono text-[11px] tabular-nums">{pinnedMessages.length}</span>
            )}
          </button>

          <button
            onClick={() => {
              setShowSearch((v) => !v);
              setShowPins(false);
            }}
            title="بحث في الرسائل"
            aria-label="بحث في الرسائل"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              showSearch
                ? 'bg-[#2a2a2f] text-white'
                : 'text-[#8b96ad] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            onClick={onToggleMemberList}
            title="قائمة الأعضاء"
            aria-label="قائمة الأعضاء"
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
              showMemberList
                ? 'bg-[#2a2a2f] text-white'
                : 'text-[#8b96ad] hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Search Bar Strip */}
      {showSearch && (
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#121214] px-5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث داخل رسائل هذه القناة..."
            className="flex-1 bg-transparent text-xs text-[#f1f5f9] placeholder-[#64748b] outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-[#94a3b8] hover:text-white"
            >
              مسح
            </button>
          )}
        </div>
      )}

      {/* Pinned Messages Panel */}
      {showPins && (
        <div className="max-h-56 overflow-y-auto border-b border-white/[0.06] bg-[#121214] px-5 py-3 custom-scroll">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#f1f5f9]">الرسائل المثبتة</h3>
            <button
              onClick={() => setShowPins(false)}
              className="text-[#64748b] hover:text-white"
              aria-label="إغلاق المثبتات"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {pinnedMessages.length === 0 ? (
            <p className="text-xs text-[#64748b]">لا توجد رسائل مثبتة في هذه القناة بعد.</p>
          ) : (
            <div className="space-y-2">
              {pinnedMessages.map((pm) => (
                <div
                  key={pm.id}
                  className="rounded-xl bg-[#202024] p-3 text-xs ring-1 ring-white/[0.06]"
                >
                  <div className="mb-1 flex items-center justify-between text-[#64748b]">
                    <span className="font-semibold text-[#f1f5f9]">{pm.authorName}</span>
                    <span className="font-mono text-[10px] tabular-nums">
                      {formatMessageTime(pm.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-[#cbd5e1]">{pm.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={feedRef}
        onScroll={handleFeedScroll}
        className="custom-scroll relative flex-1 overflow-y-auto px-4 py-5 sm:px-5"
      >
        {/* Channel Intro */}
        <div className="mb-6 border-b border-white/[0.06] pb-5">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5865f2]/15 text-[#a5b4fc] ring-1 ring-[#5865f2]/25">
            <Hash className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#f1f5f9]">
            مرحباً بك في #{channel.name}
          </h2>
          <p className="mt-1 text-sm text-[#8b96ad]">
            {channel.topic || `هذه بداية المحادثة في قناة #${channel.name}.`}
          </p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-start gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-white/[0.06]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-28 rounded bg-white/[0.06]" />
                  <div className="h-3 w-2/3 rounded bg-white/[0.04]" />
                </div>
              </div>
            ))}
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#6c7589]">
            {searchQuery
              ? 'لا توجد نتائج مطابقة لبحثك.'
              : 'لا توجد رسائل بعد. ابدأ المحادثة بإرسال أول رسالة بالأسفل.'}
          </div>
        ) : (
          <div className="space-y-0.5">
            {visibleMessages.map((msg, idx) => {
              const prev = idx > 0 ? visibleMessages[idx - 1] : null;
              const prevTime = prev?.createdAt?.toMillis?.() || 0;
              const curTime = msg.createdAt?.toMillis?.() || 0;
              const dayKey = getMessageDayKey(msg.createdAt);
              const prevDayKey = prev ? getMessageDayKey(prev.createdAt) : '';
              const showDayDivider = Boolean(dayKey && dayKey !== prevDayKey);
              const isGrouped =
                !showDayDivider &&
                Boolean(prev) &&
                !msg.replyToId &&
                prev?.authorId === msg.authorId &&
                curTime > 0 &&
                prevTime > 0 &&
                curTime - prevTime < 5 * 60 * 1000;

              const isAuthor = msg.authorId === currentUserId;
              const isEditing = editingId === msg.id;

              const activeReactions = REACTION_KEYS.map((key) => ({
                key,
                users: Array.isArray(msg.reactions?.[key]) ? msg.reactions[key]! : [],
              })).filter((r) => r.users.length > 0);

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
                  className={`chat-msg-row group animate-message-in relative rounded-2xl px-3 py-1 transition-colors hover:bg-[#181d2a] ${
                    isGrouped ? 'pt-0.5' : 'mt-3 pt-1.5'
                  } ${msg.pinned ? 'bg-[#5865f2]/[0.08] ring-1 ring-[#5865f2]/20' : ''}`}
                >
                  {/* Hover / Focus Action Bar */}
                  {!isEditing && (
                    <div className="pointer-events-none absolute -top-3.5 left-3 z-10 flex items-center gap-0.5 rounded-xl border border-white/[0.08] bg-[#202024] p-1 opacity-0 shadow-lg transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100">
                      <button
                        onClick={() =>
                          setPickerForId(pickerForId === msg.id ? null : msg.id)
                        }
                        title="إضافة تفاعل"
                        aria-label="إضافة تفاعل"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
                      >
                        <SmilePlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => setReplyTo(msg)}
                        title="رد على الرسالة"
                        aria-label="رد على الرسالة"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
                      >
                        <Reply className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        title="نسخ النص"
                        aria-label="نسخ النص"
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-[#23a55a]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      {canModerate && (
                        <button
                          onClick={() => onTogglePin(msg.id, !msg.pinned)}
                          title={msg.pinned ? 'إلغاء التثبيت' : 'تثبيت الرسالة'}
                          aria-label={msg.pinned ? 'إلغاء التثبيت' : 'تثبيت الرسالة'}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
                        >
                          {msg.pinned ? (
                            <PinOff className="h-3.5 w-3.5" />
                          ) : (
                            <Pin className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      {isAuthor && (
                        <button
                          onClick={() => {
                            setEditingId(msg.id);
                            setEditDraft(msg.content);
                          }}
                          title="تعديل"
                          aria-label="تعديل"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-white/[0.08] hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {(isAuthor || canModerate) && (
                        <button
                          onClick={() => onDeleteMessage(msg.id)}
                          title="حذف"
                          aria-label="حذف"
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#94a3b8] hover:bg-red-500/15 hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Quick Reaction Picker */}
                  {pickerForId === msg.id && (
                    <div className="absolute top-6 left-3 z-20 flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#202024] p-1.5 shadow-xl">
                      {REACTION_KEYS.map((key) => {
                        const reacted = Boolean(msg.reactions?.[key]?.includes(currentUserId));
                        return (
                          <button
                            key={key}
                            onClick={() => {
                              setPickerForId(null);
                              onToggleReaction(msg.id, key, reacted);
                            }}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg text-base transition-colors hover:bg-white/[0.1] ${
                              reacted ? 'bg-[#5865f2]/25' : ''
                            }`}
                          >
                            {REACTION_EMOJIS[key]}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Reply Reference */}
                  {msg.replyToId && (
                    <div className="mb-1 mr-12 flex items-center gap-1.5 text-[11px] text-[#8f98ab]">
                      <Reply className="h-3 w-3 shrink-0 rotate-180 text-[#6c7589]" />
                      <span className="font-semibold text-[#c7cdd9]">{msg.replyToAuthor}</span>
                      <span className="truncate">{msg.replyToPreview}</span>
                    </div>
                  )}

                  <div className="flex items-start gap-3">
                    {isGrouped ? (
                      <span className="w-10 shrink-0 pt-0.5 text-center font-mono text-[10px] tabular-nums text-[#6c7589] opacity-0 transition-opacity group-hover:opacity-100">
                        {formatShortTime(msg.createdAt)}
                      </span>
                    ) : (
                      <Avatar
                        src={msg.authorAvatar}
                        name={msg.authorName}
                        size="md"
                        className="mt-0.5"
                        isAdmin={Boolean(siteAdminUid && msg.authorId === siteAdminUid)}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      {!isGrouped && (
                        <div className="mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span
                            className={`text-[14px] font-semibold ${
                              siteAdminUid && msg.authorId === siteAdminUid
                                ? 'text-amber-200'
                                : 'text-white'
                            }`}
                          >
                            {msg.authorName}
                          </span>
                          {siteAdminUid && msg.authorId === siteAdminUid && (
                            <AdminCrownBadge label={siteAdminLabel} compact />
                          )}
                          <span className="font-mono text-[11px] tabular-nums text-[#6c7589]">
                            {formatMessageTime(msg.createdAt)}
                          </span>
                          {msg.pinned && (
                            <span className="text-[11px] text-[#8b95ff]">· مثبّتة</span>
                          )}
                        </div>
                      )}

                      {isEditing ? (
                        <div className="mt-1 space-y-2">
                          <textarea
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            maxLength={LIMITS.messageContentMax}
                            rows={2}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSaveEdit(msg.id);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="w-full resize-none rounded-xl bg-[#222226] p-2.5 text-sm text-white outline-none ring-1 ring-[#5865f2]"
                          />
                          <div className="flex items-center gap-2 text-xs">
                            <button
                              onClick={() => handleSaveEdit(msg.id)}
                              className="rounded-lg bg-[#5865f2] px-3 py-1 font-medium text-white hover:bg-[#4752c4]"
                            >
                              حفظ التعديل
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="rounded-lg px-3 py-1 text-[#94a3b8] hover:text-white"
                            >
                              إلغاء
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.6] text-[#e2e8f0]">
                          <MessageContent text={msg.content} className="inline" />
                          {msg.edited && (
                            <span className="mr-1.5 text-[10px] text-[#64748b]">(معدّلة)</span>
                          )}
                        </div>
                      )}

                      {/* Reactions Row */}
                      {activeReactions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {activeReactions.map(({ key, users }) => {
                            const reacted = users.includes(currentUserId);
                            return (
                              <button
                                key={key}
                                onClick={() => onToggleReaction(msg.id, key, reacted)}
                                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs transition-colors ${
                                  reacted
                                    ? 'border-[#5865f2]/60 bg-[#5865f2]/20 text-[#e0e7ff]'
                                    : 'border-white/[0.08] bg-[#202024] text-[#cbd5e1] hover:border-white/[0.18]'
                                }`}
                              >
                                <span>{REACTION_EMOJIS[key]}</span>
                                <span className="font-mono text-[11px] tabular-nums">
                                  {users.length}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                </React.Fragment>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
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
        {emojiWarning && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#da373c]/30 bg-[#da373c]/15 px-3 py-2 text-xs text-red-200">
            <span>{emojiWarning}</span>
            <button type="button" onClick={() => setEmojiWarning(null)} className="hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showEmojiPicker && (
          <ShopEmojiPicker
            ownedItems={ownedItems}
            onClose={() => setShowEmojiPicker(false)}
            onOpenShop={onOpenShop}
            onPick={(token) => setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${token} `)}
          />
        )}

        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-t-2xl border border-b-0 border-white/[0.08] bg-[#121214] px-4 py-2 text-xs text-[#8b96ad]">
            <div className="flex min-w-0 items-center gap-1.5">
              <span>الرد على</span>
              <span className="font-semibold text-[#f1f5f9]">{replyTo.authorName}</span>
              <span className="truncate text-[#64748b]">— {replyTo.content}</span>
            </div>
            <button
              onClick={() => setReplyTo(null)}
              className="text-[#8b96ad] hover:text-white"
              aria-label="إلغاء الرد"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showFormatBar && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-white/[0.06] bg-[#16161b] px-3 py-2 text-[11px] text-[#94a3b8]">
            <button
              type="button"
              onClick={() => {
                setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}**نص عريض** `);
                composerRef.current?.focus();
              }}
              className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 text-[#e2e8f0] hover:bg-[#5865f2] hover:text-white"
            >
              <Bold className="h-3 w-3" />
              <span>**عريض**</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}\`كود\` `);
                composerRef.current?.focus();
              }}
              className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-1 font-mono text-[#e2e8f0] hover:bg-[#5865f2] hover:text-white"
            >
              <Code2 className="h-3 w-3" />
              <span>`كود`</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@`);
                composerRef.current?.focus();
              }}
              className="rounded-md bg-white/[0.06] px-2 py-1 font-semibold text-[#c7d2fe] hover:bg-[#5865f2] hover:text-white"
            >
              @منشن
            </button>
            <span className="mr-auto hidden text-[10.5px] text-[#64748b] sm:inline">
              الروابط تصبح قابلة للنقر تلقائياً
            </span>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className={`flex items-end gap-2 border border-white/[0.08] bg-[#222226] px-3.5 py-2.5 transition-colors focus-within:border-[#5865f2]/50 ${
            replyTo ? 'rounded-b-[24px]' : 'rounded-[24px]'
          }`}
        >
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            title="إيموجيات مجلس الخاصة"
            aria-label="إيموجيات مجلس الخاصة"
            className="mb-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <SmilePlus className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowFormatBar((v) => !v)}
            title="خيارات تنسيق النص"
            aria-label="خيارات تنسيق النص"
            className={`mb-0.5 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors sm:flex ${
              showFormatBar
                ? 'bg-[#5865f2]/20 text-[#a5b4fc]'
                : 'text-[#949ba4] hover:bg-white/[0.08] hover:text-white'
            }`}
          >
            <Bold className="h-4 w-4" />
          </button>
          <textarea
            ref={composerRef}
            value={draft}
            onChange={(e) => {
              const val = e.target.value;
              if (containsExternalEmoji(val)) {
                setEmojiWarning('مسموح فقط بإيموجيات موقع مجلس الخاصة! الإيموجيات الخارجية ممنوعة.');
                setDraft(stripExternalEmojis(val));
                return;
              }
              setEmojiWarning(null);
              setDraft(val);
            }}
            maxLength={LIMITS.messageContentMax}
            rows={1}
            placeholder={`مراسلة #${channel.name}`}
            onKeyDown={(e) => {
              if (enterToSend && e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              } else if (!enterToSend && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            className="max-h-32 flex-1 resize-none bg-transparent py-1.5 text-[14.5px] leading-relaxed text-[#f1f5f9] placeholder-[#64748b] outline-none"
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
            disabled={!draft.trim() || sending}
            aria-label="إرسال الرسالة"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5865f2] text-white transition-colors hover:bg-[#4752c4] disabled:cursor-not-allowed disabled:bg-[#202024] disabled:text-[#475569]"
          >
            <SendHorizontal className="h-4 w-4 rotate-180" />
          </button>
        </form>
      </div>
    </div>
  );
};
