import { it, expect } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import { contactPoint } from '../src/render/contact-point'

it('places a sweep below the torso and flips the fan after a side switch', () => {
  const { player, opponent } = createRound('Lira')
  const moves = fighters.Lira.moves
  opponent.feedback = { kind: 'hit', ticks: 12, heavy: false, moveName: moves.low.name }
  const low = contactPoint(opponent, player, 1.5)
  expect(low.x).toBeLessThan(opponent.x)
  expect(low.direction).toBe(1)
  opponent.feedback.moveName = moves.light.name
  player.x = opponent.x + 50
  const mid = contactPoint(opponent, player, 1.5)
  expect(mid.x).toBeGreaterThan(opponent.x)
  expect(mid.direction).toBe(-1)
  expect(mid.y).toBeLessThan(low.y)
  opponent.feedback.moveName = moves.antiAir.name
  expect(contactPoint(opponent, player, 1.5).rise).toBeLessThan(mid.rise)
})

it('uses the recorded projectile altitude even after the attacker resets', () => {
  const { player, opponent } = createRound('Dangal')
  const move = Object.values(fighters.Dangal.moves).find(m => m.projectile)!
  opponent.feedback = { kind: 'hit', ticks: 9, heavy: true, moveName: move.name }
  const before = contactPoint(opponent, player, 1.6)
  opponent.lift = 10
  expect(contactPoint(opponent, player, 1.6).y).toBe(before.y)
})
