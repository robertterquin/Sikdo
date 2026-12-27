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
