import type { ArcadeRecord } from './arcade'
import { fighters, roster, type FighterName } from './moves'
import { getFighterCareer, type CareerRecord } from './survival'
import { fighterTrialCount, isFighterMastered, TRIALS_PER_FIGHTER, type TrialProgress } from './trials'

export type FighterDossierRow = {
  name: FighterName
  role: string
  color: string
  wins: number
  kos: number
  parries: number
  bestSurvival: number
  arcadeCleared: boolean
  trialCount: number
  mastered: boolean
}

export type CareerDossier = {
  rankTitle: string
  totalWins: number
  totalKos: number
  totalParries: number
  arcadeClears: number
  arcadeCrowns: number
  totalFighters: number
  trialsCompleted: number
  trialsTotal: number
  bestSurvivalStreak: number
  bestSurvivalFighter: FighterName | null
  favoriteFighter: FighterName | null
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
  let totalWins = 0
  let totalKos = 0
  let totalParries = 0
  let trialsCompleted = 0
  let favoriteFighter: FighterName | null = null
  let favoriteWins = 0

  const rows: FighterDossierRow[] = roster.map((name) => {
    const c = getFighterCareer(career, name)
    const trialCount = fighterTrialCount(trials, name)
    const arcadeCleared = arcade.clearedFighters.includes(name)
    totalWins += c.wins
    totalKos += c.kos
    totalParries += c.parries
    trialsCompleted += trialCount
    if (c.wins > favoriteWins) {
      favoriteWins = c.wins
      favoriteFighter = name
    }
    return {
      name,
      role: fighters[name].role,
      color: fighters[name].color,
      wins: c.wins,
      kos: c.kos,
      parries: c.parries,
      bestSurvival: c.bestSurvival,
      arcadeCleared,
      trialCount,
      mastered: isFighterMastered(trials, name),
    }
  })

  const arcadeCrowns = arcade.clearedFighters.length
  return {
    rankTitle: resolveCareerRank(totalWins, arcadeCrowns, trialsCompleted, career.bestSurvivalStreak),
    totalWins,
    totalKos,
    totalParries,
    arcadeClears: arcade.clears,
    arcadeCrowns,
    totalFighters: roster.length,
    trialsCompleted,
    trialsTotal: roster.length * TRIALS_PER_FIGHTER,
    bestSurvivalStreak: career.bestSurvivalStreak,
    bestSurvivalFighter: career.bestSurvivalFighter,
    favoriteFighter,
    rows,
  }
}
