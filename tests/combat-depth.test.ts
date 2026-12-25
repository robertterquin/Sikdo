import { describe, expect, it } from 'vitest'
import { comboScaleFactor, createRound, idleInput, stepRound } from '../src/game/combat'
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

  it('prorates extended 3+ hit combos while keeping hits 1-2 at full damage and resetting after hitstun', () => {
    expect(comboScaleFactor(0)).toBe(1)
    expect(comboScaleFactor(1)).toBe(1)
    expect(comboScaleFactor(2)).toBe(.85)
    expect(comboScaleFactor(3)).toBe(.72)
    expect(comboScaleFactor(5)).toBe(.6)

    const round = createRound('Lira', false, 'Dangal')
    round.player.x = 460
    round.opponent.x = 525
    // Simulate defender already stunned on hit 2 of an ongoing combo
    round.opponent.stun = 16
    round.opponent.comboHits = 2
    const heavy = fighters.Lira.moves.heavy
    stepRound(round, { ...idleInput, attack: 'heavy' }, idleInput)
    round.player.attack!.age = heavy.startup - 1
    stepRound(round, idleInput, idleInput)

    const expectedThirdHit = Math.max(1, Math.round(heavy.damage * .85))
    expect(round.opponent.health).toBe(100 - expectedThirdHit)
    expect(round.opponent.comboHits).toBe(3)

    // Once hitstun & knockback fully expire, comboHits resets cleanly to 0
    for (let t = 0; t < 40; t++) stepRound(round, idleInput, idleInput)
    expect(round.opponent.stun).toBe(0)
    expect(round.opponent.comboHits).toBe(0)
  })

  it('prevents an out-of-reach Counter-Stance victim from target-combo canceling out of extended recovery', () => {
    const round = createRound('Dangal', false, 'Mina')
    const light = fighters.Dangal.moves.light
    const stance = fighters.Mina.moves.ability.counterStance!
    const bodySpan = (fighters.Dangal.width + fighters.Mina.width) / 2
    // Place Dangal so Staff Check touches at max reach (127), just outside Mina's counter riposte reach (120) after travel.
    round.player.x = 340
    round.opponent.x = 340 + stance.reach + bodySpan + 11
    stepRound(round, { ...idleInput, attack: 'light' }, { ...idleInput, attack: 'ability' })
    for (let i = 0; i < light.startup; i++) stepRound(round, idleInput, idleInput)
    // Deflection occurs on active frame: contact must be spent so Dangal cannot cancel into Gatekeeper.
    expect(round.opponent.feedback?.trait).toBe('counterStance')
    expect(round.player.attack?.contact).toBe('spent')
    stepRound(round, { ...idleInput, move: 1, attack: 'heavy' }, idleInput)
    expect(round.player.attack?.move.name).toBe(light.name)
  })

  it('leaves guard-break attackers plus on block rather than punishable', () => {
    const guard = { ...idleInput, guard: true }
    for (const [name, key] of [['Belen', 'ability'], ['Aris', 'special'], ['Nardo', 'special']] as const) {
      const round = createRound(name, false, 'Mina')
      round.player.x = 400
      round.opponent.x = 485
      const inp = key === 'special' ? { ...idleInput, crouch: true, attack: 'ability' as const } : { ...idleInput, attack: 'ability' as const }
      stepRound(round, inp, guard)
      for (let t = 0; t < 25 && round.opponent.feedback?.trait !== 'guardBreak'; t++) {
        stepRound(round, idleInput, guard)
      }
      expect(round.opponent.feedback?.trait, name).toBe('guardBreak')
      const atk = round.player.attack!
      const remaining = atk.move.startup + atk.move.active + atk.move.recovery - atk.age
      expect(round.opponent.stun, `${name} guardBreak frame advantage`).toBeGreaterThan(remaining)
    }
  })

  it('keeps grounded signature moves safe or plus on clean hit', () => {
    for (const [name, moveKey] of [['Dalisay', 'ability'], ['Aris', 'ability'], ['Pilar', 'ability'], ['Belen', 'ability'], ['Nardo', 'special']] as const) {
      const round = createRound(name, false, 'Lira')
      round.player.x = 400
      round.opponent.x = 500
      const inp = moveKey === 'special' ? { ...idleInput, crouch: true, attack: 'ability' as const } : { ...idleInput, attack: 'ability' as const }
      stepRound(round, inp, idleInput)
      for (let t = 0; t < 25 && round.opponent.feedback?.kind !== 'hit'; t++) {
        stepRound(round, idleInput, idleInput)
      }
      expect(round.opponent.feedback?.kind, name).toBe('hit')
      const atk = round.player.attack!
      const remaining = atk.move.startup + atk.move.active + atk.move.recovery - atk.age
      expect(round.opponent.stun, `${name} ${moveKey} hit advantage`).toBeGreaterThanOrEqual(remaining)
    }
  })

  it('preserves the +6f parry penalty when an aerial attacker lands and resets defender parryLockout on SALAG!', () => {
    const round = createRound('Lira', false, 'Mina')
    round.player.x = 420
    round.opponent.x = 480
    // Start Lira falling mid-air with an air attack so active frames reach Mina just above the floor
    round.player.lift = 52
    round.player.velocity = -4
    stepRound(round, { ...idleInput, attack: 'light' }, idleInput)
    for (let t = 0; t < 12; t++) {
      const parry = t >= 3 ? { ...idleInput, guard: true, guardPressed: t === 3 } : idleInput
      stepRound(round, idleInput, parry)
      if (round.opponent.feedback?.kind === 'parry') break
    }
    expect(round.opponent.feedback?.kind).toBe('parry')
    expect(round.opponent.parryLockout).toBe(0)
    // Advance until Lira touches ground
    for (let t = 0; t < 15 && round.player.lift > 0; t++) stepRound(round, idleInput, idleInput)
    expect(round.player.lift).toBe(0)
    expect(round.player.stun).toBeGreaterThanOrEqual(11)
  })

  it('lands Tala overhead Sukdulan cleanly on close crouching rivals without vaulting past them', () => {
    const round = createRound('Tala', true, 'Sela')
    round.player.x = 400
    round.opponent.x = 455
    const crouchGuard = { ...idleInput, crouch: true, guard: true }
    stepRound(round, { ...idleInput, sukdulan: true }, crouchGuard)
    for (let t = 0; t < 50 && round.opponent.health === 100; t++) {
      stepRound(round, idleInput, crouchGuard)
    }
    expect(round.opponent.health).toBeLessThan(100)
    expect(round.player.x).toBeLessThan(round.opponent.x)
  })

  it('lets Lira Huni ng Hangin and Pilar Usok ng Balete genuinely vault over low strikes', () => {
    for (const [attacker, input] of [
      ['Lira', { ...idleInput, crouch: true, attack: 'ability' as const }],
      ['Pilar', { ...idleInput, attack: 'ability' as const }],
    ] as const) {
      const round = createRound(attacker, false, 'Dangal')
      round.player.x = 390
      round.opponent.x = 505
      // Dangal starts Dock Sweep (startup 13, low); vault starts 2 frames earlier so apex clears active low frames.
      stepRound(round, input, idleInput)
      stepRound(round, idleInput, idleInput)
      stepRound(round, idleInput, { ...idleInput, crouch: true, attack: 'light' })
      for (let t = 0; t < 18; t++) stepRound(round, idleInput, idleInput)
      expect(round.player.health, `${attacker} vaults over low sweep`).toBe(100)
      expect(round.opponent.health, `${attacker} lands vaulting strike`).toBeLessThan(100)
    }
  })

  it('rewards Sela and Pilar backdash passives even when dodging slow heavies promptly during windup', () => {
    for (const name of ['Sela', 'Pilar'] as const) {
      const round = createRound(name, false, 'Dangal')
      round.player.x = 400
      round.opponent.x = 520
      // Dangal starts Harbor Drop (startup 18, active 3 -> final active at age 20); defender backdashes on tick 1.
      stepRound(round, { ...idleInput, dash: -1 }, { ...idleInput, attack: 'heavy' })
      for (let t = 0; t < 24; t++) stepRound(round, idleInput, idleInput)
      if (name === 'Sela') expect(round.player.passiveTicks).toBeGreaterThan(0)
      else expect(round.player.field?.kind).toBe('smoke')
    }
  })

  it('accepts Sukdulan 4-frame chord forgiveness even while holding directional movement or crouch', () => {
    const round = createRound('Lira', true, 'Dangal')
    // Press Forward + Heavy on frame 0 (maps to Courier's Rush), then Skill+Heavy chord 2 frames later.
    stepRound(round, { ...idleInput, move: 1, attack: 'heavy' }, idleInput)
    expect(round.player.attack?.move.name).toBe(fighters.Lira.moves.forward.name)
    stepRound(round, { ...idleInput, move: 1 }, idleInput)
    stepRound(round, { ...idleInput, move: 1, sukdulan: true }, idleInput)
    stepRound(round, idleInput, idleInput)
    expect(round.player.attack?.move.sukdulan).toBe(0)
  })

  it('prevents quick light jabs from clashing a once-per-round Sukdulan opener and gives Ramon finisher heavy weight', () => {
    const round = createRound('Ramon', true, 'Mina')
    round.player.x = 400
    round.opponent.x = 490
    stepRound(round, { ...idleInput, sukdulan: true }, idleInput)
    // Ramon opener startup = 18; Mina Shuttle Jab startup = 5 -> start Mina jab on tick 13 so active frames overlap.
    for (let t = 0; t < 13; t++) stepRound(round, idleInput, idleInput)
    stepRound(round, idleInput, { ...idleInput, attack: 'light' })
    for (let t = 0; t < 6; t++) stepRound(round, idleInput, idleInput)
    expect(round.clash).toBeNull()
    expect(round.opponent.health).toBeLessThan(100)
    // Let the full 4-beat Sukdulan play out; final beat (index 3, 13 dmg) must register heavy impact.
    let finalHeavy = false
    for (let t = 0; t < 80; t++) {
      stepRound(round, idleInput, idleInput)
      if (round.opponent.feedback?.sukdulanBeat === 3 && round.opponent.feedback.heavy) finalHeavy = true
    }
    expect(finalHeavy).toBe(true)
  })

  it('deflects projectiles in Mina counter stance without teleport-riposting the caster and tracks comboHits on melee riposte', () => {
    const projRound = createRound('Lira', false, 'Mina')
    projRound.player.x = 340
    projRound.opponent.x = 450
    stepRound(projRound, { ...idleInput, attack: 'ability' }, idleInput)
    for (let t = 0; t < 16; t++) stepRound(projRound, idleInput, idleInput)
    // Enter Balik-Sikdo as baton arrives
    stepRound(projRound, idleInput, { ...idleInput, attack: 'ability' })
    for (let t = 0; t < 6; t++) stepRound(projRound, idleInput, idleInput)
    expect(projRound.opponent.feedback?.trait).toBe('counterStance')
    expect(projRound.player.health).toBe(100)

    const meleeRound = createRound('Lira', false, 'Mina')
    meleeRound.player.x = 400
    meleeRound.opponent.x = 465
    stepRound(meleeRound, { ...idleInput, attack: 'light' }, { ...idleInput, attack: 'ability' })
    for (let t = 0; t < 7; t++) stepRound(meleeRound, idleInput, idleInput)
    expect(meleeRound.opponent.feedback?.trait).toBe('counterStance')
    expect(meleeRound.player.comboHits).toBe(1)
  })
})
