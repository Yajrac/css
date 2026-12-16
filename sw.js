// Service worker: opens the game without internet.
// It is only registered after the player taps "Download for offline".
// Online: always use the network (latest version). Offline or very slow: use the saved copy.
// The saved copy itself is written by src/js/offline.js, never here.

const CACHE = 'cssQuiz.offline.v1'; // keep in sync with src/js/offline.js
const TIMEOUT_MS = 5000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function savedCopy(request) {
  const cache = await caches.open(CACHE);
  // Every page load (/, /index.html, ...) opens the same saved page
  const key = request.mode === 'navigate' ? self.registration.scope : request;
  return cache.match(key, { ignoreSearch: true, ignoreVary: true });
}

async function networkFirst(request) {
  const saved = await savedCopy(request);
  if (!saved) return fetch(request);

  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(saved), TIMEOUT_MS);
  });
  const network = fetch(request).then(
    (res) => (res.status >= 500 ? saved : res),
    () => saved
  );
  const response = await Promise.race([network, timeout]);
  clearTimeout(timer);
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  if (request.headers.has('x-offline-sync')) return; // downloads must come from the network
  event.respondWith(networkFirst(request));
});
