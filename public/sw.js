/* New Sports — service worker: push + app shell (nunca cacheia /api) */
/* v4: bump de cache para forçar a atualização em visitantes recorrentes.
   A v3 entrava com os ícones PWA 192/512 (any + maskable) no app shell;
   a v4 entra com o index.html novo (script anti-flash de tema, §9.4) e
   o logo navy do tema claro no shell. Mudar CACHE_NAME muda os bytes
   deste arquivo, o que faz o navegador instalar o SW novo na próxima
   visita. */

const CACHE_NAME = 'new-sports-v4';
const APP_SHELL = ['/', '/index.html', '/logo-ns-white.png', '/logo-ns-navy.svg', '/logo.png', '/logo-badge.png', '/icon-192.png', '/icon-512.png', '/icon-maskable-192.png', '/icon-maskable-512.png', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // 'reload' ignora o cache HTTP: o shell v4 guarda o index.html novo,
      // nunca uma cópia velha que o navegador tenha guardada.
      .then((cache) => cache.addAll(APP_SHELL.map((url) => new Request(url, { cache: 'reload' }))))
      .catch(() => undefined)
      // Só assume o controle depois de tentar guardar o shell novo.
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      // Só toma as abas abertas depois de apagar os caches velhos (v1/v2).
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Nunca cachear a API: placares e notícias precisam ser sempre atuais.
  if (url.pathname.startsWith('/api/')) return;
  if (event.request.method !== 'GET') return;

  // Navegação (HTML): rede primeiro, ignorando o cache HTTP do index.html.
  // É o index.html novo que aponta para o bundle novo (nome com hash), então
  // é ele que precisa ser fresco já na próxima visita. Offline, cai para o
  // app shell cacheado.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(event.request, { cache: 'reload' }))
        .then((response) => {
          if (response && response.ok && url.origin === self.location.origin) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() =>
          caches.match(event.request).then((cached) => cached || caches.match('/index.html')),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const sameOrigin = url.origin === self.location.origin;
      const hashedAsset = sameOrigin && url.pathname.startsWith('/assets/');

      // Assets com hash de conteúdo (/assets/*) são imutáveis: servir do cache
      // é seguro, porque o index.html novo nunca pede o bundle velho.
      if (hashedAsset && cached) return cached;

      // Demais arquivos (logos, manifest, cross-origin): rede primeiro, para
      // que uma troca de arquivo sem hash apareça já na próxima visita. O
      // 'reload' ignora o cache HTTP no caso dos arquivos do próprio site;
      // offline (ou com erro), cai para o cache.
      const request = sameOrigin ? new Request(event.request, { cache: 'reload' }) : event.request;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && sameOrigin) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response && response.ok ? response : cached || response;
        })
        .catch(() => cached);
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
