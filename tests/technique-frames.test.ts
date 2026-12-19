import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import type { FighterName } from '../src/game/moves'
import { combatPose } from '../src/render/fighter-motion'
import { techniqueFrameFor, techniqueSheets } from '../src/render/technique-frames'

it.each([
  ['Lira', 11, 24], ['Dangal', 9, 22], ['Ines', 12, 36],
] as const)('times %s’s release and follow-through on simulation ticks', (name, start, end) => {
  const sheet = techniqueSheets[name]!
  expect(sample(name, start)).toBe(sheet.first)
  expect(sample(name, end)).toBe(sheet.second)
})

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
