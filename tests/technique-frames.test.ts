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

it('holds Sela low between the sweep and the rising follow-up', () => {
  const round = createRound('Sela', true)
  const sheet = techniqueSheets.Sela!
  stepRound(round, { ...idleInput, attack: 'ability' })
  for (let i = 0; i < 14; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'strike')).toBe(sheet.first)
  stepRound(round, { ...idleInput, attack: 'heavy' })
  for (let i = 0; i < 4; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'windup')).toBe(sheet.first)
  for (let i = 0; i < 7; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'strike')).toBe(sheet.second)
})

it('holds the grab through hitstop and shows the lift only on a catch', () => {
  const round = createRound('Simo', true)
  round.opponent.x = round.player.x + 75
  stepRound(round, { ...idleInput, attack: 'ability', move: -1 })
  for (let i = 0; i < 20; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'strike')).toBe(techniqueSheets.Simo!.first)
  for (let i = 0; i < 9; i++) stepRound(round, idleInput)
  expect(round.player.facing).toBe(-1)
  expect(techniqueFrameFor(round.player, 'recover')).toBe(techniqueSheets.Simo!.second)
  expect(sample('Simo', 20)).toBeUndefined()
})

it('reels the net on the second input even after the cast ends, without masking hit reactions', () => {
  const { player } = createRound('Kiko')
  expect(sample('Kiko', 13)).toBe(techniqueSheets.Kiko!.first)
  expect(techniqueFrameFor(player, 'ready')).toBeUndefined()
  expect(techniqueFrameFor(player, 'ready', true)).toBe(techniqueSheets.Kiko!.second)
  expect(techniqueFrameFor(player, 'hurt', true)).toBeUndefined()
})

it.each([0, 1] as const)('follows the confirmed rope pull direction %i', move => {
  const round = createRound('Dalisay', true)
  round.opponent.x = round.player.x + 118
  stepRound(round, { ...idleInput, attack: 'ability', move })
  for (let i = 0; i < 21; i++) stepRound(round, idleInput)
  const sheet = techniqueSheets.Dalisay!
  expect(techniqueFrameFor(round.player, combatPose(round.player)!)).toBe(move ? sheet.second : sheet.first)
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
