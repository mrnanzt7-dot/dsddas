/**
 * Ready-to-deploy Firebase Cloud Functions (Gen 2) for sending real background
 * FCM push notifications on Android / Web even when the app is completely closed.
 *
 * NOTE: This file is intentionally stored outside src/ and NOT imported by the
 * frontend bundle because firebase-admin requires IAM permissions in your own
 * Firebase project (Cloud Functions for Firebase, Blaze plan).
 *
 * Deployment steps:
 *   1. In Firebase Console -> Project Settings -> Cloud Messaging:
 *      Generate a Web Push certificate key pair and set it as VITE_FIREBASE_VAPID_KEY.
 *   2. Initialize Firebase Functions in a separate folder (`firebase init functions`),
 *      install `firebase-admin` and `firebase-functions`, copy these triggers into
 *      `functions/index.js`, and run:
 *        firebase deploy --only functions
 */

const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');

initializeApp();

const DATABASE_ID = 'ai-studio-e94c6778-ccb2-4d89-8e3f-1343476abd93';

async function sendToUserTokens(targetUid, dataPayload) {
  const db = getFirestore(DATABASE_ID);
  const tokensRef = db.collection('users').doc(targetUid).collection('pushTokens');
  const snap = await tokensRef.get();
  if (snap.empty) return;

  const docs = snap.docs;
  const tokens = docs.map((d) => d.data().token).filter(Boolean);
  if (tokens.length === 0) return;

  const res = await getMessaging().sendEachForMulticast({
    tokens,
    data: dataPayload,
    android: {
      priority: 'high',
      ttl: dataPayload.kind === 'call' ? 45_000 : 86_400_000,
    },
    webpush: {
      headers: {
        Urgency: 'high',
        TTL: dataPayload.kind === 'call' ? '45' : '86400',
      },
    },
  });

  // Automatically remove invalid/expired device tokens
  const deletes = [];
  res.responses.forEach((r, idx) => {
    if (
      !r.success &&
      r.error &&
      (r.error.code === 'messaging/invalid-registration-token' ||
        r.error.code === 'messaging/registration-token-not-registered')
    ) {
      deletes.push(docs[idx].ref.delete().catch(() => {}));
    }
  });
  await Promise.all(deletes);
}

exports.notifyIncomingCall = onDocumentCreated(
  {
    document: 'calls/{callId}',
    database: DATABASE_ID,
  },
  async (event) => {
    const call = event.data?.data();
    if (!call || call.status !== 'ringing' || !call.calleeId) return;

    const isServerInvite = call.type === 'server_invite';
    await sendToUserTokens(call.calleeId, {
      kind: isServerInvite ? 'server_invite' : 'call',
      callId: String(call.id || event.params.callId),
      title: String(call.callerName || 'مكالمة واردة في مجلس'),
      body: isServerInvite
        ? `يدعوك للانضمام إلى ${call.channelName || 'غرفة صوتية'}`
        : 'يتصل بك الآن في مجلس — اضغط للرد.',
      url: `/?call=${encodeURIComponent(String(call.id || event.params.callId))}`,
    });
  }
);

exports.notifyDirectMessage = onDocumentCreated(
  {
    document: 'dmThreads/{threadId}/messages/{messageId}',
    database: DATABASE_ID,
  },
  async (event) => {
    const msg = event.data?.data();
    if (!msg || !msg.authorId) return;

    const db = getFirestore(DATABASE_ID);
    const threadSnap = await db.collection('dmThreads').doc(event.params.threadId).get();
    if (!threadSnap.exists) return;

    const participantIds = threadSnap.data()?.participantIds || [];
    const recipientIds = participantIds.filter((id) => id && id !== msg.authorId);

    const preview =
      msg.content ||
      (msg.attachmentKind === 'image' ? 'أرسل صورة' : msg.callInviteChannelId ? 'دعوة إلى مكالمة صوتية' : 'رسالة جديدة');

    await Promise.all(
      recipientIds.map((uid) =>
        sendToUserTokens(uid, {
          kind: 'message',
          threadId: String(event.params.threadId),
          title: String(msg.authorName || 'رسالة جديدة في مجلس'),
          body: String(preview).slice(0, 120),
          url: `/?dm=${encodeURIComponent(String(event.params.threadId))}`,
        })
      )
    );
  }
);
