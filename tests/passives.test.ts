import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound, type Round } from '../src/game/combat'
import { fighters } from '../src/game/moves'

const skill = { ...idleInput, attack: 'ability' } as const
const special = { ...skill, crouch: true }
const light = { ...idleInput, attack: 'light' } as const
const heavy = { ...idleInput, attack: 'heavy' } as const
function advance(round: Round, ticks: number) {
  for (let t = 0; t < ticks; t++) stepRound(round, idleInput)
}

it('braces Dangal against pushback without reducing damage', () => {
  const hit = (name: 'Dangal' | 'Lira') => {
    const r = createRound('Simo', true, name)
    stepRound(r, special)
    advance(r, fighters.Simo.moves.special.startup)
    expect(r.opponent.health).toBe(84)
    return r.opponent.thrown!.speed
  }
  expect(hit('Dangal')).toBeCloseTo(hit('Lira') * .8)
})

it('reduces chip only during Simo’s armored shoulder', () => {
  const r = createRound('Simo', true, 'Lira')
  stepRound(r, special, heavy)
  advance(r, fighters.Lira.moves.heavy.startup)
  expect(r.player.feedback?.trait).toBe('armor')
  expect(r.player.health).toBe(96)
})

it('lets Tala steer faster without exceeding her existing air speed', () => {
  const r = createRound('Tala')
  const jump = { ...idleInput, jump: true, move: 1 } as const
  stepRound(r, jump)
  expect(r.player.lateralSpeed).toBeCloseTo(fighters.Tala.airSpeed * .78)
  stepRound(r, { ...jump, jump: false })
  expect(r.player.lateralSpeed).toBeCloseTo(fighters.Tala.airSpeed)
})

it('speeds Tomas up only inside his salt', () => {
  const r = createRound('Tomas')
  const f = r.player
  f.field = { x: f.x, facing: 1, age: 0, duration: 2, kind: 'salt' }
  const walk = { ...idleInput, move: 1 } as const
  stepRound(r, walk)
  stepRound(r, walk)
  expect(f.lateralSpeed).toBeCloseTo(fighters.Tomas.speed * 1.12)
  stepRound(r, walk)
  expect(f.lateralSpeed).toBeCloseTo(fighters.Tomas.speed)
})

it.each([true, false])('quickens Lira’s rush only on a clean hit, guard %s', guard => {
  const r = createRound('Lira', true)
  const move = fighters.Lira.moves.forward
  stepRound(r, { ...heavy, move: 1 })
  for (let i = 0; i < move.startup; i++) stepRound(r, idleInput, { ...idleInput, guard })
  expect(r.player.attack?.move.recovery).toBe(guard ? 22 : 19)
  expect(r.player.latestStrike?.move.recovery).toBe(22)
})
