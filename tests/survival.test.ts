import { describe, expect, it } from 'vitest'
import {
  advanceSurvivalRun,
  createSurvivalRun,
  emptyCareerRecord,
  getFighterCareer,
  recordCareerMatch,
  recordSurvivalStreak,
  survivalDifficultyForBout,
} from '../src/game/survival'
import { homeStageFor, stageIds } from '../src/game/stages'

describe('Survival endless gauntlet & career mastery records', () => {
  it('starts on the fighter’s home arena and visits all arenas before repeating', () => {
    let run = createSurvivalRun('Mina')
    expect(run.stage).toBe(homeStageFor('Mina'))
    const firstArena = run.stage
    const seen = new Set()
    for (const _ of stageIds) {
      seen.add(run.stage)
      run = advanceSurvivalRun(run, 50)
    }
    expect(seen).toEqual(new Set(stageIds))
    expect(run.stage).toBe(firstArena)
  })

  it('ramps difficulty smoothly, cycles rivals without mirror matches, and carries partial HP recovery', () => {
    expect(survivalDifficultyForBout(1)).toBe('easy')
    expect(survivalDifficultyForBout(3)).toBe('normal')
    expect(survivalDifficultyForBout(6)).toBe('fierce')

    let run = createSurvivalRun('Lira')
    expect(run.bout).toBe(1)
    expect(run.carryHealth).toBe(100)
    expect(run.rival).not.toBe('Lira')

    const seenRivals = new Set<string>([run.rival])
    run = advanceSurvivalRun(run, 42)
    expect(run.bout).toBe(2)
    expect(run.wins).toBe(1)
    expect(run.carryHealth).toBe(70)
    expect(run.lastHealed).toBe(28)
    expect(run.rival).not.toBe('Lira')
    seenRivals.add(run.rival)

    // Healing caps cleanly at 100 HP
    run = advanceSurvivalRun(run, 92)
    expect(run.carryHealth).toBe(100)
    expect(run.lastHealed).toBe(8)
    expect(run.difficulty).toBe('normal')
    expect(seenRivals.size).toBe(2)
  })

  it('tracks persistent per-fighter matches, wins, KOs, parries, best combo, and Survival streak', () => {
    let record = emptyCareerRecord()
    record = recordCareerMatch(record, 'Sela', true, true, 3, 5)
    record = recordCareerMatch(record, 'Sela', true, false, 1, 3)
    record = recordCareerMatch(record, 'Sela', false, false, 2, 7)
    record = recordSurvivalStreak(record, 'Sela', 4)
    record = recordSurvivalStreak(record, 'Dangal', 7)

    expect(getFighterCareer(record, 'Sela')).toEqual({
      matches: 3,
      wins: 2,
      kos: 1,
      parries: 6,
      bestCombo: 7,
      bestSurvival: 4,
    })
    expect(record.bestSurvivalStreak).toBe(7)
    expect(record.bestSurvivalFighter).toBe('Dangal')

    // Hydrates legacy persisted records that lacked matches/bestCombo safely
    const legacy = {
      bestSurvivalStreak: 2,
      bestSurvivalFighter: 'Lira',
      fighters: { Lira: { wins: 3, kos: 2, parries: 5, bestSurvival: 2 } },
    } as unknown as typeof record
    expect(getFighterCareer(legacy, 'Lira')).toEqual({
      matches: 3,
      wins: 3,
      kos: 2,
      parries: 5,
      bestCombo: 0,
      bestSurvival: 2,
    })
  })
})
