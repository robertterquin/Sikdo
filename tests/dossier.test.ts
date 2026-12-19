import { describe, expect, it } from 'vitest'
import { emptyArcadeRecord, type ArcadeRecord } from '../src/game/arcade'
import { buildCareerDossier, resolveCareerRank } from '../src/game/dossier'
import { roster } from '../src/game/moves'
import { emptyCareerRecord, recordCareerMatch, recordSurvivalStreak } from '../src/game/survival'
import { markTrialComplete, type TrialProgress } from '../src/game/trials'

describe('career dossier aggregation (Talaan ng Mandirigma)', () => {
  it('builds a zeroed starter dossier across all fighters with Baguhan rank', () => {
    const dossier = buildCareerDossier(emptyCareerRecord(), emptyArcadeRecord(), {})
    expect(dossier.rankTitle).toBe('Baguhan')
    expect(dossier.totalMatches).toBe(0)
    expect(dossier.totalWins).toBe(0)
    expect(dossier.winRate).toBeNull()
    expect(dossier.bestCombo).toBe(0)
    expect(dossier.bestComboFighter).toBeNull()
    expect(dossier.arcadeCrowns).toBe(0)
    expect(dossier.trialsCompleted).toBe(0)
    expect(dossier.trialsTotal).toBe(roster.length * 5)
    expect(dossier.favoriteFighter).toBeNull()
    expect(dossier.milestones).toHaveLength(8)
    expect(dossier.unlockedMilestones).toBe(0)
    expect(dossier.rows).toHaveLength(roster.length)
  })

  it('aggregates matches, win rates, KOs, parries, best combos, crowns, survival, and trials accurately', () => {
    let career = emptyCareerRecord()
    career = recordCareerMatch(career, 'Lira', true, true, 4, 5)
    career = recordCareerMatch(career, 'Lira', true, false, 3, 4)
    career = recordCareerMatch(career, 'Lira', false, false, 1, 2)
    career = recordCareerMatch(career, 'Simo', true, true, 1, 7)
    career = recordSurvivalStreak(career, 'Lira', 6)

    const arcade: ArcadeRecord = {
      bestStreak: 5,
      clears: 2,
      clearedFighters: ['Lira', 'Dangal'],
    }

    let trials: TrialProgress = {}
    trials = markTrialComplete(trials, 'Lira', 'target').progress
    trials = markTrialComplete(trials, 'Lira', 'skill').progress
    trials = markTrialComplete(trials, 'Lira', 'echo').progress
    trials = markTrialComplete(trials, 'Lira', 'trait').progress
    trials = markTrialComplete(trials, 'Simo', 'target').progress

    const dossier = buildCareerDossier(career, arcade, trials)
    expect(dossier.totalMatches).toBe(4)
    expect(dossier.totalWins).toBe(3)
    expect(dossier.winRate).toBe(75)
    expect(dossier.totalKos).toBe(2)
    expect(dossier.totalParries).toBe(9)
    expect(dossier.bestCombo).toBe(7)
    expect(dossier.bestComboFighter).toBe('Simo')
    expect(dossier.arcadeClears).toBe(2)
    expect(dossier.arcadeCrowns).toBe(2)
    expect(dossier.trialsCompleted).toBe(5)
    expect(dossier.bestSurvivalStreak).toBe(6)
    expect(dossier.bestSurvivalFighter).toBe('Lira')
    expect(dossier.favoriteFighter).toBe('Lira')
    expect(dossier.rankTitle).toBe('Bantay ng Kapuluan')
    expect(dossier.milestones).toHaveLength(8)
    expect(dossier.milestones.filter(m => m.unlocked).map(m => m.id)).toEqual([
      'first-win',
      'chain-weaver',
      'arcade-champ',
      'survival-grit',
    ])
    expect(dossier.unlockedMilestones).toBe(4)

    const liraRow = dossier.rows.find(r => r.name === 'Lira')!
    expect(liraRow.matches).toBe(3)
    expect(liraRow.wins).toBe(2)
    expect(liraRow.winRate).toBe(67)
    expect(liraRow.bestCombo).toBe(5)
    expect(liraRow.arcadeCleared).toBe(true)
    expect(liraRow.trialCount).toBe(4)
    expect(liraRow.mastered).toBe(true)
    expect(liraRow.bestSurvival).toBe(6)

    const simoRow = dossier.rows.find(r => r.name === 'Simo')!
    expect(simoRow.matches).toBe(1)
    expect(simoRow.winRate).toBe(100)
    expect(simoRow.bestCombo).toBe(7)
    expect(simoRow.arcadeCleared).toBe(false)
    expect(simoRow.trialCount).toBe(1)
    expect(simoRow.mastered).toBe(false)
  })

  it('scales Filipino mastery ranks cleanly up to Alamat ng Kapuluan', () => {
    expect(resolveCareerRank(0, 0, 0, 0)).toBe('Baguhan')
    expect(resolveCareerRank(5, 0, 0, 0)).toBe('Mandirigma')
    expect(resolveCareerRank(4, 1, 3, 2)).toBe('Bantay ng Kapuluan')
    expect(resolveCareerRank(12, 3, 9, 5)).toBe('Dalubhasa sa Sikdo')
    expect(resolveCareerRank(30, 5, 18, 10)).toBe('Alamat ng Kapuluan')
  })
})
