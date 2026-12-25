import type { GamepadLike } from './gamepad'

export type MenuDirection = 'left' | 'right' | 'up' | 'down'

export type MenuNavEvent = MenuDirection | 'confirm' | 'back'

export type GamepadMenuState = {
  dir: MenuDirection | null
  dirHeldMs: number
  lastRepeatMs: number
  confirm: boolean
  back: boolean
}

const STICK_NAV_THRESHOLD = 0.55
const REPEAT_DELAY_MS = 320
const REPEAT_INTERVAL_MS = 135

export function createGamepadMenuState(): GamepadMenuState {
  return {
    dir: null,
    dirHeldMs: 0,
    lastRepeatMs: 0,
    confirm: false,
    back: false,
  }
}

/**
 * Computes the next focusable button index in a 1D list or 2D grid.
 * Handles ragged last rows (like Sikdo's 2x3 + full-width footer Home menu) gracefully.
 */
export function stepGridIndex(
  current: number,
  total: number,
  columns: number,
  direction: MenuDirection,
): number {
  if (total <= 0) return -1
  const safeCols = Math.max(1, columns)
  const index = current < 0 || current >= total ? 0 : current
  if (direction === 'left') return (index - 1 + total) % total
  if (direction === 'right') return (index + 1) % total
  if (direction === 'down') {
    const next = index + safeCols
    return next < total ? next : index % safeCols
  }
  const prev = index - safeCols
  if (prev >= 0) return prev
  const col = index % safeCols
  const lastRowStart = Math.floor((total - 1) / safeCols) * safeCols
  return Math.min(total - 1, lastRowStart + col)
}

/** Move vertically by rendered row, including a full-width primary action.
 * Keep sequential navigation on one-row menus and for left/right. */
export function stepActionIndex(current: number, tops: number[], direction: MenuDirection): number {
  const rows = [...new Set(tops)]
  if (rows.length < 2 || direction === 'left' || direction === 'right') {
    return stepGridIndex(current, tops.length, 1, direction)
  }
  const index = Math.max(0, current)
  const column = index - tops.indexOf(tops[index])
  const nextRow = stepGridIndex(rows.indexOf(tops[index]), rows.length, 1, direction)
  const top = rows[nextRow]
  return Math.min(tops.indexOf(top) + column, tops.lastIndexOf(top))
}

function padBtn(pad: GamepadLike, index: number): boolean {
  const b = pad.buttons[index]
  return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)))
}

function padDir(pad: GamepadLike): MenuDirection | null {
  const ax = pad.axes[0] ?? 0
  const ay = pad.axes[1] ?? 0
  if (padBtn(pad, 14) || ax < -STICK_NAV_THRESHOLD) return 'left'
  if (padBtn(pad, 15) || ax > STICK_NAV_THRESHOLD) return 'right'
  if (padBtn(pad, 12) || ay < -STICK_NAV_THRESHOLD) return 'up'
  if (padBtn(pad, 13) || ay > STICK_NAV_THRESHOLD) return 'down'
  return null
}

/** Latches currently held gamepad buttons into menu state without emitting edges,
 * preventing Start-to-Pause instant unpause or round-end held buttons skipping/aborting menus. */
export function syncGamepadMenu(
  pad: GamepadLike | null | undefined,
  state: GamepadMenuState,
): void {
  if (!pad || pad.connected === false) {
    state.dir = null
    state.dirHeldMs = 0
    state.lastRepeatMs = 0
    state.confirm = false
    state.back = false
    return
  }
  state.confirm = padBtn(pad, 0) || padBtn(pad, 9)
  state.back = padBtn(pad, 1)
  state.dir = padDir(pad)
  state.dirHeldMs = 0
  state.lastRepeatMs = 0
}

/** Samples directional, confirm (A/Cross/Start), and back (B/Circle) menu navigation from a gamepad. */
export function sampleGamepadMenu(
  pad: GamepadLike | null | undefined,
  state: GamepadMenuState,
  dtMs: number,
): MenuNavEvent | null {
  if (!pad || pad.connected === false) {
    syncGamepadMenu(null, state)
    return null
  }

  const confirmHeld = padBtn(pad, 0) || padBtn(pad, 9)
  const backHeld = padBtn(pad, 1)
  const confirmEdge = confirmHeld && !state.confirm
  const backEdge = backHeld && !state.back
  state.confirm = confirmHeld
  state.back = backHeld

  const dir = padDir(pad)

  let dirEvent: MenuDirection | null = null
  if (dir !== state.dir) {
    state.dir = dir
    state.dirHeldMs = 0
    state.lastRepeatMs = 0
    dirEvent = dir
  } else if (dir) {
    state.dirHeldMs += Math.max(0, dtMs)
    if (state.dirHeldMs >= REPEAT_DELAY_MS && state.dirHeldMs - state.lastRepeatMs >= REPEAT_INTERVAL_MS) {
      state.lastRepeatMs = state.dirHeldMs
      dirEvent = dir
    }
  }

  if (confirmEdge) return 'confirm'
  if (backEdge) return 'back'
  return dirEvent
}
