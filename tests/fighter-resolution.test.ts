import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import type { Pose } from '../src/render/art'
import { fighters, roster } from '../src/game/moves'
import { ZERO_RIG } from '../src/render/fighter-motion'
import { drawKomiksFighter, drawKomiksShowcase, getMultiFrameClip, prewarmStageFighter } from '../src/render/komiks'

afterEach(() => vi.unstubAllGlobals())

it.each(roster)('keeps native %s detail through showcase, footwork, defense and attacks under stage lighting', name => {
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
  const draw = (pose: Pose = fighter.walking ? 'step' : 'ready') => {
    drawKomiksFighter(ctx, fighter, pose, false, 1, 0, 1, 1, 0, 0, 0, 0, 0, false, ZERO_RIG, 'courier')
    return drawImage.mock.lastCall![0] as HTMLCanvasElement
  }

  prewarmStageFighter(name, 'courier', fighter.facing)
  createElement.mockClear()
  drawKomiksShowcase(ctx, fighter, 1, false, ZERO_RIG, 'courier')
  const showcase = drawImage.mock.lastCall![0] as HTMLCanvasElement
  expect([showcase.width, showcase.height]).toEqual([1100, 1400])
  expect(draw()).toBe(showcase)
  expect(createElement).not.toHaveBeenCalled()

  fighter.walking = true
  const walk = getMultiFrameClip(name, 'walk')!
  for (const [i, [, top, , bottom]] of walk.frames.entries()) {
    fighter.stride = (i + .5) * walk.rate / walk.frames.length
    const frame = draw()
    expect(frame).not.toBe(showcase)
    expect(frame.height).toBeGreaterThanOrEqual(bottom - top)
  }
  fighter.walking = false
  // Compare the lit canvas to the original crop, even when a long strike is wider than it is tall.
  const checkCrop = (pose: Pose) => {
    drawKomiksFighter(ctx, fighter, pose, false, 1, 0, 1, 1, 0)
    const [, , , width, height] = drawImage.mock.lastCall!
    const lit = draw(pose)
    expect([lit.width, lit.height]).toEqual([width, height])
  }
  for (const pose of ['guard', 'crouch', 'hurt', 'jump'] as const) checkCrop(pose)
  for (const key of ['light', 'heavy', 'ability', 'special'] as const) {
    const move = fighters[name].moves[key]
    fighter.attack = { move, age: 0, x: fighter.x, facing: fighter.facing, contact: null, comboQueued: false }
    checkCrop('windup')
    fighter.attack.age = move.startup
    checkCrop('strike')
  }
  fighter.attack = null
  expect(draw()).toBe(showcase)
})
