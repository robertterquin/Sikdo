import { expect, it, vi } from 'vitest'
import { stageIds } from '../src/game/stages'
import { drawFightAtmosphere, stageLightingProfiles } from '../src/render/stage-lighting'

it.each(stageIds)('fades the %s atmosphere before the floor and restores the drawing state', stage => {
  const stops = vi.fn()
  const ctx = {
    save: vi.fn(), restore: vi.fn(), fillRect: vi.fn(),
    createLinearGradient: () => ({ addColorStop: stops }),
  }
  drawFightAtmosphere(ctx as unknown as CanvasRenderingContext2D, stage, 1000, 340)
  expect(stops.mock.calls[0]).toEqual([0, 'transparent'])
  expect(stops.mock.calls[1][1]).toBe(stageLightingProfiles[stage].hazeTint)
  expect(stops.mock.lastCall).toEqual([1, 'transparent'])
  expect(ctx.fillRect).toHaveBeenCalledWith(0, -40, 1000, 380)
  expect(ctx.restore).toHaveBeenCalledOnce()
})
