import type { Difficulty } from './ai'
import { defaultRival, roster, type FighterName } from './moves'
import { stageIds, type StageId } from './stages'

export type ArcadeBout = {
  rival: FighterName
  stage: StageId
  difficulty: Difficulty
  final: boolean
}

export type ArcadeRun = {
  player: FighterName
  baseDifficulty: Difficulty
  bouts: readonly ArcadeBout[]
  index: number
  streak: number
  continues: number
  status: 'active' | 'cleared'
}

export type ArcadeRecord = {
  bestStreak: number
  clears: number
  clearedFighters: FighterName[]
}

const STORAGE_KEY = 'sikdo:arcade'

export function escalateDifficulty(difficulty: Difficulty): Difficulty {
  if (difficulty === 'easy') return 'normal'
  return 'fierce'
}

/**
 * Builds a 5-arena Philippine gauntlet across every stage in `stageIds`.
 * Works seamlessly today (5 fighters) and automatically pulls 5 unique rivals as the roster grows.
 */
export function createArcadeRun(player: FighterName, baseDifficulty: Difficulty): ArcadeRun {
  const signatureRival = defaultRival(player)
  const others = roster.filter(name => name !== player && name !== signatureRival)
  // Pick 4 distinct rivals spread across both classic and newer fighters using player-indexed rotation,
  // culminating in the fighter's signature rival in the Final Bout.
  const playerOffset = Math.max(0, roster.indexOf(player))
  const picked: FighterName[] = []
  if (others.length >= stageIds.length - 1) {
    const start = (playerOffset * 3) % others.length
    const step = 2
    for (let i = 0; picked.length < stageIds.length - 1 && i < others.length * 2; i++) {
      const candidate = others[(start + i * step) % others.length]
      if (!picked.includes(candidate)) picked.push(candidate)
    }
  }
  const orderedRivals: FighterName[] = picked.length >= stageIds.length - 1
    ? [...picked, signatureRival]
    : [signatureRival, ...others, signatureRival]

  const bouts: ArcadeBout[] = stageIds.map((stage, index) => {
    const final = index === stageIds.length - 1
    return {
      rival: orderedRivals[index % orderedRivals.length],
      stage,
      difficulty: final ? escalateDifficulty(baseDifficulty) : baseDifficulty,
      final,
    }
  })

  return {
    player,
    baseDifficulty,
    bouts,
    index: 0,
    streak: 0,
    continues: 0,
    status: 'active',
  }
}

export function currentArcadeBout(run: ArcadeRun): ArcadeBout {
  return run.bouts[Math.min(run.index, run.bouts.length - 1)]
}

/** Advances the gauntlet after the player wins the current bout. */
export function advanceArcadeRun(run: ArcadeRun): ArcadeRun {
  if (run.status === 'cleared') return run
  const streak = run.streak + 1
  const nextIndex = run.index + 1
  if (nextIndex >= run.bouts.length) {
    return { ...run, streak, status: 'cleared' }
  }
  return { ...run, index: nextIndex, streak }
}

/** Records a retry on the current bout after a loss (resets current win streak). */
export function retryArcadeBout(run: ArcadeRun): ArcadeRun {
  return { ...run, streak: 0, continues: run.continues + 1 }
}

export function emptyArcadeRecord(): ArcadeRecord {
  return { bestStreak: 0, clears: 0, clearedFighters: [] }
}

export function applyRunToRecord(record: ArcadeRecord, run: ArcadeRun): ArcadeRecord {
  const bestStreak = Math.max(record.bestStreak, run.streak)
  if (run.status !== 'cleared') {
    return { ...record, bestStreak }
  }
  const clearedFighters = record.clearedFighters.includes(run.player)
    ? record.clearedFighters
    : [...record.clearedFighters, run.player]
  return {
    bestStreak,
    clears: record.clears + 1,
    clearedFighters,
  }
}

export function loadArcadeRecord(): ArcadeRecord {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyArcadeRecord()
    const parsed = JSON.parse(raw) as Partial<ArcadeRecord>
    const clearedFighters = Array.isArray(parsed.clearedFighters)
      ? parsed.clearedFighters.filter((name): name is FighterName => (roster as readonly string[]).includes(name))
      : []
    return {
      bestStreak: typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
      clears: typeof parsed.clears === 'number' && parsed.clears >= 0 ? parsed.clears : 0,
      clearedFighters,
    }
  } catch {
    return emptyArcadeRecord()
  }
}

export function saveArcadeRecord(record: ArcadeRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    // Storage unavailable in private/sandboxed sessions.
  }
}
