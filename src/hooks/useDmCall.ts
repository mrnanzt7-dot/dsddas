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
  autoStartVideo?: boolean;
}

export interface DmCallAudioState {
  remoteStream: MediaStream | null;
  remoteVideoStream: MediaStream | null;
  localCameraStream: MediaStream | null;
  cameraEnabled: boolean;
  cameraError: string | null;
  connectionState: RTCPeerConnectionState;
  micError: string | null;
  audioBlocked: boolean;
  durationSec: number;
  clearAudioBlocked: () => void;
  markAudioBlocked: () => void;
  toggleCamera: () => Promise<void>;
  clearCameraError: () => void;
}

export function useDmCall({
  uid,
  activeCall,
  muted,
  deafened,
  autoStartVideo = false,
}: UseDmCallOptions): DmCallAudioState {
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteVideoStream, setRemoteVideoStream] = useState<MediaStream | null>(null);
  const [localCameraStream, setLocalCameraStream] = useState<MediaStream | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<RTCPeerConnectionState>('new');
  const [micError, setMicError] = useState<string | null>(null);
  const [audioBlocked, setAudioBlocked] = useState(false);
  const [durationSec, setDurationSec] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localCameraStreamRef = useRef<MediaStream | null>(null);
  const videoSenderRef = useRef<RTCRtpSender | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const processedIdsRef = useRef<Set<string>>(new Set());
  const sessionIdRef = useRef<string>('');
  const mutedRef = useRef(muted);
  const deafenedRef = useRef(deafened);
  const threadIdRef = useRef<string | null>(null);
  const callIdRef = useRef<string | null>(null);
  const peerUidRef = useRef<string | null>(null);
  const uidRef = useRef<string | undefined>(uid);
  const autoStartVideoRef = useRef(autoStartVideo);
  const autoStartedCallIdRef = useRef<string | null>(null);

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
    threadIdRef.current = threadId;
    callIdRef.current = callId;
    peerUidRef.current = peerUid;
    uidRef.current = uid;
    autoStartVideoRef.current = autoStartVideo;
  }, [threadId, callId, peerUid, uid, autoStartVideo]);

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

  const stopLocalCamera = useCallback(() => {
    if (localCameraStreamRef.current) {
      localCameraStreamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      localCameraStreamRef.current = null;
    }
    setLocalCameraStream(null);
    setCameraEnabled(false);
  }, []);

  const renegotiate = useCallback(async () => {
    const pc = pcRef.current;
    const myUid = uidRef.current;
    const targetUid = peerUidRef.current;
    const tId = threadIdRef.current;
    const cId = callIdRef.current;
    if (!pc || !myUid || !targetUid || !tId || !cId) return;

    if (pc.signalingState !== 'stable') {
      await sendDmCallSignal(tId, {
        fromUid: myUid,
        toUid: targetUid,
        streamSessionId: sessionIdRef.current || cId,
        type: 'request',
        payload: '{}',
      });
      return;
    }

    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true,
      });
      await pc.setLocalDescription(offer);
      await sendDmCallSignal(tId, {
        fromUid: myUid,
        toUid: targetUid,
        streamSessionId: sessionIdRef.current || cId,
        type: 'offer',
        payload: JSON.stringify(offer),
      });
    } catch (err) {
      console.warn('DM camera renegotiation failed:', err);
    }
  }, []);

  const toggleCamera = useCallback(async () => {
    setCameraError(null);
    const pc = pcRef.current;
    if (!pc || !callIdRef.current || !threadIdRef.current || !peerUidRef.current) {
      setCameraError('يجب أن تكون داخل مكالمة جارية لتشغيل الكاميرا.');
      return;
    }

    if (localCameraStreamRef.current) {
      stopLocalCamera();
      const sender = videoSenderRef.current;
      if (sender) {
        try {
          await sender.replaceTrack(null);
        } catch {
          // Ignore replaceTrack error
        }
      }
      await renegotiate();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('متصفحك لا يدعم تشغيل الكاميرا.');
      return;
    }

    try {
      const camStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 360 },
          facingMode: 'user',
        },
        audio: false,
      });

      if (!pcRef.current || pcRef.current !== pc) {
        camStream.getTracks().forEach((t) => t.stop());
        return;
      }

      const videoTrack = camStream.getVideoTracks()[0];
      if (!videoTrack) {
        camStream.getTracks().forEach((t) => t.stop());
        setCameraError('تعذر العثور على مسار الفيديو من الكاميرا.');
        return;
      }

      videoTrack.onended = () => {
        stopLocalCamera();
        const sender = videoSenderRef.current;
        if (sender) {
          sender.replaceTrack(null).catch(() => {});
        }
        renegotiate();
      };

      localCameraStreamRef.current = camStream;
      setLocalCameraStream(camStream);
      setCameraEnabled(true);

      if (videoSenderRef.current) {
        await videoSenderRef.current.replaceTrack(videoTrack);
      } else {
        const existingVideoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (existingVideoSender) {
          videoSenderRef.current = existingVideoSender;
          await existingVideoSender.replaceTrack(videoTrack);
        } else {
          videoSenderRef.current = pc.addTrack(videoTrack, camStream);
        }
      }

      await renegotiate();
    } catch {
      setCameraError('لم يتم منح إذن الكاميرا أو لا توجد كاميرا متصلة.');
    }
  }, [renegotiate, stopLocalCamera]);

  const clearCameraError = useCallback(() => setCameraError(null), []);

  const cleanup = useCallback(() => {
    stopLocalCamera();
    videoSenderRef.current = null;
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
    autoStartedCallIdRef.current = null;
    setRemoteStream(null);
    setRemoteVideoStream(null);
    setConnectionState('new');
    setMicError(null);
    setCameraError(null);
    setAudioBlocked(false);
  }, [stopLocalCamera]);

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

      // Pre-allocate a video transceiver so camera can be toggled on/off smoothly
      const videoTransceiver = pc.addTransceiver('video', { direction: 'sendrecv' });
      videoSenderRef.current = videoTransceiver.sender;

      // Auto-enable local camera when starting or accepting a video call
      if (autoStartVideoRef.current && autoStartedCallIdRef.current !== callId) {
        autoStartedCallIdRef.current = callId;
        try {
          if (navigator.mediaDevices?.getUserMedia) {
            const camStream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 640 },
                height: { ideal: 360 },
                facingMode: 'user',
              },
              audio: false,
            });
            if (cancelled || pcRef.current !== pc) {
              camStream.getTracks().forEach((t) => t.stop());
            } else {
              const videoTrack = camStream.getVideoTracks()[0];
              if (videoTrack) {
                videoTrack.onended = () => {
                  stopLocalCamera();
                  const sender = videoSenderRef.current;
                  if (sender) sender.replaceTrack(null).catch(() => {});
                  renegotiate();
                };
                localCameraStreamRef.current = camStream;
                setLocalCameraStream(camStream);
                setCameraEnabled(true);
                await videoTransceiver.sender.replaceTrack(videoTrack);
              }
            }
          }
        } catch {
          if (!cancelled) {
            setCameraError('لم يتم منح إذن الكاميرا أو لا توجد كاميرا متصلة.');
          }
        }
      }

      pc.ontrack = (event) => {
        if (event.track.kind === 'audio') {
          const incoming = event.streams[0] || new MediaStream([event.track]);
          setRemoteStream(incoming);
          return;
        }
        if (event.track.kind === 'video') {
          const vt = event.track;
          const syncVideo = () => {
            if (cancelled || pcRef.current !== pc) return;
            if (vt.readyState === 'live' && !vt.muted) {
              setRemoteVideoStream(new MediaStream([vt]));
            } else {
              setRemoteVideoStream(null);
            }
          };
          vt.onunmute = syncVideo;
          vt.onmute = () => {
            if (!cancelled && pcRef.current === pc) setRemoteVideoStream(null);
          };
          vt.onended = () => {
            if (!cancelled && pcRef.current === pc) setRemoteVideoStream(null);
          };
          syncVideo();
        }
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
          const offer = await pc.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: true,
          });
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
          if (sig.type === 'request') {
            if (pc.signalingState === 'stable') {
              await renegotiate();
            }
          } else if (sig.type === 'offer') {
            const desc = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
            // Handle glare cleanly: polite peer rolls back
            if (pc.signalingState !== 'stable') {
              if (!isOfferer) {
                await pc.setLocalDescription({ type: 'rollback' }).catch(() => {});
              } else {
                return;
              }
            }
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
  }, [callId, threadId, uid, peerUid, isOfferer, cleanup, renegotiate]);

  const markAudioBlocked = useCallback(() => setAudioBlocked(true), []);
  const clearAudioBlocked = useCallback(() => setAudioBlocked(false), []);

  return {
    remoteStream,
    remoteVideoStream,
    localCameraStream,
    cameraEnabled,
    cameraError,
    connectionState,
    micError,
    audioBlocked,
    durationSec,
    markAudioBlocked,
    clearAudioBlocked,
    toggleCamera,
    clearCameraError,
  };
}
