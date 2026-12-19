import { describe, expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import {
  createCalloutState,
  createComboState,
  createDamageTrail,
  portraitExpression,
  echoLabel,
  echoReady,
  recordComboHit,
  resetCalloutState,
  resetComboState,
  resetDamageTrail,
  roundAccoladeFor,
  triggerCallout,
  updateCalloutState,
  updateComboState,
  updateDamageTrail,
} from '../src/game/hud-state'

describe('combat HUD state', () => {
  it.each(roster)('tracks %s expressions from the current combat frame', name => {
    const fighter = createRound(name).player
    const move = fighters[name].moves.light
    expect(portraitExpression(fighter, false)).toBe('focus')
    fighter.attack = { move, age: move.startup, x: fighter.x, facing: 1, contact: null, comboQueued: false }
    expect(portraitExpression(fighter, false)).toBe('effort')
    fighter.feedback = { kind: 'hit', ticks: 12, heavy: true }
    expect(portraitExpression(fighter, false)).toBe('wince')
    expect(portraitExpression(fighter, true)).toBe('focus')
    fighter.attack = null
    fighter.feedback.kind = 'parry'
    expect(portraitExpression(fighter, false)).toBe('effort')
    fighter.feedback = null
    expect(portraitExpression(fighter, false)).toBe('focus')
    fighter.health = 0
    expect(portraitExpression(fighter, false)).toBe('wince')
  })

  it('holds the damage trail briefly after impact before draining smoothly, and snaps in reduced effects', () => {
    const state = createDamageTrail(100)
    updateDamageTrail(state, 82, .1, false)
    expect(state.current).toBe(82)
    expect(state.trail).toBe(100)

    updateDamageTrail(state, 82, .2, false)
    expect(state.trail).toBe(100)

    updateDamageTrail(state, 82, .3, false)
    expect(state.trail).toBeLessThan(100)
    expect(state.trail).toBeGreaterThan(82)

    updateDamageTrail(state, 60, .016, true)
    expect(state.trail).toBe(60)

    resetDamageTrail(state, 100)
    expect(state.trail).toBe(100)
    expect(state.current).toBe(100)
  })

  it('tracks multi-hit combos, accumulates total damage, marks Echo extensions, and resets cleanly', () => {
    const combo = createComboState()
    recordComboHit(combo, 7, false)
    expect(combo.count).toBe(1)
    expect(combo.damage).toBe(7)
    expect(combo.echo).toBe(false)

    updateComboState(combo, true, .1)
    recordComboHit(combo, 14, true)
    expect(combo.count).toBe(2)
    expect(combo.damage).toBe(21)
    expect(combo.echo).toBe(true)

    updateComboState(combo, false, .4)
    expect(combo.count).toBe(2)
    expect(combo.active).toBe(false)

    recordComboHit(combo, 9, false)
    expect(combo.count).toBe(1)
    expect(combo.damage).toBe(9)
    expect(combo.echo).toBe(false)

    updateComboState(combo, false, 1.5)
    expect(combo.count).toBe(0)
    expect(combo.damage).toBe(0)

    recordComboHit(combo, 12, true)
    resetComboState(combo)
    expect(combo.count).toBe(0)
    expect(combo.damage).toBe(0)
    expect(combo.echo).toBe(false)
  })

  it('prioritizes higher-impact per-side callouts and expires them cleanly', () => {
    const callout = createCalloutState()
    triggerCallout(callout, 'parry')
    expect(callout.kind).toBe('parry')
    expect(callout.label).toBe('SALAG!')

    // Lower-priority block should not immediately clobber a fresh SALAG! parry
    triggerCallout(callout, 'block')
    expect(callout.kind).toBe('parry')

    // Expires smoothly after duration
    updateCalloutState(callout, 1.2)
    expect(callout.kind).toBeNull()
    expect(callout.label).toBe('')

    triggerCallout(callout, 'echo')
    expect(callout.label).toBe('ALINGAWNGAW!')
    resetCalloutState(callout)
    expect(callout.kind).toBeNull()

    // Mechanical callouts read cleanly in English
    triggerCallout(callout, 'guardBreak')
    expect(callout.label).toBe('GUARD BREAK!')
    resetCalloutState(callout)
    triggerCallout(callout, 'counter')
    expect(callout.label).toBe('COUNTER!')
  })

  it('awards PERFECT!, COMEBACK!, and SALAG MASTER! accolades cleanly', () => {
    expect(roundAccoladeFor(100, 100, 0)).toBe('PERFECT!')
    expect(roundAccoladeFor(16, 100, 0)).toBe('COMEBACK!')
    expect(roundAccoladeFor(65, 100, 3)).toBe('SALAG MASTER!')
    expect(roundAccoladeFor(65, 100, 1)).toBeNull()
  })
})

it('distinguishes charge without a recording from a preferred replay and a queued command', () => {
  const { player } = createRound('Dangal')
  player.charge = true
  expect(echoReady(player)).toBe(false)
  expect(echoLabel(player)).toBe('Strike first')
  player.latestStrike = { x: 420, facing: 1, move: fighters.Dangal.moves.heavy }
  expect(echoReady(player)).toBe(true)
  expect(echoLabel(player)).toBe('Echo+ high')
  player.echoQueuedUntil = 90
  expect(echoLabel(player)).toBe('Echo queued')
})
