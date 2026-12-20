import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { deleteDmCallSignal, sendDmCallSignal } from '../lib/firestoreActions';
import { CallSessionDoc, makeSafeId, VoiceSignalDoc } from '../types/chat';

const DM_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

interface UseDmCallOptions {
  uid: string | undefined;
  activeCall: CallSessionDoc | null;
  muted: boolean;
  deafened: boolean;
}

export interface DmCallAudioState {
  remoteStream: MediaStream | null;
  connectionState: RTCPeerConnectionState;
  micError: string | null;
  audioBlocked: boolean;
  durationSec: number;
  clearAudioBlocked: () => void;
  markAudioBlocked: () => void;
}

export function useDmCall({
  uid,
  activeCall,
  muted,
  deafened,
}: UseDmCallOptions): DmCallAudioState {
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [micError, setMicError] = useState<string | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [durationSec, setDurationSec] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const sessionIdRef = useRef<string>('');
  const mutedRef = useRef(muted);
  const deafenedRef = useRef(deafened);

  const callId = activeCall?.status === 'accepted' && activeCall.type === 'dm' ? activeCall.id : null;
  const threadId = activeCall?.threadId || null;
  const peerUid =
    activeCall && uid
      ? activeCall.callerId === uid
        ? activeCall.calleeId
        : activeCall.callerId
      : null;
  const isOfferer = Boolean(activeCall && uid && activeCall.callerId === uid);

  useEffect(() => {
    mutedRef.current = muted;
    deafenedRef.current = deafened;
    const stream = localStreamRef.current;
    if (stream) {
      const enabled = !muted && !deafened;
      stream.getAudioTracks().forEach((t) => {
        t.enabled = enabled;
      });
    }
  }, [muted, deafened]);

  useEffect(() => {
    if (!callId) {
      setDurationSec(0);
      return;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setDurationSec(Math.floor((Date.now() - start) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callId]);

  const cleanup = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    pendingIceRef.current = [];
    processedIdsRef.current.clear();
    sessionIdRef.current = '';
    setRemoteStream(null);
    setConnectionState('new');
    setMicError(null);
    setAudioBlocked(false);
  }, []);

  useEffect(() => {
    if (!callId || !threadId || !uid || !peerUid) {
      cleanup();
      return;
    }

    let cancelled = false;
    const sessionId = makeSafeId('dmc');
    sessionIdRef.current = sessionId;

    const flushIce = async (pc: RTCPeerConnection) => {
      const queued = pendingIceRef.current.splice(0);
      for (const cand of queued) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
        } catch {
          // Ignore stale ICE
        }
      }
    };

    const startPeer = async () => {
      setMicError(null);
      let stream: MediaStream | null = null;
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('المتصفح لا يدعم الميكروفون.');
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
      } catch (err) {
        if (!cancelled) {
          setMicError(
            err instanceof Error ? 'يرجى السماح بالوصول إلى الميكروفون للمكالمة.' : 'تعذر تشغيل الميكروفون.'
          );
        }
      }

      if (cancelled) {
        stream?.getTracks().forEach((t) => t.stop());
        return;
      }

      localStreamRef.current = stream;
      if (stream) {
        const enabled = !mutedRef.current && !deafenedRef.current;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = enabled;
        });
      }

      const pc = new RTCPeerConnection(DM_RTC_CONFIG);
      pcRef.current = pc;
      setConnectionState(pc.connectionState || 'new');

      if (stream) {
        stream.getAudioTracks().forEach((track) => {
          pc.addTrack(track, stream!);
        });
      } else {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }

      pc.ontrack = (event) => {
        const incoming = event.streams[0] || new MediaStream([event.track]);
        setRemoteStream(incoming);
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && !cancelled) {
          sendDmCallSignal(threadId, {
            fromUid: uid,
            toUid: peerUid,
            streamSessionId: sessionIdRef.current || callId,
            type: 'ice',
            payload: JSON.stringify(event.candidate.toJSON()),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (!cancelled) {
          setConnectionState(pc.connectionState);
        }
      };

      if (isOfferer) {
        try {
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          await sendDmCallSignal(threadId, {
            fromUid: uid,
            toUid: peerUid,
            streamSessionId: callId,
            type: 'offer',
            payload: JSON.stringify(offer),
          });
        } catch (err) {
          console.warn('DM call offer failed:', err);
        }
      }
    };

    startPeer();

    const sigQuery = query(
      collection(db, 'dmThreads', threadId, 'callSignals'),
      where('toUid', '==', uid),
      limit(60)
    );

    const unsub = onSnapshot(sigQuery, (snap) => {
      snap.docChanges().forEach(async (change) => {
        if (change.type !== 'added') return;
        const sig = change.doc.data() as VoiceSignalDoc;
        if (processedIdsRef.current.has(sig.id)) return;
        processedIdsRef.current.add(sig.id);
        deleteDmCallSignal(threadId, sig.id);

        if (sig.fromUid !== peerUid) return;
        const pc = pcRef.current;
        if (!pc) return;

        try {
          if (sig.type === 'offer') {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            await pc.setRemoteDescription(new RTCSessionDescription(desc));
            await flushIce(pc);
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            await sendDmCallSignal(threadId, {
              fromUid: uid,
              toUid: peerUid,
              streamSessionId: callId,
              type: 'answer',
              payload: JSON.stringify(answer),
            });
          } else if (sig.type === 'answer') {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(desc));
              await flushIce(pc);
            }
          } else if (sig.type === 'ice') {
            const cand = JSON.parse(sig.payload) as RTCIceCandidateInit;
            if (pc.remoteDescription && pc.remoteDescription.type) {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } else {
              pendingIceRef.current.push(cand);
            }
          }
        } catch (err) {
          console.warn('DM call signal error:', err);
        }
      });
    });

    return () => {
      cancelled = true;
      unsub();
      cleanup();
    };
  }, [callId, threadId, uid, peerUid, isOfferer, cleanup]);

  const markAudioBlocked = useCallback(() => setAudioBlocked(true), []);
  const clearAudioBlocked = useCallback(() => setAudioBlocked(false), []);

  return {
    remoteStream,
    connectionState,
    micError,
    audioBlocked,
    durationSec,
    markAudioBlocked,
    clearAudioBlocked,
  };
}
