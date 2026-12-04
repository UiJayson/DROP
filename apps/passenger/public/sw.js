/* Caches the app shell. Map tiles stay on the network. */
const CACHE = 'drop-shell-v4';
const SHELL = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './maplibre-gl.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) {
    return;
  }
  if (event.request.mode === 'navigate') {
    event.respondWith(networkFirst(event.request));
    return;
  }
  event.respondWith(cacheFirst(event.request));
});

/** Only the real app entry may replace the cached shell — never offline.html. */
function shouldCacheAsShell(request) {
  const url = new URL(request.url);
  if (url.pathname.includes('offline.html')) {
    return false;
  }
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const leaf = path.split('/').pop() || '';
  return leaf === '' || leaf === 'index.html' || leaf === 'DROP' || leaf === 'dist';
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request);
    if (fresh.ok && shouldCacheAsShell(request)) {
      await cache.put('./index.html', fresh.clone());
    }
    return fresh;
  } catch {
    return (await cache.match('./index.html')) || (await cache.match('./offline.html'));
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) {
    return cached;
  }
  try {
    const fresh = await fetch(request);
    if (fresh.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(request, fresh.clone());
    }
    return fresh;
  } catch {
    return caches.match('./offline.html');
  }
}
