import { describe, expect, it } from 'vitest'
import {
  clearTouchPadState,
  consumeTouchInput,
  createTouchPadState,
  moveTouchStick,
  pressTouchControl,
  releaseTouchControl,
  releaseTouchStick,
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
  expect(touchDrillPrompts.retreat).toContain('stick')
  expect(touchDrillPrompts.echo).toContain('Tap Echo')
  expect(touchDrillPrompts.complete).toContain('Menu')
})

it('supports 360-degree virtual joystick movement, diagonal jumps, crouch, and simultaneous attacks/dash', () => {
  const pad = createTouchPadState()

  // Center deadzone stays neutral
  moveTouchStick(pad, 10, .1, .1, 100)
  expect(consumeTouchInput(pad, false)).toMatchObject({ move: 0, jump: false, crouch: false })

  // Tilt right -> walk right, tap Dash with right thumb -> forward dash
  moveTouchStick(pad, 10, .85, .05, 150)
  pressTouchControl(pad, 11, 'dash', 160)
  expect(consumeTouchInput(pad, false, 1)).toMatchObject({ move: 1, dash: 1 })
  releaseTouchControl(pad, 11)

  // Upper-right diagonal fires jump once while preserving forward movement
  moveTouchStick(pad, 10, .75, -.75, 220)
  expect(consumeTouchInput(pad, false, 1)).toMatchObject({ move: 1, jump: true, crouch: false })
  moveTouchStick(pad, 10, .72, -.82, 240)
  expect(consumeTouchInput(pad, false, 1)).toMatchObject({ move: 1, jump: false })

  // Lower-left diagonal crouches + lets right thumb fire Skill (down+skill)
  moveTouchStick(pad, 10, -.5, .8, 300)
  pressTouchControl(pad, 12, 'skill', 310)
  expect(consumeTouchInput(pad, false, 1)).toMatchObject({ crouch: true, attack: 'ability' })
  releaseTouchControl(pad, 12)

  // Double-flick left through neutral triggers backdash
  releaseTouchStick(pad, 10)
  moveTouchStick(pad, 13, -.9, 0, 500)
  consumeTouchInput(pad, false, 1)
  moveTouchStick(pad, 13, 0, 0, 540)
  consumeTouchInput(pad, false, 1)
  moveTouchStick(pad, 13, -.9, 0, 620)
  expect(consumeTouchInput(pad, false, 1)).toMatchObject({ move: -1, dash: -1 })

  // Release resets knob cleanly to origin
  releaseTouchControl(pad, 13)
  expect(pad.stick).toMatchObject({ pointerId: null, x: 0, y: 0, move: 0, crouch: false, jumpHeld: false })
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

  // Double-tapping right dashes forward
  pressTouchControl(pad, 5, 'right', 3000)
  releaseTouchControl(pad, 5)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(0)
  pressTouchControl(pad, 6, 'right', 3180)
  expect(consumeTouchInput(pad, false, 1).dash).toBe(1)
  releaseTouchControl(pad, 6)
})

it('triggers Sukdulan from a single tap on the dedicated touch Sukdulan button, including during hitstop', () => {
  const pad = createTouchPadState()
  pressTouchControl(pad, 20, 'sukdulan', 500)
  expect(consumeTouchInput(pad, false, 1).sukdulan).toBe(true)
  // Holding does not re-emit on the next tick.
  expect(consumeTouchInput(pad, false, 1).sukdulan).toBeFalsy()
  releaseTouchControl(pad, 20)

  // During hitstop, Sukdulan tap is consumed immediately into the combat buffer.
  pressTouchControl(pad, 21, 'sukdulan', 700)
  expect(consumeTouchInput(pad, true, 1).sukdulan).toBe(true)
  expect(consumeTouchInput(pad, false, 1).sukdulan).toBeFalsy()
  releaseTouchControl(pad, 21)
})

it('reads Skill + Heavy in either order, only once even during hitstop', () => {
  for (const first of ['heavy', 'skill'] as const) {
    const pad = createTouchPadState()
    pressTouchControl(pad, 1, first)
    expect(consumeTouchInput(pad, true).sukdulan).toBeFalsy()
    pressTouchControl(pad, 2, first === 'heavy' ? 'skill' : 'heavy')
    expect(consumeTouchInput(pad, true).sukdulan).toBe(true)
    expect(consumeTouchInput(pad, false).sukdulan).toBeFalsy()
  }
})
