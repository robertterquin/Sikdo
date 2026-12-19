import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_KEYBINDS,
  formatKeyCode,
  gameplayKeySet,
  isBindableKeyCode,
  loadKeybinds,
  p2GameplayKeySet,
  readP2KeyboardInput,
  rebindAction,
} from '../src/game/keybinds'

describe('Custom keybind store & formatting', () => {
  it('rebinds actions cleanly and swaps conflicting bindings instead of duplicating keys', () => {
    const updated = rebindAction(DEFAULT_KEYBINDS, 'light', 'KeyU')
    expect(updated.light).toBe('KeyU')
    expect(updated.heavy).toBe('KeyK')

    // Binding light to KeyK swaps heavy to light's old key (KeyU)
    const swapped = rebindAction(updated, 'light', 'KeyK')
    expect(swapped.light).toBe('KeyK')
    expect(swapped.heavy).toBe('KeyU')
    expect(new Set(Object.values(swapped)).size).toBe(Object.values(swapped).length)
  })

  it('rejects reserved system/modifier keys and formats readable keycap labels', () => {
    expect(isBindableKeyCode('Escape')).toBe(false)
    expect(isBindableKeyCode('ShiftLeft')).toBe(false)
    expect(isBindableKeyCode('KeyZ')).toBe(true)

    expect(rebindAction(DEFAULT_KEYBINDS, 'jump', 'Escape')).toEqual(DEFAULT_KEYBINDS)
    expect(formatKeyCode('KeyQ')).toBe('Q')
    expect(formatKeyCode('ArrowLeft')).toBe('←')
    expect(formatKeyCode('Space')).toBe('Space')
    expect(formatKeyCode('Digit4')).toBe('4')

    const keys = gameplayKeySet(DEFAULT_KEYBINDS)
    expect(keys.has('KeyA')).toBe(true)
    expect(keys.has('ShiftLeft')).toBe(true)
    expect(keys.has('KeyP')).toBe(false)
  })

  it('reserves the entire fixed P2 layout for both new and saved bindings', () => {
    for (const code of p2GameplayKeySet()) {
      expect(isBindableKeyCode(code)).toBe(false)
      expect(rebindAction(DEFAULT_KEYBINDS, 'pause', code)).toEqual(DEFAULT_KEYBINDS)
    }
    vi.stubGlobal('localStorage', { getItem: () => JSON.stringify({ pause: 'Comma', heavy: 'KeyU' }) })
    try {
      expect(loadKeybinds()).toEqual({ ...DEFAULT_KEYBINDS, heavy: 'KeyU' })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('maps Local Player 2 keyboard inputs cleanly without colliding with Player 1 defaults', () => {
    const p1 = gameplayKeySet(DEFAULT_KEYBINDS)
    const p2 = p2GameplayKeySet()
    // Only ShiftRight is shared as a dash modifier; all direction & action keys are disjoint
    for (const code of p2) {
      if (code !== 'ShiftRight') expect(p1.has(code)).toBe(false)
    }

    const input = readP2KeyboardInput(
      new Set(['ArrowLeft', 'ArrowDown', 'Slash']),
      new Set(['Comma', 'Slash', 'Semicolon']),
      -1,
    )
    expect(input).toEqual({
      move: -1,
      dash: -1,
      jump: false,
      crouch: true,
      guard: true,
      guardPressed: true,
      attack: 'light',
      echo: true,
    })
  })
})

it('recognizes both local player two Sukdulan bindings', () => {
  for (const keys of [['Quote', 'Period'], ['Numpad4', 'Numpad2']]) {
    expect(readP2KeyboardInput(new Set(), new Set(keys), 0).sukdulan).toBe(true)
    expect(readP2KeyboardInput(new Set(keys), new Set(), 0).sukdulan).toBeFalsy()
  }
})
