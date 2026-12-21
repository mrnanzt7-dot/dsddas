import { User } from 'firebase/auth';
import {
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CallStatus,
  CallType,
  ChannelType,
  DmThreadDoc,
  getDmThreadId,
  LIMITS,
  makeInviteCode,
  makeSafeId,
  MemberRole,
  ReactionKey,
  sanitizeUsername,
  SERVER_ICON_PRESETS,
  ServerDoc,
  ServerInviteDoc,
  UserPublicProfile,
  UserStatus,
  VoiceSignalType,
} from '../types/chat';
import { PreparedAttachment, splitBase64IntoChunks } from './attachments';
import { db, handleFirestoreError, OperationType, usernameToHandleKey } from './firebase';
import { defaultUserRewards, UserRewardsDoc } from './shopCatalog';

function trimTo(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export async function syncUserProfile(
  user: User,
  preferred?: { displayName?: string; username?: string }
): Promise<UserPublicProfile> {
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'info');

  try {
    const existingSnap = await getDoc(userRef);
    const emailClean = trimTo(user.email || '', 120);

    if (existingSnap.exists()) {
      const data = existingSnap.data() as UserPublicProfile;
      const handleKey = await usernameToHandleKey(data.username);
      await Promise.all([
        setDoc(
          privateRef,
          {
            uid: user.uid,
            email: emailClean,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        ),
        setDoc(doc(db, 'usernames', handleKey), {
          uid: data.uid,
          displayName: trimTo(data.displayName, LIMITS.displayNameMax) || 'مستخدم',
          username: trimTo(data.username, LIMITS.usernameMax) || data.uid.slice(0, 8),
          photoURL: trimTo(data.photoURL || '', LIMITS.photoURLMax),
          updatedAt: serverTimestamp(),
        }).catch(() => {}),
      ]);
      return data;
    }

    const displayName =
      trimTo(preferred?.displayName || user.displayName || 'مستخدم مجلس', LIMITS.displayNameMax) ||
      'مستخدم مجلس';
    const rawUsername =
      preferred?.username ||
      (user.email ? user.email.split('@')[0] : '') ||
      user.uid.slice(0, 8);
    const username = sanitizeUsername(rawUsername);
    const photoURL = trimTo(user.photoURL || '', LIMITS.photoURLMax);
    const handleKey = await usernameToHandleKey(username);

    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      displayName,
      username,
      photoURL,
      status: 'online' as UserStatus,
      customStatus: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(privateRef, {
      uid: user.uid,
      email: emailClean,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'usernames', handleKey), {
      uid: user.uid,
      displayName,
      username,
      photoURL,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      uid: user.uid,
      displayName,
      username,
      photoURL,
      status: 'online',
      customStatus: '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export interface FoundUserSummary {
  uid: string;
  displayName: string;
  username: string;
  photoURL: string;
}

export async function findUserByUsername(rawUsername: string): Promise<FoundUserSummary | null> {
  const clean = rawUsername.trim();
  if (!clean) return null;
  const handleKey = await usernameToHandleKey(clean);
  try {
    const snap = await getDoc(doc(db, 'usernames', handleKey));
    if (!snap.exists()) return null;
    const data = snap.data() as FoundUserSummary;
    return {
      uid: data.uid,
      displayName: data.displayName,
      username: data.username,
      photoURL: data.photoURL || '',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `usernames/${handleKey}`);
  }
}

export async function updateUserPresence(
  uid: string,
  status: 'online' | 'offline',
  joinedServerIds: string[]
): Promise<void> {
  if (!uid) return;
  const userRef = doc(db, 'users', uid);
  const ops: Array<Promise<unknown>> = [
    updateDoc(userRef, {
      status,
      updatedAt: serverTimestamp(),
    }),
  ];
  for (const sId of joinedServerIds.slice(0, 10)) {
    const memRef = doc(db, 'servers', sId, 'members', uid);
    ops.push(
      updateDoc(memRef, {
        status,
        updatedAt: serverTimestamp(),
      })
    );
  }
  await Promise.allSettled(ops);
}

export async function updateUserProfileAndStatus(
  profile: UserPublicProfile,
  updates: {
    displayName?: string;
    username?: string;
    photoURL?: string;
    status?: UserStatus;
    customStatus?: string;
  },
  joinedServerIds: string[]
): Promise<UserPublicProfile> {
  const displayName =
    trimTo(updates.displayName ?? profile.displayName, LIMITS.displayNameMax) || profile.displayName;
  const username = sanitizeUsername(updates.username ?? profile.username);
  const photoURL =
    updates.photoURL !== undefined
      ? trimTo(updates.photoURL.trim(), LIMITS.photoURLMax)
      : profile.photoURL;
  const status: UserStatus = updates.status ?? profile.status;
  const customStatus = trimTo(updates.customStatus ?? profile.customStatus, LIMITS.customStatusMax);

  const userRef = doc(db, 'users', profile.uid);
  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      displayName,
      username,
      photoURL,
      status,
      customStatus,
      updatedAt: serverTimestamp(),
    });

    // Propagate snapshot to joined servers so member panels reflect live presence/name/avatar
    for (const sId of joinedServerIds.slice(0, 10)) {
      const memRef = doc(db, 'servers', sId, 'members', profile.uid);
      batch.update(memRef, {
        displayName,
        username,
        photoURL,
        status,
        customStatus,
        updatedAt: serverTimestamp(),
      });
    }

    const newHandleKey = await usernameToHandleKey(username);
    const oldHandleKey = await usernameToHandleKey(profile.username);
    batch.set(doc(db, 'usernames', newHandleKey), {
      uid: profile.uid,
      displayName,
      username,
      photoURL,
      updatedAt: serverTimestamp(),
    });
    if (oldHandleKey !== newHandleKey) {
      batch.delete(doc(db, 'usernames', oldHandleKey));
    }

    await batch.commit();
    return {
      ...profile,
      displayName,
      username,
      photoURL,
      status,
      customStatus,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${profile.uid}`);
  }
}

export async function createServer(
  profile: UserPublicProfile,
  input: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  },
  customChannels?: Array<{ name: string; type: ChannelType; category: string; topic: string }>
): Promise<string> {
  const serverId = makeSafeId('srv');
  const inviteCode = makeInviteCode();
  const name = trimTo(input.name, LIMITS.serverNameMax) || 'مجتمع جديد';
  const description = trimTo(input.description, LIMITS.serverDescMax);
  const iconURL = trimTo(input.iconURL, LIMITS.photoURLMax);

  const channelsToCreate =
    customChannels && customChannels.length > 0
      ? customChannels
      : [
          { name: 'عام', type: 'text' as ChannelType, category: 'القنوات النصية', topic: 'مساحة النقاش العام للمجتمع' },
          { name: 'ترحيب', type: 'text' as ChannelType, category: 'القنوات النصية', topic: 'أهلاً بالأعضاء الجدد' },
          { name: 'مجلس صوتي', type: 'voice' as ChannelType, category: 'القنوات الصوتية', topic: 'غرفة صوتية مفتوحة' },
        ];

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, 'servers', serverId), {
      id: serverId,
      name,
      description,
      iconURL,
      ownerId: profile.uid,
      inviteCode,
      isPublic: Boolean(input.isPublic),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'servers', serverId, 'members', profile.uid), {
      uid: profile.uid,
      displayName: profile.displayName,
      username: profile.username,
      photoURL: profile.photoURL,
      role: 'owner' as MemberRole,
      status: profile.status,
      customStatus: profile.customStatus,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', profile.uid, 'joinedServers', serverId), {
      serverId,
      serverName: name,
      iconURL,
      joinedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'invites', inviteCode), {
      code: inviteCode,
      serverId,
      serverName: name,
      iconURL,
      createdBy: profile.uid,
      createdAt: serverTimestamp(),
    });

    channelsToCreate.forEach((ch, idx) => {
      const chId = makeSafeId('ch');
      batch.set(doc(db, 'servers', serverId, 'channels', chId), {
        id: chId,
        serverId,
        name: trimTo(ch.name, LIMITS.channelNameMax),
        type: ch.type,
        topic: trimTo(ch.topic, LIMITS.channelTopicMax),
        category: trimTo(ch.category, LIMITS.channelCategoryMax),
        order: idx,
        createdBy: profile.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    await batch.commit();
    return serverId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `servers/${serverId}`);
  }
}

/** Explicit user-triggered starter community creation (bounded <= 3 small servers). */
export async function seedStarterServers(profile: UserPublicProfile): Promise<string> {
  const firstId = await createServer(
    profile,
    {
      name: 'مجلس العرب',
      description: 'المجتمع العام للنقاشات والتعارف وتبادل الأفكار اليومية.',
      iconURL: SERVER_ICON_PRESETS[0].url,
      isPublic: true,
    },
    [
      { name: 'ترحيب-وقوانين', type: 'text', category: 'البداية', topic: 'تعرف على أعضاء المجلس وقواعد المشاركة' },
      { name: 'النقاش-العام', type: 'text', category: 'القنوات النصية', topic: 'دردشة مفتوحة في جميع المواضيع' },
      { name: 'مجلس-القهوة', type: 'voice', category: 'القنوات الصوتية', topic: 'سوالف صوتية هادئة' },
    ]
  );

  await createServer(
    profile,
    {
      name: 'ساحة الألعاب',
      description: 'لتكوين الفرق ومناقشة البطولات وآخر الألعاب.',
      iconURL: SERVER_ICON_PRESETS[1].url,
      isPublic: true,
    },
    [
      { name: 'البحث-عن-فريق', type: 'text', category: 'اللعب الجماعي', topic: 'شارك لعبتك وابحث عن فريق' },
      { name: 'الديوانية-الصوتية', type: 'voice', category: 'الغرف الصوتية', topic: 'غرفة صوتية للعب المباشر' },
    ]
  );

  await createServer(
    profile,
    {
      name: 'استوديو الإبداع',
      description: 'مساحة للمصممين والمبرمجين لمشاركة أعمالهم ونقدها البنّاء.',
      iconURL: SERVER_ICON_PRESETS[2].url,
      isPublic: true,
    },
    [
      { name: 'عرض-الأعمال', type: 'text', category: 'المشاريع', topic: 'شارك رابط أو فكرة مشروعك الجديد' },
      { name: 'جلسة-تطوير', type: 'voice', category: 'الغرف الصوتية', topic: 'عمل جماعي وصوت هادئ' },
    ]
  );

  return firstId;
}

export async function listPublicServers(): Promise<ServerDoc[]> {
  try {
    const q = query(collection(db, 'servers'), where('isPublic', '==', true), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ServerDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'servers');
  }
}

export async function joinServer(
  profile: UserPublicProfile,
  server: { id: string; name: string; iconURL: string },
  inviteCode?: string
): Promise<void> {
  const memRef = doc(db, 'servers', server.id, 'members', profile.uid);
  const joinRef = doc(db, 'users', profile.uid, 'joinedServers', server.id);

  try {
    const existing = await getDoc(memRef);
    const batch = writeBatch(db);

    if (!existing.exists()) {
      const payload: Record<string, unknown> = {
        uid: profile.uid,
        displayName: profile.displayName,
        username: profile.username,
        photoURL: profile.photoURL,
        role: 'member' as MemberRole,
        status: profile.status,
        customStatus: profile.customStatus,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (inviteCode && inviteCode.trim().length > 0) {
        payload.joinInviteCode = inviteCode.trim().slice(0, LIMITS.inviteCodeMax);
      }
      batch.set(memRef, payload);
    }

    batch.set(joinRef, {
      serverId: server.id,
      serverName: trimTo(server.name, LIMITS.serverNameMax),
      iconURL: trimTo(server.iconURL, LIMITS.photoURLMax),
      joinedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `servers/${server.id}/members/${profile.uid}`);
  }
}

export async function joinServerByInviteCode(
  profile: UserPublicProfile,
  rawCode: string
): Promise<{ serverId: string; serverName: string } | null> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code)) {
    throw new Error('صيغة رمز الدعوة غير صحيحة.');
  }

  try {
    const inviteSnap = await getDoc(doc(db, 'invites', code));
    if (!inviteSnap.exists()) {
      return null;
    }
    const invite = inviteSnap.data() as ServerInviteDoc;
    await joinServer(
      profile,
      { id: invite.serverId, name: invite.serverName, iconURL: invite.iconURL },
      code
    );
    return { serverId: invite.serverId, serverName: invite.serverName };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `invites/${code}`);
  }
}

export async function updateServerSettings(
  serverId: string,
  ownerId: string,
  updates: {
    name: string;
    description: string;
    iconURL: string;
    isPublic: boolean;
  }
): Promise<void> {
  const name = trimTo(updates.name, LIMITS.serverNameMax) || 'سيرفر';
  const description = trimTo(updates.description, LIMITS.serverDescMax);
  const iconURL = trimTo(updates.iconURL, LIMITS.photoURLMax);

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'servers', serverId), {
      name,
      description,
      iconURL,
      isPublic: Boolean(updates.isPublic),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', ownerId, 'joinedServers', serverId), {
      serverName: name,
      iconURL,
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `servers/${serverId}`);
  }
}

export async function regenerateInviteCode(
  server: ServerDoc,
  userId: string
): Promise<string> {
  const newCode = makeInviteCode();
  try {
    const batch = writeBatch(db);
    if (server.inviteCode) {
      batch.delete(doc(db, 'invites', server.inviteCode));
    }
    batch.set(doc(db, 'invites', newCode), {
      code: newCode,
      serverId: server.id,
      serverName: server.name,
      iconURL: server.iconURL,
      createdBy: userId,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'servers', server.id), {
      inviteCode: newCode,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `servers/${server.id}`);
  }
}

export async function leaveServer(uid: string, serverId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'servers', serverId, 'members', uid));
    batch.delete(doc(db, 'users', uid, 'joinedServers', serverId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `servers/${serverId}/members/${uid}`);
  }
}

export async function deleteServer(uid: string, serverId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', uid, 'joinedServers', serverId));
    batch.delete(doc(db, 'servers', serverId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `servers/${serverId}`);
  }
}

export async function removeAllJoinedServers(uid: string, serverIds: string[]): Promise<void> {
  for (const serverId of serverIds) {
    try {
      const memSnap = await getDoc(doc(db, 'servers', serverId, 'members', uid));
      const role = memSnap.exists() ? (memSnap.data() as { role?: string }).role : null;
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'joinedServers', serverId));
      if (role === 'owner') {
        batch.delete(doc(db, 'servers', serverId));
      } else if (memSnap.exists()) {
        batch.delete(doc(db, 'servers', serverId, 'members', uid));
      }
      await batch.commit();
    } catch {
      // Fallback: always remove from user's own joined list
      try {
        await deleteDoc(doc(db, 'users', uid, 'joinedServers', serverId));
      } catch {
        // Ignore missing ref
      }
    }
  }
}

export async function createChannel(
  uid: string,
  serverId: string,
  input: {
    name: string;
    type: ChannelType;
    category: string;
    topic: string;
    order: number;
  }
): Promise<string> {
  const chId = makeSafeId('ch');
  const cleanName = trimTo(input.name.replace(/\s+/g, '-'), LIMITS.channelNameMax) || 'قناة-جديدة';
  const category = trimTo(input.category, LIMITS.channelCategoryMax) || (input.type === 'voice' ? 'القنوات الصوتية' : 'القنوات النصية');
  const topic = trimTo(input.topic, LIMITS.channelTopicMax);

  try {
    await setDoc(doc(db, 'servers', serverId, 'channels', chId), {
      id: chId,
      serverId,
      name: cleanName,
      type: input.type,
      topic,
      category,
      order: Math.max(0, Math.min(1000, input.order)),
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return chId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `servers/${serverId}/channels/${chId}`);
  }
}

export async function deleteChannel(serverId: string, channelId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'channels', channelId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `servers/${serverId}/channels/${channelId}`);
  }
}

export async function sendChannelMessage(
  profile: UserPublicProfile,
  serverId: string,
  channelId: string,
  content: string,
  replyTo?: { id: string; author: string; preview: string }
): Promise<void> {
  const clean = trimTo(content, LIMITS.messageContentMax);
  if (!clean) return;
  const messageId = makeSafeId('msg');

  const payload: Record<string, unknown> = {
    id: messageId,
    serverId,
    channelId,
    authorId: profile.uid,
    authorName: profile.displayName,
    authorAvatar: profile.photoURL,
    content: clean,
    pinned: false,
    edited: false,
    reactions: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (replyTo) {
    payload.replyToId = replyTo.id.slice(0, 128);
    payload.replyToAuthor = trimTo(replyTo.author, LIMITS.displayNameMax);
    payload.replyToPreview = trimTo(replyTo.preview, LIMITS.replyPreviewMax);
  }

  try {
    await setDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId), payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `servers/${serverId}/channels/${channelId}/messages/${messageId}`
    );
  }
}

export async function editChannelMessage(
  serverId: string,
  channelId: string,
  messageId: string,
  newContent: string
): Promise<void> {
  const clean = trimTo(newContent, LIMITS.messageContentMax);
  if (!clean) return;
  try {
    await updateDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId), {
      content: clean,
      edited: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `servers/${serverId}/channels/${channelId}/messages/${messageId}`
    );
  }
}

export async function deleteChannelMessage(
  serverId: string,
  channelId: string,
  messageId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `servers/${serverId}/channels/${channelId}/messages/${messageId}`
    );
  }
}

export async function togglePinMessage(
  serverId: string,
  channelId: string,
  messageId: string,
  nextPinned: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId), {
      pinned: nextPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `servers/${serverId}/channels/${channelId}/messages/${messageId}`
    );
  }
}

export async function toggleReaction(
  serverId: string,
  channelId: string,
  messageId: string,
  key: ReactionKey,
  uid: string,
  currentlyReacted: boolean
): Promise<void> {
  try {
    await updateDoc(doc(db, 'servers', serverId, 'channels', channelId, 'messages', messageId), {
      [`reactions.${key}`]: currentlyReacted ? arrayRemove(uid) : arrayUnion(uid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `servers/${serverId}/channels/${channelId}/messages/${messageId}`
    );
  }
}

export async function updateMemberRole(
  serverId: string,
  targetUid: string,
  nextRole: 'admin' | 'member'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'servers', serverId, 'members', targetUid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `servers/${serverId}/members/${targetUid}`);
  }
}

export async function kickMember(serverId: string, targetUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'members', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `servers/${serverId}/members/${targetUid}`);
  }
}

export async function joinVoiceChannel(
  profile: UserPublicProfile,
  serverId: string,
  channelId: string,
  muted: boolean,
  deafened: boolean
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'servers', serverId, 'channels', channelId, 'voiceParticipants', profile.uid),
      {
        uid: profile.uid,
        displayName: profile.displayName,
        photoURL: profile.photoURL,
        muted,
        deafened,
        speaking: false,
        screenSharing: false,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `servers/${serverId}/channels/${channelId}/voiceParticipants/${profile.uid}`
    );
  }
}

export async function updateVoiceState(
  uid: string,
  serverId: string,
  channelId: string,
  state: { muted: boolean; deafened: boolean; speaking: boolean; screenSharing?: boolean }
): Promise<void> {
  const payload: {
    muted: boolean;
    deafened: boolean;
    speaking: boolean;
    screenSharing?: boolean;
    updatedAt: ReturnType<typeof serverTimestamp>;
  } = {
    muted: state.muted,
    deafened: state.deafened,
    speaking: state.speaking,
    updatedAt: serverTimestamp(),
  };
  if (typeof state.screenSharing === 'boolean') {
    payload.screenSharing = state.screenSharing;
  }
  try {
    await updateDoc(
      doc(db, 'servers', serverId, 'channels', channelId, 'voiceParticipants', uid),
      payload
    );
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'not-found') return;
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `servers/${serverId}/channels/${channelId}/voiceParticipants/${uid}`
    );
  }
}

export async function heartbeatVoiceChannel(
  uid: string,
  serverId: string,
  channelId: string
): Promise<'ok' | 'missing' | 'error'> {
  try {
    await updateDoc(
      doc(db, 'servers', serverId, 'channels', channelId, 'voiceParticipants', uid),
      { updatedAt: serverTimestamp() }
    );
    return 'ok';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'not-found') return 'missing';
    return 'error';
  }
}

export async function sendVoiceSignal(
  serverId: string,
  channelId: string,
  signal: {
    fromUid: string;
    toUid: string;
    streamSessionId: string;
    type: VoiceSignalType;
    payload: string;
  }
): Promise<void> {
  const signalId = makeSafeId('sig');
  try {
    await setDoc(
      doc(db, 'servers', serverId, 'channels', channelId, 'voiceSignals', signalId),
      {
        id: signalId,
        fromUid: signal.fromUid,
        toUid: signal.toUid,
        streamSessionId: signal.streamSessionId,
        type: signal.type,
        payload: signal.payload.slice(0, 20000),
        createdAt: serverTimestamp(),
      }
    );
  } catch (error) {
    console.warn('Voice signal send skipped:', error);
  }
}

export async function deleteVoiceSignal(
  serverId: string,
  channelId: string,
  signalId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'channels', channelId, 'voiceSignals', signalId));
  } catch {
    // Best-effort cleanup of ephemeral signaling documents
  }
}

export async function leaveVoiceChannel(
  uid: string,
  serverId: string,
  channelId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'servers', serverId, 'channels', channelId, 'voiceParticipants', uid));
  } catch (error) {
    // Best-effort cleanup if user already disconnected or left server
    console.warn('Voice leave skipped:', error);
  }
}

export async function openOrCreateDmThread(
  me: UserPublicProfile,
  other: { uid: string; displayName: string; photoURL: string },
  existingThreads: DmThreadDoc[]
): Promise<string> {
  const threadId = getDmThreadId(me.uid, other.uid);
  const found = existingThreads.find((t) => t.id === threadId);
  if (found) return found.id;

  const isMeFirst = me.uid < other.uid;
  const userA = isMeFirst
    ? { id: me.uid, name: me.displayName, avatar: me.photoURL }
    : { id: other.uid, name: other.displayName, avatar: other.photoURL };
  const userB = isMeFirst
    ? { id: other.uid, name: other.displayName, avatar: other.photoURL }
    : { id: me.uid, name: me.displayName, avatar: me.photoURL };

  try {
    await setDoc(doc(db, 'dmThreads', threadId), {
      id: threadId,
      participantIds: [userA.id, userB.id],
      userAId: userA.id,
      userAName: trimTo(userA.name, LIMITS.displayNameMax),
      userAAvatar: trimTo(userA.avatar, LIMITS.photoURLMax),
      userBId: userB.id,
      userBName: trimTo(userB.name, LIMITS.displayNameMax),
      userBAvatar: trimTo(userB.avatar, LIMITS.photoURLMax),
      lastMessageText: '',
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return threadId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dmThreads/${threadId}`);
  }
}

export async function sendDmMessage(
  profile: UserPublicProfile,
  threadId: string,
  content: string
): Promise<void> {
  const clean = trimTo(content, LIMITS.messageContentMax);
  if (!clean) return;
  const messageId = makeSafeId('dm');
  const preview = trimTo(clean, 120);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'dmThreads', threadId, 'messages', messageId), {
      id: messageId,
      threadId,
      authorId: profile.uid,
      authorName: profile.displayName,
      authorAvatar: profile.photoURL,
      content: clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'dmThreads', threadId), {
      lastMessageText: preview,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dmThreads/${threadId}/messages/${messageId}`);
  }
}

const attachmentUrlCache = new Map<string, string>();

export function cacheAttachmentDataUrl(attachmentId: string, dataUrl: string): void {
  attachmentUrlCache.set(attachmentId, dataUrl);
}

export async function sendDmMessageWithAttachment(
  profile: UserPublicProfile,
  threadId: string,
  content: string,
  attachment: PreparedAttachment
): Promise<string> {
  const clean = trimTo(content, LIMITS.messageContentMax);
  const attachmentId = makeSafeId('att');
  const messageId = makeSafeId('dm');
  const chunks = splitBase64IntoChunks(attachment.base64);

  if (chunks.length === 0 || chunks.length > LIMITS.attachmentMaxChunks) {
    throw new Error('حجم الملف يتجاوز الحد المسموح به.');
  }

  try {
    await Promise.all(
      chunks.map((chunkData, index) => {
        const chunkId = `chunk_${index}`;
        return setDoc(
          doc(db, 'dmThreads', threadId, 'attachments', attachmentId, 'chunks', chunkId),
          {
            id: chunkId,
            attachmentId,
            threadId,
            index,
            data: chunkData,
            createdBy: profile.uid,
            createdAt: serverTimestamp(),
          }
        );
      })
    );

    const previewLabel = attachment.kind === 'image' ? '📷 صورة' : `📎 ${attachment.name}`;
    const preview = trimTo(clean || previewLabel, 120);

    const batch = writeBatch(db);
    batch.set(doc(db, 'dmThreads', threadId, 'messages', messageId), {
      id: messageId,
      threadId,
      authorId: profile.uid,
      authorName: profile.displayName,
      authorAvatar: profile.photoURL,
      content: clean,
      attachmentId,
      attachmentName: trimTo(attachment.name, LIMITS.attachmentNameMax),
      attachmentType: trimTo(attachment.type, LIMITS.attachmentTypeMax),
      attachmentSize: attachment.size,
      attachmentKind: attachment.kind,
      attachmentChunkCount: chunks.length,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'dmThreads', threadId), {
      lastMessageText: preview,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    attachmentUrlCache.set(attachmentId, attachment.dataUrl);
    return attachmentId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `dmThreads/${threadId}/attachments/${attachmentId}`
    );
  }
}

export async function loadDmAttachmentDataUrl(
  threadId: string,
  attachmentId: string,
  mimeType: string
): Promise<string> {
  const cached = attachmentUrlCache.get(attachmentId);
  if (cached) return cached;

  try {
    const q = query(
      collection(db, 'dmThreads', threadId, 'attachments', attachmentId, 'chunks'),
      orderBy('index', 'asc'),
      limit(LIMITS.attachmentMaxChunks)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      throw new Error('لم يتم العثور على بيانات المرفق.');
    }
    const base64 = snap.docs
      .map((d) => String(d.data().data || ''))
      .join('');
    const safeMime = mimeType || 'application/octet-stream';
    const dataUrl = `data:${safeMime};base64,${base64}`;
    attachmentUrlCache.set(attachmentId, dataUrl);
    return dataUrl;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `dmThreads/${threadId}/attachments/${attachmentId}/chunks`
    );
  }
}

export async function sendDmCallInviteMessage(
  profile: UserPublicProfile,
  threadId: string,
  invite: {
    serverId: string;
    serverName: string;
    channelId: string;
    channelName: string;
    inviteCode?: string;
  }
): Promise<void> {
  const messageId = makeSafeId('dm');
  const content = `دعوة للانضمام إلى المكالمة الصوتية «${invite.channelName}»`;
  const payload: Record<string, unknown> = {
    id: messageId,
    threadId,
    authorId: profile.uid,
    authorName: profile.displayName,
    authorAvatar: profile.photoURL,
    content: trimTo(content, LIMITS.messageContentMax),
    callInviteServerId: trimTo(invite.serverId, 128),
    callInviteServerName: trimTo(invite.serverName, 60),
    callInviteChannelId: trimTo(invite.channelId, 128),
    callInviteChannelName: trimTo(invite.channelName, 48),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (invite.inviteCode) {
    payload.callInviteCode = trimTo(invite.inviteCode, 16);
  }

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'dmThreads', threadId, 'messages', messageId), payload);
    batch.update(doc(db, 'dmThreads', threadId), {
      lastMessageText: trimTo(`📞 ${content}`, 120),
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `dmThreads/${threadId}/messages/${messageId}`);
  }
}

export async function createCallSession(params: {
  type: CallType;
  caller: UserPublicProfile;
  callee: { uid: string; displayName: string; photoURL: string };
  threadId?: string;
  serverId?: string;
  serverName?: string;
  channelId?: string;
  channelName?: string;
  inviteCode?: string;
}): Promise<string> {
  const callId = makeSafeId('call');
  const payload: Record<string, unknown> = {
    id: callId,
    type: params.type,
    status: 'ringing',
    callerId: params.caller.uid,
    callerName: trimTo(params.caller.displayName, LIMITS.displayNameMax),
    callerAvatar: trimTo(params.caller.photoURL, LIMITS.photoURLMax),
    calleeId: params.callee.uid,
    calleeName: trimTo(params.callee.displayName, LIMITS.displayNameMax),
    calleeAvatar: trimTo(params.callee.photoURL, LIMITS.photoURLMax),
    participantIds: [params.caller.uid, params.callee.uid],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (params.threadId) payload.threadId = trimTo(params.threadId, 260);
  if (params.serverId) payload.serverId = trimTo(params.serverId, 128);
  if (params.serverName) payload.serverName = trimTo(params.serverName, 60);
  if (params.channelId) payload.channelId = trimTo(params.channelId, 128);
  if (params.channelName) payload.channelName = trimTo(params.channelName, 48);
  if (params.inviteCode) payload.inviteCode = trimTo(params.inviteCode, 16);

  try {
    await setDoc(doc(db, 'calls', callId), payload);
    return callId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `calls/${callId}`);
  }
}

export async function updateCallStatus(callId: string, status: CallStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'calls', callId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Call status update skipped:', error);
  }
}

export async function sendDmCallSignal(
  threadId: string,
  signal: {
    fromUid: string;
    toUid: string;
    streamSessionId: string;
    type: VoiceSignalType;
    payload: string;
  }
): Promise<void> {
  const signalId = makeSafeId('dmsig');
  try {
    await setDoc(doc(db, 'dmThreads', threadId, 'callSignals', signalId), {
      id: signalId,
      fromUid: signal.fromUid,
      toUid: signal.toUid,
      streamSessionId: signal.streamSessionId,
      type: signal.type,
      payload: signal.payload.slice(0, 20000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('DM call signal send skipped:', error);
  }
}

export async function deleteDmCallSignal(threadId: string, signalId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'dmThreads', threadId, 'callSignals', signalId));
  } catch {
    // Best-effort cleanup of ephemeral signaling documents
  }
}

export async function saveUserRewards(rewards: UserRewardsDoc): Promise<void> {
  const ref = doc(db, 'users', rewards.uid, 'rewards', 'state');
  try {
    await setDoc(ref, {
      uid: rewards.uid,
      coins: Math.max(0, Math.min(100000, Math.round(rewards.coins))),
      callSeconds: Math.max(0, Math.min(10000000, Math.round(rewards.callSeconds))),
      messagesSent: Math.max(0, Math.min(10000000, Math.round(rewards.messagesSent))),
      invitesSent: Math.max(0, Math.min(1000000, Math.round(rewards.invitesSent))),
      claimedQuests: rewards.claimedQuests.slice(0, 20),
      ownedItems: rewards.ownedItems.slice(0, 60),
      equippedTheme: (rewards.equippedTheme || 'theme_default').slice(0, 64),
      equippedBadge: (rewards.equippedBadge || '').slice(0, 64),
      tempNitroUntilMs: Math.max(0, Math.round(rewards.tempNitroUntilMs || 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${rewards.uid}/rewards/state`);
  }
}

