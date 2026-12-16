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

export const TOUCH_DOUBLE_TAP_MS = 260
export const TOUCH_DASH_MEMORY_MS = 280
export const TOUCH_SLIDE_MAX_REACH = 2.2
export const TOUCH_STICK_DEADZONE = .24
export const TOUCH_STICK_MOVE_X = .28
export const TOUCH_STICK_JUMP_Y = -.54
export const TOUCH_STICK_CROUCH_Y = .50

export type TouchStickState = {
  pointerId: number | null
  x: number
  y: number
  move: Direction | 0
  crouch: boolean
  jumpHeld: boolean
}

export type TouchPadState = {
  pointers: Map<number, TouchControl | null>
  pressed: Set<TouchControl>
  stick: TouchStickState
  dashRequest: Direction | 0
  dashFallback: boolean
  lastMoveDir: Direction | 0
  lastMoveAt: number
  lastTapDir: Direction | 0
  lastTapAt: number
}

export function createTouchPadState(): TouchPadState {
  return {
    pointers: new Map(),
    pressed: new Set(),
    stick: { pointerId: null, x: 0, y: 0, move: 0, crouch: false, jumpHeld: false },
    dashRequest: 0,
    dashFallback: false,
    lastMoveDir: 0,
    lastMoveAt: 0,
    lastTapDir: 0,
    lastTapAt: 0,
  }
}

export function isTouchHeld(state: TouchPadState, control: TouchControl): boolean {
  if (control === 'left' && state.stick.move === -1) return true
  if (control === 'right' && state.stick.move === 1) return true
  if (control === 'up' && state.stick.jumpHeld) return true
  if (control === 'down' && state.stick.crouch) return true
  for (const active of state.pointers.values()) {
    if (active === control) return true
  }
  return false
}

/** Updates the 360° virtual arcade joystick from normalized offsets (-1..1, clamped to unit circle). */
export function moveTouchStick(state: TouchPadState, pointerId: number, nx: number, ny: number, now = 0) {
  if (state.stick.pointerId !== null && state.stick.pointerId !== pointerId) return
  state.stick.pointerId = pointerId

  const dist = Math.hypot(nx, ny)
  const clampedDist = Math.min(1, dist)
  const scale = dist > 1 ? 1 / dist : 1
  const x = nx * scale
  const y = ny * scale
  state.stick.x = x
  state.stick.y = y

  const prevMove = state.stick.move
  const prevJump = state.stick.jumpHeld

  let move: Direction | 0 = 0
  let crouch = false
  let jumpHeld = false

  if (clampedDist >= TOUCH_STICK_DEADZONE) {
    if (x <= -TOUCH_STICK_MOVE_X) move = -1
    else if (x >= TOUCH_STICK_MOVE_X) move = 1
    if (y <= TOUCH_STICK_JUMP_Y) jumpHeld = true
    else if (y >= TOUCH_STICK_CROUCH_Y) crouch = true
  }

  state.stick.move = move
  state.stick.crouch = crouch
  state.stick.jumpHeld = jumpHeld

  if (jumpHeld && !prevJump) state.pressed.add('up')

  if (move !== 0 && prevMove !== move) {
    if (isTouchHeld(state, 'dash')) {
      state.dashRequest = move
      state.dashFallback = false
    } else if (prevMove === 0 && now > 0 && state.lastTapDir === move && now - state.lastTapAt <= TOUCH_DOUBLE_TAP_MS) {
      state.dashRequest = move
      state.dashFallback = false
      state.lastTapDir = 0
    } else if (prevMove === 0 && now > 0) {
      state.lastTapDir = move
      state.lastTapAt = now
    }
    state.lastMoveDir = move
    state.lastMoveAt = now
  } else if (move !== 0 && now > 0) {
    state.lastMoveDir = move
    state.lastMoveAt = now
  }
}

export function releaseTouchStick(state: TouchPadState, pointerId: number) {
  if (state.stick.pointerId !== pointerId) return
  state.stick.pointerId = null
  state.stick.x = 0
  state.stick.y = 0
  state.stick.move = 0
  state.stick.crouch = false
  state.stick.jumpHeld = false
}

