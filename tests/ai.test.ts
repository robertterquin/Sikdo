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

  it('breaks turtling guards with archetype tools (Simo Karga throw vs Dangal overhead)', () => {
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
    let dangalOverhead = false
    for (let tick = 0; tick < 60; tick++) {
      dangalRound.elapsed = tick
      if (computeCpuInput(dangalRound, 'fierce').attack === 'heavy') dangalOverhead = true
    }
    expect(dangalOverhead).toBe(true)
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
