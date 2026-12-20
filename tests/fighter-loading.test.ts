import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { drawKomiksShowcase } from '../src/render/komiks'

vi.mock('../src/render/harbor-motion', () => ({}))
vi.mock('../src/render/stage-motion', () => ({}))

afterEach(() => vi.unstubAllGlobals())

it('loads only the visible illustration while browsing fighters', () => {
  const requests: string[] = []
  vi.stubGlobal('Image', class {
    set src(url: string) { requests.push(url) }
    complete = false
  })
  const ctx = {} as CanvasRenderingContext2D
  const { player } = createRound('Tomas')
  drawKomiksShowcase(ctx, player, 1, false)
  drawKomiksShowcase(ctx, player, 1, false)
  expect(requests).toEqual([expect.stringContaining('tomas-showcase')])
})

it('waits for both fighters and retries a failed sheet without reloading other art', async () => {
  const { loadFightArt } = await import('../src/render/fight-loading')
  const requests: string[] = []
  let fail = true
  vi.stubGlobal('Image', class {
    src = ''
    complete = false
    naturalWidth = 0
    async decode() {
      if (!this.complete) requests.push(this.src)
      this.complete = true
      if (fail && this.src.includes('lira-komiks')) throw Error('network')
      this.naturalWidth = 100
    }
  })
  const progress = vi.fn()
  expect(await loadFightArt('market', 'Lira', 'Dangal', progress)).toBe(false)
  expect(progress.mock.calls.flat()).toEqual([1, 2])
  expect(requests).toHaveLength(8)
  expect(requests.filter(url => url.includes('-keys.'))).toEqual([expect.stringContaining('dangal-keys')])
  fail = false
  progress.mockClear()
  expect(await loadFightArt('market', 'Lira', 'Dangal', progress)).toBe(true)
  expect(progress.mock.calls.flat()).toEqual([1, 2, 3])
  expect(requests).toHaveLength(12)
  expect(requests[8]).toContain('lira-komiks')
})

it('does not cache a blank sprite after download while decoding is pending', async () => {
  let finish!: () => void
  vi.stubGlobal('Image', class {
    complete = true
    naturalWidth = 500
    decode() { return new Promise<void>(resolve => { finish = resolve }) }
  })
  const { player } = createRound('Mina')
  const ctx = { save: vi.fn() } as unknown as CanvasRenderingContext2D
  expect(drawKomiksShowcase(ctx, player, 1, false)).toBe(true)
  expect(ctx.save).not.toHaveBeenCalled()
  finish()
})

it('starts the selected walk and shared skill art without blocking a mirror match', async () => {
  const { preloadFighter } = await import('../src/render/komiks')
  const requests: string[] = []
  vi.stubGlobal('Image', class {
    src = ''
    complete = false
    naturalWidth = 0
    decode() {
      requests.push(this.src)
      if (/walk|signature|keys/.test(this.src)) return new Promise<void>(() => {})
      this.complete = true
      this.naturalWidth = 100
      return Promise.resolve()
    }
  })
  await expect(Promise.all([preloadFighter('Tala'), preloadFighter('Tala')])).resolves.toEqual([true, true])
  expect(requests.filter(url => url.includes('tala-signature'))).toHaveLength(1)
  expect(requests.filter(url => url.includes('tala-walk'))).toHaveLength(1)
  expect(requests.filter(url => url.includes('tala-keys'))).toHaveLength(1)
  expect(requests).toHaveLength(5)
})

it('falls back to vector art after a rejected image decode instead of hiding the fighter forever', async () => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    naturalWidth = 0
    decode() { return Promise.reject(new Error('decode failed')) }
  })
  const { player } = createRound('Ramon')
  const ctx = {} as CanvasRenderingContext2D
  expect(drawKomiksShowcase(ctx, player, 1, false)).toBe(true)
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(drawKomiksShowcase(ctx, player, 1, false)).toBe(false)
})
