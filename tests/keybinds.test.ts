import { describe, expect, it } from 'vitest'
import {
  DEFAULT_KEYBINDS,
  formatKeyCode,
  gameplayKeySet,
  isBindableKeyCode,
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
})
