import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { computeFighterMotion, impactCameraShake } from '../src/render/fighter-motion'
import { selectClipFrameIndex } from '../src/render/komiks'

describe('crisp fighter kinematics & multi-frame clip playback', () => {
  it.each(roster)('keeps %s undistorted and solid while standing neutral', name => {
    const round = createRound(name)
    const neutral = computeFighterMotion(round.player, 1, false, 0)
    expect(neutral.pose).toBe('ready')
    expect(neutral.height).toBe(1)
    expect(neutral.width).toBe(1)
    expect(neutral.lean).toBe(0)
    expect(neutral.tilt).toBe(0)
  })

  it('coils back on windup, snaps forward on active strike, and carries follow-through into recovery', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy

    for (let i = 0; i < Math.floor(move.startup * .5); i++) stepRound(round, idleInput)
    const windup = computeFighterMotion(round.player, .5, false, 0)
    expect(windup.pose).toBe('windup')
    expect(windup.offset).toBeLessThan(0)
    expect(windup.lean).toBeGreaterThan(0)

    while (round.player.attack && round.player.attack.age < move.startup) stepRound(round, idleInput)
    const active = computeFighterMotion(round.player, .1, false, 0)
    expect(active.pose).toBe('strike')
    expect(active.offset).toBeGreaterThan(0)
    expect(active.lean).toBeLessThan(0)

    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    const recover = computeFighterMotion(round.player, .1, false, 0)
    expect(recover.pose).toBe('recover')
    expect(recover.blendPose).toBe('strike')
    expect(recover.blendAlpha).toBeGreaterThan(0)
  })

  it('adds hitstop micro-vibration and recoil on landed heavy hits', () => {
    const round = createRound('Simo')
    round.opponent.feedback = { kind: 'hit', ticks: 11, heavy: true }
    round.hitstop = 4

    const full = computeFighterMotion(round.opponent, 1, false, round.hitstop)
    expect(full.pose).toBe('hurt')
    expect(Math.abs(full.hitShakeX)).toBeGreaterThan(2)
    expect(Math.abs(full.tilt)).toBeGreaterThan(.04)

    const reduced = computeFighterMotion(round.opponent, 1, true, round.hitstop)
    expect(reduced.hitShakeX).toBe(0)
    expect(Math.abs(reduced.tilt)).toBeLessThan(Math.abs(full.tilt))
  })

  it('distinguishes block brace recoil from parry forward deflection and triggers damped camera shake', () => {
    const round = createRound('Lira')
    round.player.guarding = true
    round.player.feedback = { kind: 'block', ticks: 10, heavy: true }
    const blocked = computeFighterMotion(round.player, 1, false, 0)
    expect(blocked.pose).toBe('guard')
    expect(blocked.offset).toBeLessThan(0)

    round.player.feedback = { kind: 'parry', ticks: 11, heavy: true }
    round.hitstop = 4
    const parried = computeFighterMotion(round.player, 1, false, round.hitstop)
    expect(parried.pose).toBe('guard')
    expect(parried.offset).toBeGreaterThan(0)

    const shake = impactCameraShake(round, false)
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(1)
    expect(impactCameraShake(round, true)).toEqual({ x: 0, y: 0 })
  })

  it('steps through time-driven idle loops and stride-synced forward/backward walk clips', () => {
    // 6-frame idle at 8 fps
    expect(selectClipFrameIndex(6, 'time', 8, 0, 0)).toBe(0)
    expect(selectClipFrameIndex(6, 'time', 8, .13, 0)).toBe(1)
    expect(selectClipFrameIndex(6, 'time', 8, .75, 0)).toBe(0)

    // 6-frame walk cycle over 96px stride distance (forward vs backward)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, false)).toBe(0)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 48, 0, false)).toBe(3)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, true)).toBe(5)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 16, 0, true)).toBe(4)
  })
})
