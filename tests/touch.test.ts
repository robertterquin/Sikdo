import { describe, expect, it } from 'vitest'
import {
  clearTouchPadState,
  consumeTouchInput,
  createTouchPadState,
  pressTouchControl,
  releaseTouchControl,
  touchDrillPrompts,
} from '../src/game/touch'

describe('Multi-touch virtual arcade pad state', () => {
  it('supports simultaneous multi-touch directions, special skills, dash, and rising-edge consumption', () => {
    const pad = createTouchPadState()

    // Left thumb holds crouch, right thumb taps skill -> S+I special input
    pressTouchControl(pad, 1, 'down')
    pressTouchControl(pad, 2, 'skill')
    const first = consumeTouchInput(pad, false)
    expect(first.crouch).toBe(true)
    expect(first.attack).toBe('ability')

    // Next tick while still holding both: crouch persists, skill attack does not repeat
    const second = consumeTouchInput(pad, false)
    expect(second.crouch).toBe(true)
    expect(second.attack).toBeNull()

    // Release crouch, hold right + tap dash -> forward dash
    releaseTouchControl(pad, 1)
    releaseTouchControl(pad, 2)
    pressTouchControl(pad, 3, 'right')
    pressTouchControl(pad, 4, 'dash')
    const dashed = consumeTouchInput(pad, false)
    expect(dashed.move).toBe(1)
    expect(dashed.dash).toBe(1)

    // Clear resets all pointers & edges safely on blur/pause
    clearTouchPadState(pad)
    const cleared = consumeTouchInput(pad, false)
    expect(cleared.move).toBe(0)
    expect(cleared.crouch).toBe(false)
    expect(cleared.attack).toBeNull()
  })
})

it('guides the drill using the visible touch controls', () => {
  expect(touchDrillPrompts.parry).toContain('Guard')
  expect(touchDrillPrompts.strike).toContain('Light or Heavy')
  expect(touchDrillPrompts.echo).toContain('Tap Echo')
  expect(touchDrillPrompts.complete).toContain('Menu')
})
