import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound, type Round } from '../src/game/combat'
import { echoPlus, passives } from '../src/game/passives'
import { fighters, roster } from '../src/game/moves'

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

it('banks one paddle bonus on a net catch and spends it only once', () => {
  const r = createRound('Kiko', true)
  stepRound(r, skill)
  advance(r, 52)
  expect(r.player.passiveTicks).toBeGreaterThan(0)
  for (const expected of [78, 71]) {
    stepRound(r, light)
    advance(r, 30)
    expect(r.opponent.health).toBe(expected)
  }
})

it('primes Mina on parry and holds the timer during hitstop', () => {
  const r = createRound('Mina', true, 'Lira')
  stepRound(r, idleInput, light)
  advance(r, 5)
  stepRound(r, { ...idleInput, guard: true, guardPressed: true })
  advance(r, 5)
  expect(r.player.passiveTicks).toBe(60)
  stepRound(r, light)
  advance(r, 5)
  expect(r.opponent.health).toBe(93)
  expect(r.player.passiveTicks).toBe(0)
})

it('carries a timed beat into the next drum strike, with an expiry', () => {
  const r = createRound('Ines', true)
  stepRound(r, skill)
  advance(r, 16)
  stepRound(r, skill)
  advance(r, 45)
  expect(r.opponent.health).toBe(79)
  expect(r.player.passiveTicks).toBeGreaterThan(0)
  stepRound(r, skill)
  advance(r, 26)
  expect(r.opponent.health).toBe(59)
  r.player.passiveTicks = 5
  advance(r, 12)
  expect(r.player.passiveTicks).toBe(0)
})

it.each(['Sela', 'Pilar'] as const)('rewards %s for evading a real strike, never an empty dash', name => {
  const dodge = (distance: number) => {
    const r = createRound(name, true, 'Lira')
    r.opponent.x = r.player.x + distance
    stepRound(r, { ...idleInput, dash: -1 }, light)
    const jab = fighters.Lira.moves.light
    advance(r, jab.startup + jab.active - 1)
    return r
  }
  const safe = dodge(240)
  expect(safe.player.passiveTicks).toBeFalsy()
  expect(safe.player.field).toBeUndefined()
  const close = dodge(128)
  expect(close.player.health).toBe(100)
  if (name === 'Sela') {
    expect(close.player.passiveTicks).toBe(90)
    advance(close, 5)
    stepRound(close, skill)
    advance(close, 14)
    expect(close.opponent.health).toBe(85)
  } else {
    expect(close.player.field).toMatchObject({ kind: 'smoke', x: 447 })
    advance(close, 16)
    expect(close.player.field).toBeUndefined()
  }
})

it.each([1, -1] as const)('rewards the outer fifth of Dalisay’s rope, facing %i', side => {
  for (const gap of [70, 85]) {
    const r = createRound('Dalisay', true, 'Lira')
    r.opponent.x = r.player.x + side * (gap + (fighters.Lira.width + fighters.Dalisay.width) / 2)
    stepRound(r, light)
    advance(r, 6)
    expect(r.opponent.health).toBe(gap === 85 ? 92 : 94)
  }
})

it('rewards Aris for punishing a missed strike in recovery', () => {
  const r = createRound('Aris', true, 'Lira')
  r.opponent.x = r.player.x + 144
  stepRound(r, idleInput, light)
  advance(r, 8)
  expect(r.player.health).toBe(100)
  stepRound(r, light)
  advance(r, 7)
  expect(r.opponent.health).toBe(91)
})

it('finishes Ramon’s confirmed Light Heavy Light with a single low cut', () => {
  const r = createRound('Ramon', true)
  stepRound(r, light)
  advance(r, 6)
  stepRound(r, heavy)
  advance(r, 16)
  expect(r.player.attack?.weave).toBe(true)
  stepRound(r, light)
  advance(r, 6)
  expect(r.player.attack?.move).toBe(fighters.Ramon.moves.ability.branches!.light)
  expect(r.player.attack?.weave).toBeFalsy()
  advance(r, 12)
  expect(r.opponent.health).toBe(75)
})

it('awards Nardo one charge from the delayed hit and never repeats the field on Echo', () => {
  const r = createRound('Nardo', true)
  stepRound(r, skill)
  advance(r, 24)
  expect(r.player.charge).toBe(false)
  advance(r, 38)
  expect(r.player.charge).toBe(true)
  stepRound(r, { ...idleInput, echo: true })
  advance(r, 26)
  expect(r.player.echo).toBeTruthy()
  expect(r.player.field).toBeUndefined()
  expect(r.player.charge).toBe(false)
})

it.each([5, 6])('queues Echo %i ticks from recovery without spending it early', left => {
  const r = createRound('Lira')
  const m = fighters.Lira.moves.light
  r.player.charge = true
  stepRound(r, light)
  advance(r, m.startup + m.active + m.recovery - left)
  r.hitstop = 2
  stepRound(r, { ...idleInput, echo: true })
  advance(r, left)
  expect(r.player.charge).toBe(true)
  stepRound(r, idleInput)
  expect(!!r.player.echo).toBe(left === 5)
  expect(r.player.charge).toBe(left !== 5)
})

it.each(roster)('assigns %s one recordable Echo+ and keeps damage unchanged', name => {
  const m = fighters[name].moves[passives[name].echo]
  expect(m.damage).toBeGreaterThan(0)
  expect(m.trap || m.projectile || m.throwDistance).toBeFalsy()
  expect(Object.values(fighters[name].moves).filter(move => echoPlus(name, move))).toEqual([m])
  const r = createRound(name, true)
  r.opponent.x = r.player.x + (m.travel ?? 0) + 76
  r.player.echo = { x: r.player.x, facing: 1, move: m, age: m.startup - 1, contact: null, comboQueued: false }
  stepRound(r, idleInput)
  expect(r.opponent.stun).toBe(12)
  expect(r.opponent.health).toBe(100 - Math.round(m.damage * .55))
  expect(r.player.charge).toBe(false)
})

it('keeps an earned follow-up through blocks and Echo hits', () => {
  const r = createRound('Kiko', true)
  const f = r.player
  f.passiveTicks = 100
  stepRound(r, light)
  for (let i = 0; i < 30; i++) stepRound(r, idleInput, { ...idleInput, guard: true })
  expect(r.opponent.health).toBe(100)
  expect(f.passiveTicks).toBe(69)
  f.charge = true
  stepRound(r, { ...idleInput, echo: true })
  advance(r, 15)
  expect(r.opponent.health).toBe(96)
  expect(f.passiveTicks).toBe(53)
})