export async function grantUserNitro(params: {
  targetUid: string;
  active: boolean;
  expiresAtMs: number;
  grantedBy: string;
}): Promise<void> {
  try {
    await setDoc(doc(db, 'nitroGrants', params.targetUid), {
      uid: params.targetUid,
      active: params.active,
      expiresAtMs: Math.max(0, Math.round(params.expiresAtMs)),
      grantedBy: trimTo(params.grantedBy, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `nitroGrants/${params.targetUid}`);
  }
}

export async function getUserRewardsBalance(targetUid: string): Promise<number> {
  const ref = doc(db, 'users', targetUid, 'rewards', 'state');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return 0;
    const data = snap.data() as Partial<UserRewardsDoc>;
    return typeof data.coins === 'number' && Number.isFinite(data.coins)
      ? Math.max(0, Math.min(100000, Math.round(data.coins)))
      : 0;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${targetUid}/rewards/state`);
  }
}

export async function getUserRewardsAndNitro(targetUid: string): Promise<{
  coins: number;
  tempNitroUntilMs: number;
  grantActive: boolean;
  grantExpiresAtMs: number;
}> {
  try {
    const [rewardsSnap, grantSnap] = await Promise.all([
      getDoc(doc(db, 'users', targetUid, 'rewards', 'state')),
      getDoc(doc(db, 'nitroGrants', targetUid)),
    ]);
    const rData = rewardsSnap.exists() ? (rewardsSnap.data() as Partial<UserRewardsDoc>) : null;
    const gData = grantSnap.exists()
      ? (grantSnap.data() as { active?: boolean; expiresAtMs?: number })
      : null;
    const coins =
      rData && typeof rData.coins === 'number' && Number.isFinite(rData.coins)
        ? Math.max(0, Math.min(100000, Math.round(rData.coins)))
        : 0;
    const tempNitroUntilMs =
      rData && typeof rData.tempNitroUntilMs === 'number' && Number.isFinite(rData.tempNitroUntilMs)
        ? Math.max(0, Math.round(rData.tempNitroUntilMs))
        : 0;
    return {
      coins,
      tempNitroUntilMs,
      grantActive: Boolean(gData?.active),
      grantExpiresAtMs:
        gData && typeof gData.expiresAtMs === 'number' && Number.isFinite(gData.expiresAtMs)
          ? Math.max(0, Math.round(gData.expiresAtMs))
          : 0,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${targetUid}/rewards/state`);
  }
}

