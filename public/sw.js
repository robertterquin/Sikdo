const CACHE_NAME = 'sikdo-assets-v1'

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('sikdo-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  )
})

function isHashedAsset(pathname) {
  return pathname.includes('/assets/')
}

function isStaticPublicAsset(pathname) {
  return pathname.includes('/arena-thumbs/')
    || pathname.endsWith('.webmanifest')
    || pathname.endsWith('.png')
    || pathname.endsWith('.svg')
    || pathname.endsWith('.ico')
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Network-first for HTML navigations so fresh deploys take effect immediately.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => caches.match(request).then((hit) => hit || caches.match('./'))),
    )
    return
  }

  // Cache-first for Vite's content-hashed immutable assets (JS, CSS, WebP).
  if (isHashedAsset(url.pathname)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
      }),
    )
    return
  }

  // Stale-while-revalidate for static thumbnails, icons, and manifest.
  if (isStaticPublicAsset(url.pathname)) {
    const refreshed = fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone()
        return caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).then(() => response)
      }
      return response
    }).catch(() => undefined)
    event.waitUntil(refreshed)
    event.respondWith(
      caches.match(request).then((cached) => cached || refreshed),
    )
  }
})
