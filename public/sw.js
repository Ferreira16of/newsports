/* New Sports — service worker: push + app shell (nunca cacheia /api) */

const CACHE_NAME = 'new-sports-v1';
const APP_SHELL = ['/', '/index.html', '/logo-ns-white.png', '/logo.png', '/logo-badge.png', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Nunca cachear a API: placares e notícias precisam ser sempre atuais.
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request)
        .then((response) => {
          if (response && response.ok && url.origin === self.location.origin) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      // Navegação: tenta rede, cai para o cache (app shell) se offline.
      if (event.request.mode === 'navigate') {
        return network.catch(() => cached || caches.match('/index.html'));
      }
      return cached || network;
    }),
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'New Sports';
  const url = data.url || (data.matchId ? `/jogo/${data.matchId}` : data.articleSlug ? `/noticias/${data.articleSlug}` : '/');
  const options = {
    body: data.body || data.message || '',
    icon: data.icon || '/logo-badge.png',
    badge: '/logo-badge.png',
    tag: data.tag || data.matchId || data.articleSlug || 'ns-notificacao',
    data: { url },
    vibrate: [100, 50, 100],
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  const target = new URL(url, self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === target && 'focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(target);
      return undefined;
    }),
  );
});
