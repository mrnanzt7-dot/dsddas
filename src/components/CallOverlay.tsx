import React, { useEffect, useRef } from 'react';
import {
  HeadphoneOff,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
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
  dmConnectionState: RTCPeerConnectionState;
  dmDurationSec: number;
  dmAudioBlocked: boolean;
  dmMicError: string | null;
  muted: boolean;
  deafened: boolean;
  onAcceptIncoming: (call: CallSessionDoc) => void;
  onDeclineIncoming: (call: CallSessionDoc) => void;
  onCancelOutgoing: (call: CallSessionDoc) => void;
  onEndActiveCall: (call: CallSessionDoc) => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onAudioBlocked: () => void;
  onUnlockAudio: () => void;
}

function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const CallOverlay: React.FC<CallOverlayProps> = ({
  currentUserId,
  incomingCall,
  outgoingCall,
  activeDmCall,
  dmRemoteStream,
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
  onAudioBlocked,
  onUnlockAudio,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  return (
    <>
      <audio ref={audioRef} autoPlay playsInline className="hidden" />

      {/* Incoming Call / Server Voice Invite Modal */}
      {incomingCall && (
        <div className="fixed inset-x-0 top-12 z-50 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex w-full max-w-sm flex-col items-center rounded-2xl border border-white/[0.1] bg-[#1f1f23] p-6 text-center shadow-2xl">
            <div className="relative mb-3">
              <div className="absolute -inset-2 animate-ping rounded-full bg-[#23a55a]/25" />
              <Avatar
                src={incomingCall.callerAvatar}
                name={incomingCall.callerName}
                size="xl"
                className="relative ring-2 ring-[#23a55a]"
              />
            </div>

            <div className="text-[11px] font-bold tracking-wide text-[#23a55a]">
              {incomingCall.type === 'server_invite'
                ? 'دعوة للانضمام إلى مكالمة'
                : 'مكالمة صوتية واردة...'}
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
              <button
                type="button"
                onClick={() => onAcceptIncoming(incomingCall)}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-[#23a55a] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#1d8e4c]"
                title={incomingCall.type === 'server_invite' ? 'انضمام للمكالمة' : 'رد'}
                aria-label={incomingCall.type === 'server_invite' ? 'انضمام للمكالمة' : 'رد على المكالمة'}
              >
                <PhoneCall className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Outgoing Ringing Toast */}
      {outgoingCall && outgoingCall.status === 'ringing' && !activeDmCall && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#1f1f23] px-4 py-3 shadow-2xl">
          <div className="relative">
            <div className="absolute -inset-1 animate-pulse rounded-full bg-[#5865f2]/40" />
            <Avatar
              src={outgoingCall.calleeAvatar}
              name={outgoingCall.calleeName}
              size="md"
              className="relative"
            />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-white">{outgoingCall.calleeName}</div>
            <div className="text-xs text-[#949ba4]">
              {outgoingCall.type === 'server_invite'
                ? 'تم إرسال دعوة المكالمة...'
                : 'جارٍ الاتصال...'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onCancelOutgoing(outgoingCall)}
            className="mr-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#da373c] text-white hover:bg-[#b82d31]"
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

      {/* Active 1-on-1 DM Voice Call Dock */}
      {activeDmCall && (
        <div className="fixed bottom-5 left-5 z-50 w-[300px] rounded-2xl border border-[#23a55a]/30 bg-[#1f1f23] p-3.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2.5">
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
                        : 'جارٍ ربط الصوت...'}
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

          {dmMicError && (
            <div className="mt-2 rounded-lg bg-[#da373c]/15 px-2.5 py-1.5 text-[11px] text-red-300">
              {dmMicError}
            </div>
          )}

          {dmAudioBlocked && (
            <button
              type="button"
              onClick={handleUnlock}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#5865f2] py-1.5 text-xs font-semibold text-white hover:bg-[#4752c4]"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>تفعيل سماع الصوت</span>
            </button>
          )}

          <div className="mt-3 flex items-center justify-center gap-2 border-t border-white/[0.06] pt-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                muted || deafened
                  ? 'bg-[#da373c]/20 text-[#f23f43]'
                  : 'bg-[#2a2a2f] text-[#dbdee1] hover:bg-[#35353b]'
              }`}
            >
              {muted || deafened ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              <span>{muted || deafened ? 'مكتوم' : 'الميكروفون'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleDeafen}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-colors ${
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
              <span>{deafened ? 'الصوت مكتوم' : 'السماعة'}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
