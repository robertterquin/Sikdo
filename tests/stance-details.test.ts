import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { roster } from '../src/game/moves'
import { ZERO_RIG } from '../src/render/fighter-motion'
import { drawKomiksShowcase } from '../src/render/komiks'
import { paintStanceDetail, stanceDetail } from '../src/render/stance-details'

afterEach(() => vi.unstubAllGlobals())

it.each(roster)('keeps %s still without a motion clock and limits each hinge through a gust', name => {
  expect(stanceDetail(name, undefined, ZERO_RIG)).toBeUndefined()
  const detail = stanceDetail(name, 0, ZERO_RIG)
  if (!detail) return
  const angles = Array.from({ length: 600 }, (_, i) => stanceDetail(name, i / 60,
    { ...ZERO_RIG, upperPitch: Math.sin(i / 60) * .15 }, 'beacon')!.angle)
  const limit = detail.joint.kind === 'wrist' ? .05 : .16
  expect(Math.max(...angles.map(Math.abs))).toBeLessThan(limit)
  expect(Math.max(...angles) - Math.min(...angles)).toBeGreaterThan(.03)
  expect(angles.slice(1).every((angle, i) => Math.abs(angle - angles[i]) < .02)).toBe(true)
})

it('shelters fabric indoors and keeps rigid two-handed grips intact', () => {
  expect(stanceDetail('Dangal', 0, ZERO_RIG, 'forge')!.angle)
    .toBeLessThan(stanceDetail('Dangal', 0, ZERO_RIG, 'beacon')!.angle)
  expect(stanceDetail('Tomas', 1, ZERO_RIG)).toBeUndefined()
})

it('paints directly without stencil clipping when a stance detail angle is negligible', () => {
  const detail = stanceDetail('Lira', 0, ZERO_RIG)!
  const clip = vi.fn()
  const paint = vi.fn()
  const ctx = { save() {}, restore() {}, clip, transform() {} } as unknown as CanvasRenderingContext2D
  paintStanceDetail(ctx, { ...detail, angle: .002 }, 0, 0, 200, 280, paint)
  expect(paint).toHaveBeenCalledTimes(1)
  expect(clip).not.toHaveBeenCalled()
})

it('still paints stance details when a showcase uses ZERO_RIG with a live clock', () => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    naturalWidth = 1100
    naturalHeight = 1400
  })
  vi.stubGlobal('Path2D', class {
    lineTo() {}
    closePath() {}
    rect() {}
    addPath() {}
  })
  const clip = vi.fn()
  const drawImage = vi.fn()
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, transform() {}, clip, drawImage,
  } as unknown as CanvasRenderingContext2D
  const fighter = createRound('Lira').player
  drawKomiksShowcase(ctx, fighter, 1, false, ZERO_RIG, undefined, 1.2)
  expect(clip).toHaveBeenCalledTimes(2)
  expect(drawImage).toHaveBeenCalledTimes(2)
})
