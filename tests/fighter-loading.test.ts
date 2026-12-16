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
  expect(requests).toHaveLength(5)
  fail = false
  progress.mockClear()
  expect(await loadFightArt('market', 'Lira', 'Dangal', progress)).toBe(true)
  expect(progress.mock.calls.flat()).toEqual([1, 2, 3])
  expect(requests).toHaveLength(6)
  expect(requests[5]).toContain('lira-komiks')
})
