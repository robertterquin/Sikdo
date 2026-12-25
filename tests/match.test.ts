import { expect, it } from 'vitest'
import { createMatch, nextRound, recordMatchEvent, recordMatchHit, scoreRound, type Match } from '../src/game/match'
import { freePracticeInput } from '../src/game/practice'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, type FighterName } from '../src/game/moves'
import { randomStage, stageIds } from '../src/game/stages'

function endRound(match: Match, winner: FighterName | null) {
  match.round.result = { winner, reason: 'knockout' }
  scoreRound(match)
}

it('gives each arena an equal share of the random draw', () => {
  expect(new Set(stageIds).size).toBe(stageIds.length)
  for (const [index, id] of stageIds.entries()) {
    expect(randomStage(() => index / stageIds.length)).toBe(id)
    expect(randomStage(() => (index + .999) / stageIds.length)).toBe(id)
  }
})

it('scores a best-of-three match and keeps the fighter and arena in a clean rematch', () => {
  const match = createMatch('Dangal', 'Lira', 'terraces')
  endRound(match, 'Lira')
  scoreRound(match)
  expect(match.wins).toEqual({ Lira: 1, Dangal: 0 })
  nextRound(match)
  endRound(match, 'Dangal')
  expect(match.status).toBe('betweenRounds')
  nextRound(match)
  expect(match.roundNumber).toBe(3)
  expect(match.stage).toBe('terraces')
  endRound(match, 'Dangal')
  expect(match.status).toBe('finished')
  expect(match.winner).toBe('Dangal')
  expect(match.wins).toEqual({ Lira: 1, Dangal: 2 })
  nextRound(match)
  expect(match.status).toBe('finished')

  const rematch = createMatch(match.round.player.name, match.round.opponent.name, match.stage)
  expect(rematch.stage).toBe('terraces')
  expect(rematch.round.player.name).toBe('Dangal')
  expect(rematch.wins).toEqual({ Lira: 0, Dangal: 0 })
  expect(rematch.roundNumber).toBe(1)
  expect(rematch.roundParries).toEqual({ player: 0, opponent: 0 })

  // Per-round parry counts reset between rounds so Round 1 parries don't re-award SALAG MASTER in Round 2.
  rematch.roundParries.player = 3
  endRound(rematch, 'Dangal')
  nextRound(rematch)
  expect(rematch.roundParries).toEqual({ player: 0, opponent: 0 })
})

it.each(['Lira', 'Dangal'] as const)('puts %s on the left in practice, match starts, and round resets', name => {
  const match = createMatch(name)
  // A side switch in a finished round must not carry over into the next round.
  match.round.player.x = 700
  match.round.opponent.x = 300
  endRound(match, name)
  nextRound(match)

  for (const round of [createRound(name, true), createMatch(name).round, match.round]) {
    expect(round.player.name).toBe(name)
    expect(round.player.x).toBeLessThan(round.opponent.x)
    expect(round.player.facing).toBe(1)
    expect(round.opponent.facing).toBe(-1)
  }
})

it('replays a tied round without adding a win or carrying over health, time, or Echo state', () => {
  const match = createMatch('Lira')
  match.round.player.health = 12
  match.round.opponent.health = 12
  match.round.elapsed = 3600
  match.round.player.charge = true
  match.round.player.latestStrike = { move: fighters.Lira.moves.light, x: 470, facing: 1 }
  endRound(match, null)

  expect(match.wins).toEqual({ Lira: 0, Dangal: 0 })
  expect(match.status).toBe('betweenRounds')
  nextRound(match)
  expect(match.roundNumber).toBe(1)
  expect(match.round.player.health).toBe(100)
  expect(match.round.opponent.health).toBe(100)
  expect(match.round.elapsed).toBe(0)
  expect(match.round.player.charge).toBe(false)
  expect(match.round.player.latestStrike).toBeNull()
})

it('identifies each tied round separately while preserving the displayed number', () => {
  const match = createMatch('Sela')
  for (const attempt of [1, 2]) {
    expect(match.roundAttempt).toBe(attempt)
    endRound(match, null)
    nextRound(match)
    expect(match.roundNumber).toBe(1)
  }
  expect(match.roundAttempt).toBe(3)
  endRound(match, 'Sela')
  nextRound(match)
  nextRound(match)
  expect(match.roundAttempt).toBe(4)
  expect(match.roundNumber).toBe(2)
  expect(match.wins.Sela).toBe(1)
})

it('ends at two wins and refuses to add a repeated result', () => {
  const match = createMatch('Lira')
  endRound(match, 'Lira')
  nextRound(match)
  endRound(match, 'Lira')
  scoreRound(match)
  expect(match.status).toBe('finished')
  expect(match.roundNumber).toBe(2)
  expect(match.wins).toEqual({ Lira: 2, Dangal: 0 })
})

it('selects the requested practice move relative to the opponent’s side', () => {
  for (const name of ['Lira', 'Dangal'] as const) {
    for (const id of ['light', 'low', 'heavy', 'forward', 'back'] as const) {
      const round = createRound(name, true)
      round.elapsed = 45
      stepRound(round, idleInput, freePracticeInput(round, 'repeat', id))
      expect(round.opponent.attack?.move).toBe(fighters[round.opponent.name].moves[id])
    }
  }
})

it('tracks wins and keeps both selected fighters on their sides between rounds', () => {
  const match = createMatch('Ines', 'Simo')
  endRound(match, 'Simo')
  expect(match.wins).toEqual({ Ines: 0, Simo: 1 })
  nextRound(match)
  expect(match.round.player.name).toBe('Ines')
  expect(match.round.opponent.name).toBe('Simo')
  expect(match.round.player.x).toBeLessThan(match.round.opponent.x)
  endRound(match, 'Simo')
  expect(match.winner).toBe('Simo')
})

it('accumulates per-match fight highlights across rounds without resetting between rounds', () => {
  const match = createMatch('Lira', 'Dangal')
  recordMatchHit(match.stats, 'player', 9, 1)
  recordMatchHit(match.stats, 'player', 14, 2)
  recordMatchHit(match.stats, 'player', 12, 3)
  recordMatchEvent(match.stats, 'player', 'parry')
  recordMatchEvent(match.stats, 'player', 'echo')
  recordMatchEvent(match.stats, 'opponent', 'counter')
  recordMatchEvent(match.stats, 'player', 'clash')
  recordMatchEvent(match.stats, 'opponent', 'clash')
  recordMatchEvent(match.stats, 'player', 'throwTech')

  endRound(match, 'Lira')
  nextRound(match)
  recordMatchHit(match.stats, 'player', 8, 1)

  expect(match.stats.player).toEqual({
    hits: 4,
    damage: 43,
    maxCombo: 3,
    parries: 1,
    counters: 0,
    echoes: 1,
    clashes: 1,
    throwTechs: 1,
  })
  expect(match.stats.opponent.counters).toBe(1)
  expect(match.stats.opponent.clashes).toBe(1)
})
