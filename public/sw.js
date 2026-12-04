/*
 * Service worker for the docs site: keeps the docs working offline once visited.
 * Registered only in production builds (see the inline script in index.html), never in `npm run dev`.
 *
 * - Pages (index.html, preview.html for the demo iframes): network first, the cached copy when offline.
 * - Built files in assets/ have a content hash in their name, so they never change: cache first.
 * - Anything else from this site (icons, manifest, fonts): served from cache, refreshed in the background.
 * Bump VERSION to drop every cache at the next visit.
 */
const VERSION = 'v1';
const SHELL = `essential-ui-shell-${VERSION}`;
const ASSETS = `essential-ui-assets-${VERSION}`;
const MAX_ASSETS = 300;

const SHELL_FILES = ['./', './index.html', './preview.html', './manifest.webmanifest', './favicon.svg', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL)
      .then((cache) => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('essential-ui-') && k !== SHELL && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/** Keeps the asset cache from growing forever: old hashed files go first. */
async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_ASSETS; i++) await cache.delete(keys[i]);
}

async function networkFirst(request) {
  const cache = await caches.open(SHELL);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    const url = new URL(request.url);
    const cached = (await cache.match(request, { ignoreSearch: true })) ?? (url.pathname.endsWith('preview.html') ? null : await cache.match('./index.html'));
    return cached ?? Response.error();
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    trim(cache);
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(SHELL);
  const cached = await cache.match(request);
  const fresh = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => cached);
  return cached ?? fresh;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // fonts from other origins etc. go straight to the network

  if (request.mode === 'navigate') event.respondWith(networkFirst(request));
  else if (url.pathname.includes('/assets/')) event.respondWith(cacheFirst(request));
  else event.respondWith(staleWhileRevalidate(request));
});
