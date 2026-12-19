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
