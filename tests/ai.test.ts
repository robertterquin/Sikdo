import { describe, expect, it } from 'vitest'
import { archetypes, computeCpuInput, type Difficulty } from '../src/game/ai'
import { createRound, idleInput, sparringInput, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'

describe('archetype CPU AI & difficulty scaling', () => {
  it.each(roster)('defines a distinct archetype for %s and runs cleanly on every difficulty', name => {
    const profile = archetypes[name]
    expect(profile.idealMax).toBeGreaterThan(profile.idealMin)
    for (const diff of ['easy', 'normal', 'fierce'] as Difficulty[]) {
      const round = createRound('Lira', false, name === 'Lira' ? 'Dangal' : name)
      const input = sparringInput(round, diff)
      expect(input).toHaveProperty('move')
      expect(input).toHaveProperty('attack')
    }
  })

  it('has distinct preferred spacing across archetypes (Dangal zones further than Simo and Lira)', () => {
    expect(archetypes.Dangal.idealMax).toBeGreaterThan(archetypes.Lira.idealMax)
    expect(archetypes.Dangal.idealMin).toBeGreaterThan(archetypes.Simo.idealMax)
  })

  it('queues combo follow-ups on fierce difficulty after landing a light hit', () => {
    const round = createRound('Dangal', false, 'Lira')
    round.opponent.attack = {
      move: fighters.Lira.moves.light,
      x: round.opponent.x,
      facing: -1,
      age: fighters.Lira.moves.light.startup + 1,
      contact: 'hit',
      comboQueued: false,
    }
    let chained = 0
    for (let tick = 0; tick < 30; tick++) {
      round.elapsed = tick
      if (computeCpuInput(round, 'fierce').attack === 'heavy') chained++
    }
    expect(chained).toBeGreaterThan(20)
  })

  it('makes one combo decision per hit instead of retrying every frame', () => {
    const round = createRound('Dangal', false, 'Lira')
    const move = fighters.Lira.moves.light
    let confirms = 0
    for (let start = 0; start < 100; start++) {
      round.opponent.attackPattern = { move: 'light', repetitions: 1, startedAt: start }
      const inputs = new Set()
      for (let age = move.startup; age < move.startup + move.active + 4; age++) {
        round.elapsed = start + age + 1
        round.opponent.attack = { move, x: round.opponent.x, facing: -1, age, contact: 'hit', comboQueued: false }
        inputs.add(computeCpuInput(round, 'normal').attack)
      }
      expect(inputs.size).toBe(1)
      if (inputs.has('heavy')) confirms++
    }
    expect(confirms).toBeGreaterThan(30)
    expect(confirms).toBeLessThan(70)
  })

  it('answers standing and crouching guards with appropriate grounded moves', () => {
    const simoRound = createRound('Lira', false, 'Simo')
    simoRound.player.x = 460
    simoRound.opponent.x = 530
    simoRound.player.guarding = true
    let simoGrabbed = false
    for (let tick = 0; tick < 60; tick++) {
      simoRound.elapsed = tick
      if (computeCpuInput(simoRound, 'fierce').attack === 'ability') simoGrabbed = true
    }
    expect(simoGrabbed).toBe(true)

    const dangalRound = createRound('Lira', false, 'Dangal')
    dangalRound.player.x = 440
    dangalRound.opponent.x = 560
    dangalRound.player.guarding = true
    let dangalSweep = false
    let dangalOverhead = false
    for (let tick = 0; tick < 60; tick++) {
      dangalRound.elapsed = tick
      dangalRound.player.crouching = false
      const standingAnswer = computeCpuInput(dangalRound, 'fierce')
      if (standingAnswer.attack === 'light' && standingAnswer.crouch) dangalSweep = true
      expect(standingAnswer.attack).not.toBe('heavy')
      dangalRound.player.crouching = true
      if (computeCpuInput(dangalRound, 'fierce').attack === 'heavy') dangalOverhead = true
    }
    expect(dangalSweep).toBe(true)
    expect(dangalOverhead).toBe(true)
  })

  it.each(['Lira', 'Kiko', 'Mina'] as const)('lets %s jump in against a persistent crouch-block', name => {
    const round = createRound('Dangal', false, name)
    const crouchBlock = { ...idleInput, crouch: true, guard: true }
    let usedAirAttack = false
    for (let tick = 0; tick < 600 && round.player.health === 100; tick++) {
      stepRound(round, crouchBlock, computeCpuInput(round, 'normal'))
      if (round.opponent.attack?.move === fighters[name].moves.air) usedAirAttack = true
    }
    expect(usedAirAttack).toBe(true)
    expect(round.player.health).toBeLessThan(100)
  })

  it.each([false, true])('lets Aris finish a rival left at 1 HP by guard-break chip (crouch: %s)', crouch => {
    const round = createRound('Dangal', false, 'Aris')
    round.player.health = 1
    const block = { ...idleInput, crouch, guard: true }
    for (let tick = 0; tick < 600 && !round.result; tick++) {
      stepRound(round, block, computeCpuInput(round, 'normal'))
    }
    expect(round.result).toEqual({ winner: 'Aris', reason: 'knockout' })
  })

  it('defends incoming attacks far more reliably on fierce than on easy', () => {
    const countGuards = (difficulty: Difficulty) => {
      let guarded = 0
      for (let trial = 0; trial < 40; trial++) {
        const round = createRound('Lira', false, 'Dangal')
        round.player.x = 450 + (trial % 7) * 3
        round.opponent.x = 540
        stepRound(round, { ...idleInput, attack: 'heavy' })
        // Advance to late startup so both easy (slow) and fierce (fast) have reacted if they choose to
        while (round.player.attack && round.player.attack.age < fighters.Lira.moves.heavy.startup - 1) {
          round.player.attack.age++
        }
        if (computeCpuInput(round, difficulty).guard) guarded++
      }
      return guarded
    }
    expect(countGuards('fierce')).toBeGreaterThan(countGuards('easy'))
  })

  it('triggers Alingawngaw (Echo) when charged and the player stands inside the recorded strike zone', () => {
    const round = createRound('Lira', false, 'Dangal')
    round.player.x = 460
    round.opponent.x = 590
    round.opponent.charge = true
    round.opponent.latestStrike = {
      move: fighters.Dangal.moves.light,
      x: 560,
      facing: -1,
    }
    let echoed = false
    for (let tick = 0; tick < 100; tick += 10) {
      round.elapsed = tick
      if (computeCpuInput(round, 'fierce').echo) echoed = true
    }
    expect(echoed).toBe(true)
  })
})

describe('CPU reads repeated player attacks', () => {
  const jab = { ...idleInput, attack: 'light' } as const
  const sweep = { ...jab, crouch: true }
  const fight = () => {
    const round = createRound('Lira', false, 'Dangal')
    round.player.x = 450
    round.opponent.x = 550
    return round
  }
  const finishAttack = (round: ReturnType<typeof createRound>) => {
    while (round.player.attack) stepRound(round, idleInput)
  }

  it('recognizes Tala’s dive even when the airborne cast has its own startup', () => {
    const round = createRound('Tala', true, 'Dangal')
    stepRound(round, { ...idleInput, jump: true })
    for (let tick = 0; tick < 10; tick++) stepRound(round, idleInput)
    stepRound(round, { ...idleInput, attack: 'ability' })
    expect(round.player.attack?.move.startup).toBe(fighters.Tala.moves.ability.airStartup)
    round.player.attackPattern!.repetitions = 3
    for (let tick = 0; tick < 3; tick++) stepRound(round, idleInput)
    expect(computeCpuInput(round, 'normal').guard).toBe(true)
  })

  it('does not freeze on the ground in response to a learned high-only anti-air', () => {
    const round = fight()
    stepRound(round, { ...idleInput, crouch: true, attack: 'heavy' })
    round.player.attackPattern!.repetitions = 3
    for (let tick = 0; tick < fighters.Lira.moves.antiAir.startup; tick++) {
      stepRound(round, idleInput)
      expect(computeCpuInput(round, 'normal').guard).toBe(false)
    }
  })

  it('does not throw retreating swings from a gap the backstep makes unreachable', () => {
    const round = fight()
    const back = fighters.Dangal.moves.back
    const bodyGap = (fighters.Dangal.width + fighters.Lira.width) / 2
    const distance = bodyGap + back.reach + back.travel! / 2
    round.opponent.x = round.player.x + distance
    for (let tick = 0; tick < 420; tick++) {
      round.elapsed = tick
      const input = computeCpuInput(round, 'normal')
      expect(input.attack === 'heavy' && input.move === 1).toBe(false)
    }
  })

  it('reads repeated committed jabs sooner on higher difficulties', () => {
    const round = fight()
    stepRound(round, jab)
    stepRound(round, idleInput)
    expect(computeCpuInput(round, 'normal').guard).toBe(false)
    expect(computeCpuInput(round, 'fierce').guard).toBe(false)
    finishAttack(round)

    stepRound(round, jab)
    stepRound(round, idleInput)
    expect(round.player.attackPattern?.repetitions).toBe(2)
    expect(computeCpuInput(round, 'normal').guard).toBe(false)
    expect(computeCpuInput(round, 'fierce').guard).toBe(true)
    finishAttack(round)

    stepRound(round, jab)
    stepRound(round, idleInput)
    expect(round.player.attackPattern?.repetitions).toBe(3)
    expect(computeCpuInput(round, 'normal')).toMatchObject({ guard: true, crouch: false })
    expect(computeCpuInput(round, 'easy').guard).toBe(false)
  })

  it('crouch-blocks a learned sweep and relearns after a mix-up or a reset in pace', () => {
    const round = fight()
    for (let i = 0; i < 2; i++) {
      stepRound(round, sweep)
      finishAttack(round)
    }
    stepRound(round, sweep)
    for (let i = 0; i < 8; i++) stepRound(round, idleInput)
    // Fierce guarantees the correct read. Normal can miss even a learned sweep.
    expect(computeCpuInput(round, 'fierce')).toMatchObject({ guard: true, crouch: true })
    finishAttack(round)
    stepRound(round, jab)
    stepRound(round, idleInput)
    expect(round.player.attackPattern).toMatchObject({ move: 'light', repetitions: 1 })
    expect(computeCpuInput(round, 'normal').guard).toBe(false)
    finishAttack(round)

    for (let i = 0; i <= 120; i++) stepRound(round, idleInput)
    stepRound(round, jab)
    expect(round.player.attackPattern?.repetitions).toBe(1)
  })

  it('usually reads a repeated sweep on Normal but leaves openings for the player', () => {
    let blocked = 0
    for (let delay = 0; delay < 100; delay++) {
      const round = fight()
      round.elapsed = delay
      for (let i = 0; i < 2; i++) {
        stepRound(round, sweep)
        finishAttack(round)
      }
      stepRound(round, sweep)
      for (let i = 0; i < 8; i++) stepRound(round, idleInput)
      const response = computeCpuInput(round, 'normal')
      if (response.guard) {
        expect(response.crouch).toBe(true)
        blocked++
      }
    }
    expect(blocked).toBeGreaterThan(65)
    expect(blocked).toBeLessThan(100)
  })

  it('answers repeated blocked jabs with a fast counter and gives up space when the gap is too short', () => {
    const round = fight()
    const block = { ...idleInput, guard: true }
    for (let i = 0; i < 2; i++) {
      stepRound(round, jab)
      finishAttack(round)
    }
    stepRound(round, jab, block)
    let fastCounter = false
    while (round.player.attack && round.player.attack.age < 18) {
      stepRound(round, idleInput, block)
      const answer = computeCpuInput(round, 'fierce')
      if (round.opponent.stun <= 1 && answer.attack === 'light') fastCounter = true
    }
    expect(fastCounter).toBe(true)
    expect(computeCpuInput(round, 'normal')).toMatchObject({ move: 1, attack: null })
  })

  // 20 fighters × 19 rivals × 3 difficulties now simulate 1,140 complete rounds.
  it('gives a basic mix of attacks a fighting chance on Normal, between Easy and Fierce', { timeout: 15_000 }, () => {
    // The same player approaches and mixes light, heavy, skill and low inputs
    // every 19–34 ticks. No frame-perfect counters or access to the CPU's intent.
    const winRate = (difficulty: Difficulty) => {
      let wins = 0
      let rounds = 0
      for (const [i, player] of roster.entries()) {
        for (const [j, rival] of roster.entries()) {
          if (player === rival) continue
          const r = createRound(player, false, rival)
          const reach = fighters[player].moves.light.reach + (fighters[player].width + fighters[rival].width) / 2
          let seed = i * 170 + j * 10 + 517
          const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
          let nextAttack = Math.round(random() * 18)
          for (let tick = 0; tick < 4500 && !r.result; tick++) {
            const gap = Math.abs(r.player.x - r.opponent.x)
            const input = { ...idleInput }
            if (tick >= nextAttack && gap <= reach + 10) {
              const choice = random()
              input.attack = choice < .48 ? 'light' : choice < .85 ? 'heavy' : 'ability'
              input.crouch = random() < .24
              nextAttack = tick + 19 + Math.floor(random() * 16)
            } else if (gap > reach - 22) {
              input.move = r.opponent.x > r.player.x ? 1 : -1
            }
            stepRound(r, input, r.hitstop ? idleInput : sparringInput(r, difficulty))
          }
          if (r.result?.winner === player) wins++
          rounds++
        }
      }
      return wins / rounds
    }
    const normal = winRate('normal')
    expect(normal).toBeGreaterThan(.35)
    expect(normal).toBeLessThan(.70)
    expect(winRate('easy')).toBeGreaterThan(normal + .15)
    expect(winRate('fierce')).toBeLessThan(normal - .15)
  })

  it('keeps all fighters competitive in a full AI-vs-AI round-robin with no undefeated outliers', () => {
    const wins: Record<string, number> = Object.fromEntries(roster.map(n => [n, 0]))
    const games: Record<string, number> = Object.fromEntries(roster.map(n => [n, 0]))
    for (const a of roster) {
      for (const b of roster) {
        if (a === b) continue
        const r = createRound(a, false, b)
        for (let t = 0; t < 3600 && !r.result; t++) {
          const inA = computeCpuInput({ ...r, player: r.opponent, opponent: r.player }, 'normal')
          const inB = computeCpuInput(r, 'normal')
          stepRound(r, inA, inB)
        }
        games[a]++
        games[b]++
        if (r.result?.winner === a) wins[a]++
        else if (r.result?.winner === b) wins[b]++
        else {
          wins[a] += .5
          wins[b] += .5
        }
      }
    }
    for (const name of roster) {
      const rate = wins[name] / games[name]
      expect(rate, `${name} AI round-robin win rate`).toBeGreaterThanOrEqual(.22)
      expect(rate, `${name} AI round-robin win rate`).toBeLessThanOrEqual(.84)
    }
  })
})

describe('CPU Sukdulan decisions', () => {
  it.each(roster)('%s waits for a legal opening at low health', name => {
    const r = createRound(name === 'Lira' ? 'Dangal' : 'Lira', false, name)
    const cpu = r.opponent
    cpu.x = r.player.x + 95
    const attempts = () => {
      for (let t = 0; t < 520; t++) {
        r.elapsed = t
        if (computeCpuInput(r, 'fierce').sukdulan) return true
      }
      return false
    }
    expect(attempts()).toBe(false)
    cpu.health = 40
    expect(attempts()).toBe(true)
    cpu.x = r.player.x + 420
    expect(attempts()).toBe(false)
    cpu.x = r.player.x + 95
    cpu.sukdulanSpent = true
    expect(attempts()).toBe(false)
  })
})

it('uses an earned net catch and salt slowdown to close with a paddle or rake', () => {
  for (const name of ['Kiko', 'Tomas'] as const) {
    const r = createRound('Lira', false, name)
    const cpu = r.opponent
    cpu.x = r.player.x + 110
    r.elapsed = 12
    if (name === 'Kiko') cpu.passiveTicks = 25
    else cpu.field = { kind: 'salt', x: r.player.x, age: 8, duration: 120, facing: -1 }
    expect(computeCpuInput(r, 'normal').attack).toBe('light')
  }
})

it('evades or techs Simo throws instead of freezing in standing guard', () => {
  const r = createRound('Simo', false, 'Lira')
  r.player.x = 460
  r.opponent.x = 530
  const grab = fighters.Simo.moves.ability
  r.player.attack = { move: grab, age: grab.startup - 2, x: r.player.x, facing: 1, contact: null, comboQueued: false }
  r.player.attackPattern = { move: 'ability', repetitions: 4, startedAt: 1 }
  r.elapsed = 20
  const input = computeCpuInput(r, 'fierce')
  expect(input.guard).toBe(false)
  expect(input.attack === 'ability' || input.jump || input.dash !== 0).toBe(true)
})

it('defends against Nardo bell aftershock and Mina floor trip thread', () => {
  const aftershock = fighters.Nardo.moves.ability.aftershock!
  let bellBlocks = 0
  for (let x = 500; x < 700; x += 10) {
    const bellRound = createRound('Nardo', false, 'Dangal')
    bellRound.opponent.x = x
    bellRound.player.field = { kind: 'bell', x, facing: 1, age: aftershock.startup - 1, duration: 60 }
    const input = computeCpuInput(bellRound, 'fierce')
    if (input.guard && input.crouch) bellBlocks++
  }
  expect(bellBlocks).toBeGreaterThanOrEqual(8)

  let threadJumps = 0
  for (let x = 500; x < 700; x += 10) {
    const threadRound = createRound('Mina', false, 'Dangal')
    threadRound.player.x = x - 180
    threadRound.opponent.x = x
    threadRound.player.field = { kind: 'thread', x: x - 48, facing: 1, age: 10, duration: 240 }
    if (computeCpuInput(threadRound, 'fierce').jump) threadJumps++
  }
  expect(threadJumps).toBeGreaterThanOrEqual(8)
})

it('uses Mina/Ramon counter stances, Belen banked heat, Guard Break defense, and stable moving-Echo guard', () => {
  // Mina lays Habi ng Tadhana trip thread in mid-range and uses Balik-Sikdo counter-stance under pressure.
  let minaCountered = false
  let ramonCountered = false
  for (let x = 400; x <= 620; x += 7) {
    const rm = createRound('Lira', false, 'Mina')
    rm.player.x = x
    rm.opponent.x = x + 95
    rm.player.attack = { move: fighters.Lira.moves.heavy, x, facing: 1, age: fighters.Lira.moves.heavy.startup - 3, contact: null, comboQueued: false }
    if (computeCpuInput(rm, 'fierce').attack === 'ability') minaCountered = true

    const rr = createRound('Lira', false, 'Ramon')
    rr.player.x = x
    rr.opponent.x = x + 95
    rr.player.attack = { move: fighters.Lira.moves.heavy, x, facing: 1, age: fighters.Lira.moves.heavy.startup - 3, contact: null, comboQueued: false }
    const rIn = computeCpuInput(rr, 'fierce')
    if (rIn.attack === 'ability' && rIn.crouch) ramonCountered = true
  }
  expect(minaCountered).toBe(true)
  expect(ramonCountered).toBe(true)

  // Fierce CPU actively counters/evades Guard Breaks instead of passively eating block shatter.
  let activeGuardBreakDefense = 0
  for (let x = 360; x <= 560; x += 20) {
    const r = createRound('Belen', false, 'Lira')
    r.player.x = x
    r.opponent.x = x + 95
    const slam = fighters.Belen.moves.ability
    r.player.attack = { move: slam, x, facing: 1, age: slam.startup - 7, contact: null, comboQueued: false }
    r.player.attackPattern = { move: 'ability', repetitions: 3, startedAt: 1 }
    const inp = computeCpuInput(r, 'fierce')
    if (inp.attack === 'light' || inp.dash !== 0 || inp.jump) activeGuardBreakDefense++
  }
  expect(activeGuardBreakDefense).toBeGreaterThanOrEqual(5)

  // Moving Echo guard decision stays consistent across windup ticks (no flickering).
  const re = createRound('Lira', false, 'Dangal')
  re.player.x = 400
  re.opponent.x = 510
  const move = fighters.Lira.moves.forward
  const decisions = new Set<boolean>()
  for (let age = 1; age < move.startup; age++) {
    re.player.echo = { move, x: 400, facing: 1, age, contact: null, comboQueued: false }
    decisions.add(computeCpuInput(re, 'normal').guard)
  }
  expect(decisions.size).toBe(1)
})
