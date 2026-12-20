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

export type RemoteControlState = 'idle' | 'pending-outgoing' | 'pending-incoming' | 'active';

export interface RemotePointer {
  x: number;
  y: number;
  active: boolean;
  name: string;
}

export interface RemoteRipple {
  id: number;
  x: number;
  y: number;
  button: 'left' | 'right' | 'dbl';
}

export interface RemoteDrawSegment {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

type RemoteControlMessage =
  | { type: 'rc:request'; fromName: string }
  | { type: 'rc:approve' }
  | { type: 'rc:deny' }
  | { type: 'rc:revoke' }
  | { type: 'rc:pointer'; x: number; y: number; active: boolean; name: string }
  | { type: 'rc:click'; x: number; y: number; button: 'left' | 'right' | 'dbl' }
  | { type: 'rc:scroll'; x: number; y: number; dy: number }
  | { type: 'rc:key'; key: string }
  | { type: 'rc:text'; text: string }
  | { type: 'rc:draw'; x1: number; y1: number; x2: number; y2: number; color: string }
  | { type: 'rc:clear-draw' };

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
  // Remote Control (AnyDesk-style WebRTC DataChannel)
  rcState: RemoteControlState;
  rcPeerName: string;
  rcDataReady: boolean;
  rcRemotePointer: RemotePointer | null;
  rcRipples: RemoteRipple[];
  rcDrawSegments: RemoteDrawSegment[];
  rcLastEvent: { id: number; label: string } | null;
  rcReceivedText: string | null;
  startScreenShare: (overrideQuality?: ScreenQualityConfig) => Promise<void>;
  stopScreenShare: () => Promise<void>;
  changeScreenSource: () => Promise<void>;
  applyQuality: (next: ScreenQualityConfig) => Promise<void>;
  toggleShareAudio: () => void;
  watchStream: (sharerUid: string) => Promise<void>;
  stopWatching: () => void;
  clearError: () => void;
  requestControl: (myName: string) => void;
  approveControl: () => void;
  denyControl: () => void;
  revokeControl: () => void;
  sendPointer: (x: number, y: number, active: boolean, myName: string) => void;
  sendClick: (x: number, y: number, button: 'left' | 'right' | 'dbl') => void;
  sendScroll: (x: number, y: number, dy: number) => void;
  sendKey: (key: string) => void;
  sendRemoteText: (text: string) => void;
  sendDrawSegment: (x1: number, y1: number, x2: number, y2: number, color: string) => void;
  clearRemoteDraw: () => void;
  clearReceivedText: () => void;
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

  // Remote Control state
  const [rcState, setRcState] = useState<RemoteControlState>('idle');
  const [rcPeerName, setRcPeerName] = useState('');
  const [rcDataReady, setRcDataReady] = useState(false);
  const [rcRemotePointer, setRcRemotePointer] = useState<RemotePointer | null>(null);
  const [rcRipples, setRcRipples] = useState<RemoteRipple[]>([]);
  const [rcDrawSegments, setRcDrawSegments] = useState<RemoteDrawSegment[]>([]);
  const [rcLastEvent, setRcLastEvent] = useState<{ id: number; label: string } | null>(null);
  const [rcReceivedText, setRcReceivedText] = useState<string | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const connectedVoiceRef = useRef(connectedVoice);
  const uidRef = useRef(uid);
  const watchingUidRef = useRef<string | null>(null);
  const qualityRef = useRef<ScreenQualityConfig>(quality);
  const shareSessionRef = useRef<string>('');
  const watchSessionRef = useRef<string>('');
  const onSetFlagRef = useRef(onSetScreenSharingFlag);
  const rcStateRef = useRef<RemoteControlState>('idle');
  const rcControllerUidRef = useRef<string | null>(null);
  const lastPointerSendRef = useRef(0);
  const eventSeqRef = useRef(1);

  const senderPeersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const senderChannelsRef = useRef<Map<string, RTCDataChannel>>(new Map());
  const senderPendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
  const senderSessionsRef = useRef<Map<string, string>>(new Map());

  const viewerPeerRef = useRef<RTCPeerConnection | null>(null);
  const viewerChannelRef = useRef<RTCDataChannel | null>(null);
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

  useEffect(() => {
    rcStateRef.current = rcState;
  }, [rcState]);

