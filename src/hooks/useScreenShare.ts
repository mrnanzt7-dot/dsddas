import { useCallback, useEffect, useRef, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { deleteVoiceSignal, sendVoiceSignal } from '../lib/firestoreActions';
import { makeSafeId, VoiceParticipantDoc, VoiceSignalDoc } from '../types/chat';

export type ScreenResolution = '480p' | '720p' | '1080p';
export type ScreenFps = 15 | 30 | 60;

export interface ScreenQualityConfig {
  resolution: ScreenResolution;
  fps: ScreenFps;
}

const RESOLUTION_HEIGHT: Record<ScreenResolution, number> = {
  '480p': 480,
  '720p': 720,
  '1080p': 1080,
};

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
};

interface UseScreenShareOptions {
  uid: string | undefined;
  connectedVoice: { serverId: string; channelId: string } | null;
  participants: VoiceParticipantDoc[];
  onSetScreenSharingFlag: (sharing: boolean) => Promise<void>;
}

export interface ScreenShareState {
  isSharing: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  watchingUid: string | null;
  screenError: string | null;
  streamStatus: 'idle' | 'connecting' | 'connected' | 'failed';
  quality: ScreenQualityConfig;
  shareAudioEnabled: boolean;
  hasShareAudio: boolean;
  startScreenShare: (overrideQuality?: ScreenQualityConfig) => Promise<void>;
  stopScreenShare: () => Promise<void>;
  changeScreenSource: () => Promise<void>;
  applyQuality: (next: ScreenQualityConfig) => Promise<void>;
  toggleShareAudio: () => void;
  watchStream: (sharerUid: string) => Promise<void>;
  stopWatching: () => void;
  clearError: () => void;
}

function buildDisplayConstraints(q: ScreenQualityConfig): DisplayMediaStreamOptions {
  return {
    video: {
      height: { ideal: RESOLUTION_HEIGHT[q.resolution], max: RESOLUTION_HEIGHT[q.resolution] },
      frameRate: { ideal: q.fps, max: q.fps },
    },
    audio: true,
  };
}

