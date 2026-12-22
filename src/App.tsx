import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmationResult,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { Compass, HelpCircle, Inbox, Link2, Menu, MessageCircle, Plus, Sparkles, Store, Trophy, UserPlus, Users, X } from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CallOverlay } from './components/CallOverlay';
import { ChannelSidebar } from './components/ChannelSidebar';
import { ChatArea } from './components/ChatArea';
import { CouponsModal } from './components/CouponsModal';
import { DiscoverView } from './components/DiscoverView';
import { DmChatArea } from './components/DmChatArea';
import { DmSidebar, HomeSection } from './components/DmSidebar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FriendsHome } from './components/FriendsHome';
import { CoinTargetUser, GiveCoinsModal } from './components/GiveCoinsModal';
import { InviteToCallModal } from './components/InviteToCallModal';
import { MemberSidebar } from './components/MemberSidebar';
import {
  CreateChannelModal,
  CreateServerModal,
  DiscoverServersModal,
  FindUserModal,
  InviteFriendsModal,
  JoinInviteModal,
  ServerSettingsModal,
} from './components/Modals';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { QuickSwitcherModal } from './components/QuickSwitcherModal';
import { ServerRail } from './components/ServerRail';
import { SettingsModal } from './components/SettingsModal';
import { UpdatePrompt } from './components/UpdatePrompt';
import { VoiceStage } from './components/VoiceStage';
import { useDmCall } from './hooks/useDmCall';
import { useScreenShare } from './hooks/useScreenShare';
import { useVoiceAudio } from './hooks/useVoiceAudio';
import { AdminProvider } from './lib/adminContext';
import {
  auth,
  db,
  handleFirestoreError,
  normalizeAuthPassword,
  OperationType,
  testConnection,
  usernameToAuthEmail,
} from './lib/firebase';
import {
  createCallSession,
  createChannel,
  createServer,
  deleteChannel,
  deleteChannelMessage,
  deleteNitroGrant,
  deleteServer,
  deleteVoiceSignal,
  editChannelMessage,
  findUserByUsername,
  grantUserCoins,
  grantUserNitro,
  heartbeatVoiceChannel,
  revokeAllUserNitro,
  joinServer,
  joinServerByInviteCode,
  joinVoiceChannel,
  kickMember,
  leaveServer,
  leaveVoiceChannel,
  listPublicServers,
  openOrCreateDmThread,
  publishSiteAdminMarker,
  RedeemCouponResult,
  regenerateInviteCode,
  removeAllJoinedServers,
  saveUserRewards,
  sendChannelMessage,
  sendDmCallInviteMessage,
  sendDmMessage,
  sendDmMessageWithAttachment,
  sendVoiceSignal,
  syncUserProfile,
  togglePinMessage,
  toggleReaction,
  updateCallStatus,
  updateMemberRole,
  updateServerSettings,
  updateUserPresence,
  updateUserProfileAndStatus,
  updateVoiceState,
} from './lib/firestoreActions';
import { getLanguageDir, tr } from './lib/i18n';
import {
  AppPreferences,
  applyPreferencesToDocument,
  createGiftToken,
  DEFAULT_COSMETICS,
  EquippedCosmetics,
  getGiftMeta,
  GiftKind,
  InventoryGift,
  loadEquippedCosmetics,
  loadGiftInventory,
  loadPreferences,
  markGiftCodeClaimed,
  saveEquippedCosmetics,
  saveGiftInventory,
  savePreferences,
} from './lib/preferences';
import { listenForegroundPush, refreshPushTokenIfEnabled } from './lib/fcm';
import { ringtone, sendDesktopNotification } from './lib/ringtone';
import {
  defaultUserRewards,
  isNitroActive,
  NitroGrantDoc,
  QUEST_DEFINITIONS,
  QUEST_NITRO_DURATION_MS,
  SHOP_ITEMS,
  SHOP_THEME_CLASSES,
  ShopCategory,
  SITE_OWNER_EMAIL,
  UserRewardsDoc,
} from './lib/shopCatalog';
import {
  getSoundboardMeta,
  loadPeerVolumes,
  playSoundboardEffect,
  savePeerVolume,
} from './lib/soundboard';
import {
  CallSessionDoc,
  ChannelDoc,
  ChannelMessageDoc,
  ChannelType,
  DmMessageDoc,
  DmThreadDoc,
  JoinedServerRef,
  makeSafeId,
  MemberRole,
  ReactionKey,
  ServerDoc,
  ServerMemberDoc,
  UserPublicProfile,
  UserStatus,
  VoiceParticipantDoc,
  VoiceSignalDoc,
} from './types/chat';

type ModalState =
  | null
  | { type: 'createServer' }
  | { type: 'discover' }
  | { type: 'joinInvite' }
  | { type: 'invite' }
  | { type: 'createChannel'; defaultType: ChannelType }
  | { type: 'serverSettings' }
  | { type: 'profileSettings' }
  | { type: 'findUser' }
  | { type: 'inviteToCall'; serverId: string; serverName: string; channelId: string; channelName: string; inviteCode?: string }
  | { type: 'giveCoins'; target?: CoinTargetUser | null }
  | {
      type: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => Promise<void>;
    };

const RemoteAudioPlayer: React.FC<{
  stream: MediaStream;
  deafened: boolean;
  volume: number;
  playTrigger: number;
  onBlocked: () => void;
  onPlaying: () => void;
}> = ({ stream, deafened, volume, playTrigger, onBlocked, onPlaying }) => {
  const ref = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.muted = deafened;
    el.volume = Math.max(0, Math.min(1, volume));
    if (deafened) return;

    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => onPlaying()).catch((err: unknown) => {
        const name =
          typeof err === 'object' && err !== null && 'name' in err
            ? String((err as { name?: unknown }).name)
            : '';
        if (name === 'NotAllowedError') {
          onBlocked();
        }
      });
    }
  }, [stream, deafened, volume, playTrigger, onBlocked, onPlaying]);

  return <audio ref={ref} autoPlay playsInline className="hidden" />;
};

