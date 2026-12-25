import { describe, expect, it } from 'vitest'
import { idleInput } from '../src/game/combat'
import { createGamepadEdgeState, mergeInputs, sampleGamepad, type GamepadLike } from '../src/game/gamepad'

function makePad(pressedIndices: number[] = [], axes: number[] = [0, 0]): GamepadLike {
  const buttons = Array.from({ length: 16 }, (_, i) => ({
    pressed: pressedIndices.includes(i),
    value: pressedIndices.includes(i) ? 1 : 0,
  }))
  return { connected: true, axes, buttons }
}

describe('Web Gamepad input mapper', () => {
  it('maps D-pad, analog stick deadzone, attacks, guard/parry, echo, dash, and pause cleanly', () => {
    const edge = createGamepadEdgeState()

    // Small analog drift below deadzone produces idle input
    const drift = sampleGamepad(makePad([], [0.15, -0.2]), edge)
    expect(drift.input).toEqual(idleInput)
    expect(drift.pausePressed).toBe(false)

    // Press D-pad Right + Light (button 2) + Guard (button 0)
    const first = sampleGamepad(makePad([15, 2, 0]), edge)
    expect(first.input.move).toBe(1)
    expect(first.input.attack).toBe('light')
    expect(first.input.guard).toBe(true)
    expect(first.input.guardPressed).toBe(true)

    // Holding same buttons on next frame suppresses one-shot triggers (attack & guardPressed)
    const held = sampleGamepad(makePad([15, 2, 0]), edge)
    expect(held.input.move).toBe(1)
    expect(held.input.attack).toBeNull()
    expect(held.input.guard).toBe(true)
    expect(held.input.guardPressed).toBe(false)

    // Press L2 (6) while holding left stick left -> dash left; press RB (5) -> Echo; press Start (9) -> Pause
    const special = sampleGamepad(makePad([6, 5, 9], [-0.9, 0.7]), edge)
    expect(special.input.move).toBe(-1)
    expect(special.input.dash).toBe(-1)
    expect(special.input.crouch).toBe(true)
    expect(special.input.echo).toBe(true)
    expect(special.pausePressed).toBe(true)
  })

  it('merges keyboard and gamepad inputs without dropping either source', () => {
    const merged = mergeInputs(
      { ...idleInput, move: 1, crouch: true },
      { ...idleInput, attack: 'ability', echo: true },
    )
    expect(merged).toEqual({
      ...idleInput,
      move: 1,
      crouch: true,
      attack: 'ability',
      echo: true,
    })
  })
})

it('merges a gamepad Sukdulan chord as a single edge', () => {
  const edge = createGamepadEdgeState()
  sampleGamepad(makePad([1]), edge)
  expect(mergeInputs(idleInput, sampleGamepad(makePad([1, 3]), edge).input).sukdulan).toBe(true)
  expect(sampleGamepad(makePad([1, 3]), edge).input.sukdulan).toBeFalsy()
})

it('preserves non-attack rising edges across hitstop freeze ticks until the first live frame', () => {
  const edge = createGamepadEdgeState()
  // Press Jump (12), Guard/Parry (0), Echo (5), and Dash+Right (6 + 15) during hitstop.
  sampleGamepad(makePad([12, 0, 5, 6, 15]), edge, true)
  // Even if released before hitstop ends, pending edges flush on the first live tick.
  sampleGamepad(makePad([]), edge, true)
  const live = sampleGamepad(makePad([]), edge, false)
  expect(live.input.jump).toBe(true)
  expect(live.input.guardPressed).toBe(true)
  expect(live.input.guard).toBe(true)
  expect(live.input.echo).toBe(true)
  expect(live.input.dash).toBe(1)
  // Next live tick clears pending latches cleanly.
  const after = sampleGamepad(makePad([]), edge, false)
  expect(after.input.jump).toBe(false)
  expect(after.input.guardPressed).toBe(false)
  expect(after.input.echo).toBe(false)
  expect(after.input.dash).toBe(0)
})