export async function revokeAllUserNitro(params: {
  targetUid: string;
  grantedBy: string;
}): Promise<void> {
  const grantRef = doc(db, 'nitroGrants', params.targetUid);
  const rewardsRef = doc(db, 'users', params.targetUid, 'rewards', 'state');
  try {
    await setDoc(grantRef, {
      uid: params.targetUid,
      active: false,
      expiresAtMs: 0,
      grantedBy: trimTo(params.grantedBy, 120),
      updatedAt: serverTimestamp(),
    });
    const rewardsSnap = await getDoc(rewardsRef);
    if (rewardsSnap.exists()) {
      const data = rewardsSnap.data() as Partial<UserRewardsDoc>;
      if ((data.tempNitroUntilMs || 0) > 0) {
        await updateDoc(rewardsRef, {
          tempNitroUntilMs: 0,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `nitroGrants/${params.targetUid}`);
  }
}

export async function deleteNitroGrant(targetUid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'nitroGrants', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `nitroGrants/${targetUid}`);
  }
}

export async function publishSiteAdminMarker(uid: string, label = 'أدمن'): Promise<void> {
  try {
    await setDoc(doc(db, 'appConfig', 'admin'), {
      uid,
      label: trimTo(label, 24) || 'أدمن',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not publish admin marker:', error);
  }
}

export async function grantUserCoins(params: {
  targetUid: string;
  amount: number;
  mode: 'add' | 'subtract' | 'set';
}): Promise<number> {
  const ref = doc(db, 'users', params.targetUid, 'rewards', 'state');
  const safeAmount = Math.max(0, Math.min(100000, Math.round(params.amount)));
  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const currentCoins = snap.exists()
        ? Math.max(0, Math.round(Number((snap.data() as Partial<UserRewardsDoc>).coins || 0)))
        : 0;
      const computed =
        params.mode === 'set'
          ? safeAmount
          : params.mode === 'subtract'
            ? currentCoins - safeAmount
            : currentCoins + safeAmount;
      const nextCoins = Math.max(0, Math.min(100000, Math.round(computed)));

      if (!snap.exists()) {
        const base = defaultUserRewards(params.targetUid);
        tx.set(ref, {
          ...base,
          coins: nextCoins,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.update(ref, {
          coins: nextCoins,
          updatedAt: serverTimestamp(),
        });
      }
      return nextCoins;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.targetUid}/rewards/state`);
  }
}

export type CouponGiftKind = 'none' | 'nitro5' | 'nitro10' | 'coins50';

export interface CouponDoc {
  code: string;
  title: string;
  coins: number;
  nitroMinutes: number;
  itemId: string;
  giftKind: CouponGiftKind;
  maxUses: number;
  usedCount: number;
  expiresAtMs: number;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CouponRedemptionDoc {
  uid: string;
  code: string;
  displayName: string;
  redeemedAt?: Timestamp | null;
}

export interface RedeemCouponResult {
  ok: boolean;
  error?: string;
  coupon?: CouponDoc;
  addedCoins?: number;
  addedNitroMinutes?: number;
  unlockedItemId?: string;
  addedGiftKind?: CouponGiftKind;
  nextRewards?: UserRewardsDoc;
}

export function normalizeCouponCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export async function listCoupons(): Promise<CouponDoc[]> {
  try {
    const q = query(collection(db, 'coupons'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CouponDoc)
      .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  } catch (error) {
    console.warn('Could not list coupons:', error);
    return [];
  }
}

export async function createCoupon(params: {
  code: string;
  title: string;
  coins: number;
  nitroMinutes: number;
  itemId: string;
  giftKind: CouponGiftKind;
  maxUses: number;
  expiresAtMs: number;
  createdBy: string;
}): Promise<CouponDoc> {
  const code = normalizeCouponCode(params.code);
  if (code.length < 4 || code.length > 24) {
    throw new Error('رمز الكوبون يجب أن يكون بين 4 و 24 حرفاً إنجليزياً أو رقماً.');
  }
  const ref = doc(db, 'coupons', code);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    throw new Error('هذا الكوبون موجود بالفعل. اختر رمزاً آخر.');
  }
  const docData: CouponDoc = {
    code,
    title: trimTo(params.title || 'هدية مجلس', 60) || 'هدية مجلس',
    coins: Math.max(0, Math.min(50000, Math.round(params.coins || 0))),
    nitroMinutes: Math.max(0, Math.min(10, Math.round(params.nitroMinutes || 0))),
    itemId: trimTo(params.itemId || '', 64),
    giftKind: params.giftKind || 'none',
    maxUses: Math.max(1, Math.min(10000, Math.round(params.maxUses || 1))),
    usedCount: 0,
    expiresAtMs: Math.max(0, Math.round(params.expiresAtMs || 0)),
    active: true,
    createdBy: params.createdBy,
  };
  try {
    await setDoc(ref, {
      ...docData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docData;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `coupons/${code}`);
  }
}

export async function toggleCouponActive(code: string, active: boolean): Promise<void> {
  const clean = normalizeCouponCode(code);
  try {
    await updateDoc(doc(db, 'coupons', clean), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `coupons/${clean}`);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  const clean = normalizeCouponCode(code);
  try {
    await deleteDoc(doc(db, 'coupons', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `coupons/${clean}`);
  }
}

export async function listCouponRedemptions(code: string): Promise<CouponRedemptionDoc[]> {
  const clean = normalizeCouponCode(code);
  try {
    const q = query(collection(db, 'coupons', clean, 'redemptions'), limit(100));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as CouponRedemptionDoc)
      .sort((a, b) => (b.redeemedAt?.toMillis?.() || 0) - (a.redeemedAt?.toMillis?.() || 0));
  } catch (error) {
    console.warn('Could not list coupon redemptions:', error);
    return [];
  }
}

export async function redeemCouponCode(params: {
  code: string;
  uid: string;
  displayName: string;
}): Promise<RedeemCouponResult> {
  const code = normalizeCouponCode(params.code);
  if (code.length < 4) {
    return { ok: false, error: 'يرجى إدخال رمز كوبون صحيح (4 أحرف على الأقل).' };
  }

  const couponRef = doc(db, 'coupons', code);
  const redemptionRef = doc(db, 'coupons', code, 'redemptions', params.uid);
  const rewardsRef = doc(db, 'users', params.uid, 'rewards', 'state');

  let pendingNitroFollowUp: number | null = null;
  try {
    const result = await runTransaction(db, async (tx) => {
      pendingNitroFollowUp = null;
      const [couponSnap, redemptionSnap, rewardsSnap] = await Promise.all([
        tx.get(couponRef),
        tx.get(redemptionRef),
        tx.get(rewardsRef),
      ]);

      if (!couponSnap.exists()) {
        return { ok: false, error: 'رمز الكوبون غير موجود أو غير صحيح.' };
      }

      const coupon = couponSnap.data() as CouponDoc;
      if (!coupon.active) {
        return { ok: false, error: 'هذا الكوبون موقوف حالياً من صاحب الموقع.' };
      }

      const now = Date.now();
      if (coupon.expiresAtMs > 0 && now > coupon.expiresAtMs) {
        return { ok: false, error: 'انتهت صلاحية هذا الكوبون.' };
      }

      if (redemptionSnap.exists()) {
        return { ok: false, error: 'لقد قمت بتفعيل هذا الكوبون من قبل.' };
      }

      if (coupon.usedCount >= coupon.maxUses) {
        return { ok: false, error: 'تم استنفاد العدد الأقصى لاستخدامات هذا الكوبون.' };
      }

      const base = rewardsSnap.exists()
        ? { ...defaultUserRewards(params.uid), ...(rewardsSnap.data() as Partial<UserRewardsDoc>) }
        : defaultUserRewards(params.uid);

      const addedCoins = Math.max(0, Math.round(coupon.coins || 0));
      const nextCoins = Math.min(100000, Math.max(0, Math.round(base.coins || 0)) + addedCoins);

      const addedNitroMinutes = Math.max(0, Math.min(10, Math.round(coupon.nitroMinutes || 0)));
      const targetNitroUntil =
        addedNitroMinutes > 0 ? now + addedNitroMinutes * 60 * 1000 : base.tempNitroUntilMs || 0;
      const nextTempNitroUntilMs =
        addedNitroMinutes > 0
          ? Math.min(now + 10 * 60 * 1000, Math.max(base.tempNitroUntilMs || 0, targetNitroUntil))
          : base.tempNitroUntilMs || 0;

      const currentOwned = Array.isArray(base.ownedItems) ? base.ownedItems : [];
      const unlockedItemId =
        coupon.itemId && !currentOwned.includes(coupon.itemId) && currentOwned.length < 60
          ? coupon.itemId
          : '';
      const nextOwnedItems = unlockedItemId ? [...currentOwned, unlockedItemId] : currentOwned;

      const nextRewards: UserRewardsDoc = {
        uid: params.uid,
        coins: nextCoins,
        callSeconds: Math.max(0, Math.round(base.callSeconds || 0)),
        messagesSent: Math.max(0, Math.round(base.messagesSent || 0)),
        invitesSent: Math.max(0, Math.round(base.invitesSent || 0)),
        claimedQuests: Array.isArray(base.claimedQuests) ? base.claimedQuests.slice(0, 20) : [],
        ownedItems: nextOwnedItems.slice(0, 60),
        equippedTheme: trimTo(base.equippedTheme || '', 64),
        equippedBadge: trimTo(base.equippedBadge || '', 64),
        tempNitroUntilMs: nextTempNitroUntilMs,
      };

      // All writes after reads
      tx.set(redemptionRef, {
        uid: params.uid,
        code,
        displayName: trimTo(params.displayName || 'عضو', 50) || 'عضو',
        redeemedAt: serverTimestamp(),
      });

      tx.update(couponRef, {
        usedCount: coupon.usedCount + 1,
        updatedAt: serverTimestamp(),
      });

      if (!rewardsSnap.exists()) {
        tx.set(rewardsRef, {
          ...nextRewards,
          tempNitroUntilMs: 0,
          updatedAt: serverTimestamp(),
        });
        if (addedNitroMinutes > 0) {
          pendingNitroFollowUp = nextTempNitroUntilMs;
        }
      } else {
        tx.update(rewardsRef, {
          coins: nextRewards.coins,
          ownedItems: nextRewards.ownedItems,
          tempNitroUntilMs: nextRewards.tempNitroUntilMs,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        ok: true,
        coupon,
        addedCoins,
        addedNitroMinutes,
        unlockedItemId,
        addedGiftKind: coupon.giftKind || 'none',
        nextRewards,
      };
    });

    if (result.ok && pendingNitroFollowUp) {
      await updateDoc(rewardsRef, {
        tempNitroUntilMs: pendingNitroFollowUp,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    return result;
  } catch (error) {
    console.warn('Coupon redemption error:', error);
    return { ok: false, error: 'تعذّر تفعيل الكوبون حالياً. حاول مرة أخرى.' };
  }
}


