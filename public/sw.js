const SHELL_CACHE = 'sikdo-shell-v2'
const ASSET_CACHE = 'sikdo-assets-v2'
const MAX_ASSET_ENTRIES = 120
const STATIC_SHELL_URLS = [
  './',
  './manifest.webmanifest',
  './sikdo-192.png',
  './sikdo-512.png',
  './favicon.svg',
]

async function safeCachePut(cacheName, request, response) {
  try {
    const cache = await caches.open(cacheName)
    await cache.put(request, response)
    if (cacheName === ASSET_CACHE) {
      const keys = await cache.keys()
      if (keys.length > MAX_ASSET_ENTRIES) {
        // Browsing the full roster can fill this cache. Preserve only the
        // current build's entry files, so older releases still age out.
        const scope = self.registration.scope
        const shell = await caches.match(new URL('./', scope).href)
        const boot = new Set(shell ? extractShellAssets(await shell.text(), scope) : [])
        const excess = keys.length - MAX_ASSET_ENTRIES
        const expired = keys.filter(key => !boot.has(key.url)).slice(0, excess)
        await Promise.all(expired.map(key => cache.delete(key)))
      }
    }
  } catch {
    // QuotaExceededError or private-mode storage restrictions should never break fetch responses.
  }
}

function extractShellAssets(html, baseUrl) {
  const urls = new Set()
  const pattern = /(?:src|href)=["']([^"']+)["']/g
  let match
  while ((match = pattern.exec(html)) !== null) {
    try {
      const resolved = new URL(match[1], baseUrl)
      if (resolved.origin === self.location.origin && isHashedAsset(resolved.pathname)) urls.add(resolved.href)
    } catch {
      // Ignore malformed URLs.
    }
  }
  return [...urls]
}

async function precacheAppShell() {
  const scope = self.registration?.scope || self.location.href
  const shellRequest = new Request(new URL('./', scope).href, { cache: 'reload' })
  let html = ''
  try {
    const response = await fetch(shellRequest)
    if (response.ok) {
      html = await response.clone().text()
      await safeCachePut(SHELL_CACHE, new URL('./', scope).href, response)
    }
  } catch {
    // Allow install to complete even on flaky networks.
  }
  const extraUrls = [...STATIC_SHELL_URLS.slice(1).map((u) => new URL(u, scope).href), ...extractShellAssets(html, scope)]
  await Promise.all(
    extraUrls.map(async (url) => {
      try {
        const res = await fetch(url)
        if (res.ok) await safeCachePut(isHashedAsset(new URL(url).pathname) ? ASSET_CACHE : SHELL_CACHE, url, res)
      } catch {
        // Skip optional assets that fail to fetch during install.
      }
    }),
  )
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAppShell().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, ASSET_CACHE])
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('sikdo-') && !keep.has(key))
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

  // Network-first for HTML navigations so fresh deploys take effect immediately,
  // while caching the canonical shell URL ('./') so ?room= or /index.html visits still launch offline.
  if (request.mode === 'navigate') {
    const scope = self.registration?.scope || self.location.href
    const shellUrl = new URL('./', scope).href
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            // Invites all use the same game. Keep a single copy so an old
            // room link never points at a build that has been evicted.
            event.waitUntil(safeCachePut(SHELL_CACHE, shellUrl, response.clone()))
          }
          return response
        })
        .catch(() => caches.match(shellUrl)
          .then((hit) => hit || new Response('Offline — open Sikdo once while online to cache assets.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          }))),
    )
    return
  }

  // Cache-first for Vite's content-hashed immutable assets (JS, CSS, WebP).
  if (isHashedAsset(url.pathname)) {
    event.respondWith(
      // Module and preload requests can differ in Origin headers. Only
      // same-origin, content-hashed build files share their cached response.
      caches.match(request, { ignoreVary: true }).then((cached) => {
        if (cached) return cached
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone()
              event.waitUntil(safeCachePut(ASSET_CACHE, request, copy))
            }
            return response
          })
          .catch(() => new Response('', { status: 504 }))
      }),
    )
    return
  }

  // Stale-while-revalidate for static thumbnails, icons, and manifest.
  if (isStaticPublicAsset(url.pathname)) {
    const refreshed = fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone()
          return safeCachePut(SHELL_CACHE, request, copy).then(() => response)
        }
        return response
      })
      .catch(() => null)
    event.waitUntil(refreshed)
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return refreshed.then((res) => res || new Response('', { status: 504 }))
      }),
    )
  }
})
