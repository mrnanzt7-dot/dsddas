/*
 * Dedicated Firebase Cloud Messaging (FCM) background push Service Worker.
 * Registered under scope '/firebase-cloud-messaging-push-scope' so it never
 * conflicts with the main VitePWA service worker at '/'.
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { notification: { title: 'مجلس', body: event.data ? event.data.text() : '' } };
  }

  const notif = payload.notification || {};
  const data = payload.data || {};
  const isCall = data.kind === 'call' || data.kind === 'server_invite';

  const title = notif.title || data.title || (isCall ? 'مكالمة واردة في مجلس' : 'رسالة جديدة في مجلس');
  const body =
    notif.body ||
    data.body ||
    (isCall ? 'صديقك يتصل بك الآن — اضغط للرد.' : 'لديك رسالة جديدة.');

  const targetUrl =
    data.url ||
    (data.callId
      ? `/?call=${encodeURIComponent(data.callId)}`
      : data.threadId
        ? `/?dm=${encodeURIComponent(data.threadId)}`
        : '/');

  const options = {
    body,
    icon: notif.icon || '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: data.tag || (isCall ? `call-${data.callId || 'incoming'}` : `dm-${data.threadId || 'msg'}`),
    renotify: true,
    requireInteraction: isCall,
    vibrate: isCall ? [350, 150, 350, 150, 450] : [140],
    dir: 'rtl',
    lang: 'ar',
    data: {
      url: targetUrl,
      kind: data.kind || 'message',
      callId: data.callId || '',
      threadId: data.threadId || '',
    },
    actions: isCall
      ? [
          { action: 'open', title: 'رد / فتح' },
          { action: 'dismiss', title: 'تجاهل' },
        ]
      : [{ action: 'open', title: 'فتح المحادثة' }],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') {
    return;
  }

  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if (targetUrl !== '/' && 'navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
