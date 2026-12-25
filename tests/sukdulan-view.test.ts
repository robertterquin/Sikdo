import { it, expect } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { sukdulanFocus } from '../src/render/sukdulan'

it('frames confirmed hits without restarting the camera on each beat', () => {
  const r = createRound('Ramon', true)
  expect(sukdulanFocus(r)).toBeNull()
  stepRound(r, { ...idleInput, sukdulan: true })
  const first = sukdulanFocus(r)!.zoom
  for (let i = 0; i < 12; i++) stepRound(r, idleInput)
  const peak = sukdulanFocus(r)!.zoom
  expect(peak).toBeGreaterThan(first)
  for (let i = 0; i < 40; i++) {
    stepRound(r, idleInput)
    expect(sukdulanFocus(r)!.zoom).toBe(peak)
  }
  for (let i = 0; i < 60; i++) stepRound(r, idleInput)
  expect(sukdulanFocus(r)).toBeNull()
})

it('keeps simultaneous activations in one caption lane', () => {
  const r = createRound('Ines', true, 'Tala')
  const input = { ...idleInput, sukdulan: true }
  stepRound(r, input, input)
  expect(sukdulanFocus(r)?.rival).toBe(r.opponent)
})

it('falls through to opponent Sukdulan when player Sukdulan has faded into late recovery', () => {
  const r = createRound('Ines', true, 'Tala')
  r.player.x = 220
  r.opponent.x = 780
  stepRound(r, { ...idleInput, sukdulan: true }, idleInput)
  // Advance P1 past startup + active + 11f tail into late whiff recovery.
  const fadeTicks = r.player.attack!.move.startup + r.player.attack!.move.active + 12
  for (let i = 0; i < fadeTicks; i++) stepRound(r, idleInput, idleInput)
  expect(r.player.attack?.move.sukdulan).toBe(0)
  expect(sukdulanFocus(r)).toBeNull()
  stepRound(r, idleInput, { ...idleInput, sukdulan: true })
  expect(sukdulanFocus(r)?.fighter).toBe(r.opponent)
})

it('prefers the fresher active Sukdulan over a fading one so rival zoom never dips', () => {
  const r = createRound('Ines', true, 'Tala')
  r.player.x = 220
  r.opponent.x = 780
  stepRound(r, { ...idleInput, sukdulan: true }, idleInput)
  const decayTicks = r.player.attack!.move.startup + r.player.attack!.move.active + 5
  for (let i = 0; i < decayTicks; i++) stepRound(r, idleInput, idleInput)
  stepRound(r, idleInput, { ...idleInput, sukdulan: true })
  for (let i = 0; i < 2; i++) stepRound(r, idleInput, idleInput)
  const focus = sukdulanFocus(r)
  expect(focus?.fighter).toBe(r.opponent)
  expect(focus?.rival).toBe(r.player)
})
