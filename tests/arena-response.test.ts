import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { groundBeat } from '../src/render/arena-response'

it('kicks up the floor only during the planted part of the hammer arc', () => {
  const round = createRound('Belen')
  const f = round.player
  stepRound(round, { ...idleInput, attack: 'ability' })
  expect(groundBeat(f)).toBeUndefined()
  for (let i = 0; i < 19; i++) stepRound(round, idleInput)
  expect(groundBeat(f)?.age).toBe(0)
  expect(groundBeat({ ...f, lift: 10 })).toBeUndefined()
  for (let i = 0; i < 15; i++) stepRound(round, idleInput)
  expect(groundBeat(f)).toBeUndefined()
})
