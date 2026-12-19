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
