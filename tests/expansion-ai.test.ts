import { expect, it } from 'vitest'
import { newcomers } from '../src/expansion/catalog'
import { computeCpuInput } from '../src/game/ai'
import { createDuel, idleInput, stepRound } from '../src/game/combat'

it.each(newcomers)('%s makes repeatable decisions and can win without scripted inputs', name => {
  for (const difficulty of ['easy', 'normal', 'fierce'] as const) {
    const round = createDuel('Lira', name)
    for (let i = 0; i < 3600 && !round.result; i++) {
      const input = computeCpuInput(round, difficulty)
      if (i % 100 === 0) expect(computeCpuInput(round, difficulty)).toEqual(input)
      stepRound(round, idleInput, input)
    }
    expect(round.player.health).toBe(0)
  }
})

it('follows a sipa toss with a live volley outside kicking distance', () => {
  const r = createDuel('Lira', 'Pio')
  r.elapsed = 8
  for (let i = 0; i < 28; i++) stepRound(r, idleInput, computeCpuInput(r))
  expect(r.opponent.projectile?.move.technique).toBe('volley')
})

it('does not spend a broken lid on a ranged poke', () => {
  const r = createDuel('Pio', 'Badong')
  r.opponent.lidCooldown = 60
  for (let tick = 0; tick < 80; tick++) {
    r.elapsed = tick
    expect(computeCpuInput(r).attack).not.toBe('ability')
  }
})

it.each(['easy', 'normal', 'fierce'] as const)('uses Abante at midrange on %s and earns Full Steam', difficulty => {
  const r = createDuel('Lira', 'Isko')
  r.elapsed = 28
  r.opponent.x = r.player.x + 222
  const rush = computeCpuInput(r, difficulty)
  expect(rush).toMatchObject({ attack: 'ability', crouch: false })
  stepRound(r, idleInput, rush)
  expect(r.opponent.attack?.move.technique).toBe('rush')
  for (let i = 0; i < 25; i++) stepRound(r, idleInput, computeCpuInput(r, difficulty))
  expect(r.player.health).toBe(84)
})

it('does not open with a rush in close quarters, out of reach, into guard or immediately after a rush', () => {
  for (const distance of [80, 210, 340]) {
    const r = createDuel('Lira', 'Isko')
    r.opponent.x = r.player.x + distance
    r.player.guarding = distance === 210
    for (let t = 0; t < 90; t++) {
      r.elapsed = t
      expect(computeCpuInput(r)).not.toMatchObject({ attack: 'ability', crouch: false })
    }
  }
  const r = createDuel('Lira', 'Isko')
  r.opponent.x = r.player.x + 210
  r.elapsed = 56
  r.opponent.attackPattern = { move: 'ability', repetitions: 1, startedAt: 0 }
  expect(computeCpuInput(r)).not.toMatchObject({ attack: 'ability', crouch: false })
})

it.each(['guard', 'escape', 'jump', 'landing', 'open'] as const)('brakes only for a guarded or missed rush (%s)', response => {
  const r = createDuel('Lira', 'Isko')
  r.opponent.x = r.player.x + 210
  stepRound(r, idleInput, { ...idleInput, attack: 'ability' })
  for (let i = 0; i < 9; i++) stepRound(r, idleInput)
  if (response === 'guard') r.player.guarding = true
  if (response === 'escape') r.player.x -= 90
  if (response === 'jump') { r.player.lift = 30; r.player.velocity = 11 }
  if (response === 'landing') { r.player.lift = 90; r.player.velocity = -10 }
  const brake = computeCpuInput(r, 'fierce')
  expect(computeCpuInput(r, 'easy').attack).toBeNull()
  stepRound(r, idleInput, brake)
  const commit = response === 'landing' || response === 'open'
  expect(r.opponent.attack?.move.technique).toBe(commit ? 'rush' : 'brake')
  for (let i = 0; i < 16; i++) stepRound(r, idleInput)
  expect(r.player.health).toBe(commit ? 84 : 100)
})

it('keeps Easy committed even when its normal attack cadence would select Preno', () => {
  const r = createDuel('Lira', 'Isko')
  r.elapsed = 588
  r.opponent.x = r.player.x + 222
  stepRound(r, idleInput, computeCpuInput(r, 'easy'))
  expect(r.opponent.attack?.move.technique).toBe('rush')
  for (let i = 0; i < 18; i++) {
    stepRound(r, { ...idleInput, guard: i >= 6 }, computeCpuInput(r, 'easy'))
    expect(r.opponent.attack?.move.technique).toBe('rush')
  }
})
