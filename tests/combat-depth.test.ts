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

  it('breaks Simo Karga with Kawala throw tech when the defender inputs ability or guard+light within the tech window', () => {
    const round = createRound('Simo', false, 'Lira')
    round.player.x = 460
    round.opponent.x = 535
    const startGap = round.opponent.x - round.player.x

    stepRound(round, { ...idleInput, attack: 'ability' }, idleInput)
    const startup = fighters.Simo.moves.ability.startup
    // Defender taps guard + light 2 ticks before grab connects (inside 6-tick Kawala tech window)
    for (let t = 0; t < startup; t++) {
      const defInput = t === startup - 2 ? { ...idleInput, guard: true, attack: 'light' as const } : idleInput
      stepRound(round, idleInput, defInput)
    }

    expect(round.opponent.health).toBe(100)
    expect(round.player.health).toBe(100)
    expect(round.hitstop).toBe(5)
    expect(round.opponent.feedback?.trait).toBe('throwTech')
    expect(round.player.feedback?.trait).toBe('throwTech')

    // After hitstop, both fighters separate cleanly from the shove
    for (let t = 0; t < 12; t++) stepRound(round, idleInput, idleInput)
    expect(round.opponent.x - round.player.x).toBeGreaterThan(startGap)
  })

  it('still lets Karga beat passive blocking without a tech input', () => {
    const round = createRound('Simo', false, 'Lira')
    round.player.x = 460
    round.opponent.x = 535
    stepRound(round, { ...idleInput, attack: 'ability' }, { ...idleInput, guard: true })
    for (let t = 0; t < fighters.Simo.moves.ability.startup; t++) {
      stepRound(round, idleInput, { ...idleInput, guard: true })
    }
    expect(round.opponent.health).toBe(100 - fighters.Simo.moves.ability.damage)
    expect(round.opponent.feedback?.trait).not.toBe('throwTech')
  })

  it('triggers a single corner wall-bounce rebound when a heavy throw slams a defender into the stage edge', () => {
    const round = createRound('Simo', false, 'Lira')
    // Position Lira near the right arena corner so Simo's Karga slams her into arena.right
    round.player.x = 820
    round.opponent.x = 895
    stepRound(round, { ...idleInput, attack: 'ability' }, idleInput)
    for (let t = 0; t < fighters.Simo.moves.ability.startup; t++) stepRound(round, idleInput, idleInput)
    // Advance past hitstop until Lira slams the corner wall
    let bounced = false
    for (let t = 0; t < 16; t++) {
      stepRound(round, idleInput, idleInput)
      if (round.wallBounce) {
        bounced = true
        break
      }
    }

    expect(bounced).toBe(true)
    expect(round.wallBounce!.side).toBe(1)
    expect(round.opponent.feedback?.trait).toBe('wallBounce')
    expect(round.opponent.thrown?.bounceable).toBe(false)
    expect(round.opponent.thrown!.speed).toBeLessThan(0) // rebounding inward!

    const snap = cloneRound(round)
    expect(snap.wallBounce).toEqual(round.wallBounce)
    expect(snap.wallBounce).not.toBe(round.wallBounce)
  })
})