export function useScreenShare({
  uid,
  connectedVoice,
  participants,
  onSetScreenSharingFlag,
}: UseScreenShareOptions): ScreenShareState {
  const [isSharing, setIsSharing] = useState(false);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [watchingUid, setWatchingUid] = useState<string | null>(null);
  const [screenError, setScreenError] = useState<string | null>(null);
  const [streamStatus, setStreamStatus] = useState<'idle' | 'connecting' | 'connected' | 'failed'>(
    'idle'
  );
  const [quality, setQuality] = useState<ScreenQualityConfig>({ resolution: '720p', fps: 30 });
  const [shareAudioEnabled, setShareAudioEnabled] = useState(true);
  const [hasShareAudio, setHasShareAudio] = useState(false);

  const localStreamRef = useRef<MediaStream | null>(null);
  const connectedVoiceRef = useRef(connectedVoice);
  const uidRef = useRef(uid);
  const watchingUidRef = useRef<string | null>(null);
  const qualityRef = useRef<ScreenQualityConfig>(quality);
  const shareSessionRef = useRef<string>('');
  const watchSessionRef = useRef<string>('');
  const onSetFlagRef = useRef(onSetScreenSharingFlag);

  const senderPeersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const senderPendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const senderSessionsRef = useRef<Map<string, string>>(new Map());

  const viewerPeerRef = useRef<RTCPeerConnection | null>(null);
  const viewerPendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const processedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    connectedVoiceRef.current = connectedVoice;
  }, [connectedVoice]);

  useEffect(() => {
    uidRef.current = uid;
  }, [uid]);

  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);

  useEffect(() => {
    onSetFlagRef.current = onSetScreenSharingFlag;
  }, [onSetScreenSharingFlag]);

  const closeSenderPeer = useCallback((viewerUid: string) => {
    const pc = senderPeersRef.current.get(viewerUid);
    if (pc) {
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
      senderPeersRef.current.delete(viewerUid);
    }
    senderPendingIceRef.current.delete(viewerUid);
    senderSessionsRef.current.delete(viewerUid);
  }, []);

  const closeAllSenderPeers = useCallback(() => {
    senderPeersRef.current.forEach((pc) => {
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
    });
    senderPeersRef.current.clear();
    senderPendingIceRef.current.clear();
    senderSessionsRef.current.clear();
  }, []);

  const stopWatching = useCallback(() => {
    if (viewerPeerRef.current) {
      viewerPeerRef.current.onicecandidate = null;
      viewerPeerRef.current.ontrack = null;
      viewerPeerRef.current.onconnectionstatechange = null;
      viewerPeerRef.current.close();
      viewerPeerRef.current = null;
    }
    viewerPendingIceRef.current = [];
    watchingUidRef.current = null;
    watchSessionRef.current = '';
    setWatchingUid(null);
    setRemoteStream(null);
    setStreamStatus('idle');
  }, []);

  const stopScreenShare = useCallback(async () => {
    closeAllSenderPeers();
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    shareSessionRef.current = '';
    setLocalStream(null);
    setIsSharing(false);
    setHasShareAudio(false);
    setShareAudioEnabled(true);
    try {
      await onSetFlagRef.current(false);
    } catch {
      // Ignore if already left the voice channel
    }
  }, [closeAllSenderPeers]);

  const createSenderOffer = useCallback(
    async (viewerUid: string) => {
      const voice = connectedVoiceRef.current;
      const myUid = uidRef.current;
      const stream = localStreamRef.current;
      if (!voice || !myUid || !stream) return;

      closeSenderPeer(viewerUid);

      const sessionId = makeSafeId('scr');
      senderSessionsRef.current.set(viewerUid, sessionId);
      const pc = new RTCPeerConnection(RTC_CONFIG);
      senderPeersRef.current.set(viewerUid, pc);

      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      pc.onicecandidate = (event) => {
        if (event.candidate && connectedVoiceRef.current && uidRef.current) {
          sendVoiceSignal(connectedVoiceRef.current.serverId, connectedVoiceRef.current.channelId, {
            fromUid: uidRef.current,
            toUid: viewerUid,
            streamSessionId: sessionId,
            type: 'ice',
            payload: JSON.stringify(event.candidate.toJSON()),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          if (senderPeersRef.current.get(viewerUid) === pc) {
            closeSenderPeer(viewerUid);
          }
        }
      };

      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await sendVoiceSignal(voice.serverId, voice.channelId, {
          fromUid: myUid,
          toUid: viewerUid,
          streamSessionId: sessionId,
          type: 'offer',
          payload: JSON.stringify(offer),
        });
      } catch (err) {
        console.warn('Failed to create WebRTC screen offer:', err);
        closeSenderPeer(viewerUid);
      }
    },
    [closeSenderPeer]
  );

  const watchStream = useCallback(
    async (sharerUid: string) => {
      const voice = connectedVoiceRef.current;
      const myUid = uidRef.current;
      if (!voice || !myUid || sharerUid === myUid) return;

      stopWatching();
      setScreenError(null);
      watchingUidRef.current = sharerUid;
      setWatchingUid(sharerUid);
      setStreamStatus('connecting');

      await sendVoiceSignal(voice.serverId, voice.channelId, {
        fromUid: myUid,
        toUid: sharerUid,
        streamSessionId: makeSafeId('req'),
        type: 'request',
        payload: '{}',
      });
    },
    [stopWatching]
  );

  const startScreenShare = useCallback(
    async (overrideQuality?: ScreenQualityConfig) => {
      setScreenError(null);
      if (!connectedVoiceRef.current || !uidRef.current) {
        setScreenError('انضم إلى الغرفة الصوتية أولاً لبدء مشاركة الشاشة.');
        return;
      }
      if (!navigator.mediaDevices?.getDisplayMedia) {
        setScreenError(
          'متصفحك أو جهازك لا يدعم مشاركة الشاشة. جرّب من متصفح سطح مكتب مثل Chrome أو Edge.'
        );
        return;
      }

      const targetQuality = overrideQuality || qualityRef.current;
      if (overrideQuality) setQuality(overrideQuality);

      try {
        const stream = await navigator.mediaDevices.getDisplayMedia(
          buildDisplayConstraints(targetQuality)
        );

        closeAllSenderPeers();
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
        }

        const audioTracks = stream.getAudioTracks();
        setHasShareAudio(audioTracks.length > 0);
        setShareAudioEnabled(true);

        localStreamRef.current = stream;
        shareSessionRef.current = makeSafeId('scr');
        setLocalStream(stream);
        setIsSharing(true);

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          videoTrack.addEventListener('ended', () => {
            stopScreenShare();
          });
        }

        await onSetFlagRef.current(true);
      } catch (err) {
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'AbortError') {
          setScreenError('تم إلغاء مشاركة الشاشة.');
        } else {
          setScreenError('تعذّر بدء مشاركة الشاشة. تحقق من أذونات المتصفح وحاول مرة أخرى.');
        }
      }
    },
    [closeAllSenderPeers, stopScreenShare]
  );

  const changeScreenSource = useCallback(async () => {
    setScreenError(null);
    if (!localStreamRef.current || !isSharing) {
      await startScreenShare();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) return;

    try {
      const nextStream = await navigator.mediaDevices.getDisplayMedia(
        buildDisplayConstraints(qualityRef.current)
      );
      const nextVideo = nextStream.getVideoTracks()[0];
      const nextAudio = nextStream.getAudioTracks()[0] || null;
      const oldStream = localStreamRef.current;

      if (nextVideo) {
        const replaceJobs: Promise<void>[] = [];
        senderPeersRef.current.forEach((pc) => {
          const videoSender = pc.getSenders().find((s) => s.track?.kind === 'video');
          if (videoSender) {
            replaceJobs.push(videoSender.replaceTrack(nextVideo).catch(() => {}));
          }
          const audioSender = pc.getSenders().find((s) => s.track?.kind === 'audio');
          if (audioSender && nextAudio) {
            replaceJobs.push(audioSender.replaceTrack(nextAudio).catch(() => {}));
          }
        });
        await Promise.all(replaceJobs);

        nextVideo.addEventListener('ended', () => {
          stopScreenShare();
        });
      }

      if (nextAudio) {
        nextAudio.enabled = shareAudioEnabled;
      }
      setHasShareAudio(Boolean(nextAudio));

      oldStream.getTracks().forEach((t) => t.stop());
      localStreamRef.current = nextStream;
      setLocalStream(nextStream);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name !== 'NotAllowedError' && name !== 'AbortError') {
        setScreenError('تعذّر تغيير النافذة المشاركة.');
      }
    }
  }, [isSharing, shareAudioEnabled, startScreenShare, stopScreenShare]);

  const applyQuality = useCallback(async (next: ScreenQualityConfig) => {
    setQuality(next);
    qualityRef.current = next;
    const videoTrack = localStreamRef.current?.getVideoTracks()[0];
    if (!videoTrack) return;
    try {
      await videoTrack.applyConstraints({
        height: { ideal: RESOLUTION_HEIGHT[next.resolution], max: RESOLUTION_HEIGHT[next.resolution] },
        frameRate: { ideal: next.fps, max: next.fps },
      });
    } catch {
      // Some capture sources cap resolution/fps
    }
  }, []);

  const toggleShareAudio = useCallback(() => {
    const audioTracks = localStreamRef.current?.getAudioTracks() || [];
    if (audioTracks.length === 0) return;
    const next = !shareAudioEnabled;
    audioTracks.forEach((t) => {
      t.enabled = next;
    });
    setShareAudioEnabled(next);
  }, [shareAudioEnabled]);

  const serverId = connectedVoice?.serverId || null;
  const channelId = connectedVoice?.channelId || null;

  useEffect(() => {
    if (!uid || !serverId || !channelId) {
      return;
    }

    const path = `servers/${serverId}/channels/${channelId}/voiceSignals`;
    const q = query(collection(db, path), where('toUid', '==', uid), limit(60));

    const handleIncomingOffer = async (sig: VoiceSignalDoc) => {
      if (watchingUidRef.current !== sig.fromUid) return;

      if (viewerPeerRef.current) {
        viewerPeerRef.current.onicecandidate = null;
        viewerPeerRef.current.ontrack = null;
        viewerPeerRef.current.onconnectionstatechange = null;
        viewerPeerRef.current.close();
      }
      viewerPendingIceRef.current = [];
      watchSessionRef.current = sig.streamSessionId;

      const pc = new RTCPeerConnection(RTC_CONFIG);
      viewerPeerRef.current = pc;

      pc.ontrack = (event) => {
        const incomingStream = event.streams[0];
        if (incomingStream) {
          setRemoteStream(incomingStream);
        } else {
          setRemoteStream((prev) => {
            const next = prev ? new MediaStream(prev.getTracks()) : new MediaStream();
            if (!next.getTracks().some((t) => t.id === event.track.id)) {
              next.addTrack(event.track);
            }
            return next;
          });
        }
        setStreamStatus('connected');
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && connectedVoiceRef.current && uidRef.current) {
          sendVoiceSignal(connectedVoiceRef.current.serverId, connectedVoiceRef.current.channelId, {
            fromUid: uidRef.current,
            toUid: sig.fromUid,
            streamSessionId: sig.streamSessionId,
            type: 'ice',
            payload: JSON.stringify(event.candidate.toJSON()),
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'connected') {
          setStreamStatus('connected');
        } else if (pc.connectionState === 'failed') {
          setStreamStatus('failed');
          setScreenError('تعذّر إنشاء اتصال مباشر بالبث. قد يكون السبب قيود الشبكة أو جدار الحماية.');
        }
      };

      try {
        const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const ice of viewerPendingIceRef.current) {
          await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
        }
        viewerPendingIceRef.current = [];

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
        console.warn('Failed to handle WebRTC offer:', err);
        setStreamStatus('failed');
      }
    };

    const unsub = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs
          .map((d) => d.data() as VoiceSignalDoc)
          .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));

        docs.forEach((sig) => {
          // Leave WebRTC voice-audio mesh and soundboard signals for their listeners
          if (
            sig.streamSessionId?.startsWith('aud_') ||
            sig.streamSessionId?.startsWith('snd_') ||
            sig.type === 'sound'
          ) {
            return;
          }
          if (processedIdsRef.current.has(sig.id)) return;
          processedIdsRef.current.add(sig.id);

          deleteVoiceSignal(serverId, channelId, sig.id);

          if (sig.type === 'request') {
            if (localStreamRef.current) {
              createSenderOffer(sig.fromUid);
            }
            return;
          }

          if (sig.type === 'offer') {
            handleIncomingOffer(sig);
            return;
          }

          if (sig.type === 'answer') {
            const pc = senderPeersRef.current.get(sig.fromUid);
            const expectedSession = senderSessionsRef.current.get(sig.fromUid);
            if (!pc || expectedSession !== sig.streamSessionId) return;
            try {
              const sdp = JSON.parse(sig.payload) as RTCSessionDescriptionInit;
              pc.setRemoteDescription(new RTCSessionDescription(sdp))
                .then(async () => {
                  const queued = senderPendingIceRef.current.get(sig.fromUid) || [];
                  for (const ice of queued) {
                    await pc.addIceCandidate(new RTCIceCandidate(ice)).catch(() => {});
                  }
                  senderPendingIceRef.current.set(sig.fromUid, []);
                })
                .catch(() => {});
            } catch {
              // Ignore malformed SDP
            }
            return;
          }

          if (sig.type === 'ice') {
            try {
              const candidate = JSON.parse(sig.payload) as RTCIceCandidateInit;
              if (
                watchingUidRef.current === sig.fromUid &&
                watchSessionRef.current === sig.streamSessionId &&
                viewerPeerRef.current
              ) {
                if (viewerPeerRef.current.remoteDescription) {
                  viewerPeerRef.current
                    .addIceCandidate(new RTCIceCandidate(candidate))
                    .catch(() => {});
                } else {
                  viewerPendingIceRef.current.push(candidate);
                }
              } else if (senderSessionsRef.current.get(sig.fromUid) === sig.streamSessionId) {
                const pc = senderPeersRef.current.get(sig.fromUid);
                if (pc?.remoteDescription) {
                  pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
                } else {
                  const prev = senderPendingIceRef.current.get(sig.fromUid) || [];
                  prev.push(candidate);
                  senderPendingIceRef.current.set(sig.fromUid, prev);
                }
              }
            } catch {
              // Ignore malformed ICE candidate
            }
          }
        });
      },
      (err) => {
        console.warn('Voice signaling listener warning:', err);
      }
    );

    return () => {
      unsub();
      processedIdsRef.current.clear();
    };
  }, [uid, serverId, channelId, createSenderOffer]);

  useEffect(() => {
    if (!serverId || !channelId) {
      closeAllSenderPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      setLocalStream(null);
      setIsSharing(false);
      setHasShareAudio(false);
      stopWatching();
    }
  }, [serverId, channelId, closeAllSenderPeers, stopWatching]);

  useEffect(() => {
    if (!watchingUid) return;
    const sharer = participants.find((p) => p.uid === watchingUid);
    if (!sharer || !sharer.screenSharing) {
      stopWatching();
    }
  }, [participants, watchingUid, stopWatching]);

  useEffect(() => {
    if (!connectedVoice || !uid || isSharing || watchingUid) return;
    const activeSharer = participants.find((p) => p.uid !== uid && p.screenSharing);
    if (activeSharer) {
      watchStream(activeSharer.uid);
    }
  }, [connectedVoice, uid, isSharing, watchingUid, participants, watchStream]);

  useEffect(() => {
    if (!isSharing) return;
    const activeUids = new Set(participants.map((p) => p.uid));
    senderPeersRef.current.forEach((_pc, viewerUid) => {
      if (!activeUids.has(viewerUid)) {
        closeSenderPeer(viewerUid);
      }
    });
  }, [participants, isSharing, closeSenderPeer]);

  useEffect(() => {
    return () => {
      closeAllSenderPeers();
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (viewerPeerRef.current) {
        viewerPeerRef.current.close();
        viewerPeerRef.current = null;
      }
    };
  }, [closeAllSenderPeers]);

  return {
    isSharing,
    localStream,
    remoteStream,
    watchingUid,
    screenError,
    streamStatus,
    quality,
    shareAudioEnabled,
    hasShareAudio,
    startScreenShare,
    stopScreenShare,
    changeScreenSource,
    applyQuality,
    toggleShareAudio,
    watchStream,
    stopWatching,
    clearError: () => setScreenError(null),
  };
}
