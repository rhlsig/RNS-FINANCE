const RNS_CACHE_NAME = 'rns-finance-pwa-v1';
const STATIC_ASSETS = ['./', './index.html', './manifest.json', './logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(RNS_CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== RNS_CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = req.url || '';
  // Never cache live Supabase, Groq AI, or QR API traffic
  if (
    url.includes('supabase.co') ||
    url.includes('api.groq.com') ||
    url.includes('qrserver.com')
  ) {
    return;
  }

  // Network-First strategy: Always fetch latest index.html & updates from GitHub
  event.respondWith(
    fetch(req)
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200 && req.url.startsWith(self.location.origin)) {
          const clone = networkRes.clone();
          caches.open(RNS_CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return networkRes;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});