export function pressTouchControl(
  state: TouchPadState,
  pointerId: number,
  control: TouchControl,
  now = 0,
  fromSlide = false,
) {
  const alreadyHeld = isTouchHeld(state, control)
  state.pointers.set(pointerId, control)
  if (!alreadyHeld) {
    state.pressed.add(control)
    if (control === 'dash') {
      const left = isTouchHeld(state, 'left')
      const right = isTouchHeld(state, 'right')
      if (left !== right) {
        state.dashRequest = left ? -1 : 1
        state.dashFallback = false
      } else if (now > 0 && state.lastMoveDir !== 0 && now - state.lastMoveAt <= TOUCH_DASH_MEMORY_MS) {
        state.dashRequest = state.lastMoveDir
        state.dashFallback = false
      } else {
        state.dashFallback = true
      }
    } else if (control === 'left' || control === 'right') {
      const dir: Direction = control === 'left' ? -1 : 1
      if (isTouchHeld(state, 'dash')) {
        state.dashRequest = dir
        state.dashFallback = false
      } else if (!fromSlide && now > 0 && state.lastTapDir === dir && now - state.lastTapAt <= TOUCH_DOUBLE_TAP_MS) {
        state.dashRequest = dir
        state.dashFallback = false
        state.lastTapDir = 0
      } else if (!fromSlide && now > 0) {
        state.lastTapDir = dir
        state.lastTapAt = now
      }
      state.lastMoveDir = dir
      state.lastMoveAt = now
    }
  }
}

/** Relative coordinates use the middle of the pad as zero and its outer edges as ±1. */
export function slideTouchDirection(state: TouchPadState, pointerId: number, x: number, y: number, now = 0) {
  const held = state.pointers.get(pointerId)
  if (held !== null && held !== 'up' && held !== 'down' && held !== 'left' && held !== 'right') return
  const dx = Math.abs(x)
  const dy = Math.abs(y)
  const reach = Math.max(dx, dy)
  if (reach < .27 || reach > TOUCH_SLIDE_MAX_REACH) {
    state.pointers.set(pointerId, null)
    return
  }
  // A little hysteresis at the center and diagonals prevents thumb jitter from firing jumps.
  if (reach < .36 || Math.abs(dx - dy) / Math.max(1, reach) < .10) return
  const next = dx > dy ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down')
  if (held !== next) pressTouchControl(state, pointerId, next, now, true)
}

export function releaseTouchControl(state: TouchPadState, pointerId: number) {
  state.pointers.delete(pointerId)
  releaseTouchStick(state, pointerId)
}

export function clearTouchPadState(state: TouchPadState) {
  state.pointers.clear()
  state.pressed.clear()
  state.stick.pointerId = null
  state.stick.x = 0
  state.stick.y = 0
  state.stick.move = 0
  state.stick.crouch = false
  state.stick.jumpHeld = false
  state.dashRequest = 0
  state.dashFallback = false
  state.lastMoveDir = 0
  state.lastMoveAt = 0
  state.lastTapDir = 0
  state.lastTapAt = 0
}

/** Reads current multi-touch combat Input and consumes one-shot rising edges cleanly. */
export function consumeTouchInput(state: TouchPadState, frozen: boolean, facing: Direction = 1): Input {
  const left = isTouchHeld(state, 'left')
  const right = isTouchHeld(state, 'right')
  const move: Direction | 0 = left === right ? 0 : left ? -1 : 1
  const guardHeld = isTouchHeld(state, 'guard') || state.pressed.has('guard')
  const dash: Direction | 0 = state.dashRequest || (state.dashFallback ? (move || facing) : 0)

  const input: Input = {
    move,
    dash,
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
    state.dashFallback = false
  }
  return input
}

export const touchDrillPrompts: Record<import('./practice').Drill['phase'], string> = {
  parry: '1 / 4 · Tap Guard just before impact.',
  strike: '2 / 4 · Tap Light or Heavy to record a strike.',
  retreat: '3 / 4 · Pull the stick away from your rival.',
  echo: '4 / 4 · Tap Echo to replay your strike.',
  complete: 'Drill complete! Open Menu for Combo Trials.',
}
