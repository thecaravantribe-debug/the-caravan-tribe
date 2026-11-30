// Offline shell for the installed app. Pages and data always try the network first;
// the cached shell is used only when offline. Bump VERSION on each release.
const VERSION = 'tct-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './img/icon.svg'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;              // Supabase, Unsplash: straight to network
  if (url.pathname.includes('/video/')) return;            // large and range-requested
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && (url.pathname.includes('/assets/') || req.mode === 'navigate')) {
        const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
  );
});
