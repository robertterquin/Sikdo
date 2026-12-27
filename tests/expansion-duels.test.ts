import { expect, it } from 'vitest'
import { newcomers } from '../src/expansion/catalog'
import { kits } from '../src/expansion/combatants'
import { createDuel, idleInput, stepRound } from '../src/game/combat'

it.each(newcomers)('%s confirms all finisher beats and spends once outside practice', name => {
  const round = createDuel(name, 'Dangal')
  const { player, opponent } = round
  player.health = 40
  opponent.x = player.x + 105
  stepRound(round, { ...idleInput, sukdulan: true })
  const hits = new Set<number>()
  for (let i = 0; i < 130; i++) {
    stepRound(round, idleInput)
    if (opponent.feedback?.sukdulanBeat !== undefined) hits.add(opponent.feedback.sukdulanBeat)
  }
  expect(hits.size).toBe(kits[name].ultimate.strikes.length)
  expect(opponent.health).toBeGreaterThanOrEqual(64)
  expect(opponent.health).toBeLessThanOrEqual(76)
  stepRound(round, { ...idleInput, sukdulan: true })
  expect(player.attack).toBeNull()
})

it.each(newcomers)('%s can be stopped on the first beat', name => {
  const r = createDuel('Lira', name, true)
  const guard = { ...idleInput, guard: true, crouch: kits[name].ultimate.strikes[0].guard === 'low' }
  for (let i = 0; i < 90; i++) stepRound(r, guard, i ? idleInput : { ...idleInput, sukdulan: true })
  expect(r.player.health).toBe(100)
  expect(r.opponent.attack).toBeNull()
})
