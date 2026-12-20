import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ClipboardCopy,
  Eraser,
  HeadphoneOff,
  Headphones,
  Keyboard,
  Lock,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  MonitorOff,
  MonitorUp,
  MousePointer2,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  PhoneOff,
  PictureInPicture2,
  Radio,
  RefreshCw,
  SendHorizontal,
  ShieldAlert,
  SlidersHorizontal,
  UserPlus,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  RemoteControlState,
  RemoteDrawSegment,
  RemotePointer,
  RemoteRipple,
  ScreenFps,
  ScreenQualityConfig,
  ScreenResolution,
} from '../hooks/useScreenShare';
import { ChannelDoc, VoiceParticipantDoc } from '../types/chat';
import { Avatar } from './Avatar';

interface VoiceStageProps {
  channel: ChannelDoc;
  participants: VoiceParticipantDoc[];
  currentUserId: string;
  currentUserName: string;
  isConnectedHere: boolean;
  muted: boolean;
  deafened: boolean;
  micLevel: number;
  micError: string | null;
  voicePeerStates?: Record<string, RTCPeerConnectionState>;
  audioBlocked?: boolean;
  onUnlockAudio?: () => void;
  onRetryVoice?: () => void;
  isSharing: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  watchingUid: string | null;
  streamStatus: 'idle' | 'connecting' | 'connected' | 'failed';
  screenError: string | null;
  quality: ScreenQualityConfig;
  shareAudioEnabled: boolean;
  hasShareAudio: boolean;
  theaterMode: boolean;
  // AnyDesk-style Remote Control
  rcState: RemoteControlState;
  rcPeerName: string;
  rcDataReady: boolean;
  rcRemotePointer: RemotePointer | null;
  rcRipples: RemoteRipple[];
  rcDrawSegments: RemoteDrawSegment[];
  rcLastEvent: { id: number; label: string } | null;
  rcReceivedText: string | null;
  onToggleTheaterMode: () => void;
  onInviteFriend?: () => void;
  hasNitro?: boolean;
  onJoin: () => void;
  onLeave: () => void;
  onToggleMute: () => void;
  onToggleDeafen: () => void;
  onStartScreenShare: (overrideQuality?: ScreenQualityConfig) => void;
  onStopScreenShare: () => void;
  onChangeScreenSource: () => void;
  onApplyQuality: (next: ScreenQualityConfig) => void;
  onToggleShareAudio: () => void;
  onWatchStream: (sharerUid: string) => void;
  onStopWatching: () => void;
  onClearScreenError: () => void;
  onRequestControl: (myName: string) => void;
  onApproveControl: () => void;
  onDenyControl: () => void;
  onRevokeControl: () => void;
  onSendPointer: (x: number, y: number, active: boolean, myName: string) => void;
  onSendClick: (x: number, y: number, button: 'left' | 'right' | 'dbl') => void;
  onSendScroll: (x: number, y: number, dy: number) => void;
  onSendKey: (key: string) => void;
  onSendRemoteText: (text: string) => void;
  onSendDrawSegment: (x1: number, y1: number, x2: number, y2: number, color: string) => void;
  onClearRemoteDraw: () => void;
  onClearReceivedText: () => void;
}

const RESOLUTIONS: ScreenResolution[] = ['480p', '720p', '1080p'];
const FPS_OPTIONS: ScreenFps[] = [15, 30, 60];
const QUICK_KEYS = ['Enter', 'Escape', 'Tab', 'Backspace', 'Space'];