function MajlisApp() {
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserPublicProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [joinedServers, setJoinedServers] = useState<JoinedServerRef[]>([]);
  const [joinedLoaded, setJoinedLoaded] = useState(false);
  const [activeView, setActiveView] = useState<'dm' | 'server' | 'discover'>('dm');
  const [homeSection, setHomeSection] = useState<HomeSection>('friends');
  const [activeServerId, setActiveServerId] = useState<string | null>(null);
  const [activeServer, setActiveServer] = useState<ServerDoc | null>(null);
  const [channels, setChannels] = useState<ChannelDoc[]>([]);
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [members, setMembers] = useState<ServerMemberDoc[]>([]);
  const [messages, setMessages] = useState<ChannelMessageDoc[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [showMemberList, setShowMemberList] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1280
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);

  const [dmThreads, setDmThreads] = useState<DmThreadDoc[]>([]);
  const [activeDmThreadId, setActiveDmThreadId] = useState<string | null>(null);
  const [dmMessages, setDmMessages] = useState<DmMessageDoc[]>([]);
  const [callSessions, setCallSessions] = useState<CallSessionDoc[]>([]);
  const [autoVideoCallId, setAutoVideoCallId] = useState<string | null>(null);
  const [rewards, setRewards] = useState<UserRewardsDoc>(() => defaultUserRewards('anon'));
  const [myNitroGrant, setMyNitroGrant] = useState<NitroGrantDoc | null>(null);
  const [allNitroGrants, setAllNitroGrants] = useState<NitroGrantDoc[]>([]);
  const [siteAdminUid, setSiteAdminUid] = useState<string | null>(null);
  const [siteAdminLabel, setSiteAdminLabel] = useState<string>('أدمن');
  const [couponsModal, setCouponsModal] = useState<{ tab: 'redeem' | 'manage' } | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [voiceParticipantsByChannel, setVoiceParticipantsByChannel] = useState<
    Record<string, VoiceParticipantDoc[]>
  >({});
  const [connectedVoice, setConnectedVoice] = useState<{
    serverId: string;
    channelId: string;
  } | null>(null);
  const [muted, setMuted] = useState(false);
  const [deafened, setDeafened] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [audioPlayTrigger, setAudioPlayTrigger] = useState(0);
  const [peerVolumes, setPeerVolumes] = useState<Record<string, number>>(() => loadPeerVolumes());
  const playedSoundIdsRef = useRef<Set<string>>(new Set());

  const [modal, setModal] = useState<ModalState>(null);
  const [quickSwitcherOpen, setQuickSwitcherOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [dmReadTs, setDmReadTs] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [inventoryGifts, setInventoryGifts] = useState<InventoryGift[]>([]);
  const [cosmetics, setCosmetics] = useState<EquippedCosmetics>(DEFAULT_COSMETICS);

  // Refs for Web Audio microphone analysis, notifications & Phone Auth
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSpeakingWriteRef = useRef<{ val: boolean; ts: number }>({ val: false, ts: 0 });
  const registeringRef = useRef(false);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const lastNotifiedCallIdRef = useRef<string | null>(null);
  const connectedVoiceRef = useRef(connectedVoice);
  const profileRef = useRef(profile);
  const joinedServerIdsRef = useRef<string[]>([]);
  const mutedStateRef = useRef(muted);
  const deafenedStateRef = useRef(deafened);
  const activeDmCallRef = useRef<CallSessionDoc | null>(null);
  const outgoingCallRef = useRef<CallSessionDoc | null>(null);
  const joiningVoiceRef = useRef(false);
  const evictedGhostKeysRef = useRef<Set<string>>(new Set());
  const dmThreadsInitRef = useRef(false);
  const dmLastTsMapRef = useRef<Record<string, number>>({});
  const activeDmThreadIdRef = useRef<string | null>(null);
  const prefsRef = useRef<AppPreferences>(prefs);
  const cosmeticsRef = useRef<EquippedCosmetics>(cosmetics);

  useEffect(() => {
    prefsRef.current = prefs;
    savePreferences(prefs);
    applyPreferencesToDocument(prefs);
    ringtone.configure({ enabled: prefs.ringtoneEnabled, volumePercent: prefs.ringtoneVolume });
  }, [prefs]);

  useEffect(() => {
    activeDmThreadIdRef.current = activeDmThreadId;
  }, [activeDmThreadId]);

  // Load persisted DM read timestamps per user
  useEffect(() => {
    const curUid = profile?.uid;
    if (!curUid) {
      setDmReadTs({});
      return;
    }
    try {
      const raw = window.localStorage.getItem(`majlis_dm_read_${curUid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, number>;
        if (parsed && typeof parsed === 'object') setDmReadTs(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [profile?.uid]);

  // Mark active DM thread read whenever opened or updated
  useEffect(() => {
    const curUid = profile?.uid;
    if (!curUid || activeView !== 'dm' || !activeDmThreadId) return;
    const thread = dmThreads.find((t) => t.id === activeDmThreadId);
    const ts = thread?.lastMessageAt?.toMillis?.() || Date.now();
    setDmReadTs((prev) => {
      if ((prev[activeDmThreadId] || 0) >= ts) return prev;
      const next = { ...prev, [activeDmThreadId]: ts };
      try {
        window.localStorage.setItem(`majlis_dm_read_${curUid}`, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [profile?.uid, activeView, activeDmThreadId, dmThreads]);

  const unreadThreadIds = useMemo(() => {
    const set = new Set<string>();
    for (const thread of dmThreads) {
      const lastTs = thread.lastMessageAt?.toMillis?.() || 0;
      if (lastTs <= 0) continue;
      const seenTs = dmReadTs[thread.id] || 0;
      if (lastTs > seenTs && !(activeView === 'dm' && activeDmThreadId === thread.id)) {
        set.add(thread.id);
      }
    }
    return set;
  }, [dmThreads, dmReadTs, activeView, activeDmThreadId]);

  const handleUpdatePrefs = useCallback((patch: Partial<AppPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  // Boot Firestore connection check
  useEffect(() => {
    testConnection();
  }, []);

  // Subscribe to auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setProfile(null);
        setJoinedServers([]);
        setJoinedLoaded(false);
        setActiveServerId(null);
        setActiveServer(null);
        setChannels([]);
        setActiveChannelId(null);
        setMembers([]);
        setMessages([]);
        setDmThreads([]);
        setActiveDmThreadId(null);
        setAuthReady(true);
        return;
      }

      if (registeringRef.current) return;

      try {
        const synced = await syncUserProfile(fbUser);
        setProfile(synced);
        setAuthError(null);
      } catch (err) {
        console.error(err);
        setAuthError('تعذّر تحميل بيانات حسابك. يرجى المحاولة مرة أخرى.');
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  // Subscribe to joined servers list
  const uid = profile?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    const path = `users/${uid}/joinedServers`;
    const q = query(collection(db, path), orderBy('joinedAt', 'asc'), limit(30));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as JoinedServerRef);
        setJoinedServers(list);
        setJoinedLoaded(true);
        setActiveServerId((prev) => {
          if (prev && list.some((s) => s.serverId === prev)) return prev;
          return list[0]?.serverId || null;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, uid]);

  // Load gift inventory & equipped cosmetics whenever user changes
  useEffect(() => {
    if (!uid) {
      setInventoryGifts([]);
      cosmeticsRef.current = DEFAULT_COSMETICS;
      setCosmetics(DEFAULT_COSMETICS);
      dmThreadsInitRef.current = false;
      dmLastTsMapRef.current = {};
      return;
    }
    setInventoryGifts(loadGiftInventory(uid));
    const loadedCosmetics = loadEquippedCosmetics(uid);
    cosmeticsRef.current = loadedCosmetics;
    setCosmetics(loadedCosmetics);
  }, [uid]);

  // Subscribe to DM threads (+ desktop notifications / chime on newly arriving messages)
  useEffect(() => {
    if (!authReady || !uid) return;
    const q = query(
      collection(db, 'dmThreads'),
      where('participantIds', 'array-contains', uid),
      limit(30)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as DmThreadDoc)
          .sort((a, b) => (b.lastMessageAt?.toMillis?.() || 0) - (a.lastMessageAt?.toMillis?.() || 0));
        setDmThreads(list);

        if (!dmThreadsInitRef.current) {
          const seed: Record<string, number> = {};
          list.forEach((t) => {
            seed[t.id] = t.lastMessageAt?.toMillis?.() || 0;
          });
          dmLastTsMapRef.current = seed;
          dmThreadsInitRef.current = true;
          return;
        }

        const p = prefsRef.current;
        for (const t of list) {
          const ts = t.lastMessageAt?.toMillis?.() || 0;
          const prevTs = dmLastTsMapRef.current[t.id] || 0;
          if (ts > prevTs) {
            dmLastTsMapRef.current[t.id] = ts;
            const viewingThis =
              activeDmThreadIdRef.current === t.id &&
              typeof document !== 'undefined' &&
              !document.hidden;
            if (!viewingThis && p.dmNotifications) {
              if (p.messageSoundEnabled) ringtone.playMessageChime();
              if (p.desktopNotifications) {
                const isA = t.userAId === uid;
                const senderName = isA ? t.userBName : t.userAName;
                const body = t.lastMessageText?.includes('[majlis:gift:')
                  ? 'أرسل لك هدية داخل مجلس!'
                  : t.lastMessageText || 'رسالة جديدة';
                sendDesktopNotification(senderName, body, {
                  tag: `dm-${t.id}`,
                  onClick: () => {
                    setActiveView('dm');
                    setActiveDmThreadId(t.id);
                  },
                });
              }
            }
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'dmThreads')
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to active DM messages
  useEffect(() => {
    if (!authReady || !uid || !activeDmThreadId) {
      setDmMessages([]);
      return;
    }
    const path = `dmThreads/${activeDmThreadId}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(120));
    const unsub = onSnapshot(
      q,
      (snap) => setDmMessages(snap.docs.map((d) => d.data() as DmMessageDoc)),
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, uid, activeDmThreadId]);

  // Subscribe to live incoming / outgoing / active call sessions
  useEffect(() => {
    if (!authReady || !uid) {
      setCallSessions([]);
      return;
    }
    const q = query(
      collection(db, 'calls'),
      where('participantIds', 'array-contains', uid),
      limit(12)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as CallSessionDoc)
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setCallSessions(list);
      },
      (err) => console.warn('Calls listener warning:', err)
    );
    return unsub;
  }, [authReady, uid]);

  const activeDmCall = useMemo(
    () => callSessions.find((c) => c.type === 'dm' && c.status === 'accepted') || null,
    [callSessions]
  );

  const incomingCall = useMemo(() => {
    if (!uid) return null;
    const now = Date.now();
    return (
      callSessions.find((c) => {
        if (c.calleeId !== uid || c.status !== 'ringing') return false;
        const createdMs = c.createdAt?.toMillis?.();
        return !createdMs || now - createdMs < 90_000;
      }) || null
    );
  }, [callSessions, uid]);

  const outgoingCall = useMemo(() => {
    if (!uid) return null;
    const now = Date.now();
    return (
      callSessions.find((c) => {
        if (c.callerId !== uid || c.status !== 'ringing') return false;
        const createdMs = c.createdAt?.toMillis?.();
        return !createdMs || now - createdMs < 60_000;
      }) || null
    );
  }, [callSessions, uid]);

  // Live browser tab title for unread DMs and incoming calls
  useEffect(() => {
    if (incomingCall) {
      document.title = '(مكالمة!) مجلس';
    } else if (unreadThreadIds.size > 0) {
      document.title = `(${unreadThreadIds.size}) مجلس`;
    } else {
      document.title = 'مجلس';
    }
    return () => {
      document.title = 'مجلس';
    };
  }, [incomingCall, unreadThreadIds.size]);

  // Gentle Web Audio ringtone + desktop notification while ringing
  useEffect(() => {
    if (incomingCall && !activeDmCall) {
      ringtone.start('incoming');
      if (lastNotifiedCallIdRef.current !== incomingCall.id) {
        lastNotifiedCallIdRef.current = incomingCall.id;
        if (prefsRef.current.callNotifications && prefsRef.current.desktopNotifications) {
          sendDesktopNotification(
            incomingCall.callerName || 'مكالمة واردة',
            incomingCall.type === 'server_invite'
              ? `يدعوك للانضمام إلى ${incomingCall.channelName || 'غرفة صوتية'}`
              : 'يتصل بك الآن في مجلس...',
            { tag: `call-${incomingCall.id}` }
          );
        }
      }
    } else if (outgoingCall && outgoingCall.type === 'dm' && !activeDmCall) {
      ringtone.start('outgoing');
    } else {
      ringtone.stop();
      if (!incomingCall) lastNotifiedCallIdRef.current = null;
    }
    return () => ringtone.stop();
  }, [incomingCall, outgoingCall, activeDmCall]);

  // Auto-mark unanswered outgoing ringing call as missed after 45s
  useEffect(() => {
    if (!outgoingCall) return;
    const timer = window.setTimeout(() => {
      updateCallStatus(outgoingCall.id, 'missed');
    }, 45_000);
    return () => window.clearTimeout(timer);
  }, [outgoingCall?.id]);

  const isSiteOwner = useMemo(() => {
    const em = auth.currentUser?.email?.toLowerCase() || '';
    return em === SITE_OWNER_EMAIL;
  }, [uid]);

  // Subscribe to current user's rewards, shop items, and quest progress
  useEffect(() => {
    if (!authReady || !uid) return;
    const ref = doc(db, 'users', uid, 'rewards', 'state');
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setRewards(snap.data() as UserRewardsDoc);
        } else {
          const fresh = defaultUserRewards(uid);
          setRewards(fresh);
          saveUserRewards(fresh).catch(() => {});
        }
      },
      (err) => console.warn('Rewards listener warning:', err)
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to current user's owner-granted Nitro entitlement
  useEffect(() => {
    if (!authReady || !uid) {
      setMyNitroGrant(null);
      return;
    }
    const ref = doc(db, 'nitroGrants', uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setMyNitroGrant(snap.exists() ? (snap.data() as NitroGrantDoc) : null);
      },
      () => setMyNitroGrant(null)
    );
    return unsub;
  }, [authReady, uid]);

  // Subscribe to all Nitro grants for site owner management panel
  useEffect(() => {
    if (!authReady || !uid || !isSiteOwner) {
      setAllNitroGrants([]);
      return;
    }
    const q = query(collection(db, 'nitroGrants'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => setAllNitroGrants(snap.docs.map((d) => d.data() as NitroGrantDoc)),
      () => setAllNitroGrants([])
    );
    return unsub;
  }, [authReady, uid, isSiteOwner]);

  // Subscribe to public non-PII admin marker so every user sees the golden admin crown
  useEffect(() => {
    if (!authReady || !uid) {
      setSiteAdminUid(null);
      return;
    }
    const adminDocRef = doc(db, 'appConfig', 'admin');
    const unsub = onSnapshot(
      adminDocRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as { uid?: string; label?: string };
          const remoteUid = typeof data.uid === 'string' && data.uid ? data.uid : null;
          setSiteAdminUid(remoteUid);
          if (typeof data.label === 'string' && data.label.trim()) {
            setSiteAdminLabel(data.label.trim());
          }
          if (isSiteOwner && remoteUid !== uid) {
            publishSiteAdminMarker(uid, 'أدمن');
          }
        } else {
          setSiteAdminUid(null);
          if (isSiteOwner) {
            publishSiteAdminMarker(uid, 'أدمن');
          }
        }
      },
      () => {
        if (isSiteOwner) {
          setSiteAdminUid(uid);
        }
      }
    );
    return unsub;
  }, [authReady, uid, isSiteOwner]);

  // Silently refresh FCM push token and handle foreground push messages
  useEffect(() => {
    if (!authReady || !uid) return;
    refreshPushTokenIfEnabled(uid).catch(() => {});
    let cleanup: (() => void) | null = null;
    listenForegroundPush((payload) => {
      const title = payload.notification?.title || payload.data?.title || 'مجلس';
      const body = payload.notification?.body || payload.data?.body || '';
      if (prefsRef.current.desktopNotifications && body) {
        sendDesktopNotification(title, body, { tag: payload.data?.tag });
      } else if (body) {
        showToast(`${title}: ${body}`);
      }
    }).then((unsub) => {
      cleanup = unsub;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, [authReady, uid]);

  // Deep-link from tapped background push notification (?dm=<threadId> or ?call=<callId>)
  useEffect(() => {
    if (!authReady || !uid || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const dmParam = params.get('dm');
    const callParam = params.get('call');
    if (dmParam) {
      setActiveView('dm');
      setActiveDmThreadId(dmParam);
      params.delete('dm');
      const next = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${next ? `?${next}` : ''}`);
    } else if (callParam) {
      setActiveView('dm');
      params.delete('call');
      const next = params.toString();
      window.history.replaceState({}, '', `${window.location.pathname}${next ? `?${next}` : ''}`);
    }
  }, [authReady, uid]);

  // Live ticker for Nitro countdown display
  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const nitroStatus = useMemo(
    () => isNitroActive(myNitroGrant, rewards, isSiteOwner),
    [myNitroGrant, rewards, isSiteOwner, nowTick]
  );

  const equippedThemeClass =
    SHOP_THEME_CLASSES[rewards.equippedTheme] || 'bg-[#1a1a1e]';

  // Subscribe to active server doc
  useEffect(() => {
    if (!authReady || !uid || !activeServerId) {
      setActiveServer(null);
      return;
    }
    const path = `servers/${activeServerId}`;
    const unsub = onSnapshot(
      doc(db, 'servers', activeServerId),
      (snap) => {
        if (snap.exists()) {
          setActiveServer(snap.data() as ServerDoc);
        } else {
          setActiveServer(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, path)
    );
    return unsub;
  }, [authReady, uid, activeServerId]);

  // Subscribe to active server channels
  useEffect(() => {
    if (!authReady || !uid || !activeServerId) {
      setChannels([]);
      setActiveChannelId(null);
      return;
    }
    const path = `servers/${activeServerId}/channels`;
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChannelDoc);
        setChannels(list);
        setActiveChannelId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          const firstText = list.find((c) => c.type === 'text');
          return firstText?.id || list[0]?.id || null;
        });
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, uid, activeServerId]);

  // Subscribe to active server members
  useEffect(() => {
    if (!authReady || !uid || !activeServerId) {
      setMembers([]);
      return;
    }
    const path = `servers/${activeServerId}/members`;
    const q = query(collection(db, path), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => setMembers(snap.docs.map((d) => d.data() as ServerMemberDoc)),
      (err) => handleFirestoreError(err, OperationType.LIST, path)
    );
    return unsub;
  }, [authReady, uid, activeServerId]);

  // Subscribe to voice participants for voice channels in active server
  const voiceChannelIdsKey = useMemo(
    () =>
      channels
        .filter((c) => c.type === 'voice')
        .map((c) => c.id)
        .join(','),
    [channels]
  );

  useEffect(() => {
    if (!authReady || !uid || !activeServerId || !voiceChannelIdsKey) {
      setVoiceParticipantsByChannel({});
      return;
    }
    const ids = voiceChannelIdsKey.split(',').filter(Boolean);
    const unsubs = ids.map((chId) => {
      const path = `servers/${activeServerId}/channels/${chId}/voiceParticipants`;
      const q = query(collection(db, path), limit(30));
      return onSnapshot(
        q,
        (snap) => {
          const list = snap.docs.map((d) => d.data() as VoiceParticipantDoc);
          setVoiceParticipantsByChannel((prev) => ({ ...prev, [chId]: list }));
        },
        (err) => {
          console.warn('Voice participants listener warning:', err);
        }
      );
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, uid, activeServerId, voiceChannelIdsKey]);

  // Keep refs fresh for unload/heartbeat/cleanup effects
  useEffect(() => {
    connectedVoiceRef.current = connectedVoice;
  }, [connectedVoice]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    joinedServerIdsRef.current = joinedServers.map((s) => s.serverId);
  }, [joinedServers]);

  useEffect(() => {
    mutedStateRef.current = muted;
    deafenedStateRef.current = deafened;
  }, [muted, deafened]);

  useEffect(() => {
    activeDmCallRef.current = activeDmCall;
  }, [activeDmCall]);

  useEffect(() => {
    outgoingCallRef.current = outgoingCall;
  }, [outgoingCall]);

  // Auto-remove stale ghost participants (>45s since heartbeat) and our own orphan doc after refresh/crash
  const staleCheckBucket = Math.floor(nowTick / 5000);
  useEffect(() => {
    if (!authReady || !uid || !activeServerId) return;
    const now = Date.now();
    const myCurrentVoice = connectedVoiceRef.current;

    for (const [chId, list] of Object.entries(voiceParticipantsByChannel)) {
      for (const p of list) {
        const updatedMs = p.updatedAt?.toMillis?.();
        const isSelfOrphan =
          p.uid === uid &&
          !joiningVoiceRef.current &&
          !(myCurrentVoice && myCurrentVoice.serverId === activeServerId && myCurrentVoice.channelId === chId);
        const isStale = typeof updatedMs === 'number' && updatedMs > 0 && now - updatedMs > 45_000;

        if (!isSelfOrphan && !isStale) continue;

        const key = `${activeServerId}:${chId}:${p.uid}:${updatedMs || 0}`;
        if (evictedGhostKeysRef.current.has(key)) continue;
        evictedGhostKeysRef.current.add(key);

        leaveVoiceChannel(p.uid, activeServerId, chId).catch(() => {
          evictedGhostKeysRef.current.delete(key);
        });
      }
    }
  }, [authReady, uid, activeServerId, voiceParticipantsByChannel, staleCheckBucket]);

  // Hide stale ghost participants (>35s without heartbeat) from UI and WebRTC immediately
  const activeVoiceParticipantsByChannel = useMemo(() => {
    const now = Date.now();
    const filtered: Record<string, VoiceParticipantDoc[]> = {};
    for (const [chId, list] of Object.entries(voiceParticipantsByChannel)) {
      filtered[chId] = list.filter((p) => {
        const updatedMs = p.updatedAt?.toMillis?.();
        if (typeof updatedMs !== 'number' || updatedMs <= 0) return true;
        return now - updatedMs < 35_000;
      });
    }
    return filtered;
  }, [voiceParticipantsByChannel, staleCheckBucket]);

  // Active channel object
  const activeChannel = useMemo(
    () => channels.find((c) => c.id === activeChannelId) || null,
    [channels, activeChannelId]
  );

  // Subscribe to messages of active text channel
  useEffect(() => {
    if (!authReady || !uid || !activeServerId || !activeChannel || activeChannel.type !== 'text') {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    const path = `servers/${activeServerId}/channels/${activeChannel.id}/messages`;
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(120));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(snap.docs.map((d) => d.data() as ChannelMessageDoc));
        setMessagesLoading(false);
      },
      (err) => {
        setMessagesLoading(false);
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );
    return unsub;
  }, [authReady, uid, activeServerId, activeChannel]);

  // My role in active server
  const myRole: MemberRole | null = useMemo(() => {
    if (!uid) return null;
    if (activeServer?.ownerId === uid) return 'owner';
    return members.find((m) => m.uid === uid)?.role || null;
  }, [uid, activeServer, members]);

  // Active channel participants for connected voice channel (stale ghosts filtered out)
  const connectedVoiceParticipants = useMemo(() => {
    if (!connectedVoice) return [];
    return activeVoiceParticipantsByChannel[connectedVoice.channelId] || [];
  }, [connectedVoice, activeVoiceParticipantsByChannel]);

  const setScreenSharingFlag = useCallback(
    async (sharing: boolean) => {
      if (!connectedVoice || !uid) return;
      await updateVoiceState(uid, connectedVoice.serverId, connectedVoice.channelId, {
        muted,
        deafened,
        speaking: false,
        screenSharing: sharing,
      });
    },
    [connectedVoice, uid, muted, deafened]
  );

  const voiceAudio = useVoiceAudio({
    uid,
    connectedVoice,
    participants: connectedVoiceParticipants,
    muted,
    deafened,
  });

  const screenShare = useScreenShare({
    uid,
    connectedVoice,
    participants: connectedVoiceParticipants,
    onSetScreenSharingFlag: setScreenSharingFlag,
  });

  const dmCall = useDmCall({
    uid,
    activeCall: activeDmCall,
    muted,
    deafened,
    autoStartVideo: Boolean(
      activeDmCall &&
        activeDmCall.type === 'dm' &&
        activeDmCall.channelName === 'video' &&
        (activeDmCall.callerId === uid || autoVideoCallId === activeDmCall.id)
    ),
  });

  // Track real call duration for the "تكلم مع صديقك لمدة 5 دقائق" quest
  const rewardsRef = useRef(rewards);
  useEffect(() => {
    rewardsRef.current = rewards;
  }, [rewards]);

  const inCallWithFriend = Boolean(
    activeDmCall || (connectedVoice && connectedVoiceParticipants.length >= 2)
  );

  useEffect(() => {
    if (!uid || !inCallWithFriend) return;
    let tickCount = 0;
    const interval = window.setInterval(() => {
      tickCount += 1;
      setRewards((prev) => {
        if (prev.uid !== uid) return prev;
        const next = { ...prev, callSeconds: prev.callSeconds + 5 };
        if (tickCount % 3 === 0) {
          saveUserRewards(next).catch(() => {});
        }
        return next;
      });
    }, 5000);
    return () => {
      window.clearInterval(interval);
      if (rewardsRef.current.uid === uid) {
        saveUserRewards(rewardsRef.current).catch(() => {});
      }
    };
  }, [uid, inCallWithFriend]);

  // Clamp quality down to 720p if Nitro expires while sharing
  useEffect(() => {
    if (!nitroStatus.active && screenShare.quality.resolution === '1080p') {
      screenShare.applyQuality({ ...screenShare.quality, resolution: '720p' });
    }
  }, [nitroStatus.active, screenShare.quality.resolution]);

  useEffect(() => {
    if (
      theaterMode &&
      ((!screenShare.isSharing && !screenShare.watchingUid) ||
        activeView !== 'server' ||
        activeChannel?.type !== 'voice')
    ) {
      setTheaterMode(false);
    }
  }, [theaterMode, screenShare.isSharing, screenShare.watchingUid, activeView, activeChannel]);

  // Microphone analyser cleanup helper (actual mic track is owned by useVoiceAudio)
  const stopMicAnalysis = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  }, []);

  // Analyze mic volume & speaking state from the single shared stream captured by useVoiceAudio
  const mutedRef = useRef(muted);
  const deafenedRef = useRef(deafened);
  useEffect(() => {
    mutedRef.current = muted;
    deafenedRef.current = deafened;
  }, [muted, deafened]);

  useEffect(() => {
    const stream = voiceAudio.localMicStream;
    if (!connectedVoice || !uid || !stream) {
      stopMicAnalysis();
      return;
    }

    let cancelled = false;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    audioCtxRef.current = ctx;
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (cancelled) return;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / data.length);
      const normalized = Math.min(1, rms * 5.5);
      setMicLevel(normalized);

      const isMutedNow = mutedRef.current || deafenedRef.current;
      const isSpeakingNow = !isMutedNow && normalized > 0.14;
      const now = Date.now();
      if (
        isSpeakingNow !== lastSpeakingWriteRef.current.val &&
        now - lastSpeakingWriteRef.current.ts >= 1200
      ) {
        lastSpeakingWriteRef.current = { val: isSpeakingNow, ts: now };
        updateVoiceState(uid, connectedVoice.serverId, connectedVoice.channelId, {
          muted: mutedRef.current,
          deafened: deafenedRef.current,
          speaking: isSpeakingNow,
        }).catch(() => {});
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      stopMicAnalysis();
    };
  }, [connectedVoice, uid, voiceAudio.localMicStream, stopMicAnalysis]);

  const handleUnlockAudio = useCallback(() => {
    voiceAudio.clearAudioBlocked();
    setAudioPlayTrigger((n) => n + 1);
  }, [voiceAudio]);

  // Voice presence heartbeat (every 10s + on tab wake/online) so active callers never expire
  useEffect(() => {
    if (!connectedVoice || !uid) return;
    const { serverId, channelId } = connectedVoice;
    let cancelled = false;

    const ping = async () => {
      if (cancelled) return;
      const result = await heartbeatVoiceChannel(uid, serverId, channelId);
      if (result === 'missing' && !cancelled && connectedVoiceRef.current && profileRef.current) {
        await joinVoiceChannel(
          profileRef.current,
          serverId,
          channelId,
          mutedStateRef.current,
          deafenedStateRef.current
        ).catch(() => {});
      }
    };

    const interval = window.setInterval(ping, 10_000);
    const onWake = () => {
      if (document.visibilityState === 'visible') {
        ping();
      }
    };
    window.addEventListener('online', ping);
    document.addEventListener('visibilitychange', onWake);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('online', ping);
      document.removeEventListener('visibilitychange', onWake);
    };
  }, [connectedVoice, uid]);

  // Real-time voice channel soundboard receiver
  useEffect(() => {
    if (!connectedVoice || !uid) return;
    const { serverId, channelId } = connectedVoice;
    const q = query(
      collection(db, 'servers', serverId, 'channels', channelId, 'voiceSignals'),
      where('toUid', '==', uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        snap.docs.forEach((docSnap) => {
          const sig = docSnap.data() as VoiceSignalDoc;
          if (!sig.streamSessionId?.startsWith('snd_') && sig.type !== 'sound') return;
          if (playedSoundIdsRef.current.has(sig.id)) return;
          playedSoundIdsRef.current.add(sig.id);
          deleteVoiceSignal(serverId, channelId, sig.id);
          try {
            const parsed = JSON.parse(sig.payload || '{}') as {
              soundId?: string;
              senderName?: string;
            };
            if (!parsed.soundId) return;
            if (!deafenedStateRef.current) {
              playSoundboardEffect(parsed.soundId, 75);
            }
            const meta = getSoundboardMeta(parsed.soundId);
            if (meta) {
              showToast(`${meta.emoji} ${parsed.senderName || 'صديق'}: ${meta.label}`);
            }
          } catch {
            // ignore malformed sound payload
          }
        });
      },
      () => {}
    );
    return () => unsub();
  }, [connectedVoice, uid, showToast]);

  const handleSetPeerVolume = useCallback((peerUid: string, volume: number) => {
    setPeerVolumes(savePeerVolume(peerUid, volume));
  }, []);

  const handleTriggerSoundboard = useCallback(
    async (soundId: string) => {
      if (!deafenedStateRef.current) {
        playSoundboardEffect(soundId, 75);
      }
      if (!connectedVoice || !profile) return;
      const meta = getSoundboardMeta(soundId);
      const targets = connectedVoiceParticipants.filter((p) => p.uid !== profile.uid);
      const payload = JSON.stringify({
        soundId,
        senderName: profile.displayName,
      });
      await Promise.all(
        targets.map((p) =>
          sendVoiceSignal(connectedVoice.serverId, connectedVoice.channelId, {
            fromUid: profile.uid,
            toUid: p.uid,
            streamSessionId: makeSafeId('snd'),
            type: 'sound',
            payload,
          })
        )
      );
      if (meta && targets.length === 0) {
        showToast(`${meta.emoji} ${meta.label}`);
      }
    },
    [connectedVoice, profile, connectedVoiceParticipants, showToast]
  );

  // Automatic online/offline presence: online while app is open, offline on close
  const joinedServerKey = joinedServers.map((s) => s.serverId).join(',');
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;

    const markOnline = () => {
      if (cancelled) return;
      void updateUserPresence(uid, 'online', joinedServerIdsRef.current);
    };

    markOnline();

    const interval = window.setInterval(() => {
      markOnline();
    }, 60_000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        markOnline();
      }
    };

    window.addEventListener('online', markOnline);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('online', markOnline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [uid, joinedServerKey]);

  // Leave voice, end active DM calls, and mark user offline cleanly on tab close/refresh
  useEffect(() => {
    const handleUnload = () => {
      if (uid) {
        void updateUserPresence(uid, 'offline', joinedServerIdsRef.current);
      }
      const voice = connectedVoiceRef.current;
      if (voice && uid) {
        leaveVoiceChannel(uid, voice.serverId, voice.channelId);
      }
      const dm = activeDmCallRef.current;
      if (dm) {
        updateCallStatus(dm.id, 'ended').catch(() => {});
      }
      const out = outgoingCallRef.current;
      if (out) {
        updateCallStatus(out.id, 'ended').catch(() => {});
      }
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [uid]);

  // Handlers
  const mapAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'يرجى تفعيل طريقة الدخول (Email/Password أو Google أو Phone) داخل Firebase Console → Authentication → Sign-in method.';
      case 'auth/email-already-in-use':
        return 'اسم المستخدم هذا مستخدم بالفعل. جرّب اسماً آخر أو سجّل الدخول.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'اسم المستخدم أو كلمة المرور غير صحيحة.';
      case 'auth/weak-password':
        return 'تعذّر اعتماد كلمة المرور. يرجى المحاولة مرة أخرى.';
      case 'auth/too-many-requests':
        return 'محاولات كثيرة متتالية، يرجى الانتظار قليلاً ثم المحاولة.';
      case 'auth/popup-closed-by-user':
        return 'تم إغلاق نافذة تسجيل الدخول بـ Google قبل إتمام العملية.';
      case 'auth/popup-blocked':
        return 'منع المتصفح فتح نافذة Google. اسمح بالنوافذ المنبثقة لهذا الموقع وحاول مجدداً.';
      case 'auth/unauthorized-domain':
        return 'هذا النطاق غير مصرّح له في Firebase Console → Authentication → Authorised domains.';
      case 'auth/invalid-phone-number':
        return 'رقم الهاتف غير صحيح. تأكد من اختيار رمز الدولة وإدخال الرقم كاملاً.';
      case 'auth/invalid-verification-code':
        return 'رمز التحقق غير صحيح. تأكد من الأرقام الستة وحاول مجدداً.';
      case 'auth/code-expired':
        return 'انتهت صلاحية رمز التحقق. يرجى طلب رمز جديد.';
      case 'auth/billing-not-enabled':
        return 'إرسال رسائل SMS الحقيقية يتطلب تفعيل خطة Blaze أو استخدام أرقام اختبار داخل Firebase Console.';
      case 'auth/quota-exceeded':
        return 'تم تجاوز حد إرسال الرسائل النصية مؤقتاً. يرجى المحاولة لاحقاً.';
      default:
        return 'تعذّر إتمام العملية. تحقق من اتصالك وحاول مرة أخرى.';
    }
  };

  const handlePhoneReset = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore verifier clear errors
      }
      recaptchaVerifierRef.current = null;
    }
    confirmationResultRef.current = null;
  }, []);

  const handleSignIn = async (username: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const [authEmail, authPass] = await Promise.all([
        usernameToAuthEmail(username),
        normalizeAuthPassword(password),
      ]);
      await signInWithEmailAndPassword(auth, authEmail, authPass);
    } catch (err) {
      console.error(err);
      setAuthError(mapAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (displayName: string, username: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    registeringRef.current = true;
    try {
      const [authEmail, authPass] = await Promise.all([
        usernameToAuthEmail(username),
        normalizeAuthPassword(password),
      ]);
      const cred = await createUserWithEmailAndPassword(auth, authEmail, authPass);
      await updateProfile(cred.user, { displayName });
      const synced = await syncUserProfile(cred.user, { displayName, username });
      setProfile(synced);
      setAuthReady(true);
    } catch (err) {
      console.error(err);
      setAuthError(mapAuthError(err));
    } finally {
      registeringRef.current = false;
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    registeringRef.current = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const synced = await syncUserProfile(cred.user);
      setProfile(synced);
      setAuthReady(true);
    } catch (err) {
      console.error(err);
      setAuthError(mapAuthError(err));
    } finally {
      registeringRef.current = false;
      setAuthLoading(false);
    }
  };

  const handlePhoneSendCode = async (
    phoneE164: string,
    containerEl: HTMLElement
  ): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      handlePhoneReset();
      const verifier = new RecaptchaVerifier(auth, containerEl, {
        size: 'normal',
      });
      recaptchaVerifierRef.current = verifier;
      const result = await signInWithPhoneNumber(auth, phoneE164, verifier);
      confirmationResultRef.current = result;
      return true;
    } catch (err) {
      console.error(err);
      handlePhoneReset();
      setAuthError(mapAuthError(err));
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const handlePhoneVerifyCode = async (code: string, preferredDisplayName?: string) => {
    if (!confirmationResultRef.current) {
      setAuthError('انتهت جلسة التحقق. يرجى إعادة إرسال رمز SMS.');
      return;
    }
    setAuthLoading(true);
    setAuthError(null);
    registeringRef.current = true;
    try {
      const cred = await confirmationResultRef.current.confirm(code);
      const chosenName = preferredDisplayName?.trim() || cred.user.displayName || 'مستخدم مجلس';
      if (preferredDisplayName?.trim()) {
        await updateProfile(cred.user, { displayName: chosenName }).catch(() => {});
      }
      const synced = await syncUserProfile(cred.user, { displayName: chosenName });
      setProfile(synced);
      setAuthReady(true);
      handlePhoneReset();
    } catch (err) {
      console.error(err);
      setAuthError(mapAuthError(err));
    } finally {
      registeringRef.current = false;
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (connectedVoice && uid) {
      await screenShare.stopScreenShare();
      screenShare.stopWatching();
      await leaveVoiceChannel(uid, connectedVoice.serverId, connectedVoice.channelId);
      setConnectedVoice(null);
    }
    if (activeDmCall) {
      await updateCallStatus(activeDmCall.id, 'ended').catch(() => {});
    }
    if (outgoingCall) {
      await updateCallStatus(outgoingCall.id, 'ended').catch(() => {});
    }
    if (uid) {
      await updateUserPresence(uid, 'offline', joinedServerIdsRef.current).catch(() => {});
    }
    await signOut(auth);
  };

  const handleJoinVoice = async (serverId: string, channelId: string) => {
    if (!profile) return;
    joiningVoiceRef.current = true;
    try {
      if (connectedVoice) {
        await screenShare.stopScreenShare();
        screenShare.stopWatching();
        await leaveVoiceChannel(profile.uid, connectedVoice.serverId, connectedVoice.channelId);
      }
      connectedVoiceRef.current = { serverId, channelId };
      setConnectedVoice({ serverId, channelId });
      await joinVoiceChannel(profile, serverId, channelId, muted, deafened);
      lastSpeakingWriteRef.current = { val: false, ts: Date.now() };
    } catch (err) {
      connectedVoiceRef.current = null;
      setConnectedVoice(null);
      throw err;
    } finally {
      joiningVoiceRef.current = false;
    }
  };

  const handleLeaveVoice = async () => {
    if (!connectedVoice || !profile) return;
    const prev = connectedVoice;
    connectedVoiceRef.current = null;
    setConnectedVoice(null);
    await screenShare.stopScreenShare();
    screenShare.stopWatching();
    await leaveVoiceChannel(profile.uid, prev.serverId, prev.channelId);
    stopMicAnalysis();
  };

  const handleToggleMute = async () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (connectedVoice && profile) {
      await updateVoiceState(profile.uid, connectedVoice.serverId, connectedVoice.channelId, {
        muted: nextMuted,
        deafened,
        speaking: false,
      });
    }
  };

  const handleToggleDeafen = async () => {
    const nextDeafened = !deafened;
    setDeafened(nextDeafened);
    if (nextDeafened) setMuted(true);
    if (connectedVoice && profile) {
      await updateVoiceState(profile.uid, connectedVoice.serverId, connectedVoice.channelId, {
        muted: nextDeafened ? true : muted,
        deafened: nextDeafened,
        speaking: false,
      });
    }
  };

  // Global keyboard shortcuts (Ctrl+K, Ctrl+Shift+M, Ctrl+Shift+D, Alt+S, Esc)
  useEffect(() => {
    if (!profile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSwitcherOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === '/' || e.key === '?')) {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        handleToggleMute();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleToggleDeafen();
        return;
      }
      if (e.altKey && e.key.toLowerCase() === 's' && !isTyping) {
        e.preventDefault();
        setModal({ type: 'profileSettings' });
        return;
      }
      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (quickSwitcherOpen) {
          setQuickSwitcherOpen(false);
        } else if (modal && modal.type !== 'profileSettings') {
          setModal(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profile, modal, muted, deafened, connectedVoice, shortcutsOpen, quickSwitcherOpen]);

  const handleCreateServer = async (input: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  }) => {
    if (!profile) return;
    const id = await createServer(profile, input);
    setActiveServerId(id);
    setActiveView('server');
    showToast(`تم إنشاء سيرفر «${input.name}».`);
  };

  const handleJoinPublicServer = async (srv: ServerDoc) => {
    if (!profile) return;
    await joinServer(profile, srv);
    setActiveServerId(srv.id);
    setActiveView('server');
    showToast(`انضممت إلى «${srv.name}».`);
  };

  const handleJoinByCode = async (code: string): Promise<boolean> => {
    if (!profile) return false;
    const res = await joinServerByInviteCode(profile, code);
    if (!res) return false;
    setActiveServerId(res.serverId);
    setActiveView('server');
    showToast(`انضممت إلى «${res.serverName}».`);
    return true;
  };

  const handleStartDm = async (target: { uid: string; displayName: string; photoURL: string }) => {
    if (!profile) return;
    const threadId = await openOrCreateDmThread(profile, target, dmThreads);
    setActiveDmThreadId(threadId);
    setActiveView('dm');
  };

  const handleCallFriend = async (target: {
    uid: string;
    displayName: string;
    photoURL: string;
    threadId: string;
    video?: boolean;
  }) => {
    if (!profile) return;
    if (activeDmCall) {
      showToast('لديك مكالمة نشطة حالياً.');
      return;
    }
    try {
      const createdId = await createCallSession({
        type: 'dm',
        caller: profile,
        callee: {
          uid: target.uid,
          displayName: target.displayName,
          photoURL: target.photoURL,
        },
        threadId: target.threadId,
        channelName: target.video ? 'video' : undefined,
      });
      if (target.video) {
        setAutoVideoCallId(createdId);
        showToast(`جارٍ الاتصال فيديو بـ ${target.displayName}...`);
      }
    } catch {
      showToast('تعذر بدء الاتصال، حاول مرة أخرى.');
    }
  };

  const handleInviteFriendToVoice = async (
    target: { uid: string; displayName: string; photoURL: string },
    invite: {
      serverId: string;
      serverName: string;
      channelId: string;
      channelName: string;
      inviteCode?: string;
    }
  ) => {
    if (!profile) return;
    const threadId = await openOrCreateDmThread(profile, target, dmThreads);
    await sendDmCallInviteMessage(profile, threadId, invite);
    await createCallSession({
      type: 'server_invite',
      caller: profile,
      callee: target,
      threadId,
      serverId: invite.serverId,
      serverName: invite.serverName,
      channelId: invite.channelId,
      channelName: invite.channelName,
      inviteCode: invite.inviteCode,
    });
    const nextRewards = { ...rewardsRef.current, invitesSent: rewardsRef.current.invitesSent + 1 };
    setRewards(nextRewards);
    saveUserRewards(nextRewards).catch(() => {});
    showToast(`تم إرسال دعوة المكالمة إلى ${target.displayName}`);
  };

  const incrementMessagesQuest = () => {
    if (!uid) return;
    const next = { ...rewardsRef.current, messagesSent: rewardsRef.current.messagesSent + 1 };
    setRewards(next);
    saveUserRewards(next).catch(() => {});
  };

  const handleBuyShopItem = async (itemId: string) => {
    if (!uid) return;
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;
    if (rewards.ownedItems.includes(itemId)) return;
    if (rewards.coins < item.price) {
      showToast('رصيدك من الكوينز غير كافٍ — أنجز المهام لتحصل على المزيد!');
      return;
    }
    const grants = [itemId, ...(item.bundleItems || [])];
    const mergedOwned = Array.from(new Set([...rewards.ownedItems, ...grants])).slice(0, 60);
    const next: UserRewardsDoc = {
      ...rewards,
      coins: rewards.coins - item.price,
      ownedItems: mergedOwned,
    };
    setRewards(next);
    await saveUserRewards(next);
    showToast(`تم شراء «${item.name}» بنجاح!`);
  };

  const handleEquipShopItem = async (itemId: string, category: ShopCategory, variant?: string) => {
    if (!uid) return;
    if (category === 'theme' || category === 'badge') {
      const next: UserRewardsDoc = {
        ...rewards,
        equippedTheme: category === 'theme' ? itemId : rewards.equippedTheme,
        equippedBadge: category === 'badge' ? itemId : rewards.equippedBadge,
      };
      setRewards(next);
      await saveUserRewards(next);
      showToast('تم التفعيل بنجاح!');
      return;
    }

    let nextCosmetics: EquippedCosmetics = { ...cosmeticsRef.current };
    if (category === 'decoration') {
      nextCosmetics.decorationId = itemId;
      nextCosmetics.decorationVariant = variant || '';
    } else if (category === 'nameplate') {
      nextCosmetics.nameplateId = itemId;
    } else if (category === 'effect') {
      nextCosmetics.effectId = itemId;
    } else if (category === 'bundle') {
      const bundle = SHOP_ITEMS.find((i) => i.id === itemId);
      for (const pieceId of bundle?.bundleItems || []) {
        if (pieceId.startsWith('deco_')) {
          nextCosmetics.decorationId = pieceId;
          nextCosmetics.decorationVariant = '';
        } else if (pieceId.startsWith('plate_')) {
          nextCosmetics.nameplateId = pieceId;
        } else if (pieceId.startsWith('effect_')) {
          nextCosmetics.effectId = pieceId;
        }
      }
    }
    cosmeticsRef.current = nextCosmetics;
    setCosmetics(nextCosmetics);
    saveEquippedCosmetics(uid, nextCosmetics);
    showToast('تم لبس الزينة وتفعيلها بنجاح!');
  };

  const handleUnequipCosmetic = (kind: 'decoration' | 'nameplate' | 'effect') => {
    if (!uid) return;
    const nextCosmetics: EquippedCosmetics = {
      ...cosmeticsRef.current,
      ...(kind === 'decoration' ? { decorationId: '', decorationVariant: '' } : {}),
      ...(kind === 'nameplate' ? { nameplateId: '' } : {}),
      ...(kind === 'effect' ? { effectId: '' } : {}),
    };
    cosmeticsRef.current = nextCosmetics;
    setCosmetics(nextCosmetics);
    saveEquippedCosmetics(uid, nextCosmetics);
    showToast('تمت إزالة الزينة.');
  };

  const equippedNameplateBgClass = useMemo(
    () => SHOP_ITEMS.find((i) => i.id === cosmetics.nameplateId)?.previewBg || '',
    [cosmetics.nameplateId]
  );

  const handleClaimQuest = async (questId: string) => {
    if (!uid) return;
    const quest = QUEST_DEFINITIONS.find((q) => q.id === questId);
    if (!quest || rewards.claimedQuests.includes(questId)) return;
    const tempNitroUntilMs =
      quest.rewardNitroMinutes > 0
        ? Math.max(rewards.tempNitroUntilMs, Date.now() + QUEST_NITRO_DURATION_MS)
        : rewards.tempNitroUntilMs;
    const next: UserRewardsDoc = {
      ...rewards,
      coins: rewards.coins + quest.rewardCoins,
      claimedQuests: [...rewards.claimedQuests, questId],
      tempNitroUntilMs,
    };
    setRewards(next);
    await saveUserRewards(next);
    if (quest.rewardNitroMinutes > 0) {
      const bonusGift: InventoryGift = {
        id: `gift_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind: 'nitro5',
        title: 'بطاقة نيترو 5 دقائق (قابلة للإهداء)',
        description: 'يمكنك تفعيلها لنفسك أو إرسالها كهدية لصديق في الخاص.',
        createdAt: Date.now(),
      };
      const nextInv = [bonusGift, ...inventoryGifts];
      setInventoryGifts(nextInv);
      saveGiftInventory(uid, nextInv);
    }
    showToast(
      quest.rewardNitroMinutes > 0
        ? `مبروك! حصلت على +${quest.rewardCoins} كوينز ونيترو 1080p لمدة 10 دقائق + بطاقة هدية!`
        : `مبروك! حصلت على +${quest.rewardCoins} كوينز للمتجر!`
    );
  };

  const handleClaimDailyReward = async (coins: number, streakDay: number) => {
    if (!uid || coins <= 0) return;
    const next: UserRewardsDoc = {
      ...rewardsRef.current,
      coins: rewardsRef.current.coins + coins,
    };
    setRewards(next);
    await saveUserRewards(next);
    showToast(`مكافأة اليوم ${streakDay}: حصلت على +${coins} كوينز!`);
  };

  const applyGiftReward = async (kind: GiftKind) => {
    if (!uid) return;
    const meta = getGiftMeta(kind);
    const next: UserRewardsDoc = {
      ...rewardsRef.current,
      coins: rewardsRef.current.coins + meta.coins,
      tempNitroUntilMs:
        meta.minutes > 0
          ? Math.max(rewardsRef.current.tempNitroUntilMs, Date.now() + meta.minutes * 60 * 1000)
          : rewardsRef.current.tempNitroUntilMs,
    };
    setRewards(next);
    await saveUserRewards(next);
  };

  const handleRedeemGift = async (gift: InventoryGift) => {
    if (!uid) return;
    await applyGiftReward(gift.kind);
    const nextInv = inventoryGifts.filter((g) => g.id !== gift.id);
    setInventoryGifts(nextInv);
    saveGiftInventory(uid, nextInv);
    showToast(`تم تفعيل «${gift.title}» بنجاح!`);
  };

  const handleSendGiftToFriend = async (
    gift: InventoryGift,
    target: { uid: string; displayName: string; photoURL: string }
  ) => {
    if (!profile) return;
    const threadId = await openOrCreateDmThread(profile, target, dmThreads);
    const code = Math.random().toString(36).slice(2, 10);
    const token = createGiftToken(gift.kind, code);
    await sendDmMessage(profile, threadId, token);
    const nextInv = inventoryGifts.filter((g) => g.id !== gift.id);
    setInventoryGifts(nextInv);
    saveGiftInventory(profile.uid, nextInv);
    setActiveDmThreadId(threadId);
    setActiveView('dm');
    showToast(`تم إرسال الهدية إلى ${target.displayName}!`);
  };

  const handleClaimGift = async (kind: GiftKind, code: string) => {
    if (!uid) return;
    await applyGiftReward(kind);
    markGiftCodeClaimed(uid, code);
    const meta = getGiftMeta(kind);
    showToast(`مبروك! تم استلام ${meta.title}!`);
  };

  const handleGrantNitro = async (targetUid: string, active: boolean, durationMs: number) => {
    if (!isSiteOwner) return;
    const grantedBy = auth.currentUser?.email || SITE_OWNER_EMAIL;
    if (active) {
      const expiresAtMs = durationMs > 0 ? Date.now() + durationMs : 0;
      await grantUserNitro({
        targetUid,
        active: true,
        expiresAtMs,
        grantedBy,
      });
      showToast('تم تفعيل النيترو (1080p) لهذا الحساب.');
    } else {
      await revokeAllUserNitro({ targetUid, grantedBy });
      showToast('تم سحب وإيقاف النيترو بالكامل لهذا الحساب.');
    }
  };

  const handleDeleteNitroGrant = async (targetUid: string) => {
    if (!isSiteOwner) return;
    await revokeAllUserNitro({
      targetUid,
      grantedBy: auth.currentUser?.email || SITE_OWNER_EMAIL,
    });
    await deleteNitroGrant(targetUid);
    showToast('تم سحب النيترو وحذف السجل من القائمة.');
  };

  const handleGrantCoins = async (params: {
    target: CoinTargetUser;
    amount: number;
    mode: 'add' | 'subtract' | 'set';
  }): Promise<number> => {
    if (!isSiteOwner) return 0;
    const nextCoins = await grantUserCoins({
      targetUid: params.target.uid,
      amount: params.amount,
      mode: params.mode,
    });
    if (params.mode === 'add') {
      showToast(`تم منح +${params.amount} كوينز إلى ${params.target.displayName} (رصيده: ${nextCoins}).`);
    } else if (params.mode === 'subtract') {
      showToast(`تم خصم ${params.amount} كوينز من ${params.target.displayName} (رصيده: ${nextCoins}).`);
    } else {
      showToast(`تم تحديث رصيد ${params.target.displayName} إلى ${nextCoins} كوينز.`);
    }
    return nextCoins;
  };

  const handleJoinCallInvite = async (invite: {
    serverId: string;
    channelId: string;
    inviteCode?: string;
  }) => {
    if (!profile) return;
    const alreadyJoined = joinedServers.some((s) => s.serverId === invite.serverId);
    if (!alreadyJoined && invite.inviteCode) {
      await joinServerByInviteCode(profile, invite.inviteCode);
    }
    setActiveServerId(invite.serverId);
    setActiveChannelId(invite.channelId);
    setActiveView('server');
    await handleJoinVoice(invite.serverId, invite.channelId);
  };

  const handleAcceptIncomingCall = async (call: CallSessionDoc, withVideo = false) => {
    ringtone.stop();
    if (withVideo) {
      setAutoVideoCallId(call.id);
    } else {
      setAutoVideoCallId(null);
    }
    await updateCallStatus(call.id, 'accepted');
    if (call.type === 'server_invite' && call.serverId && call.channelId) {
      await handleJoinCallInvite({
        serverId: call.serverId,
        channelId: call.channelId,
        inviteCode: call.inviteCode,
      });
      return;
    }
    if (connectedVoice && profile) {
      await screenShare.stopScreenShare();
      screenShare.stopWatching();
      await leaveVoiceChannel(profile.uid, connectedVoice.serverId, connectedVoice.channelId);
      setConnectedVoice(null);
    }
    if (call.threadId) {
      setActiveDmThreadId(call.threadId);
      setActiveView('dm');
    }
  };

  const handleDeclineIncomingCall = async (call: CallSessionDoc) => {
    ringtone.stop();
    setAutoVideoCallId(null);
    await updateCallStatus(call.id, 'declined');
  };

  const handleCancelOutgoingCall = async (call: CallSessionDoc) => {
    ringtone.stop();
    setAutoVideoCallId(null);
    await updateCallStatus(call.id, 'ended');
  };

  const handleEndActiveDmCall = async (call: CallSessionDoc) => {
    ringtone.stop();
    setAutoVideoCallId(null);
    await updateCallStatus(call.id, 'ended');
  };

  const activeDmThread = useMemo(
    () => dmThreads.find((t) => t.id === activeDmThreadId) || null,
    [dmThreads, activeDmThreadId]
  );

  // Loading auth screen
  if (!authReady) {
    return (
      <div
        dir={getLanguageDir(prefs.language)}
        className="flex h-dvh w-screen items-center justify-center bg-[#121214] text-[#94a3b8]"
      >
        <div className="text-center">
          <div className="font-display text-2xl font-bold text-[#f1f5f9]">مجلس</div>
          <p className="mt-2 text-xs text-[#64748b]">جاري تجهيز المساحة...</p>
        </div>
      </div>
    );
  }

  // Signed-out login screen
  if (!profile) {
    return (
      <AuthScreen
        onSignIn={handleSignIn}
        onRegister={handleRegister}
        onGoogleSignIn={handleGoogleSignIn}
        onPhoneSendCode={handlePhoneSendCode}
        onPhoneVerifyCode={handlePhoneVerifyCode}
        onPhoneReset={handlePhoneReset}
        loading={authLoading}
        error={authError}
        onClearError={() => setAuthError(null)}
      />
    );
  }

  const topBarTitle =
    activeView === 'discover'
      ? 'استكشاف'
      : activeView === 'server'
        ? activeServer?.name || 'السيرفر'
        : activeDmThread
          ? activeDmThread.userAId === profile.uid
            ? activeDmThread.userBName
            : activeDmThread.userAName
          : homeSection === 'nitro'
            ? tr(prefs.language, 'nitro')
            : homeSection === 'shop'
              ? tr(prefs.language, 'shop')
              : homeSection === 'quests'
                ? tr(prefs.language, 'quests')
                : tr(prefs.language, 'friends');

  const TopBarIcon =
    activeView === 'discover'
      ? Compass
      : activeView === 'server'
        ? MessageCircle
        : activeDmThread
          ? MessageCircle
          : homeSection === 'nitro'
            ? Sparkles
            : homeSection === 'shop'
              ? Store
              : homeSection === 'quests'
                ? Trophy
                : Users;

  return (
    <AdminProvider
      siteAdminUid={siteAdminUid || (isSiteOwner ? uid || null : null)}
      siteAdminLabel={siteAdminLabel}
    >
    <div
      dir={getLanguageDir(prefs.language)}
      className="relative flex h-dvh w-screen flex-col overflow-hidden bg-[var(--bg-rail)] text-[var(--text-primary)]"
    >
      <OfflineIndicator />
      {/* Hidden WebRTC Remote Voice Audio Players (persist while browsing text channels) */}
      {connectedVoice &&
        voiceAudio.remoteStreams.map((item) => (
          <RemoteAudioPlayer
            key={item.uid}
            stream={item.stream}
            deafened={deafened}
            volume={(peerVolumes[item.uid] ?? 100) / 100}
            playTrigger={audioPlayTrigger}
            onBlocked={voiceAudio.markAudioBlocked}
            onPlaying={voiceAudio.clearAudioBlocked}
          />
        ))}

      {/* Thin Discord Onyx Top Title Bar */}
      {!theaterMode && (
        <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.05] bg-[var(--bg-rail)] px-3 text-xs text-[var(--text-secondary)] md:h-9">
          <div className="flex w-16 items-center">
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              title="القائمة"
              aria-label="فتح القائمة"
              aria-expanded={mobileNavOpen}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[#dbdee1] transition-colors hover:bg-white/[0.1] hover:text-white md:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
          <div className="flex min-w-0 items-center gap-1.5 font-semibold text-[var(--text-body)]">
            <TopBarIcon className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
            <span className="truncate">{topBarTitle}</span>
          </div>
          <div className="flex w-16 items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveView('dm');
                setActiveDmThreadId(null);
                setHomeSection('friends');
                setMobileNavOpen(false);
              }}
              title="الأصدقاء"
              aria-label="الأصدقاء"
              className="flex h-7 w-7 items-center justify-center rounded text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white md:h-6 md:w-6"
            >
              <Inbox className="h-4 w-4 md:h-3.5 md:w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setModal({ type: 'findUser' });
                setMobileNavOpen(false);
              }}
              title="البحث عن شخص"
              aria-label="البحث عن شخص"
              className="flex h-7 w-7 items-center justify-center rounded text-[#949ba4] transition-colors hover:bg-white/[0.08] hover:text-white md:h-6 md:w-6"
            >
              <HelpCircle className="h-4 w-4 md:h-3.5 md:w-3.5" />
            </button>
          </div>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden md:gap-2.5 md:p-2.5 md:pt-1">
      {/* Mobile Drawer Backdrop */}
      {!theaterMode && mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-[3px] md:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 1. Far-Right Server Rail & 2. Secondary Sidebar (Slide-over drawer on mobile, static on desktop) */}
      {!theaterMode && (
        <div
          className={`${
            mobileNavOpen
              ? `fixed inset-y-0 z-40 flex max-w-[100vw] shadow-2xl ${
                  getLanguageDir(prefs.language) === 'rtl' ? 'right-0' : 'left-0'
                }`
              : 'hidden'
          } md:static md:z-auto md:flex md:gap-2.5 md:shadow-none`}
        >
          <ServerRail
            servers={joinedServers}
            activeView={activeView}
            activeServerId={activeServerId}
            lang={prefs.language}
            unreadDmCount={unreadThreadIds.size}
            onSelectDm={() => {
              setActiveView('dm');
              setActiveDmThreadId(null);
              setHomeSection('friends');
            }}
            onSelectServer={(srvId) => {
              setActiveServerId(srvId);
              setActiveView('server');
            }}
            onOpenCreateServer={() => {
              setMobileNavOpen(false);
              setModal({ type: 'createServer' });
            }}
            onOpenDiscover={() => {
              setActiveView('discover');
              setMobileNavOpen(false);
            }}
            onOpenJoinInvite={() => {
              setMobileNavOpen(false);
              setModal({ type: 'joinInvite' });
            }}
          />

          {activeView === 'discover' ? (
            <div className="flex h-full w-[240px] max-w-[calc(100vw-72px)] shrink-0 flex-col border-l border-white/[0.06] bg-[var(--bg-sidebar)] p-4 md:hidden">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-white">استكشاف</h2>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="إغلاق القائمة"
                  className="rounded-lg p-1 text-[#949ba4] hover:bg-white/[0.08] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="text-xs leading-5 text-[#949ba4]">
                اختر سيرفراً من القائمة الجانبية أو أغلق القائمة لتصفح المجتمعات.
              </p>
            </div>
          ) : activeView === 'dm' ? (
            <DmSidebar
              profile={profile}
              threads={dmThreads}
              activeThreadId={activeDmThreadId}
              homeSection={homeSection}
              muted={muted}
              deafened={deafened}
              lang={prefs.language}
              decorationId={cosmetics.decorationId}
              decorationVariant={cosmetics.decorationVariant}
              nameplateBgClass={equippedNameplateBgClass}
              onSelectHomeSection={(sec) => {
                setActiveDmThreadId(null);
                setHomeSection(sec);
                setMobileNavOpen(false);
              }}
              onSelectThread={(threadId) => {
                setActiveDmThreadId(threadId);
                setMobileNavOpen(false);
              }}
              onToggleMute={handleToggleMute}
              onToggleDeafen={handleToggleDeafen}
              onOpenProfileSettings={() => {
                setMobileNavOpen(false);
                setModal({ type: 'profileSettings' });
              }}
              onOpenFindUser={() => {
                setMobileNavOpen(false);
                setModal({ type: 'findUser' });
              }}
              unreadThreadIds={unreadThreadIds}
              onOpenQuickSwitcher={() => {
                setMobileNavOpen(false);
                setQuickSwitcherOpen(true);
              }}
            />
          ) : (
            <ChannelSidebar
              server={activeServer}
              channels={channels}
              activeChannelId={activeChannelId}
              myRole={myRole}
              profile={profile}
              voiceChannelId={
                connectedVoice && connectedVoice.serverId === activeServerId
                  ? connectedVoice.channelId
                  : null
              }
              voiceParticipantsByChannel={activeVoiceParticipantsByChannel}
              muted={muted}
              deafened={deafened}
              isSharingScreen={screenShare.isSharing}
              onSelectChannel={(ch) => {
                setActiveChannelId(ch.id);
                setMobileNavOpen(false);
              }}
          onToggleScreenShare={() => {
            if (screenShare.isSharing) {
              screenShare.stopScreenShare();
            } else {
              screenShare.startScreenShare();
            }
          }}
          onOpenCreateChannel={(defaultType) =>
            setModal({ type: 'createChannel', defaultType })
          }
          onOpenInvite={() => setModal({ type: 'invite' })}
          onOpenServerSettings={() => setModal({ type: 'serverSettings' })}
          onLeaveServer={() => {
            if (!activeServer) return;
            setModal({
              type: 'confirm',
              title: 'مغادرة السيرفر',
              message: `هل تريد مغادرة «${activeServer.name}»؟ يمكنك العودة لاحقاً برمز الدعوة.`,
              confirmLabel: 'مغادرة',
              danger: true,
              onConfirm: async () => {
                if (connectedVoice?.serverId === activeServer.id) {
                  await handleLeaveVoice();
                }
                await leaveServer(profile.uid, activeServer.id);
                showToast(`غادرت سيرفر «${activeServer.name}».`);
              },
            });
          }}
          onDeleteServer={() => {
            if (!activeServer) return;
            setModal({
              type: 'confirm',
              title: 'حذف السيرفر نهائياً',
              message: `هل أنت متأكد من حذف «${activeServer.name}»؟ لن يمكنك التراجع عن ذلك.`,
              confirmLabel: 'حذف السيرفر',
              danger: true,
              onConfirm: async () => {
                if (connectedVoice?.serverId === activeServer.id) {
                  await handleLeaveVoice();
                }
                await deleteServer(profile.uid, activeServer.id);
                showToast(`تم حذف سيرفر «${activeServer.name}».`);
              },
            });
          }}
          onDeleteChannel={(chId) => {
            if (!activeServerId) return;
            const ch = channels.find((c) => c.id === chId);
            setModal({
              type: 'confirm',
              title: 'حذف القناة',
              message: `هل تريد حذف قناة «${ch?.name || ''}»؟`,
              confirmLabel: 'حذف',
              danger: true,
              onConfirm: async () => {
                if (connectedVoice?.channelId === chId) {
                  await handleLeaveVoice();
                }
                await deleteChannel(activeServerId, chId);
                showToast('تم حذف القناة.');
              },
            });
          }}
          onDisconnectVoice={handleLeaveVoice}
          onToggleMute={handleToggleMute}
          onToggleDeafen={handleToggleDeafen}
          onOpenProfileSettings={() => {
            setMobileNavOpen(false);
            setModal({ type: 'profileSettings' });
          }}
          onOpenQuickSwitcher={() => {
            setMobileNavOpen(false);
            setQuickSwitcherOpen(true);
          }}
        />
          )}
        </div>
      )}

      {/* Discover Main View (full width on mobile, beside ServerRail on desktop) */}
      {!theaterMode && activeView === 'discover' && (
        <DiscoverView
          profile={profile}
          joinedIds={new Set(joinedServers.map((s) => s.serverId))}
          muted={muted}
          deafened={deafened}
          decorationId={cosmetics.decorationId}
          decorationVariant={cosmetics.decorationVariant}
          nameplateBgClass={equippedNameplateBgClass}
          onLoadServers={listPublicServers}
          onJoinServer={handleJoinPublicServer}
          onOpenServer={(srvId) => {
            setActiveServerId(srvId);
            setActiveView('server');
          }}
          onCreateFromTemplate={handleCreateServer}
          onOpenCreateServer={() => setModal({ type: 'createServer' })}
          onOpenHomeSection={(sec) => {
            setActiveDmThreadId(null);
            setHomeSection(sec);
            setActiveView('dm');
          }}
          onToggleMute={handleToggleMute}
          onToggleDeafen={handleToggleDeafen}
          onOpenProfileSettings={() => setModal({ type: 'profileSettings' })}
        />
      )}

      {/* 3. Main Canvas */}
      {activeView === 'discover' ? null : activeView === 'dm' ? (
        activeDmThread ? (
          <DmChatArea
            thread={activeDmThread}
            messages={dmMessages}
            currentUserId={profile.uid}
            isCallingThisFriend={
              Boolean(
                outgoingCall &&
                  outgoingCall.type === 'dm' &&
                  outgoingCall.threadId === activeDmThread.id
              )
            }
            onSendMessage={async (content) => {
              if (!activeDmThreadId) return;
              await sendDmMessage(profile, activeDmThreadId, content);
              incrementMessagesQuest();
            }}
            onSendAttachment={async (content, attachment) => {
              if (!activeDmThreadId) return;
              await sendDmMessageWithAttachment(profile, activeDmThreadId, content, attachment);
              incrementMessagesQuest();
            }}
            onCallFriend={handleCallFriend}
            onJoinCallInvite={handleJoinCallInvite}
            ownedItems={rewards.ownedItems}
            themeClass={equippedThemeClass}
            enterToSend={prefs.enterToSend}
            onClaimGift={handleClaimGift}
            isSiteOwner={isSiteOwner}
            onGiveCoinsToFriend={(target) => setModal({ type: 'giveCoins', target })}
            onOpenShop={() => {
              setActiveDmThreadId(null);
              setHomeSection('shop');
              setActiveView('dm');
            }}
          />
        ) : (
          <FriendsHome
            section={homeSection}
            profile={profile}
            threads={dmThreads}
            voiceParticipantsByChannel={activeVoiceParticipantsByChannel}
            channels={channels}
            hasJoinedServers={joinedServers.length > 0}
            rewards={rewards}
            nitroStatus={nitroStatus}
            isSiteOwner={isSiteOwner}
            allNitroGrants={allNitroGrants}
            onSelectThread={setActiveDmThreadId}
            onLookupByUsername={findUserByUsername}
            onStartDm={handleStartDm}
            onOpenCreateServer={() => setModal({ type: 'createServer' })}
            onOpenProfileSettings={() => setModal({ type: 'profileSettings' })}
            onBuyShopItem={handleBuyShopItem}
            onEquipShopItem={handleEquipShopItem}
            onUnequipCosmetic={handleUnequipCosmetic}
            cosmetics={cosmetics}
            onClaimQuest={handleClaimQuest}
            onClaimDailyReward={handleClaimDailyReward}
            onGrantNitro={handleGrantNitro}
            onDeleteNitroGrant={handleDeleteNitroGrant}
            onOpenGiveCoins={() => setModal({ type: 'giveCoins', target: null })}
            onOpenCoupons={(tab) => setCouponsModal({ tab: tab || 'redeem' })}
            onOpenShop={() => setHomeSection('shop')}
            onCallFriend={handleCallFriend}
          />
        )
      ) : !joinedLoaded ? (
        <div className="flex flex-1 items-center justify-center bg-[#1a1a1e] text-sm text-[#64748b]">
          جاري التحميل...
        </div>
      ) : joinedServers.length === 0 ? (
        /* Clean empty workspace state (no starter or preset groups) */
        <div className="flex flex-1 flex-col items-center justify-center bg-[#1a1a1e] p-8 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#5865f2]/15 text-[#a5b4fc] ring-1 ring-[#5865f2]/25">
            <MessageCircle className="h-8 w-8" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#f1f5f9]">
            أهلاً بك، {profile.displayName}
          </h1>
          <p className="mt-2 max-w-md text-sm leading-7 text-[#8b96ad]">
            مساحتك جاهزة ونظيفة بدون أي مجموعات افتراضية. يمكنك بدء محادثة خاصة ومشاركة الشاشة
            مع أي صديق مباشرة، أو إنشاء مجموعتك الخاصة عند الحاجة.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => setModal({ type: 'createServer' })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5865f2] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4752c4]"
            >
              <Plus className="h-4 w-4" />
              <span>إنشاء سيرفر جديد</span>
            </button>
            <button
              onClick={() => setModal({ type: 'joinInvite' })}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#202024] px-5 py-2.5 text-sm font-medium text-[#f1f5f9] transition-colors hover:bg-[#2a2a2f]"
            >
              <Link2 className="h-4 w-4" />
              <span>الانضمام برمز دعوة</span>
            </button>
            <button
              onClick={() => setModal({ type: 'findUser' })}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-transparent px-5 py-2.5 text-sm font-medium text-[#cbd5e1] transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <UserPlus className="h-4 w-4" />
              <span>البحث عن شخص</span>
            </button>
          </div>
        </div>
      ) : activeChannel && activeChannel.type === 'voice' && activeServerId ? (
        <VoiceStage
          channel={activeChannel}
          participants={activeVoiceParticipantsByChannel[activeChannel.id] || []}
          currentUserId={profile.uid}
          isConnectedHere={
            connectedVoice?.serverId === activeServerId &&
            connectedVoice?.channelId === activeChannel.id
          }
          muted={muted}
          deafened={deafened}
          micLevel={micLevel}
          micError={voiceAudio.micError}
          voicePeerStates={voiceAudio.peerStates}
          audioBlocked={voiceAudio.audioBlocked}
          onUnlockAudio={handleUnlockAudio}
          onRetryVoice={voiceAudio.retryPeerConnections}
          isSharing={screenShare.isSharing}
          localStream={screenShare.localStream}
          remoteStream={screenShare.remoteStream}
          watchingUid={screenShare.watchingUid}
          streamStatus={screenShare.streamStatus}
          screenError={screenShare.screenError}
          quality={screenShare.quality}
          shareAudioEnabled={screenShare.shareAudioEnabled}
          hasShareAudio={screenShare.hasShareAudio}
          theaterMode={theaterMode}
          onToggleTheaterMode={() => setTheaterMode((v) => !v)}
          onInviteFriend={() =>
            setModal({
              type: 'inviteToCall',
              serverId: activeServerId,
              serverName: activeServer?.name || 'سيرفر مجلس',
              channelId: activeChannel.id,
              channelName: activeChannel.name,
              inviteCode: activeServer?.inviteCode,
            })
          }
          hasNitro={nitroStatus.active}
          onJoin={() => handleJoinVoice(activeServerId, activeChannel.id)}
          onLeave={handleLeaveVoice}
          onToggleMute={handleToggleMute}
          onToggleDeafen={handleToggleDeafen}
          onStartScreenShare={screenShare.startScreenShare}
          onStopScreenShare={screenShare.stopScreenShare}
          onChangeScreenSource={screenShare.changeScreenSource}
          onApplyQuality={screenShare.applyQuality}
          onToggleShareAudio={screenShare.toggleShareAudio}
          onWatchStream={screenShare.watchStream}
          onStopWatching={screenShare.stopWatching}
          onClearScreenError={screenShare.clearError}
          cameraEnabled={voiceAudio.cameraEnabled}
          localCameraStream={voiceAudio.localCameraStream}
          remoteCameraStreams={voiceAudio.remoteCameraStreams}
          cameraError={voiceAudio.cameraError}
          onToggleCamera={voiceAudio.toggleCamera}
          onClearCameraError={voiceAudio.clearCameraError}
          peerVolumes={peerVolumes}
          onSetPeerVolume={handleSetPeerVolume}
          onTriggerSoundboard={handleTriggerSoundboard}
        />
      ) : activeChannel && activeServerId ? (
        <ChatArea
          channel={activeChannel}
          messages={messages}
          currentUserId={profile.uid}
          myRole={myRole}
          showMemberList={showMemberList}
          onToggleMemberList={() => setShowMemberList((v) => !v)}
          loading={messagesLoading}
          ownedItems={rewards.ownedItems}
          themeClass={equippedThemeClass}
          enterToSend={prefs.enterToSend}
          onOpenShop={() => {
            setActiveDmThreadId(null);
            setHomeSection('shop');
            setActiveView('dm');
          }}
          onSendMessage={async (content, replyTo) => {
            await sendChannelMessage(profile, activeServerId, activeChannel.id, content, replyTo);
            incrementMessagesQuest();
          }}
          onEditMessage={async (msgId, content) => {
            await editChannelMessage(activeServerId, activeChannel.id, msgId, content);
          }}
          onDeleteMessage={async (msgId) => {
            await deleteChannelMessage(activeServerId, activeChannel.id, msgId);
          }}
          onTogglePin={async (msgId, nextPinned) => {
            await togglePinMessage(activeServerId, activeChannel.id, msgId, nextPinned);
          }}
          onToggleReaction={async (msgId, key: ReactionKey, currentlyReacted) => {
            await toggleReaction(
              activeServerId,
              activeChannel.id,
              msgId,
              key,
              profile.uid,
              currentlyReacted
            );
          }}
        />
      ) : (
        <div className="flex flex-1 items-center justify-center bg-[#1a1a1e] text-sm text-[#64748b] md:rounded-[24px] md:border md:border-white/[0.06]">
          اختر قناة من القائمة اليمنى للبدء.
        </div>
      )}

      {/* 4. Far-Left Member Sidebar (Static on xl+, Slide-over Drawer on Mobile/Tablet) */}
      {!theaterMode && activeView === 'server' && activeServerId && showMemberList && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/55 xl:hidden"
            onClick={() => setShowMemberList(false)}
            aria-hidden="true"
          />
          <MemberSidebar
            members={members}
            currentUserId={profile.uid}
            myRole={myRole}
            onStartDm={handleStartDm}
            onCloseMobile={() => setShowMemberList(false)}
            onChangeRole={async (targetUid, nextRole) => {
              await updateMemberRole(activeServerId, targetUid, nextRole);
              showToast(nextRole === 'admin' ? 'تمت ترقية العضو إلى مشرف.' : 'تم إلغاء الإشراف.');
            }}
            onKickMember={(targetUid) => {
              setModal({
                type: 'confirm',
                title: 'إزالة عضو',
                message: 'هل أنت متأكد من إزالة هذا العضو من السيرفر؟',
                confirmLabel: 'إزالة',
                danger: true,
                onConfirm: async () => {
                  await kickMember(activeServerId, targetUid);
                  showToast('تمت إزالة العضو.');
                },
              });
            }}
          />
        </>
      )}
      </div>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-white/[0.08] bg-[#202024] px-4 py-2 text-xs font-medium text-[#f1f5f9] shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* Modals */}
      {quickSwitcherOpen && (
        <QuickSwitcherModal
          currentUserId={profile.uid}
          servers={joinedServers}
          channels={channels}
          activeServerId={activeServerId}
          threads={dmThreads}
          onClose={() => setQuickSwitcherOpen(false)}
          onSelectThread={(threadId) => {
            setActiveView('dm');
            setActiveDmThreadId(threadId);
            setMobileNavOpen(false);
          }}
          onSelectServer={(srvId) => {
            setActiveServerId(srvId);
            setActiveView('server');
            setMobileNavOpen(false);
          }}
          onSelectChannel={(ch) => {
            setActiveView('server');
            setActiveChannelId(ch.id);
            setMobileNavOpen(false);
          }}
          onSelectHomeSection={(sec) => {
            setActiveView('dm');
            setActiveDmThreadId(null);
            setHomeSection(sec);
            setMobileNavOpen(false);
          }}
          onOpenDiscover={() => {
            setActiveView('discover');
            setMobileNavOpen(false);
          }}
          onOpenFindUser={() => setModal({ type: 'findUser' })}
          onOpenSettings={() => setModal({ type: 'profileSettings' })}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
      )}

      {shortcutsOpen && (
        <KeyboardShortcutsModal onClose={() => setShortcutsOpen(false)} />
      )}

      {modal?.type === 'createServer' && (
        <CreateServerModal onClose={() => setModal(null)} onCreate={handleCreateServer} />
      )}

      {modal?.type === 'discover' && (
        <DiscoverServersModal
          onClose={() => setModal(null)}
          joinedIds={new Set(joinedServers.map((s) => s.serverId))}
          onLoadServers={listPublicServers}
          onJoin={handleJoinPublicServer}
        />
      )}

      {modal?.type === 'joinInvite' && (
        <JoinInviteModal onClose={() => setModal(null)} onJoinByCode={handleJoinByCode} />
      )}

      {modal?.type === 'findUser' && (
        <FindUserModal
          currentUserId={profile.uid}
          serverMembers={members}
          onClose={() => setModal(null)}
          onLookupByUsername={findUserByUsername}
          onStartDm={handleStartDm}
        />
      )}

      {modal?.type === 'invite' && activeServer && (
        <InviteFriendsModal
          server={activeServer}
          canRegenerate={myRole === 'owner' || myRole === 'admin'}
          onClose={() => setModal(null)}
          onRegenerate={async () => {
            const next = await regenerateInviteCode(activeServer, profile.uid);
            showToast('تم تحديث رمز الدعوة.');
            return next;
          }}
        />
      )}

      {modal?.type === 'createChannel' && activeServerId && (
        <CreateChannelModal
          defaultType={modal.defaultType}
          onClose={() => setModal(null)}
          onCreate={async (input) => {
            const newId = await createChannel(profile.uid, activeServerId, {
              ...input,
              order: channels.length,
            });
            setActiveChannelId(newId);
            showToast(`تم إنشاء قناة «${input.name}».`);
          }}
        />
      )}

      {modal?.type === 'serverSettings' && activeServer && (
        <ServerSettingsModal
          server={activeServer}
          onClose={() => setModal(null)}
          onSave={async (updates) => {
            await updateServerSettings(activeServer.id, profile.uid, updates);
            showToast('تم حفظ إعدادات السيرفر.');
          }}
        />
      )}

      {modal?.type === 'profileSettings' && (
        <SettingsModal
          profile={profile}
          prefs={prefs}
          onUpdatePrefs={handleUpdatePrefs}
          rewards={rewards}
          cosmetics={cosmetics}
          nitroStatus={nitroStatus}
          isSiteOwner={isSiteOwner}
          inventoryGifts={inventoryGifts}
          threads={dmThreads}
          joinedServerCount={joinedServers.length}
          onOpenCoupons={() => setCouponsModal({ tab: 'redeem' })}
          onClose={() => setModal(null)}
          onSaveProfile={async (updates) => {
            const next = await updateUserProfileAndStatus(
              profile,
              updates,
              joinedServers.map((s) => s.serverId)
            );
            setProfile(next);
            showToast('تم تحديث حسابك وحالتك.');
          }}
          onEquipShopItem={handleEquipShopItem}
          onRedeemGift={handleRedeemGift}
          onSendGiftToFriend={handleSendGiftToFriend}
          onJumpToHomeSection={(sec) => {
            setActiveView('dm');
            setActiveDmThreadId(null);
            setHomeSection(sec);
          }}
          onRemoveAllServers={async () => {
            setModal({
              type: 'confirm',
              title: 'إزالة جميع المجموعات',
              message:
                'هل أنت متأكد من إزالة أو مغادرة جميع المجموعات المنضم إليها؟ سيتم حذف المجموعات التي تملكها ومغادرة الباقي.',
              confirmLabel: 'إزالة الكل',
              danger: true,
              onConfirm: async () => {
                if (connectedVoice) {
                  await handleLeaveVoice();
                }
                await removeAllJoinedServers(
                  profile.uid,
                  joinedServers.map((s) => s.serverId)
                );
                setActiveServerId(null);
                setActiveServer(null);
                setChannels([]);
                setActiveChannelId(null);
                setMembers([]);
                setMessages([]);
                showToast('تمت إزالة جميع المجموعات.');
              },
            });
          }}
          onSignOut={handleSignOut}
        />
      )}

      {modal?.type === 'confirm' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-white/[0.08] bg-[#1a1a1e] p-6 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-[#f1f5f9]">{modal.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#8b96ad]">{modal.message}</p>
            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => setModal(null)}
                className="rounded-lg px-4 py-2 text-xs font-medium text-[#94a3b8] hover:text-white"
              >
                إلغاء
              </button>
              <button
                onClick={async () => {
                  const fn = modal.onConfirm;
                  setModal(null);
                  await fn();
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                  modal.danger
                    ? 'bg-red-500 hover:bg-red-600'
                    : 'bg-[#5865f2] hover:bg-[#4752c4]'
                }`}
              >
                {modal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {modal?.type === 'inviteToCall' && (
        <InviteToCallModal
          open
          serverName={modal.serverName}
          channelName={modal.channelName}
          inviteCode={modal.inviteCode}
          currentUserId={profile.uid}
          threads={dmThreads}
          onClose={() => setModal(null)}
          onLookupByUsername={findUserByUsername}
          onInviteFriend={(target) =>
            handleInviteFriendToVoice(target, {
              serverId: modal.serverId,
              serverName: modal.serverName,
              channelId: modal.channelId,
              channelName: modal.channelName,
              inviteCode: modal.inviteCode,
            })
          }
        />
      )}

      {modal?.type === 'giveCoins' && isSiteOwner && (
        <GiveCoinsModal
          currentUser={profile}
          threads={dmThreads}
          initialTarget={modal.target}
          onClose={() => setModal(null)}
          onLookupByUsername={findUserByUsername}
          onGrantCoins={handleGrantCoins}
          onGrantNitro={handleGrantNitro}
        />
      )}

      {couponsModal && (
        <CouponsModal
          profile={profile}
          isSiteOwner={isSiteOwner}
          initialTab={couponsModal.tab}
          onClose={() => setCouponsModal(null)}
          onRedeemed={(res: RedeemCouponResult) => {
            if (res.nextRewards) {
              setRewards(res.nextRewards);
            }
            if (res.addedGiftKind && res.addedGiftKind !== 'none') {
              const meta = getGiftMeta(res.addedGiftKind);
              const gift: InventoryGift = {
                id: `coupon_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                kind: res.addedGiftKind,
                title: meta.title,
                description: meta.subtitle,
                createdAt: Date.now(),
              };
              setInventoryGifts((prev) => {
                const next = [gift, ...prev];
                saveGiftInventory(profile.uid, next);
                return next;
              });
            }
            showToast(`تم تفعيل الكوبون «${res.coupon?.title || ''}» بنجاح!`);
          }}
        />
      )}

      <CallOverlay
        currentUserId={profile.uid}
        incomingCall={incomingCall}
        outgoingCall={outgoingCall}
        activeDmCall={activeDmCall}
        dmRemoteStream={dmCall.remoteStream}
        dmRemoteVideoStream={dmCall.remoteVideoStream}
        dmLocalCameraStream={dmCall.localCameraStream}
        dmCameraEnabled={dmCall.cameraEnabled}
        dmCameraError={dmCall.cameraError}
        dmConnectionState={dmCall.connectionState}
        dmDurationSec={dmCall.durationSec}
        dmAudioBlocked={dmCall.audioBlocked}
        dmMicError={dmCall.micError}
        muted={muted}
        deafened={deafened}
        onAcceptIncoming={handleAcceptIncomingCall}
        onDeclineIncoming={handleDeclineIncomingCall}
        onCancelOutgoing={handleCancelOutgoingCall}
        onEndActiveCall={handleEndActiveDmCall}
        onToggleMute={handleToggleMute}
        onToggleDeafen={handleToggleDeafen}
        onToggleCamera={dmCall.toggleCamera}
        onClearCameraError={dmCall.clearCameraError}
        onAudioBlocked={dmCall.markAudioBlocked}
        onUnlockAudio={dmCall.clearAudioBlocked}
      />
    </div>
    </AdminProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MajlisApp />
      <UpdatePrompt />
    </ErrorBoundary>
  );
}
