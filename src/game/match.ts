import { createRound, type Round } from './combat'
import type { FighterName } from './moves'
import { DEFAULT_STAGE, type StageId } from './stages'

export type FighterMatchStats = {
  hits: number
  damage: number
  maxCombo: number
  parries: number
  counters: number
  echoes: number
  clashes: number
  throwTechs: number
}

export type MatchStats = {
  player: FighterMatchStats
  opponent: FighterMatchStats
}

export type MatchStatEvent = 'parry' | 'counter' | 'echo' | 'clash' | 'throwTech'

export function createFighterStats(): FighterMatchStats {
  return { hits: 0, damage: 0, maxCombo: 0, parries: 0, counters: 0, echoes: 0, clashes: 0, throwTechs: 0 }
}

export function createMatchStats(): MatchStats {
  return { player: createFighterStats(), opponent: createFighterStats() }
}

export function recordMatchHit(stats: MatchStats, side: 'player' | 'opponent', damage: number, comboCount: number) {
  const s = stats[side]
  s.hits += 1
  s.damage += Math.max(0, Math.round(damage))
  if (comboCount > s.maxCombo) s.maxCombo = comboCount
}

export function recordMatchEvent(stats: MatchStats, side: 'player' | 'opponent', event: MatchStatEvent) {
  const s = stats[side]
  if (event === 'parry') s.parries += 1
  else if (event === 'counter') s.counters += 1
  else if (event === 'echo') s.echoes += 1
  else if (event === 'clash') s.clashes += 1
  else if (event === 'throwTech') s.throwTechs += 1
}

export type Match = {
  stage: StageId
  twists: boolean
  round: Round
  roundNumber: number
  // Replaying a draw starts a fresh attempt without advancing the scoreboard.
  roundAttempt: number
  wins: Partial<Record<FighterName, number>>
  status: 'playing' | 'betweenRounds' | 'finished'
  winner: FighterName | null
  stats: MatchStats
  roundParries: { player: number; opponent: number }
}

export function createMatch(
  fighter: FighterName,
  rival?: FighterName,
  stage: StageId = DEFAULT_STAGE,
  twists = false,
): Match {
  const round = createRound(fighter, false, rival, twists ? stage : null)
  return {
    stage,
    twists,
    round,
    roundNumber: 1,
    roundAttempt: 1,
    wins: { [round.player.name]: 0, [round.opponent.name]: 0 },
    status: 'playing',
    winner: null,
    stats: createMatchStats(),
    roundParries: { player: 0, opponent: 0 },
  }
}

export function scoreRound(match: Match) {
  const result = match.round.result
  if (!result || match.status !== 'playing') return
  const winner = result.winner
  if (winner) {
    match.wins[winner] = (match.wins[winner] ?? 0) + 1
    if (match.wins[winner] === 2) {
      match.winner = winner
      match.status = 'finished'
      return
    }
  }
  match.status = 'betweenRounds'
}

export function nextRound(match: Match) {
  if (match.status !== 'betweenRounds') return
  match.roundAttempt++
  if (match.round.result?.winner) match.roundNumber++
  match.round = createRound(
    match.round.player.name,
    false,
    match.round.opponent.name,
    match.twists ? match.stage : null,
  )
  match.roundParries = { player: 0, opponent: 0 }
  match.status = 'playing'
}