  const pushRipple = useCallback((x: number, y: number, button: 'left' | 'right' | 'dbl') => {
    const id = ++eventSeqRef.current;
    setRcRipples((prev) => [...prev.slice(-8), { id, x, y, button }]);
    setTimeout(() => {
      setRcRipples((prev) => prev.filter((r) => r.id !== id));
    }, 900);
  }, []);

  const pushEvent = useCallback((label: string) => {
    const id = ++eventSeqRef.current;
    setRcLastEvent({ id, label });
    setTimeout(() => {
      setRcLastEvent((prev) => (prev?.id === id ? null : prev));
    }, 2400);
  }, []);

  const resetRemoteControl = useCallback(() => {
    rcControllerUidRef.current = null;
    setRcState('idle');
    setRcPeerName('');
    setRcRemotePointer(null);
    setRcRipples([]);
    setRcDrawSegments([]);
    setRcLastEvent(null);
  }, []);

  const handleControlMessage = useCallback(
    (peerUid: string, raw: string, isSenderSide: boolean) => {
      let msg: RemoteControlMessage;
      try {
        msg = JSON.parse(raw) as RemoteControlMessage;
      } catch {
        return;
      }

      if (msg.type === 'rc:request' && isSenderSide) {
        rcControllerUidRef.current = peerUid;
        setRcPeerName(msg.fromName || 'عضو');
        setRcState('pending-incoming');
        return;
      }

      if (msg.type === 'rc:approve' && !isSenderSide) {
        setRcState('active');
        pushEvent('تمت الموافقة على التحكم عن بُعد');
        return;
      }

      if (msg.type === 'rc:deny' && !isSenderSide) {
        resetRemoteControl();
        setScreenError('تم رفض طلب التحكم عن بُعد.');
        return;
      }

      if (msg.type === 'rc:revoke') {
        if (!isSenderSide || rcControllerUidRef.current === peerUid) {
          resetRemoteControl();
          pushEvent('تم إيقاف التحكم عن بُعد');
        }
        return;
      }

      // Only accept live interaction events from an active approved controller
      if (isSenderSide && (rcStateRef.current !== 'active' || rcControllerUidRef.current !== peerUid)) {
        return;
      }

      if (msg.type === 'rc:pointer') {
        setRcRemotePointer(
          msg.active
            ? {
                x: Math.max(0, Math.min(1, msg.x)),
                y: Math.max(0, Math.min(1, msg.y)),
                active: true,
                name: msg.name,
              }
            : null
        );
        return;
      }

      if (msg.type === 'rc:click') {
        pushRipple(msg.x, msg.y, msg.button);
        const label =
          msg.button === 'right'
            ? 'نقر بزر الفأرة الأيمن'
            : msg.button === 'dbl'
              ? 'نقر مزدوج'
              : 'نقر بالزر الأيسر';
        pushEvent(label);
        return;
      }

      if (msg.type === 'rc:scroll') {
        pushEvent(msg.dy > 0 ? 'تمرير للأسفل' : 'تمرير للأعلى');
        return;
      }

      if (msg.type === 'rc:key') {
        pushEvent(`مفتاح: ${msg.key}`);
        return;
      }

      if (msg.type === 'rc:text') {
        const clean = String(msg.text || '').slice(0, 1000);
        if (clean) {
          setRcReceivedText(clean);
          pushEvent('تم استلام نص من المتحكّم');
        }
        return;
      }

      if (msg.type === 'rc:draw') {
        const id = ++eventSeqRef.current;
        setRcDrawSegments((prev) => [
          ...prev.slice(-180),
          { id, x1: msg.x1, y1: msg.y1, x2: msg.x2, y2: msg.y2, color: msg.color || '#f23f43' },
        ]);
        return;
      }

      if (msg.type === 'rc:clear-draw') {
        setRcDrawSegments([]);
      }
    },
    [pushEvent, pushRipple, resetRemoteControl]
  );

