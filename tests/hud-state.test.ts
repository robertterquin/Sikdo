import { describe, expect, it } from 'vitest'
import {
  createComboState,
  createDamageTrail,
  recordComboHit,
  resetComboState,
  resetDamageTrail,
  updateComboState,
  updateDamageTrail,
} from '../src/game/hud-state'

describe('combat HUD state', () => {
  it('holds the damage trail briefly after impact before draining smoothly, and snaps in reduced effects', () => {
    const state = createDamageTrail(100)
    updateDamageTrail(state, 82, .1, false)
    expect(state.current).toBe(82)
    expect(state.trail).toBe(100)

    // Still holding inside the initial impact pause
    updateDamageTrail(state, 82, .2, false)
    expect(state.trail).toBe(100)

    // Hold expires and trail drains smoothly down toward current health
    updateDamageTrail(state, 82, .3, false)
    expect(state.trail).toBeLessThan(100)
    expect(state.trail).toBeGreaterThan(82)

    // Reduced effects snaps immediately without lagging
    updateDamageTrail(state, 60, .016, true)
    expect(state.trail).toBe(60)

    // Round reset snaps back to full health
    resetDamageTrail(state, 100)
    expect(state.trail).toBe(100)
    expect(state.current).toBe(100)
  })

  it('tracks multi-hit combos, marks Echo extensions, lingers briefly after hitstun, and resets cleanly', () => {
    const combo = createComboState()
    recordComboHit(combo, false)
    expect(combo.count).toBe(1)
    expect(combo.echo).toBe(false)

    // Defender still in hitstun -> second hit extends combo & flags Echo
    updateComboState(combo, true, .1)
    recordComboHit(combo, true)
    expect(combo.count).toBe(2)
    expect(combo.echo).toBe(true)

    // Defender recovers -> combo lingers briefly so the player can read it
    updateComboState(combo, false, .4)
    expect(combo.count).toBe(2)
    expect(combo.active).toBe(false)

    // Next hit after recovery starts a fresh combo at 1
    recordComboHit(combo, false)
    expect(combo.count).toBe(1)
    expect(combo.echo).toBe(false)

    // Linger expiration clears display
    updateComboState(combo, false, 1.5)
    expect(combo.count).toBe(0)

    recordComboHit(combo, true)
    resetComboState(combo)
    expect(combo.count).toBe(0)
    expect(combo.echo).toBe(false)
  })
})
