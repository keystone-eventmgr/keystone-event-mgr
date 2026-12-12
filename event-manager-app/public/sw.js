/* Keystone Service Worker: Web Push, Deep Linking & App Badge */
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let payload = {
    title: 'Keystone Reminder',
    body: 'You have an upcoming appointment.',
    url: '/calendar',
    bookingId: null,
    badgeCount: null,
    actions: [],
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text() || payload.body;
    }
  }

  const options = {
    body: payload.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: payload.tag || (payload.bookingId ? `keystone-${payload.bookingId}` : 'keystone-reminder'),
    renotify: true,
    data: {
      url: payload.url || '/calendar',
      bookingId: payload.bookingId,
    },
    actions: Array.isArray(payload.actions) ? payload.actions : [],
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(payload.title, options),
      typeof payload.badgeCount === 'number' && self.navigator && 'setAppBadge' in self.navigator
        ? self.navigator.setAppBadge(payload.badgeCount).catch(() => {})
        : Promise.resolve(),
    ])
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  let targetUrl = data.url || '/calendar';

  if (event.action === 'on_my_way' && data.bookingId) {
    targetUrl = `/calendar?bookingId=${encodeURIComponent(data.bookingId)}&action=on_my_way`;
  } else if (event.action === 'running_late' && data.bookingId) {
    targetUrl = `/calendar?bookingId=${encodeURIComponent(data.bookingId)}&action=running_late`;
  } else if (event.action === 'directions' && data.bookingId) {
    targetUrl = `/calendar?mode=map&bookingId=${encodeURIComponent(data.bookingId)}`;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
