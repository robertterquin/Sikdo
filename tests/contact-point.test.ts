import { it, expect } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import { sukdulan } from '../src/game/sukdulan'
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

it('places the guard cue in front of the body at the height of the incoming swing', () => {
  const { player, opponent } = createRound('Lira')
  const move = fighters.Lira.moves.low
  player.attack = { move, age: move.startup, facing: 1, x: player.x, contact: null, comboQueued: false }
  opponent.feedback = { kind: 'block', ticks: 12, heavy: false }
  const block = contactPoint(opponent, player, 1.6)
  opponent.feedback.kind = 'parry'
  expect(contactPoint(opponent, player, 1.6)).toEqual(block)
  opponent.feedback.kind = 'hit'
  const hit = contactPoint(opponent, player, 1.6)
  expect(block.x).toBeLessThan(hit.x)
  expect(block.y).toBe(hit.y)
})

it('aims impact marks along the recorded return and the actual branch', () => {
  const { player, opponent } = createRound('Ramon')
  const branches = fighters.Ramon.moves.ability.branches!
  opponent.feedback = { kind: 'hit', ticks: 12, heavy: false, moveName: branches.light.name, incoming: -1 }
  const low = contactPoint(opponent, player, 1.5)
  expect(low.direction).toBe(-1)
  opponent.feedback.moveName = branches.heavy.name
  expect(contactPoint(opponent, player, 1.5).y).toBeLessThan(low.y)
})

it('resolves low, overhead, and rising heights for Sukdulan beats', () => {
  const { player, opponent } = createRound('Ramon')
  const name = sukdulan.Ramon.name
  // Ramon's Sukdulan beats: 0=mid, 1=low, 2=overhead, 3=mid (all share the sequence name).
  opponent.feedback = { kind: 'hit', ticks: 12, heavy: true, moveName: name, sukdulanBeat: 1 }
  const lowPt = contactPoint(opponent, player, 1.5)
  opponent.feedback = { kind: 'hit', ticks: 12, heavy: true, moveName: name, sukdulanBeat: 2 }
  const highPt = contactPoint(opponent, player, 1.5)
  expect(highPt.y).toBeLessThan(lowPt.y)
  expect(highPt.rise).toBeGreaterThan(lowPt.rise)
  // On block/parry (no sukdulanBeat), match the live strike beat height cleanly.
  const lowStrike = sukdulan.Ramon.strikes[1]
  player.attack = { move: lowStrike, age: lowStrike.startup, facing: 1, x: player.x, contact: 'block', comboQueued: false }
  opponent.feedback = { kind: 'block', ticks: 12, heavy: false, moveName: name }
  expect(contactPoint(opponent, player, 1.5).y).toBe(lowPt.y)
})
