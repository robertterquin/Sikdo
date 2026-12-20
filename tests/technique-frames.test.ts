import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import type { FighterName } from '../src/game/moves'
import { transitionDrawing } from '../src/render/attack-frames'
import { combatPose } from '../src/render/fighter-motion'
import { signatureFrameFor, spriteFor } from '../src/render/komiks'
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

it('kneels only for the trip thread and keeps the counter stance free', () => {
  const round = createRound('Mina', true)
  stepRound(round, { ...idleInput, attack: 'ability', move: 1 })
  for (let i = 0; i < 8; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'windup')).toBe(techniqueSheets.Mina!.first)
  for (let i = 0; i < 8; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'strike')).toBe(techniqueSheets.Mina!.second)
  expect(sample('Mina', 8)).toBeUndefined()
})

it('shows the lantern thrust for both a lunge and a successful counter', () => {
  expect(sample('Aris', 2)).toBe(techniqueSheets.Aris!.first)
  expect(sample('Aris', 14)).toBe(techniqueSheets.Aris!.second)
  const round = createRound('Aris', true, 'Lira')
  round.opponent.x = round.player.x + 99
  for (let i = 0; i <= 7; i++) {
    stepRound(round, { ...idleInput, attack: i === 3 ? 'ability' : null },
      { ...idleInput, attack: i === 0 ? 'light' : null })
  }
  expect(combatPose(round.player)).toBe('recover')
  expect(techniqueFrameFor(round.player, 'recover')).toBe(techniqueSheets.Aris!.second)
})

it('distinguishes Tala’s redirected jump and airborne dive from her ground skill', () => {
  const round = createRound('Tala')
  stepRound(round, { ...idleInput, jump: true })
  for (let i = 0; i < 25; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'jump')).toBeUndefined()
  stepRound(round, { ...idleInput, jump: true, move: -1 })
  expect(techniqueFrameFor(round.player, 'jump')).toBe(techniqueSheets.Tala!.first)
  stepRound(round, { ...idleInput, attack: 'ability' })
  for (let i = 0; i < 5; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'windup')).toBe(techniqueSheets.Tala!.second)
  expect(sample('Tala', 12)).toBeUndefined()
})

it('reserves Pilar’s backward leap for the retreat and lands in a crouch', () => {
  const round = createRound('Pilar')
  stepRound(round, { ...idleInput, attack: 'ability', move: -1 })
  for (let i = 0; i < 9; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'windup')).toBe(techniqueSheets.Pilar!.second)
  expect(sample('Pilar', 9)).toBeUndefined()
  for (let i = 0; i < 8; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'recover')).toBe(techniqueSheets.Pilar!.first)
})

it.each([
  ['Tomas', 10, 16], ['Nardo', 12, 32],
] as const)('follows %s’s weapon from the backswing into the ground attack', (name, start, end) => {
  expect(sample(name, start)).toBe(techniqueSheets[name].first)
  expect(sample(name, end)).toBe(techniqueSheets[name].second)
})

it.each(['light', 'heavy'] as const)('selects Ramon’s %s finisher only after branching', attack => {
  const round = createRound('Ramon', true)
  stepRound(round, { ...idleInput, attack: 'ability' })
  for (let i = 0; i < 15; i++) stepRound(round, idleInput)
  expect(techniqueFrameFor(round.player, 'strike')).toBeUndefined()
  stepRound(round, { ...idleInput, attack })
  for (let i = 0; i < 24; i++) {
    stepRound(round, idleInput)
    if (round.player.attack?.move.skillVfx === 'bahi' && !round.player.attack.move.branches
      && combatPose(round.player) === 'strike') break
  }
  expect(combatPose(round.player)).toBe('strike')
  const sheet = techniqueSheets.Ramon
  expect(techniqueFrameFor(round.player, 'strike')).toBe(attack === 'light' ? sheet.first : sheet.second)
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

it('keeps Dangal and Mina skills on dedicated high-res sheets without flashing low-res combat grid poses', () => {
  const cases = [
    ['Dangal', { ...idleInput, attack: 'ability' as const }],
    ['Dangal', { ...idleInput, attack: 'ability' as const, crouch: true }],
    ['Mina', { ...idleInput, attack: 'ability' as const, move: 1 as const }],
  ] as const
  for (const [name, input] of cases) {
    const round = createRound(name, true)
    stepRound(round, input)
    for (let tick = 0; tick < 70 && round.player.attack; tick++) {
      const f = round.player
      const pose = combatPose(f) ?? 'ready'
      const usingTechnique = Boolean(techniqueFrameFor(f, pose))
      const usingSignature = Boolean(signatureFrameFor(f, pose))
      if (!usingTechnique && !usingSignature) {
        const fallback = transitionDrawing(f, pose) ?? spriteFor(f, pose)
        expect(fallback, `${name} tick ${tick} (${pose})`).toBe('ready')
      }
      stepRound(round, idleInput)
    }
  }
})
