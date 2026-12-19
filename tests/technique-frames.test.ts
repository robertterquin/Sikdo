import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import type { FighterName } from '../src/game/moves'
import { combatPose } from '../src/render/fighter-motion'
import { techniqueFrameFor, techniqueSheets } from '../src/render/technique-frames'

function sample(name: FighterName, tick: number) {
  const round = createRound(name)
  stepRound(round, { ...idleInput, attack: 'ability' })
  for (let i = 0; i < tick; i++) stepRound(round, idleInput)
  const f = round.player
  return techniqueFrameFor(f, combatPose(f) ?? 'ready')
}

it('brings the hammer forward before contact and recoils only after impact', () => {
  const sheet = techniqueSheets.Belen!
  expect(sample('Belen', 13)).toBeUndefined()
  expect(sample('Belen', 14)).toBe(sheet.first)
  expect(sample('Belen', 19)).toBeUndefined()
  expect(sample('Belen', 30)).toBe(sheet.second)
  expect(sample('Belen', 46)).toBeUndefined()
})
