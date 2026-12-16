import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { drawKomiksShowcase } from '../src/render/komiks'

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
