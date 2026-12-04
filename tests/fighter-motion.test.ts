import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { computeFighterMotion, impactCameraShake } from '../src/render/fighter-motion'
import { selectClipFrameIndex } from '../src/render/komiks'

describe('natural fighter kinematics & multi-frame clip playback', () => {
  it.each(roster)('gives %s natural planted-foot knee flex and front-to-back weight transfer while standing', name => {
    const round = createRound(name)
    const a = computeFighterMotion(round.player, .05, 1, false, 0)
    const b = computeFighterMotion(round.player, .42, 1, false, 0)

    expect(a.pose).toBe('ready')
    // Upper body stays rigid (no accordion vertical scaling); legs flex cleanly over planted feet.
    expect(a.height).toBe(1)
    expect(a.width).toBe(1)
    expect(a.rig.kneeDrop).not.toBeCloseTo(b.rig.kneeDrop, 2)
    expect(a.rig.hipShiftX).not.toBeCloseTo(b.rig.hipShiftX, 2)
  })

  it('coils back on windup, snaps forward on active strike, and carries follow-through into recovery', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy

    for (let i = 0; i < Math.floor(move.startup * .5); i++) stepRound(round, idleInput)
    const windup = computeFighterMotion(round.player, 1, .5, false, 0)
    expect(windup.pose).toBe('windup')
    expect(windup.rig.hipShiftX).toBeLessThan(0)
    expect(windup.rig.upperPitch).toBeLessThan(0)

    while (round.player.attack && round.player.attack.age < move.startup) stepRound(round, idleInput)
    const active = computeFighterMotion(round.player, 1.2, .1, false, 0)
    expect(active.pose).toBe('strike')
    expect(active.rig.hipShiftX).toBeGreaterThan(0)
    expect(active.rig.upperPitch).toBeGreaterThan(0)

    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    const recover = computeFighterMotion(round.player, 1.4, .1, false, 0)
    expect(recover.pose).toBe('recover')
    expect(recover.rig.hipShiftX).toBeGreaterThan(0)
  })

  it('adds hitstop micro-vibration and torso snap-back on landed heavy hits', () => {
    const round = createRound('Simo')
    round.opponent.feedback = { kind: 'hit', ticks: 11, heavy: true }
    round.hitstop = 4

    const full = computeFighterMotion(round.opponent, 1, 1, false, round.hitstop)
    expect(full.pose).toBe('hurt')
    expect(Math.abs(full.hitShakeX)).toBeGreaterThan(2)
    expect(full.rig.upperPitch).toBeLessThan(-.05)

    const reduced = computeFighterMotion(round.opponent, 1, 1, true, round.hitstop)
    expect(reduced.hitShakeX).toBe(0)
    expect(Math.abs(reduced.rig.upperPitch)).toBeLessThan(Math.abs(full.rig.upperPitch))
  })

  it('distinguishes block brace recoil from parry forward deflection and triggers damped camera shake', () => {
    const round = createRound('Lira')
    round.player.guarding = true
    round.player.feedback = { kind: 'block', ticks: 10, heavy: true }
    const blocked = computeFighterMotion(round.player, 1, 1, false, 0)
    expect(blocked.pose).toBe('guard')
    expect(blocked.rig.hipShiftX).toBeLessThan(0)

    round.player.feedback = { kind: 'parry', ticks: 11, heavy: true }
    round.hitstop = 4
    const parried = computeFighterMotion(round.player, 1, 1, false, round.hitstop)
    expect(parried.pose).toBe('guard')
    expect(parried.rig.hipShiftX).toBeGreaterThan(0)

    const shake = impactCameraShake(round, false)
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(1)
    expect(impactCameraShake(round, true)).toEqual({ x: 0, y: 0 })
  })

  it('steps through time-driven idle loops and stride-synced forward/backward walk clips', () => {
    expect(selectClipFrameIndex(6, 'time', 8, 0, 0)).toBe(0)
    expect(selectClipFrameIndex(6, 'time', 8, .13, 0)).toBe(1)
    expect(selectClipFrameIndex(6, 'time', 8, .75, 0)).toBe(0)

    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, false)).toBe(0)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 48, 0, false)).toBe(3)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, true)).toBe(5)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 16, 0, true)).toBe(4)
  })
})
