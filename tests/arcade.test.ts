import { describe, expect, it } from 'vitest'
import {
  advanceArcadeRun,
  applyRunToRecord,
  ARCADE_CIRCUIT_LENGTH,
  createArcadeRun,
  currentArcadeBout,
  emptyArcadeRecord,
  retryArcadeBout,
} from '../src/game/arcade'
import { defaultRival, roster } from '../src/game/moves'
import { homeStageFor, stageIds } from '../src/game/stages'

describe('arcade ladder mode', () => {
  it.each(roster)('builds a crisp 8-bout archipelago circuit for %s with unique rivals and arenas', player => {
    const run = createArcadeRun(player, 'normal')
    const expectedBouts = Math.min(ARCADE_CIRCUIT_LENGTH, stageIds.length)
    expect(run.bouts.length).toBe(expectedBouts)
    expect(new Set(run.bouts.map(b => b.stage)).size).toBe(expectedBouts)
    expect(run.bouts[0].stage).toBe(homeStageFor(player))

    run.bouts.forEach((bout, index) => {
      expect(bout.rival).not.toBe(player)
      if (index > 0) expect(bout.rival).not.toBe(run.bouts[index - 1].rival)
      expect(bout.final).toBe(index === expectedBouts - 1)
      if (index > 0) expect(bout.stage).toBe(homeStageFor(bout.rival))
    })

    expect(new Set(run.bouts.map(b => b.rival)).size).toBe(expectedBouts)

    expect(run.bouts.at(-1)?.rival).toBe(defaultRival(player))
  })

  it('tracks win streaks, retries, full gauntlet completion, and persistent records', () => {
    let run = createArcadeRun('Sela', 'easy')
    let record = emptyArcadeRecord()

    // Win bouts 1 and 2
    run = advanceArcadeRun(run)
    run = advanceArcadeRun(run)
    expect(run.index).toBe(2)
    expect(run.streak).toBe(2)
    expect(currentArcadeBout(run)).toBe(run.bouts[2])

    // Lose and retry bout 3 -> resets active streak, increments continues, stays on bout 3
    record = applyRunToRecord(record, run)
    expect(record.bestStreak).toBe(2)
    expect(record.clears).toBe(0)

    run = retryArcadeBout(run)
    expect(run.index).toBe(2)
    expect(run.streak).toBe(0)
    expect(run.continues).toBe(1)

    const remaining = run.bouts.length - run.index
    for (let i = 0; i < remaining; i++) run = advanceArcadeRun(run)
    expect(run.status).toBe('cleared')
    expect(run.streak).toBe(remaining)

    record = applyRunToRecord(record, run)
    expect(record.bestStreak).toBe(remaining)
    expect(record.clears).toBe(1)
    expect(record.clearedFighters).toContain('Sela')
  })

  it.each(['easy', 'normal', 'fierce'] as const)('keeps %s through the signature rival and retries', difficulty => {
    let run = createArcadeRun('Lira', difficulty)
    while (!currentArcadeBout(run).final) {
      expect(currentArcadeBout(run).difficulty).toBe(difficulty)
      run = advanceArcadeRun(run)
    }
    expect(currentArcadeBout(run).difficulty).toBe(difficulty)
    expect(currentArcadeBout(retryArcadeBout(run)).difficulty).toBe(difficulty)
  })

  it('features every fighter and arena across the cast of Arcade circuits', () => {
    const seenRivals = new Set<string>()
    const seenStages = new Set<string>()
    for (const player of roster) {
      const run = createArcadeRun(player, 'normal')
      for (const bout of run.bouts) {
        seenRivals.add(bout.rival)
        seenStages.add(bout.stage)
      }
    }
    expect(seenRivals.size).toBe(roster.length)
    expect(seenStages.size).toBe(stageIds.length)
  })
})
