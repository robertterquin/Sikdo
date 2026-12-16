import { describe, expect, it } from 'vitest'
import {
  clearTouchPadState,
  consumeTouchInput,
  createTouchPadState,
  pressTouchControl,
  releaseTouchControl,
  slideTouchDirection,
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

it('tracks a sliding thumb through neutral while a second finger attacks independently', () => {
  const pad = createTouchPadState()
  pressTouchControl(pad, 1, 'left')
  expect(consumeTouchInput(pad, false).move).toBe(-1)
  slideTouchDirection(pad, 1, .02, .12)
  slideTouchDirection(pad, 1, .29, 0)
  expect(consumeTouchInput(pad, false).move).toBe(0)
  slideTouchDirection(pad, 1, .7, 0)
  expect(consumeTouchInput(pad, false).move).toBe(1)
  pressTouchControl(pad, 2, 'skill')
  slideTouchDirection(pad, 1, 0, .7)
  slideTouchDirection(pad, 2, -.8, 0)
  expect(consumeTouchInput(pad, false)).toMatchObject({ move: 0, crouch: true, attack: 'ability' })
  slideTouchDirection(pad, 1, 1.6, .5)
  expect(consumeTouchInput(pad, false)).toMatchObject({ move: 1, crouch: false })
  slideTouchDirection(pad, 1, 2.4, .5)
  expect(consumeTouchInput(pad, false)).toMatchObject({ move: 0, crouch: false })
  clearTouchPadState(pad)
  slideTouchDirection(pad, 1, .8, 0)
  expect(consumeTouchInput(pad, false).move).toBe(0)
})

it('supports single-thumb dash (recent direction or facing) and double-tap dash', () => {
  const pad = createTouchPadState()

  // Tapping Dash alone lunges in the fighter's facing direction
  pressTouchControl(pad, 1, 'dash', 1000)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(1)
  releaseTouchControl(pad, 1)

  pressTouchControl(pad, 2, 'dash', 1400)
  expect(consumeTouchInput(pad, false, -1).dash).toBe(-1)
  releaseTouchControl(pad, 2)

  // Tapping left then Dash shortly after with one thumb backdashes cleanly
  pressTouchControl(pad, 3, 'left', 2000)
  releaseTouchControl(pad, 3)
  consumeTouchInput(pad, false, 1)
  pressTouchControl(pad, 4, 'dash', 2150)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(-1)
  releaseTouchControl(pad, 4)

  // Double-tapping right dashes forward; sliding does not accidentally trigger double-tap
  pressTouchControl(pad, 5, 'right', 3000)
  releaseTouchControl(pad, 5)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(0)
  pressTouchControl(pad, 6, 'right', 3180)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(1)
  releaseTouchControl(pad, 6)
})

it('ignores diagonal jitter and fires jump only once on entry', () => {
  const pad = createTouchPadState()
  pressTouchControl(pad, 1, 'right')
  slideTouchDirection(pad, 1, .55, -.59)
  expect(consumeTouchInput(pad, false)).toMatchObject({ move: 1, jump: false })
  slideTouchDirection(pad, 1, .1, -.72)
  expect(consumeTouchInput(pad, false).jump).toBe(true)
  slideTouchDirection(pad, 1, 0, -.82)
  expect(consumeTouchInput(pad, false).jump).toBe(false)
})
