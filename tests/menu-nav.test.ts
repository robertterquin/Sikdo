import { describe, expect, it } from 'vitest'
import type { GamepadLike } from '../src/game/gamepad'
import { createGamepadMenuState, sampleGamepadMenu, stepActionIndex, stepGridIndex, syncGamepadMenu } from '../src/game/menu-nav'

function padWith(pressed: number[] = [], axes: number[] = [0, 0]): GamepadLike {
  const buttons = Array.from({ length: 16 }, (_, i) => ({
    pressed: pressed.includes(i),
    value: pressed.includes(i) ? 1 : 0,
  }))
  return { connected: true, axes, buttons }
}

describe('2D keyboard & gamepad menu navigation', () => {
  it('navigates 2D fighter grids and ragged home menus cleanly with wrap-around', () => {
    // 10 fighters in 5 columns (2 rows)
    expect(stepGridIndex(0, 10, 5, 'right')).toBe(1)
    expect(stepGridIndex(0, 10, 5, 'left')).toBe(9)
    expect(stepGridIndex(1, 10, 5, 'down')).toBe(6)
    expect(stepGridIndex(6, 10, 5, 'down')).toBe(1)
    expect(stepGridIndex(2, 10, 5, 'up')).toBe(7)

    // Ragged 7-item home grid (2 cols: 6 mode cells + 1 footer row)
    expect(stepGridIndex(5, 7, 2, 'down')).toBe(1)
    expect(stepGridIndex(0, 7, 2, 'up')).toBe(6)
  })

  it('samples gamepad menu confirm, back, and timed directional auto-repeat', () => {
    const state = createGamepadMenuState()
    expect(sampleGamepadMenu(padWith([15]), state, 16)).toBe('right')
    // Holding right briefly does not immediately spam
    expect(sampleGamepadMenu(padWith([15]), state, 100)).toBeNull()
    // After initial repeat delay, repeats cleanly
    expect(sampleGamepadMenu(padWith([15]), state, 250)).toBe('right')

    // Confirm (A/Cross = button 0) and Back (B/Circle = button 1) fire on rising edge only
    expect(sampleGamepadMenu(padWith([0]), state, 16)).toBe('confirm')
    expect(sampleGamepadMenu(padWith([0]), state, 16)).toBeNull()
    expect(sampleGamepadMenu(padWith([1]), state, 16)).toBe('back')
    expect(sampleGamepadMenu(padWith([1]), state, 16)).toBeNull()
  })

  it('latches held Start/Guard/Skill buttons across gameplay-to-menu transitions without firing confirm or back', () => {
    const state = createGamepadMenuState()
    // Player presses Start (button 9) during gameplay to pause -> syncGamepadMenu latches held Start.
    syncGamepadMenu(padWith([9]), state)
    // On the next frame in the pause menu while Start is still held, confirm MUST NOT fire.
    expect(sampleGamepadMenu(padWith([9]), state, 16)).toBeNull()
    // Releasing and pressing A/Cross (0) confirms normally.
    expect(sampleGamepadMenu(padWith([]), state, 16)).toBeNull()
    expect(sampleGamepadMenu(padWith([0]), state, 16)).toBe('confirm')

    // Holding Guard (0) or Skill (1) as a round ends does not auto-skip or abort Results.
    syncGamepadMenu(padWith([0, 1]), state)
    expect(sampleGamepadMenu(padWith([0, 1]), state, 16)).toBeNull()
    expect(sampleGamepadMenu(padWith([]), state, 16)).toBeNull()
    expect(sampleGamepadMenu(padWith([1]), state, 16)).toBe('back')
  })
})

it('keeps vertical focus in the same column after resize and across spanning actions', () => {
  expect(stepActionIndex(0, [0, 0, 52, 52], 'down')).toBe(2)
  expect(stepActionIndex(1, [0, 0, 52, 52], 'down')).toBe(3)
  expect(stepActionIndex(1, [0, 52, 104, 156], 'down')).toBe(2)
  const arcade = [0, 52, 52, 104, 104]
  expect(stepActionIndex(0, arcade, 'down')).toBe(1)
  expect(stepActionIndex(2, arcade, 'down')).toBe(4)
  expect(stepActionIndex(4, arcade, 'down')).toBe(0)
  expect(stepActionIndex(2, arcade, 'up')).toBe(0)
  expect(stepActionIndex(2, [0, 0, 0], 'down')).toBe(0)
  expect(stepActionIndex(0, [0, 52, 52], 'left')).toBe(2)
})