  const sendToViewerChannel = useCallback((msg: RemoteControlMessage) => {
    const ch = viewerChannelRef.current;
    if (ch && ch.readyState === 'open') {
      try {
        ch.send(JSON.stringify(msg));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  const sendToControllerChannel = useCallback((msg: RemoteControlMessage) => {
    const target = rcControllerUidRef.current;
    if (!target) return false;
    const ch = senderChannelsRef.current.get(target);
    if (ch && ch.readyState === 'open') {
      try {
        ch.send(JSON.stringify(msg));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  const closeSenderPeer = useCallback(
    (viewerUid: string) => {
      const ch = senderChannelsRef.current.get(viewerUid);
      if (ch) {
        ch.onmessage = null;
        ch.onopen = null;
        ch.onclose = null;
        ch.close();
        senderChannelsRef.current.delete(viewerUid);
      }
      const pc = senderPeersRef.current.get(viewerUid);
      if (pc) {
        pc.onicecandidate = null;
        pc.onconnectionstatechange = null;
        pc.close();
        senderPeersRef.current.delete(viewerUid);
      }
      senderPendingIceRef.current.delete(viewerUid);
      senderSessionsRef.current.delete(viewerUid);
      if (rcControllerUidRef.current === viewerUid) {
        resetRemoteControl();
      }
    },
    [resetRemoteControl]
  );

  const closeAllSenderPeers = useCallback(() => {
    senderChannelsRef.current.forEach((ch) => {
      ch.onmessage = null;
      ch.onopen = null;
      ch.onclose = null;
      ch.close();
    });
    senderChannelsRef.current.clear();
    senderPeersRef.current.forEach((pc) => {
      pc.onicecandidate = null;
      pc.onconnectionstatechange = null;
      pc.close();
    });
    senderPeersRef.current.clear();
    senderPendingIceRef.current.clear();
    senderSessionsRef.current.clear();
    resetRemoteControl();
  }, [resetRemoteControl]);

  const stopWatching = useCallback(() => {
    if (viewerChannelRef.current) {
      viewerChannelRef.current.onmessage = null;
      viewerChannelRef.current.onopen = null;
      viewerChannelRef.current.onclose = null;
      viewerChannelRef.current.close();
      viewerChannelRef.current = null;
    }
    if (viewerPeerRef.current) {
      viewerPeerRef.current.onicecandidate = null;
      viewerPeerRef.current.ontrack = null;
      viewerPeerRef.current.ondatachannel = null;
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
    setRcDataReady(false);
    resetRemoteControl();
  }, [resetRemoteControl]);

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
    setRcDataReady(false);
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

      // Attach AnyDesk-style Remote Control DataChannel
      const dc = pc.createDataChannel('remote-control', { ordered: true });
      senderChannelsRef.current.set(viewerUid, dc);
      dc.onopen = () => {
        setRcDataReady(true);
      };
      dc.onclose = () => {
        if (rcControllerUidRef.current === viewerUid) {
          resetRemoteControl();
        }
      };
      dc.onmessage = (event) => {
        if (typeof event.data === 'string') {
          handleControlMessage(viewerUid, event.data, true);
        }
      };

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
    [closeSenderPeer, handleControlMessage, resetRemoteControl]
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

  // Remote Control actions
  const requestControl = useCallback(
    (myName: string) => {
      if (!sendToViewerChannel({ type: 'rc:request', fromName: myName })) {
        setScreenError('قناة التحكم المباشر غير جاهزة بعد. انتظر لحظة حتى يكتمل الاتصال بالبث.');
        return;
      }
      setRcState('pending-outgoing');
    },
    [sendToViewerChannel]
  );

  const approveControl = useCallback(() => {
    if (sendToControllerChannel({ type: 'rc:approve' })) {
      setRcState('active');
    }
  }, [sendToControllerChannel]);

  const denyControl = useCallback(() => {
    sendToControllerChannel({ type: 'rc:deny' });
    resetRemoteControl();
  }, [sendToControllerChannel, resetRemoteControl]);

  const revokeControl = useCallback(() => {
    if (isSharing) {
      sendToControllerChannel({ type: 'rc:revoke' });
    } else {
      sendToViewerChannel({ type: 'rc:revoke' });
    }
    resetRemoteControl();
  }, [isSharing, sendToControllerChannel, sendToViewerChannel, resetRemoteControl]);

  const sendPointer = useCallback(
    (x: number, y: number, active: boolean, myName: string) => {
      if (rcStateRef.current !== 'active' || isSharing) return;
      const now = Date.now();
      if (active && now - lastPointerSendRef.current < 32) return;
      lastPointerSendRef.current = now;
      sendToViewerChannel({ type: 'rc:pointer', x, y, active, name: myName });
    },
    [isSharing, sendToViewerChannel]
  );

  const sendClick = useCallback(
    (x: number, y: number, button: 'left' | 'right' | 'dbl') => {
      if (rcStateRef.current !== 'active' || isSharing) return;
      pushRipple(x, y, button);
      sendToViewerChannel({ type: 'rc:click', x, y, button });
    },
    [isSharing, pushRipple, sendToViewerChannel]
  );

  const sendScroll = useCallback(
    (x: number, y: number, dy: number) => {
      if (rcStateRef.current !== 'active' || isSharing) return;
      sendToViewerChannel({ type: 'rc:scroll', x, y, dy });
    },
    [isSharing, sendToViewerChannel]
  );

  const sendKey = useCallback(
    (key: string) => {
      if (rcStateRef.current !== 'active' || isSharing) return;
      sendToViewerChannel({ type: 'rc:key', key });
      pushEvent(`تم إرسال المفتاح: ${key}`);
    },
    [isSharing, pushEvent, sendToViewerChannel]
  );

  const sendRemoteText = useCallback(
    (text: string) => {
      const clean = text.trim().slice(0, 1000);
      if (!clean || rcStateRef.current !== 'active' || isSharing) return;
      if (sendToViewerChannel({ type: 'rc:text', text: clean })) {
        pushEvent('تم إرسال النص للطرف الآخر');
      }
    },
    [isSharing, pushEvent, sendToViewerChannel]
  );

  const sendDrawSegment = useCallback(
    (x1: number, y1: number, x2: number, y2: number, color: string) => {
      if (rcStateRef.current !== 'active' || isSharing) return;
      const id = ++eventSeqRef.current;
      setRcDrawSegments((prev) => [...prev.slice(-180), { id, x1, y1, x2, y2, color }]);
      sendToViewerChannel({ type: 'rc:draw', x1, y1, x2, y2, color });
    },
    [isSharing, sendToViewerChannel]
  );

  const clearRemoteDraw = useCallback(() => {
    setRcDrawSegments([]);
    if (isSharing) {
      sendToControllerChannel({ type: 'rc:clear-draw' });
    } else {
      sendToViewerChannel({ type: 'rc:clear-draw' });
    }
  }, [isSharing, sendToControllerChannel, sendToViewerChannel]);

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

      if (viewerChannelRef.current) {
        viewerChannelRef.current.onmessage = null;
        viewerChannelRef.current.onopen = null;
        viewerChannelRef.current.onclose = null;
        viewerChannelRef.current.close();
        viewerChannelRef.current = null;
      }
      if (viewerPeerRef.current) {
        viewerPeerRef.current.onicecandidate = null;
        viewerPeerRef.current.ontrack = null;
        viewerPeerRef.current.ondatachannel = null;
        viewerPeerRef.current.onconnectionstatechange = null;
        viewerPeerRef.current.close();
      }
      viewerPendingIceRef.current = [];
      watchSessionRef.current = sig.streamSessionId;
      setRcDataReady(false);

      const pc = new RTCPeerConnection(RTC_CONFIG);
      viewerPeerRef.current = pc;

      pc.ondatachannel = (event) => {
        if (event.channel.label !== 'remote-control') return;
        const dc = event.channel;
        viewerChannelRef.current = dc;
        dc.onopen = () => setRcDataReady(true);
        dc.onclose = () => {
          setRcDataReady(false);
          resetRemoteControl();
        };
        dc.onmessage = (msgEv) => {
          if (typeof msgEv.data === 'string') {
            handleControlMessage(sig.fromUid, msgEv.data, false);
          }
        };
      };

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
          // Leave WebRTC voice-audio mesh signals for useVoiceAudio
          if (sig.streamSessionId?.startsWith('aud_')) return;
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
  }, [uid, serverId, channelId, createSenderOffer, handleControlMessage, resetRemoteControl]);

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
    rcState,
    rcPeerName,
    rcDataReady,
    rcRemotePointer,
    rcRipples,
    rcDrawSegments,
    rcLastEvent,
    rcReceivedText,
    startScreenShare,
    stopScreenShare,
    changeScreenSource,
    applyQuality,
    toggleShareAudio,
    watchStream,
    stopWatching,
    clearError: () => setScreenError(null),
    requestControl,
    approveControl,
    denyControl,
    revokeControl,
    sendPointer,
    sendClick,
    sendScroll,
    sendKey,
    sendRemoteText,
    sendDrawSegment,
    clearRemoteDraw,
    clearReceivedText: () => setRcReceivedText(null),
  };
}
