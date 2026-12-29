const IMAGE_CACHE_NAME = 'ik-images-v1';

/**
 * Match the service worker's cache key normalization so pre-cached
 * advertisement images hit `public/sw.js` Cache Storage directly.
 */
function buildImageCacheKey(rawUrl: string): string {
  try {
    const url = new URL(rawUrl, window.location.origin);
    if (url.hostname.endsWith('ik.imagekit.io')) {
      const tr = url.searchParams.get('tr');
      return tr
        ? `${url.origin}${url.pathname}?tr=${tr}`
        : `${url.origin}${url.pathname}`;
    }
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Pre-warm the browser Cache Storage for advertisement images so auto-rotating
 * banners and WebAPK ("Create shortcut") launches reuse cached bytes without
 * re-downloading on every rotation or reopen.
 */
export async function precacheAdImages(urls: string[]): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  const cleanUrls = urls
    .map((u) => u.trim())
    .filter((u) => u.length > 0 && !u.startsWith('data:') && !u.startsWith('blob:'));
  if (cleanUrls.length === 0) return;

  try {
    const cache = await window.caches.open(IMAGE_CACHE_NAME);
    await Promise.all(
      cleanUrls.map(async (rawUrl) => {
        const cacheKey = new Request(buildImageCacheKey(rawUrl));
        const existing = await cache.match(cacheKey);
        if (existing) return;

        try {
          const response = await fetch(rawUrl, { mode: 'no-cors' });
          if (response && (response.ok || response.type === 'opaque')) {
            await cache.put(cacheKey, response);
          }
        } catch {
          // Ignore individual network failures; sw.js will cache on next view
        }
      })
    );
  } catch {
    // Ignore Cache Storage access errors (e.g. private browsing restrictions)
  }
}

/**
 * Evict specific image URLs (and their thumbnail/transformed variants) from
 * the Service Worker Cache Storage and browser HTTP cache after an upload,
 * replace, or delete so the updated image appears immediately.
 */
export async function evictCachedImages(
  urls: (string | null | undefined)[]
): Promise<void> {
  if (typeof window === 'undefined') return;
  const cleanUrls = urls
    .map((u) => (u ?? '').trim())
    .filter((u) => u.length > 0 && !u.startsWith('data:') && !u.startsWith('blob:'));
  if (cleanUrls.length === 0) return;

  const targetPaths = new Set<string>();
  for (const rawUrl of cleanUrls) {
    try {
      const parsed = new URL(rawUrl, window.location.origin);
      targetPaths.add(`${parsed.origin}${parsed.pathname}`);
    } catch {
      targetPaths.add(rawUrl);
    }
  }

  if ('caches' in window) {
    try {
      const cache = await window.caches.open(IMAGE_CACHE_NAME);
      const keys = await cache.keys();
      await Promise.all(
        keys.map(async (req) => {
          try {
            const reqUrl = new URL(req.url);
            if (targetPaths.has(`${reqUrl.origin}${reqUrl.pathname}`)) {
              await cache.delete(req);
            }
          } catch {
            // Ignore malformed cache keys
          }
        })
      );
    } catch {
      // Ignore Cache Storage access errors
    }
  }

  await Promise.all(
    cleanUrls.map((rawUrl) =>
      fetch(rawUrl, { mode: 'no-cors', cache: 'reload' }).catch(() => {})
    )
  );
}