export const VoiceStage: React.FC<VoiceStageProps> = ({
  channel,
  participants,
  currentUserId,
  currentUserName,
  isConnectedHere,
  muted,
  deafened,
  micLevel,
  micError,
  voicePeerStates = {},
  audioBlocked = false,
  onUnlockAudio,
  onRetryVoice,
  isSharing,
  localStream,
  remoteStream,
  watchingUid,
  streamStatus,
  screenError,
  quality,
  shareAudioEnabled,
  hasShareAudio,
  theaterMode,
  rcState,
  rcPeerName,
  rcDataReady,
  rcRemotePointer,
  rcRipples,
  rcDrawSegments,
  rcLastEvent,
  rcReceivedText,
  onToggleTheaterMode,
  onInviteFriend,
  hasNitro = false,
  onJoin,
  onLeave,
  onToggleMute,
  onToggleDeafen,
  onStartScreenShare,
  onStopScreenShare,
  onChangeScreenSource,
  onApplyQuality,
  onToggleShareAudio,
  onWatchStream,
  onStopWatching,
  onClearScreenError,
  onRequestControl,
  onApproveControl,
  onDenyControl,
  onRevokeControl,
  onSendPointer,
  onSendClick,
  onSendScroll,
  onSendKey,
  onSendRemoteText,
  onSendDrawSegment,
  onClearRemoteDraw,
  onClearReceivedText,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef<{ x: number; y: number } | null>(null);

  const [streamMuted, setStreamMuted] = useState(false);
  const [streamVolume, setStreamVolume] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fitMode, setFitMode] = useState<'contain' | 'cover'>('contain');
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [videoMeta, setVideoMeta] = useState<{ width: number; height: number; fps?: number } | null>(
    null
  );
  const [rcTool, setRcTool] = useState<'pointer' | 'draw'>('pointer');
  const [remoteTextDraft, setRemoteTextDraft] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [captureKeys, setCaptureKeys] = useState(false);

  const showingLocal = isSharing && Boolean(localStream);
  const showingRemote = !showingLocal && Boolean(watchingUid);
  const activeStream = showingLocal ? localStream : remoteStream;
  const activeSharer = showingRemote
    ? participants.find((p) => p.uid === watchingUid) || null
    : null;
  const firstOtherSharer = participants.find((p) => p.uid !== currentUserId && p.screenSharing);

  const isControllerActive = showingRemote && rcState === 'active';
  const isHostControlled = showingLocal && rcState === 'active';

  const pipSupported =
    typeof document !== 'undefined' && 'pictureInPictureEnabled' in document;

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (activeStream) {
      el.srcObject = activeStream;
      el.volume = streamMuted || deafened || showingLocal ? 0 : streamVolume;
      el.play().catch(() => {
        if (!showingLocal) {
          setStreamMuted(true);
          el.muted = true;
          el.play().catch(() => {});
        }
      });
    } else {
      el.srcObject = null;
      setVideoMeta(null);
    }
  }, [activeStream, showingLocal, deafened, streamMuted, streamVolume]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = streamMuted || deafened || showingLocal ? 0 : streamVolume;
  }, [streamVolume, streamMuted, deafened, showingLocal]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !activeStream) return;

    const readMeta = () => {
      const vt = activeStream.getVideoTracks()[0];
      const settings = vt?.getSettings?.();
      const width = el.videoWidth || settings?.width || 0;
      const height = el.videoHeight || settings?.height || 0;
      if (width > 0 && height > 0) {
        setVideoMeta({
          width,
          height,
          fps: settings?.frameRate ? Math.round(settings.frameRate) : undefined,
        });
      }
    };

    readMeta();
    el.addEventListener('loadedmetadata', readMeta);
    el.addEventListener('resize', readMeta);
    return () => {
      el.removeEventListener('loadedmetadata', readMeta);
      el.removeEventListener('resize', readMeta);
    };
  }, [activeStream, quality]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Optional keyboard forwarding while controller has keyboard capture toggled on
  useEffect(() => {
    if (!isControllerActive || !captureKeys) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      e.preventDefault();
      onSendKey(e.key);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isControllerActive, captureKeys, onSendKey]);

  const getNormCoords = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isControllerActive) return;
    const { x, y } = getNormCoords(e);
    onSendPointer(x, y, true, currentUserName);

    if (rcTool === 'draw' && drawingRef.current) {
      onSendDrawSegment(drawingRef.current.x, drawingRef.current.y, x, y, '#f23f43');
      drawingRef.current = { x, y };
    }
  };

  const handleStageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isControllerActive || rcTool !== 'draw' || e.button !== 0) return;
    drawingRef.current = getNormCoords(e);
  };

  const handleStageMouseUp = () => {
    drawingRef.current = null;
  };

  const handleStageMouseLeave = () => {
    drawingRef.current = null;
    if (isControllerActive) {
      onSendPointer(0, 0, false, currentUserName);
    }
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isControllerActive || rcTool !== 'pointer') return;
    const { x, y } = getNormCoords(e);
    onSendClick(x, y, 'left');
  };

  const handleStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isControllerActive && rcTool === 'pointer') {
      const { x, y } = getNormCoords(e);
      onSendClick(x, y, 'dbl');
      return;
    }
    toggleFullscreen();
  };

  const handleStageContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isControllerActive) return;
    e.preventDefault();
    const { x, y } = getNormCoords(e);
    onSendClick(x, y, 'right');
  };

  const handleStageWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isControllerActive) return;
    const { x, y } = getNormCoords(e);
    onSendScroll(x, y, Math.sign(e.deltaY));
  };

  const toggleFullscreen = () => {
    const target = stageContainerRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {});
    }
  };

  const togglePiP = async () => {
    const el = videoRef.current;
    if (!el || !pipSupported) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await el.requestPictureInPicture();
      }
    } catch {
      // Browser declined PiP
    }
  };

  const handleToggleScreen = () => {
    setShowQualityMenu(false);
    if (isSharing) {
      onStopScreenShare();
    } else {
      onStartScreenShare();
    }
  };

  const handleCopyReceived = async () => {
    if (!rcReceivedText) return;
    try {
      await navigator.clipboard.writeText(rcReceivedText);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const isStageActive = showingLocal || showingRemote;

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-[#111114]">
      {/* Voice Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#121214]/90 px-5 backdrop-blur-sm">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#23a55a]/15 text-[#23a55a]">
            <Volume2 className="h-4 w-4" />
          </span>
          <h1 className="truncate font-display text-[15px] font-bold text-[#f1f5f9] whitespace-nowrap shrink-0">
            {channel.name}
          </h1>
          <span className="text-xs text-[#64748b] whitespace-nowrap shrink-0 tabular-nums">
            · {participants.length} مشارك
          </span>
          {(isSharing || Boolean(firstOtherSharer)) && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white whitespace-nowrap">
              <Radio className="h-2.5 w-2.5" />
              <span>مباشر</span>
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {onInviteFriend && (
            <button
              type="button"
              onClick={onInviteFriend}
              title="دعوة صديق للمكالمة"
              aria-label="دعوة صديق للمكالمة"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#5865f2] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] whitespace-nowrap"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>دعوة صديق</span>
            </button>
          )}
          {isStageActive && (
            <button
              onClick={onToggleTheaterMode}
              title={theaterMode ? 'إظهار القوائم الجانبية' : 'وضع المسرح (إخفاء القوائم)'}
              aria-label={theaterMode ? 'إظهار القوائم الجانبية' : 'وضع المسرح'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#94a3b8] transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              {theaterMode ? (
                <PanelRightOpen className="h-4.5 w-4.5" />
              ) : (
                <PanelRightClose className="h-4.5 w-4.5" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main Stage */}
      <div className="custom-scroll flex flex-1 flex-col items-center justify-center overflow-y-auto bg-[#111114] p-4">
        {isStageActive ? (
          <div className="flex h-full w-full max-w-6xl flex-col items-center justify-center gap-3">
            {/* Incoming Remote Control Approval Banner (Broadcaster side) */}
            {showingLocal && rcState === 'pending-incoming' && (
              <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#202024] px-4 py-2.5 ring-1 ring-amber-400/50">
                <div className="flex min-w-0 items-center gap-2.5 text-xs text-[#f1f5f9]">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
                  <span className="truncate font-semibold">
                    «{rcPeerName}» يطلب التحكم عن بُعد والتأشير على شاشتك
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={onApproveControl}
                    className="rounded-lg bg-[#23a55a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0ea271] whitespace-nowrap"
                  >
                    سماح
                  </button>
                  <button
                    onClick={onDenyControl}
                    className="rounded-md bg-[#da373c] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b52a2e] whitespace-nowrap"
                  >
                    رفض
                  </button>
                </div>
              </div>
            )}

            {/* Received Text / Clipboard Banner (Broadcaster side) */}
            {showingLocal && rcReceivedText && (
              <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#202024] px-4 py-2.5 ring-1 ring-[#5865f2]/40">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold text-[#a5b4fc]">
                    نص مُرسَل من المتحكّم عن بُعد
                  </div>
                  <div className="truncate text-xs text-[#f1f5f9]">{rcReceivedText}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    onClick={handleCopyReceived}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#5865f2] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4752c4]"
                  >
                    {copiedText ? <Check className="h-3 w-3" /> : <ClipboardCopy className="h-3 w-3" />}
                    <span>{copiedText ? 'تم النسخ' : 'نسخ'}</span>
                  </button>
                  <button
                    onClick={onClearReceivedText}
                    aria-label="إغلاق النص"
                    className="rounded-lg p-1 text-[#94a3b8] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* Screen Share Player Container */}
            <div
              ref={stageContainerRef}
              className={`group relative flex w-full flex-1 min-h-[260px] max-h-[calc(100vh-250px)] items-center justify-center overflow-hidden rounded-2xl bg-[#05070a] ring-1 ${
                isControllerActive || isHostControlled
                  ? 'ring-[#23a55a]/70'
                  : 'ring-white/[0.08]'
              }`}
            >
              {activeStream ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted={showingLocal || streamMuted || deafened}
                  className={`h-full w-full bg-black ${
                    fitMode === 'cover' ? 'object-cover' : 'object-contain'
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center gap-3 text-center text-[#94a3b8]">
                  <MonitorUp className="h-10 w-10 text-[#5865f2]" />
                  <p className="text-sm font-medium text-[#f1f5f9]">
                    {streamStatus === 'failed'
                      ? 'تعذّر الاتصال بالبث المباشر'
                      : `جاري الاتصال ببث ${activeSharer?.displayName || ''}...`}
                  </p>
                  {streamStatus === 'failed' && watchingUid && (
                    <button
                      onClick={() => onWatchStream(watchingUid)}
                      className="rounded-lg bg-[#5865f2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4752c4]"
                    >
                      إعادة المحاولة
                    </button>
                  )}
                </div>
              )}

              {/* Interactive Remote Control Capture Layer */}
              {activeStream && (
                <div
                  onMouseMove={handleStageMouseMove}
                  onMouseDown={handleStageMouseDown}
                  onMouseUp={handleStageMouseUp}
                  onMouseLeave={handleStageMouseLeave}
                  onClick={handleStageClick}
                  onDoubleClick={handleStageDoubleClick}
                  onContextMenu={handleStageContextMenu}
                  onWheel={handleStageWheel}
                  className={`absolute inset-0 z-10 ${
                    isControllerActive
                      ? rcTool === 'draw'
                        ? 'cursor-crosshair'
                        : 'cursor-none'
                      : 'pointer-events-none'
                  }`}
                >
                  {/* Laser Annotation SVG Overlay */}
                  {rcDrawSegments.length > 0 && (
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      {rcDrawSegments.map((seg) => (
                        <line
                          key={seg.id}
                          x1={seg.x1 * 100}
                          y1={seg.y1 * 100}
                          x2={seg.x2 * 100}
                          y2={seg.y2 * 100}
                          stroke={seg.color}
                          strokeWidth="0.6"
                          strokeLinecap="round"
                        />
                      ))}
                    </svg>
                  )}

                  {/* Click Ripples */}
                  {rcRipples.map((r) => (
                    <span
                      key={r.id}
                      style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%` }}
                      className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 animate-ping ${
                        r.button === 'right'
                          ? 'h-9 w-9 border-amber-400'
                          : r.button === 'dbl'
                            ? 'h-12 w-12 border-[#5865f2]'
                            : 'h-9 w-9 border-[#23a55a]'
                      }`}
                    />
                  ))}

                  {/* Remote Controller Live Cursor (Broadcaster view) */}
                  {isHostControlled && rcRemotePointer?.active && (
                    <div
                      style={{
                        left: `${rcRemotePointer.x * 100}%`,
                        top: `${rcRemotePointer.y * 100}%`,
                      }}
                      className="pointer-events-none absolute z-20 flex items-start gap-1"
                    >
                      <MousePointer2 className="h-5 w-5 -translate-x-0.5 -translate-y-0.5 fill-[#23a55a] text-white drop-shadow-md" />
                      <span className="mt-3 rounded-md bg-[#23a55a] px-1.5 py-0.5 text-[10px] font-bold text-white shadow whitespace-nowrap">
                        {rcRemotePointer.name || rcPeerName || 'متحكّم'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Top Overlay: Live tag & Sharer name & RC Status */}
              <div className="pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center justify-between gap-2">
                <div className="pointer-events-auto inline-flex flex-wrap items-center gap-2 rounded-lg bg-[#1f1f23]/80 px-2.5 py-1 backdrop-blur-xs">
                  <span className="inline-flex items-center gap-1 rounded bg-red-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    مباشر
                  </span>
                  <span className="text-xs font-semibold text-[#f1f5f9]">
                    {showingLocal
                      ? 'شاشتك المشاركة'
                      : activeSharer?.displayName || 'بث مباشر'}
                  </span>
                  {videoMeta && (
                    <span className="hidden font-mono text-[10px] text-[#94a3b8] tabular-nums sm:inline">
                      {videoMeta.height}p{videoMeta.fps ? ` · ${videoMeta.fps}fps` : ''}
                    </span>
                  )}
                  {(isHostControlled || isControllerActive) && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#23a55a] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      <MousePointer2 className="h-2.5 w-2.5" />
                      <span>{isHostControlled ? `${rcPeerName} يتحكم` : 'التحكم مفعّل'}</span>
                    </span>
                  )}
                </div>

                <div className="pointer-events-auto flex items-center gap-1.5">
                  {rcLastEvent && (
                    <span className="hidden rounded-md bg-black/80 px-2 py-1 text-[10px] font-medium text-[#dbdee1] sm:inline">
                      {rcLastEvent.label}
                    </span>
                  )}
                  {(isHostControlled || isControllerActive) && (
                    <button
                      onClick={onRevokeControl}
                      className="flex h-7 items-center gap-1 rounded-md bg-[#f0b232]/90 px-2.5 text-[11px] font-bold text-[#1e1f22] hover:bg-[#f0b232]"
                    >
                      <span>إيقاف التحكم</span>
                    </button>
                  )}
                  <button
                    onClick={showingLocal ? onStopScreenShare : onStopWatching}
                    title={showingLocal ? 'إيقاف البث' : 'إغلاق المشاهدة'}
                    aria-label={showingLocal ? 'إيقاف البث' : 'إغلاق المشاهدة'}
                    className="flex h-7 items-center gap-1 rounded-md bg-[#da373c]/90 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#da373c]"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{showingLocal ? 'إيقاف البث' : 'إغلاق'}</span>
                  </button>
                </div>
              </div>

              {/* Bottom Overlay Screen Control Bar */}
              <div className="absolute right-0 bottom-0 left-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-t from-black/95 via-black/65 to-transparent px-3 pt-8 pb-3">
                {/* Right Controls (Audio / Volume / Remote Control Request / Source) */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {showingRemote ? (
                    <>
                      <div className="flex items-center gap-1.5 rounded-lg bg-black/65 px-2 py-1 backdrop-blur-xs">
                        <button
                          onClick={() => setStreamMuted((m) => !m)}
                          title={streamMuted ? 'تشغيل صوت البث' : 'كتم صوت البث'}
                          aria-label={streamMuted ? 'تشغيل صوت البث' : 'كتم صوت البث'}
                          className="flex h-7 w-7 items-center justify-center rounded text-white hover:bg-white/15"
                        >
                          {streamMuted || streamVolume === 0 ? (
                            <VolumeX className="h-4 w-4 text-[#f23f43]" />
                          ) : (
                            <Volume2 className="h-4 w-4" />
                          )}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={streamMuted ? 0 : streamVolume}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            setStreamVolume(v);
                            if (v > 0 && streamMuted) setStreamMuted(false);
                          }}
                          aria-label="مستوى صوت البث"
                          className="stream-slider w-16 cursor-pointer sm:w-20"
                        />
                        <span className="hidden font-mono text-[10px] text-[#dbdee1] tabular-nums sm:inline">
                          {Math.round((streamMuted ? 0 : streamVolume) * 100)}%
                        </span>
                      </div>

                      {/* AnyDesk Remote Control Button */}
                      {rcState === 'idle' && (
                        <button
                          onClick={() => onRequestControl(currentUserName)}
                          disabled={!rcDataReady}
                          title={rcDataReady ? 'طلب التحكم عن بُعد (AnyDesk)' : 'بانتظار جاهزية الاتصال'}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#5865f2] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#4752c4] disabled:opacity-50 whitespace-nowrap"
                        >
                          <MousePointer2 className="h-3.5 w-3.5" />
                          <span>طلب التحكم</span>
                        </button>
                      )}
                      {rcState === 'pending-outgoing' && (
                        <button
                          onClick={onRevokeControl}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-400/90 px-2.5 text-xs font-bold text-[#121214] whitespace-nowrap"
                        >
                          <span>بانتظار الموافقة... (إلغاء)</span>
                        </button>
                      )}
                      {rcState === 'active' && (
                        <div className="flex items-center gap-1 rounded-lg bg-[#1f1f23]/80 p-0.5 backdrop-blur-xs">
                          <button
                            onClick={() => setRcTool('pointer')}
                            title="مؤشر ونقر"
                            className={`inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                              rcTool === 'pointer'
                                ? 'bg-[#23a55a] text-white'
                                : 'text-[#94a3b8] hover:text-white'
                            }`}
                          >
                            <MousePointer2 className="h-3 w-3" />
                            <span>مؤشر</span>
                          </button>
                          <button
                            onClick={() => setRcTool('draw')}
                            title="قلم تأشير على الشاشة"
                            className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold transition-colors ${
                              rcTool === 'draw'
                                ? 'bg-[#da373c] text-white'
                                : 'text-[#b5bac1] hover:text-white'
                            }`}
                          >
                            <Pencil className="h-3 w-3" />
                            <span>تأشير</span>
                          </button>
                          <button
                            onClick={onClearRemoteDraw}
                            title="مسح التأشير"
                            aria-label="مسح التأشير"
                            className="flex h-7 w-7 items-center justify-center rounded text-[#b5bac1] hover:bg-white/15 hover:text-white"
                          >
                            <Eraser className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={onChangeScreenSource}
                        title="تغيير الشاشة أو النافذة"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black/65 px-2.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>تغيير الشاشة</span>
                      </button>

                      {hasShareAudio && (
                        <button
                          onClick={onToggleShareAudio}
                          title={shareAudioEnabled ? 'كتم صوت الشاشة' : 'تشغيل صوت الشاشة'}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium backdrop-blur-xs transition-colors whitespace-nowrap ${
                            shareAudioEnabled
                              ? 'bg-black/65 text-white hover:bg-white/20'
                              : 'bg-[#da373c]/85 text-white hover:bg-[#da373c]'
                          }`}
                        >
                          {shareAudioEnabled ? (
                            <Volume2 className="h-3.5 w-3.5" />
                          ) : (
                            <VolumeX className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {shareAudioEnabled ? 'صوت الشاشة' : 'صوت مكتوم'}
                          </span>
                        </button>
                      )}

                      {rcDrawSegments.length > 0 && (
                        <button
                          onClick={onClearRemoteDraw}
                          title="مسح التأشير"
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-black/65 px-2.5 text-xs font-medium text-white backdrop-blur-xs hover:bg-white/20"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">مسح التأشير</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Left Controls (Quality, Fit/Zoom, PiP, Fullscreen) */}
                <div className="relative flex items-center gap-1">
                  {showingLocal && (
                    <div className="relative">
                      <button
                        onClick={() => setShowQualityMenu((v) => !v)}
                        title="جودة البث ومعدل الإطارات"
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-black/65 px-2.5 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span className="font-mono text-[11px] tabular-nums">
                          {quality.resolution} · {quality.fps}
                        </span>
                      </button>

                      {showQualityMenu && (
                        <div className="absolute bottom-10 left-0 z-30 w-52 rounded-xl border border-white/[0.08] bg-[#1a1a1e] p-3 shadow-2xl">
                          <div className="mb-2 text-[11px] font-bold text-[#f1f5f9]">
                            إعدادات جودة البث
                          </div>
                          <div className="mb-1 text-[10px] text-[#64748b]">الدقة</div>
                          <div className="mb-2.5 grid grid-cols-3 gap-1">
                            {RESOLUTIONS.map((res) => {
                              const locked1080 = res === '1080p' && !hasNitro;
                              return (
                                <button
                                  key={res}
                                  type="button"
                                  disabled={locked1080}
                                  title={
                                    locked1080
                                      ? 'بث 1080p مغلق — يتطلب نيترو من صاحب الموقع أو إنجاز مهمة المكالمة (5 دقائق)'
                                      : undefined
                                  }
                                  onClick={() => {
                                    if (!locked1080) onApplyQuality({ ...quality, resolution: res });
                                  }}
                                  className={`inline-flex items-center justify-center gap-0.5 rounded-lg py-1 font-mono text-[11px] font-semibold transition-colors ${
                                    locked1080
                                      ? 'cursor-not-allowed bg-[#121214] text-[#6d7178] ring-1 ring-white/[0.06]'
                                      : quality.resolution === res
                                        ? 'bg-[#5865f2] text-white'
                                        : 'bg-[#202024] text-[#94a3b8] hover:text-white'
                                  }`}
                                >
                                  {locked1080 && <Lock className="h-2.5 w-2.5" />}
                                  <span>{res}</span>
                                </button>
                              );
                            })}
                          </div>
                          {!hasNitro && (
                            <div className="mb-2 rounded-lg bg-[#a855f7]/10 px-2 py-1.5 text-[10px] leading-4 text-[#d8b4fe]">
                              دقة 1080p مغلقة — يُمنح النيترو من صاحب الموقع أو عبر التحدث مع صديقك 5 دقائق في المهام.
                            </div>
                          )}
                          <div className="mb-1 text-[10px] text-[#64748b]">معدل الإطارات (FPS)</div>
                          <div className="grid grid-cols-3 gap-1">
                            {FPS_OPTIONS.map((fps) => (
                              <button
                                key={fps}
                                onClick={() => onApplyQuality({ ...quality, fps })}
                                className={`rounded-lg py-1 font-mono text-[11px] font-semibold transition-colors ${
                                  quality.fps === fps
                                    ? 'bg-[#5865f2] text-white'
                                    : 'bg-[#202024] text-[#94a3b8] hover:text-white'
                                }`}
                              >
                                {fps}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    onClick={() => setFitMode((m) => (m === 'contain' ? 'cover' : 'contain'))}
                    title={fitMode === 'contain' ? 'تكبير لملء الإطار' : 'إظهار الشاشة كاملة'}
                    aria-label={fitMode === 'contain' ? 'تكبير لملء الإطار' : 'إظهار الشاشة كاملة'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                  >
                    {fitMode === 'contain' ? (
                      <ZoomIn className="h-4 w-4" />
                    ) : (
                      <ZoomOut className="h-4 w-4" />
                    )}
                  </button>

                  {pipSupported && activeStream && (
                    <button
                      onClick={togglePiP}
                      title="نافذة مصغّرة (Picture-in-Picture)"
                      aria-label="نافذة مصغّرة"
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                    >
                      <PictureInPicture2 className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    onClick={toggleFullscreen}
                    title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                    aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/65 text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Active Remote Control Toolbar (Clipboard / Keys / Sandbox note) */}
            {isControllerActive && (
              <div className="flex w-full flex-col gap-2 rounded-2xl bg-[#121214] p-3.5 ring-1 ring-white/[0.06]">
                <div className="flex flex-wrap items-center gap-2">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!remoteTextDraft.trim()) return;
                      onSendRemoteText(remoteTextDraft);
                      setRemoteTextDraft('');
                    }}
                    className="flex min-w-[200px] flex-1 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#121214] px-3 py-1.5"
                  >
                    <input
                      type="text"
                      value={remoteTextDraft}
                      onChange={(e) => setRemoteTextDraft(e.target.value)}
                      placeholder="أرسل نصاً أو رابطاً إلى حافظة الطرف الآخر..."
                      className="flex-1 bg-transparent text-xs text-[#f1f5f9] placeholder-[#64748b] outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!remoteTextDraft.trim()}
                      className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#5865f2] text-white hover:bg-[#4752c4] disabled:opacity-40"
                      aria-label="إرسال النص"
                    >
                      <SendHorizontal className="h-3.5 w-3.5 rotate-180" />
                    </button>
                  </form>

                  <button
                    onClick={() => setCaptureKeys((v) => !v)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      captureKeys
                        ? 'bg-[#23a55a] text-white'
                        : 'bg-[#202024] text-[#94a3b8] hover:text-white'
                    }`}
                  >
                    <Keyboard className="h-3.5 w-3.5" />
                    <span>{captureKeys ? 'التقاط لوحة المفاتيح مفعّل' : 'إرسال ضغطات المفاتيح'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-1">
                    {QUICK_KEYS.map((k) => (
                      <button
                        key={k}
                        onClick={() => onSendKey(k)}
                        className="rounded-lg bg-[#202024] px-2 py-1 font-mono text-[10px] font-semibold text-[#cbd5e1] hover:bg-[#2a2a2f]"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] leading-5 text-[#64748b]">
                  ملاحظة: بسبب قيود أمان المتصفح، يعمل التحكم عن بُعد هنا كمؤشر مباشر وتأشير ونقرات ومفاتيح وإرسال نصوص داخل الجلسة. للتحكم الفعلي بماوس ولوحة مفاتيح نظام التشغيل في برامج سطح المكتب الأخرى مثل AnyDesk تماماً، يتطلب الأمر برنامجاً مكتبياً مُثبتاً على الجهاز.
                </p>
              </div>
            )}

            {/* Compact Participants Strip */}
            <div className="flex w-full flex-wrap items-center justify-center gap-2">
              {participants.map((p) => {
                const isSpeaking = p.speaking && !p.muted && !p.deafened;
                const canWatchThis =
                  isConnectedHere && p.uid !== currentUserId && Boolean(p.screenSharing);
                return (
                  <div
                    key={p.uid}
                    className={`flex items-center gap-2.5 rounded-xl bg-[#121214] px-3 py-1.5 ring-1 transition-colors ${
                      isSpeaking ? 'ring-[#23a55a]' : 'ring-white/[0.06]'
                    }`}
                  >
                    <Avatar
                      src={p.photoURL}
                      name={p.displayName}
                      size="sm"
                      className={
                        isSpeaking ? 'ring-2 ring-[#23a55a] ring-offset-2 ring-offset-[#121214]' : ''
                      }
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-[#f1f5f9]">
                          {p.displayName}
                        </span>
                        {(p.muted || p.deafened) && (
                          <MicOff className="h-3 w-3 shrink-0 text-red-400" />
                        )}
                      </div>
                      {p.screenSharing ? (
                        <div className="text-[10px] font-bold text-red-400">مباشر</div>
                      ) : isConnectedHere && p.uid !== currentUserId && voicePeerStates[p.uid] ? (
                        <div
                          className={`text-[10px] font-medium ${
                            voicePeerStates[p.uid] === 'connected'
                              ? 'text-[#23a55a]'
                              : voicePeerStates[p.uid] === 'failed'
                                ? 'text-red-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {voicePeerStates[p.uid] === 'connected'
                            ? 'صوت متصل'
                            : voicePeerStates[p.uid] === 'failed'
                              ? 'تعذّر الربط'
                              : 'جاري الربط...'}
                        </div>
                      ) : null}
                    </div>
                    {canWatchThis && watchingUid !== p.uid && (
                      <button
                        onClick={() => onWatchStream(p.uid)}
                        className="rounded-lg bg-[#5865f2] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#4752c4] whitespace-nowrap"
                      >
                        مشاهدة
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : participants.length === 0 ? (
          <div className="max-w-md text-center">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#202024] text-[#a5b4fc] ring-1 ring-white/[0.08]">
              <Volume2 className="h-8 w-8" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#f1f5f9]">{channel.name}</h2>
            <p className="mt-2 text-sm text-[#8b96ad]">
              {channel.topic ||
                'لا يوجد أحد في الغرفة الصوتية حالياً. انضم لبدء التحدث أو مشاركة شاشتك مباشرةً.'}
            </p>
            <button
              onClick={onJoin}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#23a55a] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0ea271]"
            >
              <Headphones className="h-4 w-4" />
              <span>الانضمام إلى الصوت</span>
            </button>
          </div>
        ) : (
          <div className="flex w-full max-w-4xl flex-col items-center gap-5">
            {!isConnectedHere && firstOtherSharer && (
              <div className="flex w-full items-center justify-between gap-3 rounded-xl bg-[#121214] px-4 py-3 ring-1 ring-red-500/40">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="rounded bg-red-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    مباشر
                  </span>
                  <span className="truncate text-sm font-medium text-[#f1f5f9]">
                    {firstOtherSharer.displayName} يشارك شاشته الآن
                  </span>
                </div>
                <button
                  onClick={onJoin}
                  className="shrink-0 rounded-lg bg-[#5865f2] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#4752c4] whitespace-nowrap"
                >
                  انضمام والمشاهدة
                </button>
              </div>
            )}

            <div className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {participants.map((p) => {
                const isSpeaking = p.speaking && !p.muted && !p.deafened;
                const isLive = Boolean(p.screenSharing);
                return (
                  <div
                    key={p.uid}
                    className={`relative flex aspect-video flex-col items-center justify-center rounded-2xl bg-[#121214] p-5 transition-all ${
                      isSpeaking
                        ? 'ring-2 ring-[#23a55a]'
                        : isLive
                          ? 'ring-2 ring-red-500/70'
                          : 'ring-1 ring-white/[0.06]'
                    }`}
                  >
                    {isLive && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded bg-red-500/90 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        مباشر
                      </span>
                    )}
                    <Avatar
                      src={p.photoURL}
                      name={p.displayName}
                      size="xl"
                      className={
                        isSpeaking
                          ? 'ring-3 ring-[#23a55a] ring-offset-4 ring-offset-[#121214]'
                          : ''
                      }
                    />
                    <div className="absolute right-3 bottom-2.5 left-3 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 rounded-lg bg-black/55 px-2 py-0.5">
                        <span className="truncate text-xs font-semibold text-white">
                          {p.displayName}
                        </span>
                        {(p.muted || p.deafened) && (
                          <MicOff className="h-3 w-3 shrink-0 text-red-400" />
                        )}
                      </div>
                      {isConnectedHere && p.uid !== currentUserId && voicePeerStates[p.uid] && (
                        <span
                          className={`shrink-0 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold ${
                            voicePeerStates[p.uid] === 'connected'
                              ? 'text-[#23a55a]'
                              : voicePeerStates[p.uid] === 'failed'
                                ? 'text-red-400'
                                : 'text-amber-300'
                          }`}
                        >
                          {voicePeerStates[p.uid] === 'connected'
                            ? 'صوت متصل'
                            : voicePeerStates[p.uid] === 'failed'
                              ? 'تعذّر الربط'
                              : 'جاري الربط...'}
                        </span>
                      )}
                      {isLive && isConnectedHere && p.uid !== currentUserId && (
                        <button
                          onClick={() => onWatchStream(p.uid)}
                          className="shrink-0 rounded-lg bg-[#5865f2] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#4752c4] whitespace-nowrap"
                        >
                          مشاهدة البث
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {screenError && (
          <div className="mt-3 flex max-w-md items-center justify-between gap-3 rounded-lg bg-[#da373c]/15 px-4 py-2 text-xs text-red-200 ring-1 ring-[#da373c]/30">
            <span>{screenError}</span>
            <button
              onClick={onClearScreenError}
              aria-label="إغلاق التنبيه"
              className="shrink-0 text-red-200/80 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {micError && (
          <p className="mt-2 max-w-md rounded-lg bg-amber-500/10 px-4 py-2 text-center text-xs text-amber-200 ring-1 ring-amber-500/25">
            {micError}
          </p>
        )}
      </div>

      {/* Floating Bottom Voice Dock */}
      <div className="flex shrink-0 flex-col items-center gap-2 border-t border-white/[0.05] bg-[#121214] px-4 pt-2.5 pb-4">
        {isConnectedHere && audioBlocked && onUnlockAudio && (
          <button
            onClick={onUnlockAudio}
            className="inline-flex items-center gap-2 rounded-full bg-amber-500/20 px-4 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-amber-400/40 transition-colors hover:bg-amber-500/30"
          >
            <Volume2 className="h-3.5 w-3.5" />
            <span>اضغط لتشغيل صوت الغرفة</span>
          </button>
        )}

        {isConnectedHere && (() => {
          const otherCount = participants.filter((p) => p.uid !== currentUserId).length;
          const peerEntries = Object.values(voicePeerStates);
          const connectedCount = peerEntries.filter((s) => s === 'connected').length;
          const hasFailed = peerEntries.some((s) => s === 'failed');
          return (
            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#64748b]">
              <div className="flex items-center gap-2">
                <span>مستوى الميكروفون</span>
                <div className="h-1 w-24 overflow-hidden rounded-full bg-white/[0.12]">
                  <div
                    className="h-full rounded-full bg-[#23a55a] transition-all duration-100"
                    style={{
                      width: `${muted || deafened ? 0 : Math.min(100, Math.round(micLevel * 100))}%`,
                    }}
                  />
                </div>
              </div>
              {otherCount > 0 && (
                <div className="flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      connectedCount > 0
                        ? 'bg-[#23a55a]'
                        : hasFailed
                          ? 'bg-red-400'
                          : 'bg-amber-400 animate-pulse'
                    }`}
                  />
                  <span
                    className={
                      connectedCount > 0
                        ? 'text-[#23a55a]'
                        : hasFailed
                          ? 'text-red-300'
                          : 'text-amber-300'
                    }
                  >
                    {connectedCount > 0
                      ? `متصل صوتياً · ${connectedCount}`
                      : hasFailed
                        ? 'تعذّر ربط الصوت'
                        : 'جاري ربط الصوت...'}
                  </span>
                  {hasFailed && onRetryVoice && (
                    <button
                      onClick={onRetryVoice}
                      className="rounded-md bg-white/[0.08] px-2 py-0.5 text-[10px] font-semibold text-white transition-colors hover:bg-white/[0.15]"
                    >
                      إعادة الربط
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        <div className="flex items-center gap-3">
          {!isConnectedHere ? (
            <button
              onClick={onJoin}
              className="inline-flex items-center gap-2 rounded-full bg-[#23a55a] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0ea271]"
            >
              <Headphones className="h-4.5 w-4.5" />
              <span>انضم الآن</span>
            </button>
          ) : (
            <>
              <button
                onClick={onToggleMute}
                title={muted || deafened ? 'إلغاء كتم الميكروفون' : 'كتم الميكروفون'}
                aria-label={muted || deafened ? 'إلغاء كتم الميكروفون' : 'كتم الميكروفون'}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                  muted || deafened
                    ? 'bg-white text-[#121214] hover:bg-[#e2e8f0]'
                    : 'bg-[#202024] text-[#f1f5f9] ring-1 ring-white/[0.08] hover:bg-[#2a2a2f]'
                }`}
              >
                {muted || deafened ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              <button
                onClick={onToggleDeafen}
                title={deafened ? 'تشغيل السماعة' : 'كتم السماعة'}
                aria-label={deafened ? 'تشغيل السماعة' : 'كتم السماعة'}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                  deafened
                    ? 'bg-white text-[#121214] hover:bg-[#e2e8f0]'
                    : 'bg-[#202024] text-[#f1f5f9] ring-1 ring-white/[0.08] hover:bg-[#2a2a2f]'
                }`}
              >
                {deafened ? (
                  <HeadphoneOff className="h-5 w-5" />
                ) : (
                  <Headphones className="h-5 w-5" />
                )}
              </button>

              <button
                onClick={handleToggleScreen}
                title={isSharing ? 'إيقاف مشاركة الشاشة' : 'مشاركة الشاشة'}
                aria-label={isSharing ? 'إيقاف مشاركة الشاشة' : 'مشاركة الشاشة'}
                className={`flex h-12 w-12 items-center justify-center rounded-full transition-colors ${
                  isSharing
                    ? 'bg-[#23a55a] text-white hover:bg-[#0ea271]'
                    : 'bg-[#202024] text-[#f1f5f9] ring-1 ring-white/[0.08] hover:bg-[#2a2a2f]'
                }`}
              >
                {isSharing ? (
                  <MonitorOff className="h-5 w-5" />
                ) : (
                  <MonitorUp className="h-5 w-5" />
                )}
              </button>

              <button
                onClick={onLeave}
                title="مغادرة الغرفة"
                aria-label="مغادرة الغرفة"
                className="flex h-12 w-16 items-center justify-center rounded-full bg-red-500 text-white transition-colors hover:bg-red-600"
              >
                <PhoneOff className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
