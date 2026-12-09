import { describe, expect, it } from 'vitest'
import {
  advanceArcadeRun,
  applyRunToRecord,
  createArcadeRun,
  currentArcadeBout,
  emptyArcadeRecord,
  escalateDifficulty,
  retryArcadeBout,
} from '../src/game/arcade'
import { roster } from '../src/game/moves'
import { stageIds } from '../src/game/stages'

describe('arcade ladder mode', () => {
  it.each(roster)('builds a 5-arena gauntlet for %s covering all 5 stages with no self-matches or back-to-back repeats', player => {
    const run = createArcadeRun(player, 'normal')
    expect(run.bouts.length).toBe(stageIds.length)
    expect(run.bouts.map(b => b.stage)).toEqual(stageIds)

    run.bouts.forEach((bout, index) => {
      expect(bout.rival).not.toBe(player)
      if (index > 0) expect(bout.rival).not.toBe(run.bouts[index - 1].rival)
      expect(bout.final).toBe(index === stageIds.length - 1)
    })

    // With 10 playable fighters, all 5 gauntlet rivals are unique
    expect(new Set(run.bouts.map(b => b.rival)).size).toBe(stageIds.length)

    // Final bout escalates CPU difficulty
    expect(run.bouts[0].difficulty).toBe('normal')
    expect(run.bouts[run.bouts.length - 1].difficulty).toBe('fierce')
  })

  it('tracks win streaks, retries, full gauntlet completion, and persistent records', () => {
    let run = createArcadeRun('Sela', 'easy')
    let record = emptyArcadeRecord()

    // Win bouts 1 and 2
    run = advanceArcadeRun(run)
    run = advanceArcadeRun(run)
    expect(run.index).toBe(2)
    expect(run.streak).toBe(2)
    expect(currentArcadeBout(run).stage).toBe(stageIds[2])

    // Lose and retry bout 3 -> resets active streak, increments continues, stays on bout 3
    record = applyRunToRecord(record, run)
    expect(record.bestStreak).toBe(2)
    expect(record.clears).toBe(0)

    run = retryArcadeBout(run)
    expect(run.index).toBe(2)
    expect(run.streak).toBe(0)
    expect(run.continues).toBe(1)

    // Win remaining 3 bouts to clear the ladder
    run = advanceArcadeRun(run)
    run = advanceArcadeRun(run)
    run = advanceArcadeRun(run)
    expect(run.status).toBe('cleared')
    expect(run.streak).toBe(3)

    record = applyRunToRecord(record, run)
    expect(record.bestStreak).toBe(3)
    expect(record.clears).toBe(1)
    expect(record.clearedFighters).toContain('Sela')
  })

  it('escalates difficulty tiers cleanly', () => {
    expect(escalateDifficulty('easy')).toBe('normal')
    expect(escalateDifficulty('normal')).toBe('fierce')
    expect(escalateDifficulty('fierce')).toBe('fierce')
  })

  it('features all 10 fighters across the cast of Arcade gauntlets', () => {
    const seenRivals = new Set<string>()
    for (const player of roster) {
      const run = createArcadeRun(player, 'normal')
      for (const bout of run.bouts) seenRivals.add(bout.rival)
    }
    expect(seenRivals.size).toBe(roster.length)
  })
})
