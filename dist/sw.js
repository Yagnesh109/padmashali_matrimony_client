const SW_VERSION = '2026-12-28-v2';
const IMAGE_CACHE_NAME = 'ik-images-v1';
const MAX_CACHED_IMAGES = 500;

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('ik-images-') && k !== IMAGE_CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

/**
 * Strip volatile signed query params (`ik-t`, `ik-s`) while keeping the photo
 * path and transformation (`tr`) so cached images survive token refreshes.
 */
function buildImageCacheKey(url) {
  const tr = url.searchParams.get('tr');
  return tr ? `${url.origin}${url.pathname}?tr=${tr}` : `${url.origin}${url.pathname}`;
}

async function handleImageRequest(request) {
  const url = new URL(request.url);
  const cacheKey = new Request(buildImageCacheKey(url));
  const cache = await caches.open(IMAGE_CACHE_NAME);

  const cached = await cache.match(cacheKey);
  if (cached) {
    return cached;
  }

  const networkResponse = await fetch(request);
  if (networkResponse && (networkResponse.ok || networkResponse.type === 'opaque')) {
    await cache.put(cacheKey, networkResponse.clone());
    // Evict oldest entries if cache grows beyond MAX_CACHED_IMAGES
    const keys = await cache.keys();
    if (keys.length > MAX_CACHED_IMAGES) {
      const excess = keys.length - MAX_CACHED_IMAGES;
      await Promise.all(keys.slice(0, excess).map((k) => cache.delete(k)));
    }
  }
  return networkResponse;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method === 'GET') {
    try {
      const url = new URL(request.url);
      if (url.hostname.endsWith('ik.imagekit.io')) {
        event.respondWith(handleImageRequest(request));
        return;
      }
    } catch {
      // Fall through to network
    }
  }

  // Always fetch fresh HTML on navigations so installed PWAs pick up new deployments immediately
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() => fetch(request))
    );
    return;
  }

  // Network-first pass-through for app assets and API requests
  event.respondWith(fetch(request));
});
