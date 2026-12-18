import { expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { footworkProfiles } from '../src/game/footwork'
import { fighters, roster } from '../src/game/moves'
import { computeFighterMotion, finishPose } from '../src/render/fighter-motion'
import { walkingRig } from '../src/render/komiks'

it.each(roster)('compresses %s on both authored footfalls without double-stepping', name => {
  const fighter = createRound(name).player
  fighter.footwork = { phase: 'gait', direction: 1, age: 12, origin: 50 }
  fighter.walking = true
  const { firstBeat, plant } = footworkProfiles[name]
  const sample = (distance: number) => {
    fighter.stride = 50 + distance * fighters[name].strideLength
    return walkingRig(computeFighterMotion(fighter, 1, .5, false, 0).rig)
  }
  for (const [start, length] of [[0, firstBeat], [firstBeat, 2 - firstBeat]]) {
    const down = sample(start + plant * length)
    const passing = sample(start + (plant - .5) * length)
    expect(down.kneeDrop).toBeGreaterThan(passing.kneeDrop + 4)
    expect(down.hipShiftX).toBeGreaterThan(0)
    expect(down.legSwing).toBe(0)
    expect(Math.abs(down.upperPitch)).toBeLessThan(.05)
  }
  fighter.footwork.direction = -1
  expect(sample(firstBeat * plant).hipShiftX).toBeLessThan(0)
})

it('lets a light shuttle follow a pivot more quickly than a heavy staff', () => {
  const response = (name: 'Mina' | 'Dangal') => {
    const fighter = createRound(name).player
    fighter.footwork = { phase: 'gait', direction: 1, age: 12, origin: 0 }
    fighter.walking = true
    const sample = (time: number, slot: string) =>
      computeFighterMotion(fighter, time, 0, false, 0, 0, slot).rig.upperPitch
    const start = sample(1, name)
    fighter.footwork.direction = -1
    const next = sample(1 + 1 / 60, name)
    const target = sample(1 + 1 / 60, name + '-target')
    return (next - start) / (target - start)
  }
  expect(response('Mina')).toBeGreaterThan(response('Dangal') * 1.5)
})

it('releases the final hit flash and settles a defeated fighter without advancing the round', () => {
  const round = createRound('Dangal')
  const target = round.opponent
  target.health = 0
  target.lift = 70
  target.feedback = { kind: 'hit', heavy: true, ticks: 12 }
  const original = structuredClone(round)
  expect(finishPose(target, 0)).toEqual(target)
  expect(finishPose(target, .45).feedback!.ticks).toBeLessThan(6)
  const end = finishPose(target, 1)
  expect(end.lift).toBe(0)
  expect(end.feedback!.ticks).toBe(0)
  const rig = computeFighterMotion(end, 1, 0, false, 0).rig
  expect(rig.kneeDrop).toBeGreaterThan(20)
  expect(rig.upperPitch).toBeGreaterThan(0)
  expect(finishPose(round.player, 1)).toBe(round.player)
  expect(round).toEqual(original)
})
