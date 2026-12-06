import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import { cloneRound } from '../src/net/rollback'

describe('Phase 1 combat depth — Pingkian, Kawala, Wall-Bounce & Scaling', () => {
  it('triggers a Pingkian weapon clash when two heavy melee strikes collide simultaneously', () => {
    const round = createRound('Lira', false, 'Dangal')
    round.player.x = 420
    round.opponent.x = 580
    stepRound(round, { ...idleInput, attack: 'heavy' }, { ...idleInput, attack: 'heavy' })
    round.player.attack!.age = fighters.Lira.moves.heavy.startup - 1
    round.opponent.attack!.age = fighters.Dangal.moves.heavy.startup - 1

    stepRound(round, idleInput, idleInput)

    expect(round.clash).not.toBeNull()
    expect(round.hitstop).toBe(6)
    expect(round.player.health).toBe(100)
    expect(round.opponent.health).toBe(100)
    expect(round.player.attack).toBeNull()
    expect(round.opponent.attack).toBeNull()
    expect(round.player.feedback?.trait).toBe('clash')
    expect(round.opponent.feedback?.trait).toBe('clash')

    // Rollback snapshot clones clash state cleanly without shared references
    const snap = cloneRound(round)
    expect(snap.clash).toEqual(round.clash)
    expect(snap.clash).not.toBe(round.clash)
  })

  it('triggers a mid-range Pingkian weapon clash when light weapons intercept before hitting bodies', () => {
    const round = createRound('Lira', false, 'Dangal')
    // Spaced so strike zones overlap each other, while Lira's shorter reach does not touch Dangal's body
    round.player.x = 415
    round.opponent.x = 565
    stepRound(round, { ...idleInput, attack: 'light' }, { ...idleInput, attack: 'light' })
    round.player.attack!.age = fighters.Lira.moves.light.startup - 1
    round.opponent.attack!.age = fighters.Dangal.moves.light.startup - 1

    stepRound(round, idleInput, idleInput)

    expect(round.clash).not.toBeNull()
    expect(round.player.health).toBe(100)
    expect(round.opponent.health).toBe(100)
    expect(round.player.feedback?.trait).toBe('clash')
    expect(round.opponent.feedback?.trait).toBe('clash')
  })

  it('does not let a light jab cancel a heavy melee swing into a clash', () => {
    const round = createRound('Lira', false, 'Dangal')
    round.player.x = 445
    round.opponent.x = 555
    stepRound(round, { ...idleInput, attack: 'light' }, { ...idleInput, attack: 'heavy' })
    round.player.attack!.age = fighters.Lira.moves.light.startup - 1
    round.opponent.attack!.age = fighters.Dangal.moves.heavy.startup - 1

    stepRound(round, idleInput, idleInput)

    expect(round.clash).toBeNull()
    expect(round.player.health).toBeLessThan(100)
  })
})
