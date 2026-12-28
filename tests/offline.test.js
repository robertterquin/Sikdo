import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'

const script = readFileSync('public/sw.js', 'utf8')

function worker(html) {
  const scope = 'https://example.test/'
  const routes = {}
  const stored = new Map()
  const key = request => new URL(request.url ?? request, scope).href
  const fetch = vi.fn(async request => new Response(key(request) === scope ? html : key(request)))
  const caches = {
    async open(name) {
      if (!stored.has(name)) stored.set(name, new Map())
      const entries = stored.get(name)
      return {
        async put(request, response) { entries.set(key(request), response) },
        async keys() { return [...entries.keys()].map(url => new Request(url)) },
        async delete(request) { return entries.delete(key(request)) },
      }
    },
    async match(request) {
      for (const entries of stored.values()) {
        const hit = entries.get(key(request))
        if (hit) return hit.clone()
      }
    },
  }
  const self = {
    location: new URL('sw.js', scope),
    registration: { scope },
    addEventListener: (name, callback) => { routes[name] = callback },
    skipWaiting() {},
  }
  // Run the shipped classic script, which Vite copies without compiling.
  runInNewContext(script, { self, caches, fetch, URL, Request, Response })
  async function dispatch(name, request) {
    const pending = []
    let result
    routes[name]({
      request,
      respondWith(response) { result = response },
      waitUntil(work) { pending.push(work) },
    })
    const response = await result
    await Promise.all(pending)
    return response
  }
  return {
    fetch,
    install: () => dispatch('install'),
    visit: (path, mode = 'cors') => dispatch('fetch', { url: key(path), mode, method: 'GET' }),
  }
}

it('installs the production scripts, styles and cover and boots offline from an invite', async () => {
  const html = `<script type="module" src="/assets/index-123.js"></script>
    <link href="/assets/index-456.css">
    <link rel="preload" href="./assets/cover.webp">
    <img src="https://elsewhere.test/assets/foreign.webp">`
  const app = worker(html)
  await app.install()
  expect(app.fetch).not.toHaveBeenCalledWith(expect.stringContaining('elsewhere.test'))
  app.fetch.mockRejectedValue(new Error('offline'))
  expect(await (await app.visit('/?room=ABCD', 'navigate')).text()).toBe(html)
  for (const file of ['index-123.js', 'index-456.css', 'cover.webp']) {
    expect((await app.visit('/assets/' + file)).status).toBe(200)
  }
  expect((await app.visit('/assets/uncached.webp')).status).toBe(504)
})

it('keeps the current boot files when the roster fills the cache and releases superseded builds', async () => {
  const html = '<script src="/assets/index-old.js"></script>'
  const app = worker(html)
  await app.install()
  await app.visit('/?room=ABCD', 'navigate')
  const newHtml = '<script src="/assets/index-new.js"></script><link href="/assets/index-new.css">'
  app.fetch.mockResolvedValueOnce(new Response(newHtml))
  await app.visit('/', 'navigate')
  await app.visit('/assets/index-new.js')
  await app.visit('/assets/index-new.css')
  for (let i = 0; i < 140; i++) await app.visit('/assets/fighter-' + i + '.webp')
  app.fetch.mockRejectedValue(new Error('offline'))
  expect(await (await app.visit('/?room=ABCD', 'navigate')).text()).toBe(newHtml)
  for (const file of ['index-new.js', 'index-new.css', 'fighter-139.webp']) {
    expect((await app.visit('/assets/' + file)).status).toBe(200)
  }
  expect((await app.visit('/assets/index-old.js')).status).toBe(504)
  expect((await app.visit('/assets/fighter-0.webp')).status).toBe(504)
})
