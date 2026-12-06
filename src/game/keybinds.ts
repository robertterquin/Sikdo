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
  return Boolean(code) && !RESERVED_CODES.has(code)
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
