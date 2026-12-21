import React, { useEffect, useRef, useState } from 'react';
import {
  HeadphoneOff,
  Headphones,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneCall,
  PhoneOff,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { CallSessionDoc } from '../types/chat';
import { Avatar } from './Avatar';

interface CallOverlayProps {
  currentUserId: string;
  incomingCall: CallSessionDoc | null;
  outgoingCall: CallSessionDoc | null;
  activeDmCall: CallSessionDoc | null;
  dmRemoteStream: MediaStream | null;
  dmRemoteVideoStream?: MediaStream | null;
  dmLocalCameraStream?: MediaStream | null;
  dmCameraEnabled?: boolean;
  dmCameraError?: string | null;
  dmConnectionState: RTCPeerConnectionState;
  dmDurationSec: number;
  dmAudioBlocked: boolean;
  dmMicError: string | null;
  muted: boolean;
  deafened: boolean;
  onAcceptIncoming: (call: CallSessionDoc, withVideo?: boolean) => void;
  onDeclineIncoming: (call: CallSessionDoc) => void;
  onCancelOutgoing: (call: CallSessionDoc) => void;
  onEndActiveCall: (call: CallSessionDoc) => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onToggleCamera?: () => void;
  onClearCameraError?: () => void;
  onAudioBlocked: () => void;
  onUnlockAudio: () => void;
}

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function isVideoCallSession(call: CallSessionDoc | null): boolean {
  return Boolean(call && call.type === 'dm' && call.channelName === 'video');
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  currentUserId,
  incomingCall,
  outgoingCall,
  activeDmCall,
  dmRemoteStream,
  dmRemoteVideoStream = null,
  dmLocalCameraStream = null,
  dmCameraEnabled = false,
  dmCameraError = null,
  dmConnectionState,
  dmDurationSec,
  dmAudioBlocked,
  dmMicError,
  muted,
  deafened,
  onAcceptIncoming,
  onDeclineIncoming,
  onCancelOutgoing,
  onEndActiveCall,
  onToggleMute,
  onToggleDeafen,
  onToggleCamera,
  onClearCameraError,
  onAudioBlocked,
  onUnlockAudio,
}) => {
  const [expanded, setExpanded] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  const hasAnyVideo = Boolean(dmRemoteVideoStream || (dmCameraEnabled && dmLocalCameraStream));

  useEffect(() => {
    if (!activeDmCall) {
      setExpanded(false);
    } else if (isVideoCallSession(activeDmCall)) {
      setExpanded(true);
    }
  }, [activeDmCall?.id]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (dmRemoteStream) {
      el.srcObject = dmRemoteStream;
      el.muted = deafened;
      el.play().catch(() => {
        onAudioBlocked();
      });
    } else {
      el.srcObject = null;
    }
  }, [dmRemoteStream, deafened, onAudioBlocked]);

  useEffect(() => {
    const el = remoteVideoRef.current;
    if (!el) return;
    if (dmRemoteVideoStream) {
      el.srcObject = dmRemoteVideoStream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [dmRemoteVideoStream, expanded]);

  useEffect(() => {
    const el = localVideoRef.current;
    if (!el) return;
    if (dmCameraEnabled && dmLocalCameraStream) {
      el.srcObject = dmLocalCameraStream;
      el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [dmCameraEnabled, dmLocalCameraStream, dmRemoteVideoStream, expanded]);

  const handleUnlock = () => {
    const el = audioRef.current;
    if (el) {
      el.muted = deafened;
      el.play()
        .then(() => onUnlockAudio())
        .catch(() => {});
    } else {
      onUnlockAudio();
    }
  };

  const activePeerName = activeDmCall
    ? activeDmCall.callerId === currentUserId
      ? activeDmCall.calleeName
      : activeDmCall.callerName
    : '';
  const activePeerAvatar = activeDmCall
    ? activeDmCall.callerId === currentUserId
      ? activeDmCall.calleeAvatar
      : activeDmCall.callerAvatar
    : '';

  const incomingIsVideo = isVideoCallSession(incomingCall);
  const outgoingIsVideo = isVideoCallSession(outgoingCall);

  const isExpandedView = Boolean(activeDmCall && expanded && hasAnyVideo);

  return (
    <>
      <audio ref={audioRef} autoPlay playsInline className="hidden" />

      {/* Incoming Call / Video Call / Server Voice Invite Modal */}
      {incomingCall && (
        <div className="fixed inset-x-0 top-12 z-[65] flex justify-center px-4 pointer-events-none">
          <div
            className={`pointer-events-auto flex w-full max-w-sm flex-col items-center rounded-2xl border bg-[#1f1f23] p-6 text-center shadow-2xl ${
              incomingIsVideo ? 'border-[#5865f2]/50' : 'border-white/[0.1]'
            }`}
          >
            <div className="relative mb-3">
              <div
                className={`absolute -inset-2 animate-ping rounded-full ${
                  incomingIsVideo ? 'bg-[#5865f2]/30' : 'bg-[#23a55a]/25'
                }`}
              />
              <Avatar
                src={incomingCall.callerAvatar}
                name={incomingCall.callerName}
                size="xl"
                className={`relative ring-2 ${
                  incomingIsVideo ? 'ring-[#5865f2]' : 'ring-[#23a55a]'
                }`}
              />
            </div>

            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide ${
                incomingIsVideo ? 'text-[#a5b4fc]' : 'text-[#23a55a]'
              }`}
            >
              {incomingIsVideo && <Video className="h-3.5 w-3.5" />}
              <span>
                {incomingCall.type === 'server_invite'
                  ? 'دعوة للانضمام إلى مكالمة'
                  : incomingIsVideo
                    ? 'مكالمة فيديو واردة...'
                    : 'مكالمة صوتية واردة...'}
              </span>
            </div>
            <h3 className="mt-1 font-display text-lg font-bold text-white">
              {incomingCall.callerName}
            </h3>
            {incomingCall.type === 'server_invite' && (
              <p className="mt-1 text-xs text-[#949ba4]">
                {incomingCall.serverName} · {incomingCall.channelName}
              </p>
            )}

            <div className="mt-5 flex w-full items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onDeclineIncoming(incomingCall)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#da373c] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#b82d31]"
                title="رفض"
                aria-label="رفض المكالمة"
              >
                <PhoneOff className="h-5 w-5" />
              </button>

              {incomingIsVideo && (
                <button
                  type="button"
                  onClick={() => onAcceptIncoming(incomingCall, true)}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-[#5865f2] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#4752c4]"
                  title="رد بالفيديو"
                  aria-label="رد على مكالمة الفيديو"
                >
                  <Video className="h-5 w-5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onAcceptIncoming(incomingCall, false)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#23a55a] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#1d8e4c]"
                title={
                  incomingCall.type === 'server_invite'
                    ? 'انضمام للمكالمة'
                    : incomingIsVideo
                      ? 'رد صوتي فقط'
                      : 'رد'
                }
                aria-label={
                  incomingCall.type === 'server_invite'
                    ? 'انضمام للمكالمة'
                    : incomingIsVideo
                      ? 'رد صوتي فقط'
                      : 'رد على المكالمة'
                }
              >
                <PhoneCall className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outgoing Ringing Toast */}
      {outgoingCall && outgoingCall.status === 'ringing' && !activeDmCall && (
        <div className="fixed bottom-4 left-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#1f1f23] px-4 py-3 shadow-2xl sm:bottom-5 sm:left-5">
          <div className="relative">
            <div
              className={`absolute -inset-1 animate-pulse rounded-full ${
                outgoingIsVideo ? 'bg-[#5865f2]/50' : 'bg-[#23a55a]/40'
              }`}
            />
            <Avatar
              src={outgoingCall.calleeAvatar}
              name={outgoingCall.calleeName}
              size="md"
              className="relative"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{outgoingCall.calleeName}</div>
            <div className="flex items-center gap-1 text-xs text-[#949ba4]">
              {outgoingIsVideo && <Video className="h-3 w-3 text-[#a5b4fc]" />}
              <span>
                {outgoingCall.type === 'server_invite'
                  ? 'تم إرسال دعوة المكالمة...'
                  : outgoingIsVideo
                    ? 'جارٍ اتصال فيديو...'
                    : 'جارٍ الاتصال...'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCancelOutgoing(outgoingCall)}
            className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#da373c] text-white hover:bg-[#b82d31]"
            title="إلغاء المكالمة"
            aria-label="إلغاء المكالمة"
          >
            {outgoingCall.type === 'server_invite' ? (
              <X className="h-4 w-4" />
            ) : (
              <PhoneOff className="h-4 w-4" />
            )}
          </button>
        </div>
      )}

      {/* Active 1-on-1 DM Voice & Video Call (Compact Dock or Expanded Full View) */}
      {activeDmCall && (
        <>
          {isExpandedView && (
            <div
              className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-sm"
              onClick={() => setExpanded(false)}
              aria-hidden="true"
            />
          )}
          <div
            className={
              isExpandedView
                ? 'fixed inset-3 z-[60] flex flex-col overflow-hidden rounded-2xl border border-white/[0.12] bg-[#14151a] p-3 shadow-2xl sm:inset-8 sm:p-4'
                : `fixed bottom-4 left-4 z-50 max-w-[calc(100vw-2rem)] rounded-2xl border border-[#23a55a]/30 bg-[#1f1f23] p-3.5 shadow-2xl transition-all sm:bottom-5 sm:left-5 ${
                    hasAnyVideo ? 'w-[340px] sm:w-[390px]' : 'w-[310px]'
                  }`
            }
          >
            {hasAnyVideo && (
              <div
                className={`relative overflow-hidden rounded-xl bg-black ring-1 ring-white/10 ${
                  isExpandedView ? 'mb-3 flex-1 min-h-0' : 'mb-3 aspect-video w-full'
                }`}
              >
                {dmRemoteVideoStream ? (
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full ${isExpandedView ? 'object-contain' : 'object-cover'}`}
                  />
                ) : (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    playsInline
                    muted
                    className={`h-full w-full -scale-x-100 ${
                      isExpandedView ? 'object-contain' : 'object-cover'
                    }`}
                  />
                )}

                {dmRemoteVideoStream && dmCameraEnabled && dmLocalCameraStream && (
                  <div
                    className={`absolute right-3 bottom-3 overflow-hidden rounded-xl bg-black shadow-2xl ring-2 ring-white/25 ${
                      isExpandedView ? 'h-28 w-40 sm:h-36 sm:w-52' : 'h-20 w-28'
                    }`}
                  >
                    <video
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full -scale-x-100 object-cover"
                    />
                  </div>
                )}

                <div className="pointer-events-none absolute top-2.5 right-2.5 rounded-md bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  {dmRemoteVideoStream ? activePeerName : 'كاميرتك'}
                </div>

                <button
                  type="button"
                  onClick={() => setExpanded((v) => !v)}
                  title={isExpandedView ? 'تصغير' : 'تكبير'}
                  aria-label={isExpandedView ? 'تصغير شاشة الفيديو' : 'تكبير شاشة الفيديو'}
                  className="absolute top-2.5 left-2.5 flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-xs transition-colors hover:bg-black/85"
                >
                  {isExpandedView ? (
                    <Minimize2 className="h-4 w-4" />
                  ) : (
                    <Maximize2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            )}

            <div className="flex shrink-0 items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Avatar
                  src={activePeerAvatar}
                  name={activePeerName}
                  size="md"
                  status="online"
                  ringColor="border-[#1f1f23]"
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{activePeerName}</div>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#23a55a]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#23a55a]" />
                    <span>
                      {dmConnectionState === 'connected'
                        ? `متصل · ${formatDuration(dmDurationSec)}`
                        : dmConnectionState === 'failed'
                          ? 'فشل الاتصال الصوتي'
                          : 'جارٍ ربط الاتصال...'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onEndActiveCall(activeDmCall)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#da373c] text-white hover:bg-[#b82d31]"
                title="إنهاء المكالمة"
                aria-label="إنهاء المكالمة"
              >
                <PhoneOff className="h-4 w-4" />
              </button>
            </div>

            {dmCameraError && (
              <div className="mt-2 flex shrink-0 items-center justify-between gap-2 rounded-lg bg-[#da373c]/15 px-2.5 py-1.5 text-[11px] text-red-300">
                <span>{dmCameraError}</span>
                {onClearCameraError && (
                  <button
                    type="button"
                    onClick={onClearCameraError}
                    aria-label="إغلاق التنبيه"
                    className="shrink-0 text-red-200/80 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            )}

            {dmMicError && (
              <div className="mt-2 shrink-0 rounded-lg bg-[#da373c]/15 px-2.5 py-1.5 text-[11px] text-red-300">
                {dmMicError}
              </div>
            )}

            {dmAudioBlocked && (
              <button
                type="button"
                onClick={handleUnlock}
                className="mt-2 flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#5865f2] py-1.5 text-xs font-semibold text-white hover:bg-[#4752c4]"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>تفعيل سماع الصوت</span>
              </button>
            )}

            <div className="mt-3 flex shrink-0 items-center justify-center gap-2 border-t border-white/[0.06] pt-2.5">
              <button
                type="button"
                onClick={onToggleMute}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  muted || deafened
                    ? 'bg-[#da373c]/20 text-[#f23f43]'
                    : 'bg-[#2a2a2f] text-[#dbdee1] hover:bg-[#35353b]'
                }`}
              >
                {muted || deafened ? (
                  <MicOff className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
                <span>{muted || deafened ? 'مكتوم' : 'المايك'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleDeafen}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                  deafened
                    ? 'bg-[#da373c]/20 text-[#f23f43]'
                    : 'bg-[#2a2a2f] text-[#dbdee1] hover:bg-[#35353b]'
                }`}
              >
                {deafened ? (
                  <HeadphoneOff className="h-3.5 w-3.5" />
                ) : (
                  <Headphones className="h-3.5 w-3.5" />
                )}
                <span>{deafened ? 'مكتوم' : 'السماعة'}</span>
              </button>
              {onToggleCamera && (
                <button
                  type="button"
                  onClick={onToggleCamera}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                    dmCameraEnabled
                      ? 'bg-[#23a55a] text-white hover:bg-[#1d8e4c]'
                      : 'bg-[#2a2a2f] text-[#dbdee1] hover:bg-[#35353b]'
                  }`}
                >
                  {dmCameraEnabled ? (
                    <Video className="h-3.5 w-3.5" />
                  ) : (
                    <VideoOff className="h-3.5 w-3.5" />
                  )}
                  <span>{dmCameraEnabled ? 'إيقاف' : 'كاميرا'}</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};
