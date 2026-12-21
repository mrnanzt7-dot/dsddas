import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
  MessagePayload,
  Messaging,
  onMessage,
} from 'firebase/messaging';
import { app, db } from './firebase';

const SW_PATH = '/firebase-messaging-sw.js';
const SW_SCOPE = '/firebase-cloud-messaging-push-scope';
const STORAGE_TOKEN_KEY = 'majlis_fcm_token_v1';

let messagingPromise: Promise<Messaging | null> | null = null;

function getVapidKey(): string {
  const raw = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function hasVapidKey(): boolean {
  return getVapidKey().length > 10;
}

export async function isFcmSupported(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !('PushManager' in window)) {
    return false;
  }
  try {
    return await isSupported();
  } catch {
    return false;
  }
}

async function getMessagingInstance(): Promise<Messaging | null> {
  if (!messagingPromise) {
    messagingPromise = (async () => {
      const ok = await isFcmSupported();
      if (!ok) return null;
      try {
        return getMessaging(app);
      } catch {
        return null;
      }
    })();
  }
  return messagingPromise;
}

function detectPlatform(): 'android' | 'ios' | 'desktop' | 'web' {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent.toLowerCase();
  if (/android/.test(ua)) return 'android';
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/windows|macintosh|linux/.test(ua)) return 'desktop';
  return 'web';
}

async function tokenToDocId(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`majlis-push-v1:${token}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashHex = Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
  return `tok_${hashHex}`;
}

export function getSavedPushToken(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(STORAGE_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setSavedPushToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(STORAGE_TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(STORAGE_TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export type EnablePushResult =
  | { ok: true; token: string }
  | {
      ok: false;
      reason: 'unsupported' | 'missing_vapid_key' | 'permission_denied' | 'failed';
      message: string;
    };

async function registerFcmServiceWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(SW_PATH, { scope: SW_SCOPE });
}

export async function enableBackgroundPush(uid: string): Promise<EnablePushResult> {
  const supported = await isFcmSupported();
  if (!supported) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'متصفحك لا يدعم إشعارات الخلفية (Web Push). استخدم Chrome على الأندرويد أو ثبّت التطبيق.',
    };
  }

  const vapidKey = getVapidKey();
  if (!vapidKey) {
    return {
      ok: false,
      reason: 'missing_vapid_key',
      message:
        'مفتاح إشعارات الويب (VITE_FIREBASE_VAPID_KEY) غير مضاف بعد. أضفه من إعدادات Firebase ثم أعد التشغيل.',
    };
  }

  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    return {
      ok: false,
      reason: 'permission_denied',
      message: 'تم رفض إذن الإشعارات من الهاتف أو المتصفح. اسمح به من إعدادات الموقع ثم حاول مجدداً.',
    };
  }

  try {
    const messaging = await getMessagingInstance();
    if (!messaging) {
      return {
        ok: false,
        reason: 'unsupported',
        message: 'تعذّر تهيئة خدمة إشعارات الخلفية على هذا الجهاز.',
      };
    }

    const swReg = await registerFcmServiceWorker();
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg,
    });

    if (!token) {
      return {
        ok: false,
        reason: 'failed',
        message: 'لم يتم إصدار رمز إشعارات للجهاز. تأكد من الاتصال بالإنترنت وحاول مرة أخرى.',
      };
    }

    const docId = await tokenToDocId(token);
    await setDoc(doc(db, 'users', uid, 'pushTokens', docId), {
      token: token.slice(0, 500),
      platform: detectPlatform(),
      userAgent: (navigator.userAgent || '').slice(0, 240),
      updatedAt: serverTimestamp(),
    });

    setSavedPushToken(token);
    return { ok: true, token };
  } catch (err) {
    console.warn('FCM enable failed:', err);
    return {
      ok: false,
      reason: 'failed',
      message: 'تعذّر تفعيل إشعارات الخلفية حالياً. تحقق من مفتاح VAPID وإعدادات Firebase Cloud Messaging.',
    };
  }
}

export async function disableBackgroundPush(uid: string): Promise<void> {
  const token = getSavedPushToken();
  if (token) {
    try {
      const docId = await tokenToDocId(token);
      await deleteDoc(doc(db, 'users', uid, 'pushTokens', docId));
    } catch {
      // Best effort delete
    }
  }
  try {
    const messaging = await getMessagingInstance();
    if (messaging) {
      await deleteToken(messaging);
    }
  } catch {
    // Ignore revoke error
  }
  setSavedPushToken('');
}

export async function refreshPushTokenIfEnabled(uid: string): Promise<void> {
  if (!uid || !hasVapidKey()) return;
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  if (!getSavedPushToken()) return;

  try {
    const messaging = await getMessagingInstance();
    if (!messaging) return;
    const swReg = await registerFcmServiceWorker();
    const token = await getToken(messaging, {
      vapidKey: getVapidKey(),
      serviceWorkerRegistration: swReg,
    });
    if (!token) return;
    const docId = await tokenToDocId(token);
    await setDoc(doc(db, 'users', uid, 'pushTokens', docId), {
      token: token.slice(0, 500),
      platform: detectPlatform(),
      userAgent: (navigator.userAgent || '').slice(0, 240),
      updatedAt: serverTimestamp(),
    });
    setSavedPushToken(token);
  } catch {
    // Silent best-effort token refresh
  }
}

export async function listenForegroundPush(
  handler: (payload: MessagePayload) => void
): Promise<() => void> {
  const messaging = await getMessagingInstance();
  if (!messaging) return () => {};
  try {
    return onMessage(messaging, handler);
  } catch {
    return () => {};
  }
}
