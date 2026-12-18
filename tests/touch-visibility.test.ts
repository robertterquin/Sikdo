import { expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { canvasPlacement, coversBody, projectedBody } from '../src/render/touch-visibility'

it('accounts for letterboxing and camera pan when a fighter crosses a thumb control', () => {
  const fit = canvasPlacement({ left: 0, top: 0, width: 1000, height: 650 }, 2000, 1125, false, .5)
  const fighter = createRound('Lira').player
  const button = { left: 20, top: 450, width: 110, height: 110 }
  const body = (pan: number) => projectedBody(fighter, 1.5, { a: 2, d: 2, e: -2 * pan, f: 265 }, fit)
  expect(coversBody(button, body(0))).toBe(false)
  expect(coversBody(button, body(240))).toBe(true)
  fighter.lift = 145
  expect(coversBody(button, body(240))).toBe(false)
})

it('places the bottom edge of a covered painting at the phone edge', () => {
  const fit = canvasPlacement({ left: 0, top: 10, width: 844, height: 390 }, 1600, 900, true, 1)
  expect(fit.y + 900 * fit.scale).toBeCloseTo(400)
})

it('preserves portrait scale while reserving extra thumb space', () => {
  const view = { left: 0, top: 0, width: 320, height: 568 }
  const center = canvasPlacement(view, 560, 574, false, .5)
  const raised = canvasPlacement(view, 560, 574, false, .42)
  expect(raised.scale).toBe(center.scale)
  expect(raised.y).toBeGreaterThan(96)
  expect(center.y - raised.y).toBeGreaterThan(18)
})
