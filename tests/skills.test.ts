import { describe, expect, it } from 'vitest'
import { attackPhase, createRound, idleInput, stepRound, type Input, type Round } from '../src/game/combat'
import { buildFighterCommandList, fighters, roster, type MoveId } from '../src/game/moves'

const ability: Input = { ...idleInput, attack: 'ability' }
const special: Input = { ...idleInput, crouch: true, attack: 'ability' }
const guard: Input = { ...idleInput, guard: true }
const light: Input = { ...idleInput, attack: 'light' }

function advance(round: Round, ticks: number, p1: Input = idleInput, p2: Input = idleInput) {
  for (let i = 0; i < ticks; i++) stepRound(round, p1, p2)
}

describe('character-specific skills (I & S + I)', () => {
  it('gives every fighter two distinct named skills with unique traits and summaries', () => {
    for (const name of roster) {
      const { ability: a, special: s } = fighters[name].moves
      expect(a.name).not.toBe(s.name)
      expect(a.summary).toBeTruthy()
      expect(s.summary).toBeTruthy()
      expect(a.skillVfx).toBeTruthy()
      expect(s.skillVfx).toBeTruthy()
    }
  })

  it('Belen Pukpok sa Palihan shatters standing guard while a perfect parry still beats it', () => {
    const blocked = createRound('Belen', true, 'Aris')
    const move = fighters.Belen.moves.ability
    stepRound(blocked, ability, guard)
    advance(blocked, move.startup, idleInput, guard)
    expect(blocked.opponent.feedback?.trait).toBe('guardBreak')
    expect(blocked.opponent.stun).toBeGreaterThan(move.active + move.recovery)
    expect(blocked.opponent.guarding).toBe(false)
    expect(blocked.opponent.health).toBe(96)

    // Perfect parry timed on impact still cleanly parries a guardBreak move
    const parried = createRound('Belen', true, 'Aris')
    stepRound(parried, ability)
    advance(parried, move.startup - 1)
    stepRound(parried, idleInput, { ...guard, guardPressed: true })
    expect(parried.opponent.feedback?.kind).toBe('parry')
    expect(parried.opponent.health).toBe(100)
    expect(parried.opponent.charge).toBe(true)
  })

  it('Belen Bagang Bakal and Simo Balikat ng Pantalan armor through 1 hit without losing their attack', () => {
    for (const name of ['Belen', 'Simo'] as const) {
      const round = createRound(name, true, 'Lira')
      round.player.x = 460
      round.opponent.x = 530
      const move = fighters[name].moves.special
      // Player starts armored special; Lira lands a fast 6f jab during windup
      stepRound(round, special, light)
      advance(round, 6)
      expect(round.player.feedback?.trait).toBe('armor')
      expect(round.player.attack?.move).toBe(move)
      expect(round.player.stun).toBe(0)
      expect(round.player.health).toBeGreaterThan(95)

      // Armored attack powers right through and connects on Lira!
      advance(round, move.startup + 2)
      expect(round.opponent.health).toBeLessThan(100)
    }
  })

  it('Kiko Hila ng Lambat pulls a hit rival closer and Hampas-Sagwan blasts rivals back', () => {
    const pullRound = createRound('Kiko', false, 'Dangal')
    const startDist = Math.abs(pullRound.opponent.x - pullRound.player.x)
    stepRound(pullRound, ability)
    advance(pullRound, fighters.Kiko.moves.ability.startup + 32)
    expect(pullRound.opponent.health).toBe(100 - fighters.Kiko.moves.ability.damage)
    expect(Math.abs(pullRound.opponent.x - pullRound.player.x)).toBeLessThan(startDist - 60)

    const pushRound = createRound('Kiko', true, 'Lira')
    pushRound.player.x = 460
    pushRound.opponent.x = 540
    const beforePush = pushRound.opponent.x
    stepRound(pushRound, special)
    advance(pushRound, fighters.Kiko.moves.special.startup + 12)
    expect(pushRound.opponent.x).toBeGreaterThan(beforePush + 60)
  })

  it('Mina Balik-Sikdo counter stance deflects incoming strikes, earns Echo charge, and fires a riposte', () => {
    const round = createRound('Mina', true, 'Lira')
    round.player.x = 465
    round.opponent.x = 535
    // Lira starts Quick Tap (6f), Mina enters Balik-Sikdo counter stance on frame 1
    stepRound(round, ability, light)
    advance(round, 6)
    expect(round.player.health).toBe(100)
    expect(round.player.charge).toBe(true)
    expect(round.player.feedback?.trait).toBe('counterStance')
    expect(round.opponent.health).toBe(100 - fighters.Mina.moves.ability.counterStance!.damage)
    expect(round.opponent.stun).toBeGreaterThanOrEqual(16)
  })

  it('Aris Ronda deals bonus counter damage when punishing a rival during attack startup/recovery', () => {
    const normalRound = createRound('Aris', true, 'Simo')
    normalRound.player.x = 430
    normalRound.opponent.x = 560
    stepRound(normalRound, ability)
    advance(normalRound, fighters.Aris.moves.ability.startup + 2)
    const normalDmg = 100 - normalRound.opponent.health

    const counterRound = createRound('Aris', true, 'Simo')
    counterRound.player.x = 430
    counterRound.opponent.x = 560
    stepRound(counterRound, ability, { ...idleInput, attack: 'heavy' })
    advance(counterRound, fighters.Aris.moves.ability.startup + 2)
    const counterDmg = 100 - counterRound.opponent.health

    expect(counterDmg).toBe(normalDmg + fighters.Aris.moves.ability.counterBonus!)
  })

  it.each([false, true])('Aris Ilaw ng Sereno breaks a grounded guard (crouch: %s)', crouch => {
    const round = createRound('Aris', true, 'Sela')
    const block = { ...guard, crouch }
    stepRound(round, special, block)
    advance(round, fighters.Aris.moves.special.startup, idleInput, block)
    expect(round.opponent.feedback?.trait).toBe('guardBreak')
    expect(round.opponent.health).toBe(96)
  })

  it('keeps Ilaw ng Sereno effective in the air and Hook Catch reserved for airborne rivals', () => {
    const aerial = createRound('Aris', true, 'Lira')
    stepRound(aerial, special, { ...idleInput, jump: true })
    advance(aerial, fighters.Aris.moves.special.startup)
    expect(aerial.opponent.health).toBe(100 - fighters.Aris.moves.special.damage)

    const grounded = createRound('Aris', true, 'Dangal')
    stepRound(grounded, { ...idleInput, crouch: true, attack: 'heavy' })
    advance(grounded, fighters.Aris.moves.antiAir.startup + fighters.Aris.moves.antiAir.active)
    expect(grounded.opponent.health).toBe(100)
  })

  it('Tala Laktaw-Hagdan and Sela Laktaw-Bangka vault into the air during startup', () => {
    for (const [name, input] of [['Tala', ability], ['Sela', special]] as const) {
      const round = createRound(name, true, 'Dangal')
      stepRound(round, input)
      let maxLift = 0
      for (let t = 0; t < 24; t++) {
        stepRound(round, idleInput)
        maxLift = Math.max(maxLift, round.player.lift)
      }
      expect(maxLift).toBeGreaterThan(50)
      advance(round, 30)
      expect(round.player.lift).toBe(0)
    }
  })

  it('Lira Huni ng Hangin and Ines Tugtog ng Alingawngaw grant Echo charge on clean hit', () => {
    for (const name of ['Lira', 'Ines'] as const) {
      const round = createRound(name, true, 'Dangal')
      round.player.x = 440
      round.opponent.x = 540
      expect(round.player.charge).toBe(false)
      stepRound(round, special)
      advance(round, fighters[name].moves.special.startup + 4)
      expect(round.opponent.health).toBeLessThan(100)
      expect(round.player.charge).toBe(true)
    }
  })

  it('Dangal Tindig ng Bantay and Ines Tugtog ng Alingawngaw shockwaves hit opponents even behind them', () => {
    for (const name of ['Dangal', 'Ines'] as const) {
      const round = createRound(name, true, 'Lira')
      // Place Lira behind the fighter while they face right
      round.player.x = 520
      round.player.facing = 1
      round.opponent.x = 440
      stepRound(round, special)
      // Force player facing away to verify 360-degree radial shockwave coverage
      round.player.facing = 1
      advance(round, fighters[name].moves.special.startup + 4)
      expect(round.opponent.health).toBeLessThan(100)
    }
  })

  it('builds a structured 9-move command list with accurate tags and stats for every fighter', () => {
    const keys: Record<MoveId, string> = {
      light: 'J', low: 'S+J', heavy: 'K', forward: 'D+K', back: 'A+K',
      antiAir: 'S+K', air: 'Air J/K', ability: 'I', special: 'S+I',
    }
    for (const name of roster) {
      const list = buildFighterCommandList(name, keys)
      expect(list).toHaveLength(9)
      for (const entry of list) {
        expect(entry.name.length).toBeGreaterThan(0)
        expect(entry.startup).toBeGreaterThan(0)
        expect(entry.damage).toBeGreaterThanOrEqual(0)
        expect(entry.input).toBe(keys[entry.id])
        expect(entry.tags).not.toContain('Echo+')
        if (fighters[name].moves[entry.id].echoGrant) expect(entry.tags).toContain('Charges Echo')
      }
    }
    const custom = { ...keys, heavy: 'H', ability: 'U' }
    const skill = (name: typeof roster[number]) => buildFighterCommandList(name, custom).find(e => e.id === 'ability')!
    expect(skill('Ines').summary).toContain('Tap U again')
    expect(skill('Simo').summary).toContain('Away + U')
    expect(skill('Sela').summary).toContain('press H')
    expect(skill('Dangal').tags).toContain('Aftershock +5')
    expect(skill('Lira').tags).toContain('Return +5')
    expect(skill('Badong').tags).toContain('Safe return')
    expect(skill('Maya')).toMatchObject({ category: 'Reflect', stats: 'Frames 1–9 · Returns shot damage' })
    expect(skill('Pio').tags).toContain('Volley · 9 dmg · S6f')
    expect(skill('Isko').tags).toContain('Full Steam · 16 dmg')
    const special = (name: typeof roster[number]) => buildFighterCommandList(name, keys).find(e => e.id === 'special')!
    expect(special('Pio').tags).toContain('Spike · 15 dmg · S11f')
    expect(special('Nena')).toMatchObject({ category: 'Counter', stats: '15 dmg · Frames 1–7', tags: ['Firm Grip · 1–10f'] })
    expect(special('Isko').tags).toContain('Brake · 0 dmg · 4–16f')
    const belenList = buildFighterCommandList('Belen', keys)
    expect(belenList.find(e => e.id === 'ability')?.tags).toContain('Guard Break')
    expect(belenList.find(e => e.id === 'special')?.tags).toContain('Armor')
    const minaList = buildFighterCommandList('Mina', keys)
    expect(minaList.find(e => e.id === 'ability')?.tags).toContain('Counter')
  })

  it('keeps all fighters balanced across target-combo damage, skill burst, and projectile hierarchy', () => {
    for (const name of roster) {
      const { moves } = fighters[name]
      const followup = moves[moves.light.combo!]
      const comboDmg = moves.light.damage + followup.damage
      expect(comboDmg, `${name} target combo damage`).toBeGreaterThanOrEqual(18)
      expect(comboDmg, `${name} target combo damage`).toBeLessThanOrEqual(26)
      expect(moves.light.hitStun!, `${name} target combo links`).toBeGreaterThanOrEqual(followup.startup + 2)

      for (const skillId of ['ability', 'special'] as const) {
        const skill = moves[skillId]
        // Tosses, reflections and catches do no direct damage until their follow-up.
        if ((name === 'Pio' || name === 'Maya') && skillId === 'ability' ||
            name === 'Nena' && skillId === 'special') {
          expect([skill.damage, skill.reach]).toEqual([0, 0])
          continue
        }
        expect(skill.damage, `${name}.${skillId} base damage`).toBeGreaterThanOrEqual(9)
        expect(skill.damage, `${name}.${skillId} base damage`).toBeLessThanOrEqual(20)
        expect(skill.damage + (skill.counterBonus ?? 0), `${name}.${skillId} max counter burst`).toBeLessThanOrEqual(22)
      }
    }

    // Dedicated zoners (Dangal & Kiko) strictly out-range close-range rushdown (Lira)
    expect(fighters.Dangal.moves.ability.reach).toBeGreaterThan(fighters.Lira.moves.ability.reach)
    expect(fighters.Kiko.moves.ability.reach).toBeGreaterThan(fighters.Lira.moves.ability.reach)

    // Fast light starters (5-6f) trade slightly lower target-combo damage vs heavy starters (8f)
    const fastComboMax = Math.max(
      ...roster
        .filter(n => fighters[n].moves.light.startup <= 6)
        .map(n => fighters[n].moves.light.damage + fighters[n].moves[fighters[n].moves.light.combo!].damage),
    )
    const heavyComboMin = Math.min(
      ...roster
        .filter(n => fighters[n].moves.light.startup >= 8)
        .map(n => fighters[n].moves.light.damage + fighters[n].moves[fighters[n].moves.light.combo!].damage),
    )
    expect(fastComboMax).toBeLessThan(heavyComboMin)
  })

  it('lets Tala trigger Laktaw-Hagdan mid-air as a steep terrace dive while grounded fighters cannot', () => {
    const round = createRound('Tala', false, 'Dangal')
    stepRound(round, { ...idleInput, jump: true }, idleInput)
    for (let i = 0; i < 4; i++) stepRound(round, idleInput, idleInput)
    expect(round.player.lift).toBeGreaterThan(20)

    stepRound(round, { ...idleInput, attack: 'ability' }, idleInput)
    expect(round.player.attack?.move.name).toBe('Laktaw-Hagdan')
    expect(round.player.attack?.airborne).toBeDefined()
    expect(round.player.velocity).toBeLessThan(0)

    // Non-aerial fighters (e.g. Lira) cannot trigger ability while airborne
    const liraRound = createRound('Lira', false, 'Dangal')
    stepRound(liraRound, { ...idleInput, jump: true }, idleInput)
    for (let i = 0; i < 4; i++) stepRound(liraRound, idleInput, idleInput)
    expect(liraRound.player.lift).toBeGreaterThan(20)
    stepRound(liraRound, { ...idleInput, attack: 'ability' }, idleInput)
    expect(liraRound.player.attack).toBeNull()
  })

  it.each([5, 21, 37])('lands Tala’s aerial dive before touching down when used on jump tick %i', jumpTicks => {
    const round = createRound('Tala', true, 'Dangal')
    const move = fighters.Tala.moves.ability
    stepRound(round, { ...idleInput, jump: true })
    advance(round, jumpTicks - 1)
    stepRound(round, ability)
    expect(round.player.attack?.move.startup).toBe(move.airStartup)

    advance(round, move.airStartup! - 1)
    expect(attackPhase(round.player.attack)).toBe('windup')
    expect(round.opponent.health).toBe(100)
    stepRound(round, idleInput)
    expect(attackPhase(round.player.attack)).toBe('active')
    expect(round.player.lift).toBeGreaterThan(0)
    expect(round.opponent.health).toBe(100 - move.damage)

    advance(round, 24)
    expect(round.player.lift).toBe(0)
    expect(round.player.attack).toBeNull()
  })

  it('still cancels Tala’s aerial dive when she commits just before landing', () => {
    const round = createRound('Tala', true, 'Dangal')
    stepRound(round, { ...idleInput, jump: true })
    advance(round, 40)
    expect(round.player.lift).toBeGreaterThan(0)
    stepRound(round, ability)
    advance(round, 10)
    expect(round.player.lift).toBe(0)
    expect(round.player.attack).toBeNull()
    expect(round.opponent.health).toBe(100)
  })

  it('launches Tomas’s low rolling salt-crust wave and grants Echo on Kalaykay-Salo hit', () => {
    const round = createRound('Tomas', false, 'Kiko', 'saltpans')
    round.player.x = 300
    round.opponent.x = 560
    stepRound(round, ability, idleInput)
    advance(round, 18)
    expect(round.player.projectile?.move.name).toBe('Hila ng Asinan')
    advance(round, 24)
    expect(round.opponent.health).toBeLessThan(100)
    expect(round.opponent.x).toBeLessThan(560)

    const sweep = createRound('Tomas', false, 'Kiko', 'saltpans')
    sweep.player.x = 420
    sweep.opponent.x = 530
    sweep.player.charge = false
    stepRound(sweep, special, idleInput)
    advance(sweep, 22)
    expect(sweep.player.charge).toBe(true)
    expect(sweep.opponent.x).toBeGreaterThan(530)
  })

  it('reels rivals in with Dalisay’s Hila ng Bangin and vaults with Echo on Ligtas-Lubid', () => {
    const pull = createRound('Dalisay', false, 'Tala', 'canyon')
    pull.player.x = 400
    pull.opponent.x = 528
    stepRound(pull, ability, idleInput)
    advance(pull, 20)
    expect(pull.opponent.health).toBeLessThan(100)
    expect(pull.opponent.x).toBeLessThan(528)

    const vault = createRound('Dalisay', false, 'Tala', 'canyon')
    vault.player.x = 400
    vault.opponent.x = 532
    vault.player.charge = false
    stepRound(vault, special, idleInput)
    let peakedLift = 0
    for (let i = 0; i < 22; i++) {
      stepRound(vault, idleInput, idleInput)
      if (vault.player.lift > peakedLift) peakedLift = vault.player.lift
    }
    expect(peakedLift).toBeGreaterThan(20)
    expect(vault.player.charge).toBe(true)
  })

  it('blasts rivals back with Nardo’s Batingaw ng Bagyo shockwave and breaks guard with armored Tindig ng Parola', () => {
    const wave = createRound('Nardo', false, 'Ines', 'beacon')
    wave.player.x = 420
    wave.opponent.x = 530
    stepRound(wave, ability, idleInput)
    advance(wave, 22)
    expect(wave.opponent.health).toBeLessThan(100)
    expect(wave.opponent.x).toBeGreaterThan(560)

    const guardBreak = createRound('Nardo', false, 'Ines', 'beacon')
    guardBreak.player.x = 420
    guardBreak.opponent.x = 520
    stepRound(guardBreak, special, guard)
    advance(guardBreak, 20, idleInput, guard)
    expect(guardBreak.opponent.health).toBeLessThan(100)
    expect(guardBreak.opponent.stun).toBeGreaterThan(0)
  })

  it('hops lows with Echo via Pilar’s Usok ng Balete and deals bonus counter damage on Bayo ng Tanso', () => {
    const dash = createRound('Pilar', false, 'Ines', 'banyan')
    dash.player.x = 380
    dash.opponent.x = 530
    dash.player.charge = false
    stepRound(dash, ability, idleInput)
    let peakedLift = 0
    for (let i = 0; i < 20; i++) {
      stepRound(dash, idleInput, idleInput)
      if (dash.player.lift > peakedLift) peakedLift = dash.player.lift
    }
    expect(peakedLift).toBeGreaterThan(16)
    expect(dash.player.charge).toBe(true)

    const counter = createRound('Pilar', false, 'Ines', 'banyan')
    counter.player.x = 420
    counter.opponent.x = 515
    stepRound(counter, special, { ...idleInput, attack: 'heavy' })
    advance(counter, 18)
    expect(counter.opponent.health).toBeLessThanOrEqual(100 - fighters.Pilar.moves.special.damage - (fighters.Pilar.moves.special.counterBonus ?? 0))
  })

  it('opens low guard with Echo via Ramon’s Sinawali-Sigla and ripostes strikes with Salubong-Bahi', () => {
    const slash = createRound('Ramon', false, 'Lira', 'canefield')
    slash.player.x = 400
    slash.opponent.x = 515
    slash.player.charge = false
    stepRound(slash, ability, { ...idleInput, crouch: true, guard: true })
    advance(slash, 22, idleInput, { ...idleInput, crouch: true, guard: true })
    expect(slash.opponent.health).toBeLessThan(100)
    expect(slash.player.charge).toBe(true)

    const counter = createRound('Ramon', false, 'Lira', 'canefield')
    counter.player.x = 420
    counter.opponent.x = 495
    stepRound(counter, special, light)
    advance(counter, 12)
    expect(counter.opponent.health).toBeLessThan(100)
    expect(counter.player.health).toBe(100)
  })
})
