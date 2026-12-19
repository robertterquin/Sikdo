import type { ArcadeRecord } from './arcade'
import { fighters, roster, type FighterName } from './moves'
import { getFighterCareer, type CareerRecord } from './survival'
import { fighterTrialCount, isFighterMastered, TRIALS_PER_FIGHTER, type TrialProgress } from './trials'

export type FighterDossierRow = {
  name: FighterName
  role: string
  color: string
  matches: number
  wins: number
  winRate: number | null
  kos: number
  parries: number
  bestCombo: number
  bestSurvival: number
  arcadeCleared: boolean
  trialCount: number
  mastered: boolean
}

export type DossierMilestone = {
  id: string
  title: string
  detail: string
  progress: string
  unlocked: boolean
}

export type CareerDossier = {
  rankTitle: string
  totalMatches: number
  totalWins: number
  winRate: number | null
  totalKos: number
  totalParries: number
  bestCombo: number
  bestComboFighter: FighterName | null
  arcadeClears: number
  arcadeCrowns: number
  totalFighters: number
  trialsCompleted: number
  trialsTotal: number
  bestSurvivalStreak: number
  bestSurvivalFighter: FighterName | null
  favoriteFighter: FighterName | null
  milestones: DossierMilestone[]
  unlockedMilestones: number
  rows: FighterDossierRow[]
}

/** Computes a Filipino komiks mastery rank title from overall wins, arcade crowns, and trials. */
export function resolveCareerRank(totalWins: number, arcadeCrowns: number, trialsCompleted: number, bestSurvival: number): string {
  const score = totalWins + arcadeCrowns * 6 + trialsCompleted * 2 + bestSurvival * 2
  if (score >= 70 || (arcadeCrowns >= 5 && trialsCompleted >= 15)) return 'Alamat ng Kapuluan'
  if (score >= 38 || arcadeCrowns >= 3) return 'Dalubhasa sa Sikdo'
  if (score >= 16 || arcadeCrowns >= 1 || trialsCompleted >= 6) return 'Bantay ng Kapuluan'
  if (score >= 4) return 'Mandirigma'
  return 'Baguhan'
}

/** Aggregates all persisted career, arcade ladder, survival, and combo trial data into a roster dossier. */
export function buildCareerDossier(
  career: CareerRecord,
  arcade: ArcadeRecord,
  trials: TrialProgress,
): CareerDossier {
  let totalMatches = 0
  let totalWins = 0
  let totalKos = 0
  let totalParries = 0
  let trialsCompleted = 0
  let bestCombo = 0
  let bestComboFighter: FighterName | null = null
  let favoriteFighter: FighterName | null = null
  let favoriteMatches = 0
  let favoriteWins = 0

  const rows: FighterDossierRow[] = roster.map((name) => {
    const c = getFighterCareer(career, name)
    const trialCount = fighterTrialCount(trials, name)
    const arcadeCleared = arcade.clearedFighters.includes(name)
    totalMatches += c.matches
    totalWins += c.wins
    totalKos += c.kos
    totalParries += c.parries
    trialsCompleted += trialCount
    if (c.bestCombo > bestCombo) {
      bestCombo = c.bestCombo
      bestComboFighter = name
    }
    if (c.matches > favoriteMatches || (c.matches === favoriteMatches && c.wins > favoriteWins)) {
      favoriteMatches = c.matches
      favoriteWins = c.wins
      favoriteFighter = name
    }
    return {
      name,
      role: fighters[name].role,
      color: fighters[name].color,
      matches: c.matches,
      wins: c.wins,
      winRate: c.matches > 0 ? Math.round((c.wins / c.matches) * 100) : null,
      kos: c.kos,
      parries: c.parries,
      bestCombo: c.bestCombo,
      bestSurvival: c.bestSurvival,
      arcadeCleared,
      trialCount,
      mastered: isFighterMastered(trials, name),
    }
  })

  const arcadeCrowns = arcade.clearedFighters.length
  const rankTitle = resolveCareerRank(totalWins, arcadeCrowns, trialsCompleted, career.bestSurvivalStreak)
  const masteredCount = rows.filter(row => row.mastered).length
  const milestones: DossierMilestone[] = [
    {
      id: 'first-win',
      title: 'First Blood',
      detail: 'Win your first duel',
      progress: `${Math.min(totalWins, 1)}/1`,
      unlocked: totalWins >= 1,
    },
    {
      id: 'salag-virtuoso',
      title: 'SALAG! Virtuoso',
      detail: 'Land 15 perfect parries',
      progress: `${Math.min(totalParries, 15)}/15`,
      unlocked: totalParries >= 15,
    },
    {
      id: 'chain-weaver',
      title: 'Chain Weaver',
      detail: 'Land a 4+ hit combo',
      progress: `${Math.min(bestCombo, 4)}/4`,
      unlocked: bestCombo >= 4,
    },
    {
      id: 'arcade-champ',
      title: 'Island Challenger',
      detail: 'Clear Arcade Circuit',
      progress: `${Math.min(arcadeCrowns, 1)}/1`,
      unlocked: arcadeCrowns >= 1,
    },
    {
      id: 'survival-grit',
      title: 'Endless Grit',
      detail: 'Reach a 5-win Survival streak',
      progress: `${Math.min(career.bestSurvivalStreak, 5)}/5`,
      unlocked: career.bestSurvivalStreak >= 5,
    },
    {
      id: 'trial-scholar',
      title: 'Craft Scholar',
      detail: 'Complete 12 Combo Trials',
      progress: `${Math.min(trialsCompleted, 12)}/12`,
      unlocked: trialsCompleted >= 12,
    },
    {
      id: 'triple-master',
      title: 'Master of Arms',
      detail: 'Master the 4 core trials on 3 fighters',
      progress: `${Math.min(masteredCount, 3)}/3`,
      unlocked: masteredCount >= 3,
    },
    {
      id: 'island-legend',
      title: 'Alamat ng Kapuluan',
      detail: 'Reach the highest mastery rank',
      progress: rankTitle === 'Alamat ng Kapuluan' ? 'Earned' : rankTitle,
      unlocked: rankTitle === 'Alamat ng Kapuluan',
    },
  ]
  const unlockedMilestones = milestones.filter(m => m.unlocked).length

  return {
    rankTitle,
    totalMatches,
    totalWins,
    winRate: totalMatches > 0 ? Math.round((totalWins / totalMatches) * 100) : null,
    totalKos,
    totalParries,
    bestCombo,
    bestComboFighter,
    arcadeClears: arcade.clears,
    arcadeCrowns,
    totalFighters: roster.length,
    trialsCompleted,
    trialsTotal: roster.length * TRIALS_PER_FIGHTER,
    bestSurvivalStreak: career.bestSurvivalStreak,
    bestSurvivalFighter: career.bestSurvivalFighter,
    favoriteFighter,
    milestones,
    unlockedMilestones,
    rows,
  }
}
