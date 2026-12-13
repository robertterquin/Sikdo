import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { roster } from '../src/game/moves'
import { ZERO_RIG } from '../src/render/fighter-motion'
import { drawKomiksFighter, drawKomiksShowcase, getMultiFrameClip, prewarmStageFighter } from '../src/render/komiks'

afterEach(() => vi.unstubAllGlobals())

it.each(roster)('keeps %s at showcase detail when walking and returning to idle under stage lighting', name => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    get naturalWidth() { return this.src.includes('showcase') ? 1100 : 4500 }
    get naturalHeight() { return this.src.includes('showcase') ? 1400 : 2200 }
  })
  const createElement = vi.fn(() => ({
    width: 0, height: 0,
    getContext: () => ({
      drawImage() {}, save() {}, restore() {}, clearRect() {}, fillRect() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }),
  }))
  vi.stubGlobal('document', { createElement })
  const drawImage = vi.fn()
  const ctx = { drawImage, save() {}, restore() {}, translate() {}, scale() {}, transform() {} } as unknown as CanvasRenderingContext2D
  const fighter = createRound(name).player
  const draw = () => {
    drawKomiksFighter(ctx, fighter, fighter.walking ? 'step' : 'ready', false, 1, 0, 1, 1, 0, 0, 0, 0, 0, false, ZERO_RIG, 'courier')
    return drawImage.mock.lastCall![0] as HTMLCanvasElement
  }

  prewarmStageFighter(name, 'courier', fighter.facing)
  createElement.mockClear()
  drawKomiksShowcase(ctx, fighter, 1, false, ZERO_RIG, 'courier')
  const showcase = drawImage.mock.lastCall![0] as HTMLCanvasElement
  expect(showcase.height).toBeGreaterThanOrEqual(920)
  expect(draw()).toBe(showcase)
  expect(createElement).not.toHaveBeenCalled()

  fighter.walking = true
  const walk = getMultiFrameClip(name, 'walk')!
  for (const [i, [, top, , bottom]] of walk.frames.entries()) {
    fighter.stride = (i + .5) * walk.rate / walk.frames.length
    const frame = draw()
    expect(frame).not.toBe(showcase)
    expect(frame.height).toBeGreaterThanOrEqual(Math.min(bottom - top, showcase.height))
  }
  fighter.walking = false
  expect(draw()).toBe(showcase)
})
