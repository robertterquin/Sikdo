import type { Difficulty } from './ai'
import { MAX_HEALTH } from './combat'
import { roster, type FighterName } from './moves'
import { homeStageFor, stageIds, type StageId } from './stages'

export type SurvivalRun = {
  player: FighterName
  bout: number
  wins: number
  carryHealth: number
  lastHealed: number
  rival: FighterName
  stage: StageId
  difficulty: Difficulty
}

export type FighterCareer = {
  matches: number
  wins: number
  kos: number
  parries: number
  bestCombo: number
  bestSurvival: number
}

export type CareerRecord = {
  bestSurvivalStreak: number
  bestSurvivalFighter: FighterName | null
  fighters: Partial<Record<FighterName, FighterCareer>>
}

const STORAGE_KEY = 'sikdo:career'
const RECOVERY_PER_WIN = 28

export function survivalDifficultyForBout(bout: number): Difficulty {
  if (bout <= 2) return 'easy'
  if (bout <= 5) return 'normal'
  return 'fierce'
}

function nextSurvivalRival(player: FighterName, boutIndex: number): FighterName {
  const pool = roster.filter(name => name !== player)
  const playerOffset = Math.max(0, roster.indexOf(player))
  return pool[(boutIndex + playerOffset) % pool.length]
}

export function createSurvivalRun(player: FighterName): SurvivalRun {
  return {
    player,
    bout: 1,
    wins: 0,
    carryHealth: MAX_HEALTH,
    lastHealed: 0,
    rival: nextSurvivalRival(player, 0),
    stage: homeStageFor(player),
    difficulty: survivalDifficultyForBout(1),
  }
}

/** Advances an endless survival run after a win, carrying over remaining HP + a partial recovery bonus. */
export function advanceSurvivalRun(run: SurvivalRun, remainingHealth: number): SurvivalRun {
  const clamped = Math.max(1, Math.min(MAX_HEALTH, Math.round(remainingHealth)))
  const recovered = Math.min(MAX_HEALTH, clamped + RECOVERY_PER_WIN)
  const nextBout = run.bout + 1
  return {
    player: run.player,
    bout: nextBout,
    wins: run.wins + 1,
    carryHealth: recovered,
    lastHealed: recovered - clamped,
    rival: nextSurvivalRival(run.player, nextBout - 1),
    stage: stageIds[(stageIds.indexOf(run.stage) + 1) % stageIds.length],
    difficulty: survivalDifficultyForBout(nextBout),
  }
}

export function emptyCareerRecord(): CareerRecord {
  return { bestSurvivalStreak: 0, bestSurvivalFighter: null, fighters: {} }
}

export function getFighterCareer(record: CareerRecord, fighter: FighterName): FighterCareer {
  const saved = record.fighters[fighter] as Partial<FighterCareer> | undefined
  const wins = saved?.wins ?? 0
  return {
    matches: Math.max(saved?.matches ?? 0, wins),
    wins,
    kos: saved?.kos ?? 0,
    parries: saved?.parries ?? 0,
    bestCombo: saved?.bestCombo ?? 0,
    bestSurvival: saved?.bestSurvival ?? 0,
  }
}

export function recordCareerMatch(
  record: CareerRecord,
  fighter: FighterName,
  won: boolean,
  koWin: boolean,
  parries: number,
  maxCombo = 0,
): CareerRecord {
  const prev = getFighterCareer(record, fighter)
  const next: FighterCareer = {
    matches: prev.matches + 1,
    wins: prev.wins + (won ? 1 : 0),
    kos: prev.kos + (won && koWin ? 1 : 0),
    parries: prev.parries + Math.max(0, parries),
    bestCombo: Math.max(prev.bestCombo, Math.max(0, Math.round(maxCombo))),
    bestSurvival: prev.bestSurvival,
  }
  return {
    ...record,
    fighters: { ...record.fighters, [fighter]: next },
  }
}

export function recordSurvivalStreak(record: CareerRecord, fighter: FighterName, wins: number): CareerRecord {
  const prev = getFighterCareer(record, fighter)
  const bestFighter = Math.max(prev.bestSurvival, wins)
  const beatGlobal = wins > record.bestSurvivalStreak
  return {
    bestSurvivalStreak: beatGlobal ? wins : record.bestSurvivalStreak,
    bestSurvivalFighter: beatGlobal ? fighter : record.bestSurvivalFighter,
    fighters: {
      ...record.fighters,
      [fighter]: { ...prev, bestSurvival: bestFighter },
    },
  }
}

export function loadCareerRecord(): CareerRecord {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null
    if (!raw) return emptyCareerRecord()
    const parsed = JSON.parse(raw) as Partial<CareerRecord>
    return {
      bestSurvivalStreak: typeof parsed.bestSurvivalStreak === 'number' ? parsed.bestSurvivalStreak : 0,
      bestSurvivalFighter: typeof parsed.bestSurvivalFighter === 'string' && roster.includes(parsed.bestSurvivalFighter as FighterName)
        ? parsed.bestSurvivalFighter as FighterName
        : null,
      fighters: parsed.fighters && typeof parsed.fighters === 'object' ? parsed.fighters : {},
    }
  } catch {
    return emptyCareerRecord()
  }
}

export function saveCareerRecord(record: CareerRecord) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}
