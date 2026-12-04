import { createRound, type Round } from './combat'
import type { FighterName } from './moves'

export type Match = {
  round: Round
  roundNumber: number
  wins: Partial<Record<FighterName, number>>
  status: 'playing' | 'betweenRounds' | 'finished'
  winner: FighterName | null
}

export function createMatch(fighter: FighterName, rival?: FighterName): Match {
  const round = createRound(fighter, false, rival)
  return {
    round, roundNumber: 1, wins: { [round.player.name]: 0, [round.opponent.name]: 0 }, status: 'playing', winner: null,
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
  if (match.round.result?.winner) match.roundNumber++
  match.round = createRound(match.round.player.name, false, match.round.opponent.name)
  match.status = 'playing'
}
