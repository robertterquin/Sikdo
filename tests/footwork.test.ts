import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { footworkProfiles, movementPose, plantedStep } from '../src/game/footwork'
import { fighters, roster, type FighterName } from '../src/game/moves'

it.each(roster)('gives %s a push, stride, pivot and brake without delaying movement', name => {
  const round = createRound(name)
  const player = round.player
  const profile = footworkProfiles[name]
  const start = player.x
  stepRound(round, { ...idleInput, move: 1 })
  expect(player.x).toBeGreaterThan(start)
  expect(player.footwork?.phase).toBe('push')

  for (let tick = 0; tick < profile.push; tick++) stepRound(round, { ...idleInput, move: 1 })
  expect(player.footwork?.phase).toBe('gait')
  const beforeTurn = player.x
  stepRound(round, { ...idleInput, move: -1 })
  expect(player.footwork?.phase).toBe('pivot')
  for (let tick = 0; tick < profile.pivot; tick++) stepRound(round, { ...idleInput, move: -1 })
  expect(player.x).toBeLessThan(beforeTurn)

  const origin = player.footwork?.origin
  stepRound(round, idleInput)
  expect(player.footwork?.phase).toBe('brake')
  expect(player.footwork?.origin).toBe(origin)
  expect(player.stride).toBeGreaterThan(origin!)
  for (let tick = 0; tick < profile.brake; tick++) stepRound(round, idleInput)
  expect(player.footwork).toBeNull()
  expect(movementPose(player, 1, false).pose).toBe('ready')
})

it('accents the short-long steps for Ines', () => {
  const round = createRound('Ines')
  const player = round.player
  const contacts: number[] = []
  for (let tick = 0; tick < 47; tick++) {
    const { footwork, stride } = player
    stepRound(round, { ...idleInput, move: -1 })
    if (plantedStep(player, footwork, stride)) contacts.push(tick)
  }

  expect(contacts.length).toBeGreaterThanOrEqual(3)
  expect(contacts[1] - contacts[0]).toBeGreaterThan(contacts[2] - contacts[1])
})

function land(name: FighterName) {
  const round = createRound(name)
  stepRound(round, { ...idleInput, jump: true })
  expect(round.player.lift).toBeCloseTo(fighters[name].jumpSpeed)
  while (round.player.lift > 0) stepRound(round, idleInput)
  return round
}

it('gives heavier landings more compression and reduces the visual motion on request', () => {
  const light = land('Lira').player
  const heavy = land('Simo').player
  expect(heavy.landing).toBeGreaterThan(light.landing)
  expect(movementPose(heavy, 1, false).height).toBeLessThan(movementPose(light, 1, false).height)
  expect(movementPose(heavy, 1, true).height).toBeGreaterThan(movementPose(heavy, 1, false).height)
  expect(movementPose(heavy, 1, true).pose).toBe('ready')
})

it('allows attacks and dashes to take over immediately from a landing', () => {
  const round = land('Dangal')
  stepRound(round, { ...idleInput, attack: 'light' })
  expect(round.player.attack?.move).toBe(fighters.Dangal.moves.light)
  expect(round.player.footwork).toBeNull()

  const dashRound = land('Simo')
  stepRound(dashRound, { ...idleInput, dash: -1 })
  expect(dashRound.player.dash).toBeTruthy()
  for (let tick = 0; tick < 4; tick++) stepRound(dashRound, idleInput)
  expect(movementPose(dashRound.player, 1, false).pose).toBe('step')
})
