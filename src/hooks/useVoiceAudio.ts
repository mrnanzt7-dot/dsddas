import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { deleteVoiceSignal, sendVoiceSignal } from '../lib/firestoreActions';
import { makeSafeId, VoiceParticipantDoc, VoiceSignalDoc } from '../types/chat';

export interface RemoteAudioStream {
  uid: string;
  stream: MediaStream;
}

const VOICE_RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

interface UseVoiceAudioOptions {
  uid: string | undefined;
  connectedVoice: { serverId: string; channelId: string } | null;
  participants: VoiceParticipantDoc[];
  muted: boolean;
  deafened: boolean;
}

export interface VoiceAudioState {
  localMicStream: MediaStream | null;
  micError: string | null;
  remoteStreams: RemoteAudioStream[];
  localCameraStream: MediaStream | null;
  cameraEnabled: boolean;
  cameraError: string | null;
  remoteCameraStreams: RemoteAudioStream[];
  peerStates: Record<string, RTCPeerConnectionState>;
  audioBlocked: boolean;
  markAudioBlocked: () => void;
  clearAudioBlocked: () => void;
  retryPeerConnections: () => void;
  toggleCamera: () => Promise<void>;
  clearCameraError: () => void;
}

export function useVoiceAudio({
  uid,
  connectedVoice,
  participants,
  muted,
  deafened,
}: UseVoiceAudioOptions): VoiceAudioState {
  const [localMicStream, setLocalMicStream] = useState<MediaStream | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<RemoteAudioStream[]>([]);
  const [localCameraStream, setLocalCameraStream] = useState<MediaStream | null>(null);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [remoteCameraStreams, setRemoteCameraStreams] = useState<RemoteAudioStream[]>([]);
  const [peerStates, setPeerStates] = useState<Record<string, RTCPeerConnectionState>>({});
  const [audioBlocked, setAudioBlocked] = useState(false);

  const localStreamRef = useRef<MediaStream | null>(null);
  const localCameraStreamRef = useRef<MediaStream | null>(null);
  const connectedVoiceRef = useRef(connectedVoice);
  const uidRef = useRef(uid);
  const mutedRef = useRef(muted);
  const deafenedRef = useRef(deafened);

  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const sessionsRef = useRef<Map<string, string>>(new Map());
  const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const retriedIceRef = useRef<Set<string>>(new Set());
  const processedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    connectedVoiceRef.current = connectedVoice;
  }, [connectedVoice]);

  useEffect(() => {
    uidRef.current = uid;
  }, [uid]);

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

  const setPeerState = useCallback((peerUid: string, state: RTCPeerConnectionState | null) => {
    setPeerStates((prev) => {
      if (state === null) {
        if (!(peerUid in prev)) return prev;
        const next = { ...prev };
        delete next[peerUid];
        return next;
      }
      if (prev[peerUid] === state) return prev;
      return { ...prev, [peerUid]: state };
    });
  }, []);

  const setRemoteCameraTrack = useCallback((peerUid: string, track: MediaStreamTrack | null) => {
    setRemoteCameraStreams((prev) => {
      const filtered = prev.filter((item) => item.uid !== peerUid);
      if (!track || track.readyState !== 'live' || track.muted) {
        return filtered;
      }
      return [...filtered, { uid: peerUid, stream: new MediaStream([track]) }];
    });
  }, []);

  const closePeer = useCallback(
    (peerUid: string) => {
      const pc = peersRef.current.get(peerUid);
      if (pc) {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.onconnectionstatechange = null;
        pc.close();
        peersRef.current.delete(peerUid);
      }
      sessionsRef.current.delete(peerUid);
      pendingIceRef.current.delete(peerUid);
      retriedIceRef.current.delete(peerUid);
      setPeerState(peerUid, null);
      setRemoteStreams((prev) => prev.filter((item) => item.uid !== peerUid));
      setRemoteCameraStreams((prev) => prev.filter((item) => item.uid !== peerUid));
    },
    [setPeerState]
  );

  const closeAllPeers = useCallback(() => {
    peersRef.current.forEach((pc) => {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
    });
    peersRef.current.clear();
    sessionsRef.current.clear();
    pendingIceRef.current.clear();
    retriedIceRef.current.clear();
    setPeerStates({});
    setRemoteStreams([]);
    setRemoteCameraStreams([]);
  }, []);

  const attachLocalTracks = useCallback((pc: RTCPeerConnection) => {
    const existingTrackIds = new Set(pc.getSenders().map((s) => s.track?.id).filter(Boolean));
    const audioStream = localStreamRef.current;
    if (audioStream) {
      audioStream.getAudioTracks().forEach((track) => {
        track.enabled = !mutedRef.current && !deafenedRef.current;
        if (!existingTrackIds.has(track.id)) {
          pc.addTrack(track, audioStream);
        }
      });
    }
    const camStream = localCameraStreamRef.current;
    if (camStream) {
      camStream.getVideoTracks().forEach((track) => {
        if (track.readyState === 'live' && !existingTrackIds.has(track.id)) {
          pc.addTrack(track, camStream);
        }
      });
    }
  }, []);

  const createPeerConnection = useCallback(
    (peerUid: string, sessionId: string) => {
      closePeer(peerUid);
      sessionsRef.current.set(peerUid, sessionId);

      const pc = new RTCPeerConnection(VOICE_RTC_CONFIG);
      peersRef.current.set(peerUid, pc);
      setPeerState(peerUid, pc.connectionState || 'new');

      attachLocalTracks(pc);

      pc.ontrack = (event) => {
        if (event.track.kind === 'audio') {
          const incoming = event.streams[0] || new MediaStream([event.track]);
          setRemoteStreams((prev) => {
            const filtered = prev.filter((item) => item.uid !== peerUid);
            return [...filtered, { uid: peerUid, stream: incoming }];
          });
          return;
        }
        if (event.track.kind === 'video') {
          const videoTrack = event.track;
          const syncVideo = () => {
            if (peersRef.current.get(peerUid) !== pc) return;
            setRemoteCameraTrack(peerUid, videoTrack);
          };
          videoTrack.onunmute = syncVideo;
          videoTrack.onmute = () => {
            if (peersRef.current.get(peerUid) !== pc) return;
            setRemoteCameraTrack(peerUid, null);
          };
          videoTrack.onended = () => {
            if (peersRef.current.get(peerUid) !== pc) return;
            setRemoteCameraTrack(peerUid, null);
          };
          syncVideo();
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && connectedVoiceRef.current && uidRef.current) {
          sendVoiceSignal(connectedVoiceRef.current.serverId, connectedVoiceRef.current.channelId, {
            fromUid: uidRef.current,
            toUid: peerUid,
            streamSessionId: sessionId,
            type: 'ice',
            payload: JSON.stringify(event.candidate.toJSON()),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (peersRef.current.get(peerUid) !== pc) return;
        const st = pc.connectionState;
        setPeerState(peerUid, st);

        if (st === 'failed' && !retriedIceRef.current.has(peerUid)) {
          retriedIceRef.current.add(peerUid);
          try {
            pc.restartIce();
          } catch {
            // Ignore restartIce unsupported errors
          }
        } else if (st === 'connected') {
          retriedIceRef.current.delete(peerUid);
        }
      };

      return pc;
    },
    [attachLocalTracks, closePeer, setPeerState, setRemoteCameraTrack]
  );

  const initiateOfferTo = useCallback(
    async (peerUid: string, forceRestart = false) => {
      const voice = connectedVoiceRef.current;
      const myUid = uidRef.current;
      if (!voice || !myUid || peerUid === myUid) return;
      if (!forceRestart && peersRef.current.has(peerUid)) return;

      const sessionId = makeSafeId('aud');
      const pc = createPeerConnection(peerUid, sessionId);

      // Ensure an audio transceiver exists even if user has no mic permission (listen-only mode)
      if (pc.getTransceivers().filter((t) => t.receiver.track.kind === 'audio').length === 0) {
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }
      // Ensure a video transceiver exists so camera tracks can be received anytime
      if (pc.getTransceivers().filter((t) => t.receiver.track.kind === 'video').length === 0) {
        pc.addTransceiver('video', { direction: 'recvonly' });
      }

      try {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: true,
        });
        await pc.setLocalDescription(offer);
        await sendVoiceSignal(voice.serverId, voice.channelId, {
          fromUid: myUid,
          toUid: peerUid,
          streamSessionId: sessionId,
          type: 'offer',
          payload: JSON.stringify(offer),
        });
      } catch (err) {
        console.warn('Voice audio offer failed:', err);
        closePeer(peerUid);
      }
    },
    [closePeer, createPeerConnection]
  );

  const renegotiateAllPeers = useCallback(() => {
    const myUid = uidRef.current;
    const voice = connectedVoiceRef.current;
    if (!myUid || !voice) return;
    const existingPeerUids = Array.from(peersRef.current.keys());
    existingPeerUids.forEach((peerUid) => {
      if (myUid > peerUid) {
        initiateOfferTo(peerUid, true);
      } else {
        sendVoiceSignal(voice.serverId, voice.channelId, {
          fromUid: myUid,
          toUid: peerUid,
          streamSessionId: makeSafeId('aud'),
          type: 'request',
          payload: '{}',
        });
      }
    });
  }, [initiateOfferTo]);

  const toggleCamera = useCallback(async () => {
    setCameraError(null);
    if (!connectedVoiceRef.current || !uidRef.current) {
      setCameraError('انضم إلى غرفة صوتية أولاً لتشغيل الكاميرا.');
      return;
    }

    if (localCameraStreamRef.current) {
      stopLocalCamera();
      renegotiateAllPeers();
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

      if (!connectedVoiceRef.current || !uidRef.current) {
        camStream.getTracks().forEach((t) => t.stop());
        return;
      }

      const videoTrack = camStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          stopLocalCamera();
          renegotiateAllPeers();
        };
      }

      localCameraStreamRef.current = camStream;
      setLocalCameraStream(camStream);
      setCameraEnabled(true);
      renegotiateAllPeers();
    } catch {
      setCameraError('لم يتم منح إذن الكاميرا أو لا توجد كاميرا متصلة.');
    }
  }, [renegotiateAllPeers, stopLocalCamera]);

  const clearCameraError = useCallback(() => setCameraError(null), []);

  const serverId = connectedVoice?.serverId || null;
  const channelId = connectedVoice?.channelId || null;

  // Capture local microphone stream once per voice connection
  useEffect(() => {
    if (!uid || !serverId || !channelId) {
      stopLocalCamera();
      closeAllPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setLocalMicStream(null);
      setMicError(null);
      setCameraError(null);
      setAudioBlocked(false);
      return;
    }

    let cancelled = false;
    setMicError(null);

    const startMic = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError('متصفحك لا يدعم الوصول للميكروفون، ستبقى كمستمع فقط.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        const enabled = !mutedRef.current && !deafenedRef.current;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = enabled;
        });
        localStreamRef.current = stream;
        setLocalMicStream(stream);

        // If any peers were already connected before mic permission resolved, renegotiate with mic track
        const myUid = uidRef.current;
        if (myUid) {
          const existingPeerUids = Array.from(peersRef.current.keys());
          for (const peerUid of existingPeerUids) {
            const pc = peersRef.current.get(peerUid);
            if (!pc) continue;
            const hasAudioSender = pc.getSenders().some((s) => s.track?.kind === 'audio');
            if (!hasAudioSender) {
              if (myUid > peerUid) {
                initiateOfferTo(peerUid, true);
              } else {
                sendVoiceSignal(serverId, channelId, {
                  fromUid: myUid,
                  toUid: peerUid,
                  streamSessionId: makeSafeId('aud'),
                  type: 'request',
                  payload: '{}',
                });
              }
            }
          }
        }
      } catch {
        if (!cancelled) {
          setMicError('لم يتم منح إذن الميكروفون. ما زال بإمكانك سماع الآخرين.');
        }
      }
    };

    startMic();

    return () => {
      cancelled = true;
      stopLocalCamera();
      closeAllPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setLocalMicStream(null);
    };
  }, [uid, serverId, channelId, closeAllPeers, initiateOfferTo, stopLocalCamera]);

  // Listen to WebRTC audio+camera signaling (filtered strictly to 'aud_' prefix so screen share never collides)
  useEffect(() => {
    if (!uid || !serverId || !channelId) return;

    const path = `servers/${serverId}/channels/${channelId}/voiceSignals`;
    const q = query(collection(db, path), where('toUid', '==', uid), limit(60));

    const handleOffer = async (sig: VoiceSignalDoc) => {
      const pc = createPeerConnection(sig.fromUid, sig.streamSessionId);
      try {
        const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const queued = pendingIceRef.current.get(sig.fromUid) || [];
        for (const ice of queued) {
          await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
        }
        pendingIceRef.current.set(sig.fromUid, []);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await sendVoiceSignal(serverId, channelId, {
          fromUid: uid,
          toUid: sig.fromUid,
          streamSessionId: sig.streamSessionId,
          type: 'answer',
          payload: JSON.stringify(answer),
        });
      } catch (err) {
        console.warn('Voice audio offer handling failed:', err);
        closePeer(sig.fromUid);
      }
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs
          .map((d) => d.data() as VoiceSignalDoc)
          .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));

        docs.forEach((sig) => {
          // Only consume audio/camera mesh signals; leave screen share signals untouched
          if (!sig.streamSessionId || !sig.streamSessionId.startsWith('aud_')) return;
          if (processedIdsRef.current.has(sig.id)) return;
          processedIdsRef.current.add(sig.id);

          deleteVoiceSignal(serverId, channelId, sig.id);

          if (sig.type === 'request') {
            initiateOfferTo(sig.fromUid, true);
            return;
          }

          if (sig.type === 'offer') {
            handleOffer(sig);
            return;
          }

          if (sig.type === 'answer') {
            const pc = peersRef.current.get(sig.fromUid);
            const expectedSession = sessionsRef.current.get(sig.fromUid);
            if (!pc || expectedSession !== sig.streamSessionId) return;
            try {
              const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              pc.setRemoteDescription(new RTCSessionDescription(sdp))
                .then(async () => {
                  const queued = pendingIceRef.current.get(sig.fromUid) || [];
                  for (const ice of queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
                  }
                  pendingIceRef.current.set(sig.fromUid, []);
                })
                .catch(() => {});
            } catch {
              // Ignore malformed SDP
            }
            return;
          }

          if (sig.type === 'ice') {
            const expectedSession = sessionsRef.current.get(sig.fromUid);
            if (expectedSession !== sig.streamSessionId) return;
            const pc = peersRef.current.get(sig.fromUid);
            try {
              const candidate = JSON.parse(sig.payload) as RTCIceCandidateInit;
              if (pc?.remoteDescription) {
                pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
              } else {
                const prev = pendingIceRef.current.get(sig.fromUid) || [];
                prev.push(candidate);
                pendingIceRef.current.set(sig.fromUid, prev);
              }
            } catch {
              // Ignore malformed candidate
            }
          }
        });
      },
      (err) => {
        console.warn('Voice audio signaling warning:', err);
      }
    );

    return () => {
      unsub();
      processedIdsRef.current.clear();
    };
  }, [uid, serverId, channelId, closePeer, createPeerConnection, initiateOfferTo]);

  // Synchronize peer connections with active voice room participants
  const participantIdsKey = participants
    .map((p) => p.uid)
    .sort()
    .join(',');

  useEffect(() => {
    if (!uid || !serverId || !channelId) return;
    const otherUids = participantIdsKey
      .split(',')
      .filter((id) => id && id !== uid);
    const activeSet = new Set(otherUids);

    // Tear down peers who left the voice channel
    peersRef.current.forEach((_pc, peerUid) => {
      if (!activeSet.has(peerUid)) {
        closePeer(peerUid);
      }
    });

    // Deterministic offerer rule (higher UID sends the offer) to avoid glare
    otherUids.forEach((peerUid) => {
      if (peersRef.current.has(peerUid)) return;
      if (uid > peerUid) {
        initiateOfferTo(peerUid, false);
      }
    });
  }, [uid, serverId, channelId, participantIdsKey, closePeer, initiateOfferTo]);

  const retryPeerConnections = useCallback(() => {
    const myUid = uidRef.current;
    const voice = connectedVoiceRef.current;
    if (!myUid || !voice) return;
    const otherUids = participantIdsKey
      .split(',')
      .filter((id) => id && id !== myUid);

    otherUids.forEach((peerUid) => {
      if (myUid > peerUid) {
        initiateOfferTo(peerUid, true);
      } else {
        sendVoiceSignal(voice.serverId, voice.channelId, {
          fromUid: myUid,
          toUid: peerUid,
          streamSessionId: makeSafeId('aud'),
          type: 'request',
          payload: '{}',
        });
      }
    });
  }, [initiateOfferTo, participantIdsKey]);

  return {
    localMicStream,
    micError,
    remoteStreams,
    localCameraStream,
    cameraEnabled,
    cameraError,
    remoteCameraStreams,
    peerStates,
    audioBlocked,
    markAudioBlocked: useCallback(() => setAudioBlocked(true), []),
    clearAudioBlocked: useCallback(() => setAudioBlocked(false), []),
    retryPeerConnections,
    toggleCamera,
    clearCameraError,
  };
}
