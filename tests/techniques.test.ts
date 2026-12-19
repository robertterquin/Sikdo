import { expect, it } from 'vitest'
import { createRound, idleInput, liveShot, stepRound, type Input, type Round } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import { cloneRound } from '../src/net/rollback'

const skill: Input = { ...idleInput, attack: 'ability' }
function advance(round: Round, ticks: number, defense = idleInput) {
  for (let i = 0; i < ticks; i++) stepRound(round, idleInput, defense)
}

it('freezes queued shots during hitstop and isolates their timers in rollback snapshots', () => {
  const round = createRound('Kiko')
  const move = fighters.Kiko.moves.ability
  const shot = { move, profile: move.projectile!, x: 490, facing: 1 as const, remaining: 180 }
  round.player.followShot = { ...shot, delay: 2, pass: 'repeat' }
  round.hitstop = 3
  const copy = cloneRound(round)
  advance(round, 4)
  expect(liveShot(round.player.followShot)).toBeNull()
  expect(round.player.followShot.delay).toBe(1)
  expect(copy.player.followShot?.delay).toBe(2)
  advance(round, 1)
  expect(liveShot(round.player.followShot)?.x).toBe(490)
  expect(liveShot({ ...shot, spent: true })).toBeNull()
})
