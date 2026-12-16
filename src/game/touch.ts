import type { Direction, Input } from './combat'

export type TouchControl =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'dash'
  | 'light'
  | 'heavy'
  | 'skill'
  | 'guard'
  | 'echo'

export type TouchPadState = {
  pointers: Map<number, TouchControl | null>
  pressed: Set<TouchControl>
  dashRequest: Direction | 0
}

export function createTouchPadState(): TouchPadState {
  return {
    pointers: new Map(),
    pressed: new Set(),
    dashRequest: 0,
  }
}

export function isTouchHeld(state: TouchPadState, control: TouchControl): boolean {
  for (const active of state.pointers.values()) {
    if (active === control) return true
  }
  return false
}

export function pressTouchControl(state: TouchPadState, pointerId: number, control: TouchControl) {
  const alreadyHeld = isTouchHeld(state, control)
  state.pointers.set(pointerId, control)
  if (!alreadyHeld) {
    state.pressed.add(control)
    if (control === 'dash') {
      const left = isTouchHeld(state, 'left')
      const right = isTouchHeld(state, 'right')
      if (left !== right) state.dashRequest = left ? -1 : 1
    } else if ((control === 'left' || control === 'right') && isTouchHeld(state, 'dash')) {
      state.dashRequest = control === 'left' ? -1 : 1
    }
  }
}

/** Relative coordinates use the middle of the pad as zero and its outer edges as ±1. */
export function slideTouchDirection(state: TouchPadState, pointerId: number, x: number, y: number) {
  const held = state.pointers.get(pointerId)
  if (held !== null && held !== 'up' && held !== 'down' && held !== 'left' && held !== 'right') return
  const dx = Math.abs(x)
  const dy = Math.abs(y)
  const reach = Math.max(dx, dy)
  if (reach < .27 || reach > 1.25) {
    state.pointers.set(pointerId, null)
    return
  }
  // A little hysteresis at the center and diagonals prevents thumb jitter from firing jumps.
  if (reach < .36 || Math.abs(dx - dy) < .10) return
  const next = dx > dy ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down')
  if (held !== next) pressTouchControl(state, pointerId, next)
}

export function releaseTouchControl(state: TouchPadState, pointerId: number) {
  state.pointers.delete(pointerId)
}

export function clearTouchPadState(state: TouchPadState) {
  state.pointers.clear()
  state.pressed.clear()
  state.dashRequest = 0
}

/** Reads current multi-touch combat Input and consumes one-shot rising edges cleanly. */
export function consumeTouchInput(state: TouchPadState, frozen: boolean): Input {
  const left = isTouchHeld(state, 'left')
  const right = isTouchHeld(state, 'right')
  const move: Direction | 0 = left === right ? 0 : left ? -1 : 1
  const guardHeld = isTouchHeld(state, 'guard') || state.pressed.has('guard')

  const input: Input = {
    move,
    dash: state.dashRequest,
    jump: state.pressed.has('up'),
    crouch: isTouchHeld(state, 'down'),
    guard: guardHeld,
    guardPressed: state.pressed.has('guard'),
    attack: state.pressed.has('skill')
      ? 'ability'
      : state.pressed.has('light')
        ? 'light'
        : state.pressed.has('heavy')
          ? 'heavy'
          : null,
    echo: state.pressed.has('echo'),
  }

  if (frozen) {
    state.pressed.delete('skill')
    state.pressed.delete('light')
    state.pressed.delete('heavy')
  } else {
    state.pressed.clear()
    state.dashRequest = 0
  }
  return input
}

export const touchDrillPrompts: Record<import('./practice').Drill['phase'], string> = {
  parry: '1 / 4 · Tap Guard just before impact.',
  strike: '2 / 4 · Tap Light or Heavy to record a strike.',
  retreat: '3 / 4 · Hold the arrow away from your rival.',
  echo: '4 / 4 · Tap Echo to replay your strike.',
  complete: 'Drill complete! Open Menu for Combo Trials.',
}
