import { sukdulanChord } from './sukdulan'
import type { Direction, Input } from './combat'

export type BindAction =
  | 'left'
  | 'right'
  | 'jump'
  | 'crouch'
  | 'light'
  | 'heavy'
  | 'guard'
  | 'ability'
  | 'echo'
  | 'pause'

export type Keybinds = Record<BindAction, string>

export const BIND_ACTIONS: readonly BindAction[] = [
  'left', 'right', 'jump', 'crouch', 'light', 'heavy', 'guard', 'ability', 'echo', 'pause',
]

export const BIND_LABELS: Record<BindAction, string> = {
  left: 'Move left',
  right: 'Move right',
  jump: 'Jump',
  crouch: 'Crouch',
  light: 'Light strike',
  heavy: 'Heavy strike',
  guard: 'Guard / Parry',
  ability: 'Signature skill',
  echo: 'Alingawngaw Echo',
  pause: 'Pause',
}

export const DEFAULT_KEYBINDS: Keybinds = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  crouch: 'KeyS',
  light: 'KeyJ',
  heavy: 'KeyK',
  guard: 'KeyL',
  ability: 'KeyI',
  echo: 'Space',
  pause: 'KeyP',
}

const STORAGE_KEY = 'sikdo:keybinds'
const RESERVED_CODES = new Set([
  'Escape', 'Tab', 'Enter', 'CapsLock',
  'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
  'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight',
])

export function isBindableKeyCode(code: string): boolean {
  return Boolean(code) && !RESERVED_CODES.has(code) && !PLAYER_TWO_CODES.has(code)
}

/** Rebinds an action to a new KeyboardEvent.code, swapping automatically if another action owns that key. */
export function rebindAction(binds: Keybinds, action: BindAction, code: string): Keybinds {
  if (!isBindableKeyCode(code)) return binds
  const next: Keybinds = { ...binds }
  const previous = binds[action]
  if (previous === code) return next
  for (const key of BIND_ACTIONS) {
    if (key !== action && next[key] === code) {
      next[key] = previous
    }
  }
  next[action] = code
  return next
}

/** Returns all active gameplay KeyboardEvent.codes including Shift dash modifiers. */
export function gameplayKeySet(binds: Keybinds): Set<string> {
  return new Set([
    binds.left, binds.right, binds.jump, binds.crouch,
    binds.light, binds.heavy, binds.guard, binds.ability, binds.echo,
    'ShiftLeft', 'ShiftRight',
  ])
}

/** Formats KeyboardEvent.code values into crisp, readable keycap labels. */
export function formatKeyCode(code: string): string {
  if (code.startsWith('Key') && code.length === 4) return code.slice(3)
  if (code.startsWith('Digit') && code.length === 6) return code.slice(5)
  if (code === 'Space') return 'Space'
  if (code === 'ArrowLeft') return '←'
  if (code === 'ArrowRight') return '→'
  if (code === 'ArrowUp') return '↑'
  if (code === 'ArrowDown') return '↓'
  if (code === 'Semicolon') return ';'
  if (code === 'Comma') return ','
  if (code === 'Period') return '.'
  if (code === 'Slash') return '/'
  if (code === 'Quote') return "'"
  if (code === 'BracketLeft') return '['
  if (code === 'BracketRight') return ']'
  return code
}

export function loadKeybinds(): Keybinds {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (!raw) return { ...DEFAULT_KEYBINDS }
    const parsed = JSON.parse(raw) as Partial<Record<BindAction, unknown>>
    let result: Keybinds = { ...DEFAULT_KEYBINDS }
    for (const action of BIND_ACTIONS) {
      const value = parsed[action]
      if (typeof value === 'string' && isBindableKeyCode(value)) {
        result = rebindAction(result, action, value)
      }
    }
    return result
  } catch {
    return { ...DEFAULT_KEYBINDS }
  }
}

export function saveKeybinds(binds: Keybinds) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(binds))
    }
  } catch {
    // Ignore restricted storage environments.
  }
}

/** Ergonomic right-hand keyboard layout for Local 2-Player Versus (works on laptops & full keyboards). */
export const P2_KEYBINDS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  crouch: ['ArrowDown'],
  light: ['Comma', 'Numpad1'],
  heavy: ['Period', 'Numpad2'],
  guard: ['Slash', 'Numpad3'],
  ability: ['Quote', 'Numpad4'],
  echo: ['Semicolon', 'Numpad0'],
  dashMod: ['ShiftRight', 'BracketRight'],
} as const

const PLAYER_TWO_CODES = new Set<string>(Object.values(P2_KEYBINDS).flat())

export function p2GameplayKeySet(): Set<string> {
  return new Set(PLAYER_TWO_CODES)
}

function anyCode(set: ReadonlySet<string>, codes: readonly string[]): boolean {
  for (const code of codes) if (set.has(code)) return true
  return false
}

/** Reads Local Player 2 keyboard input from shared held/pressed code sets. */
export function readP2KeyboardInput(
  held: ReadonlySet<string>,
  pressed: ReadonlySet<string>,
  dashRequest: Direction | 0,
): Input {
  const left = anyCode(held, P2_KEYBINDS.left)
  const right = anyCode(held, P2_KEYBINDS.right)
  const move: Direction | 0 = left === right ? 0 : left ? -1 : 1
  const guardHeld = anyCode(held, P2_KEYBINDS.guard) || anyCode(pressed, P2_KEYBINDS.guard)
  return {
    move,
    dash: dashRequest,
    jump: anyCode(pressed, P2_KEYBINDS.jump),
    crouch: anyCode(held, P2_KEYBINDS.crouch),
    guard: guardHeld,
    guardPressed: anyCode(pressed, P2_KEYBINDS.guard),
    ...sukdulanChord(anyCode(pressed, P2_KEYBINDS.ability), anyCode(pressed, P2_KEYBINDS.heavy),
      anyCode(held, P2_KEYBINDS.ability), anyCode(held, P2_KEYBINDS.heavy)),
    attack: anyCode(pressed, P2_KEYBINDS.ability)
      ? 'ability'
      : anyCode(pressed, P2_KEYBINDS.light)
        ? 'light'
        : anyCode(pressed, P2_KEYBINDS.heavy)
          ? 'heavy'
          : null,
    echo: anyCode(pressed, P2_KEYBINDS.echo),
  }
}
