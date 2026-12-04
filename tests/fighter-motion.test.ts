import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { computeFighterMotion, idleProfiles, impactCameraShake } from '../src/render/fighter-motion'

describe('realistic articulated fighter kinematics', () => {
  it.each(roster)('gives %s articulated knee-flex, hip weight-shift, hand pump, and hair/cloth motion while standing', name => {
    const round = createRound(name)
    const a = computeFighterMotion(round.player, .12, 1, false, 0)
    const b = computeFighterMotion(round.player, .58, 1, false, 0)

    expect(a.pose).toBe('ready')
    // Feet stay planted instead of uniformly stretching the entire sprite vertically.
    expect(a.height).toBe(1)
    expect(a.body.hipDrop).not.toBeCloseTo(b.body.hipDrop, 2)
    expect(a.body.hipX).not.toBeCloseTo(b.body.hipX, 2)
    expect(a.body.leadHandY).not.toBeCloseTo(b.body.leadHandY, 2)
    expect(a.body.hairWave).not.toBeCloseTo(b.body.hairWave, 2)
  })

  it('triggers a periodic neutral guard-check micro-action and cancels immediately on movement', () => {
    const round = createRound('Lira')
    const guardCheckTime = idleProfiles.Lira.guardCheckPeriod * .85
    const idleCheck = computeFighterMotion(round.player, guardCheckTime, 1, false, 0)
    expect(idleCheck.blendPose).toBe('guard')
    expect(idleCheck.blendAlpha).toBeGreaterThan(0)

    stepRound(round, { ...idleInput, move: 1 })
    const moving = computeFighterMotion(round.player, guardCheckTime, 1, false, 0)
    expect(moving.blendPose).not.toBe('guard')
  })

  it('coils hips, torso, and weapon backward during windup, snaps forward on strike, and blends follow-through into recovery', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy

    for (let i = 0; i < Math.floor(move.startup * .5); i++) stepRound(round, idleInput)
    const windup = computeFighterMotion(round.player, 1, .5, false, 0)
    expect(windup.pose).toBe('windup')
    expect(windup.body.torsoX).toBeLessThan(0)
    expect(windup.body.leadHandX).toBeLessThan(0)

    while (round.player.attack && round.player.attack.age < move.startup) stepRound(round, idleInput)
    const active = computeFighterMotion(round.player, 1.2, .1, false, 0)
    expect(active.pose).toBe('strike')
    expect(active.body.torsoX).toBeGreaterThan(0)
    expect(active.body.leadHandX).toBeGreaterThan(0)

    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    const recover = computeFighterMotion(round.player, 1.4, .1, false, 0)
    expect(recover.pose).toBe('recover')
    expect(recover.blendPose).toBe('strike')
    expect(recover.blendAlpha).toBeGreaterThan(0)
  })

  it('whips head and torso backward with hitstop micro-vibration on landed heavy hits', () => {
    const round = createRound('Simo')
    round.opponent.feedback = { kind: 'hit', ticks: 11, heavy: true }
    round.hitstop = 4

    const full = computeFighterMotion(round.opponent, 1, 1, false, round.hitstop)
    expect(full.pose).toBe('hurt')
    expect(Math.abs(full.hitShakeX)).toBeGreaterThan(2)
    expect(full.body.headX).toBeLessThan(full.body.torsoX)
    expect(full.body.torsoX).toBeLessThan(full.body.hipX)

    const reduced = computeFighterMotion(round.opponent, 1, 1, true, round.hitstop)
    expect(reduced.hitShakeX).toBe(0)
    expect(Math.abs(reduced.body.headX)).toBeLessThan(Math.abs(full.body.headX))
  })

  it('distinguishes block brace recoil from parry forward deflection and triggers damped camera shake', () => {
    const round = createRound('Lira')
    round.player.guarding = true
    round.player.feedback = { kind: 'block', ticks: 10, heavy: true }
    const blocked = computeFighterMotion(round.player, 1, 1, false, 0)
    expect(blocked.pose).toBe('guard')
    expect(blocked.body.torsoX).toBeLessThan(0)

    round.player.feedback = { kind: 'parry', ticks: 11, heavy: true }
    round.hitstop = 4
    const parried = computeFighterMotion(round.player, 1, 1, false, round.hitstop)
    expect(parried.pose).toBe('guard')
    expect(parried.body.torsoX).toBeGreaterThan(0)
    expect(parried.body.leadHandX).toBeGreaterThan(0)

    const shake = impactCameraShake(round, false)
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(1)
    expect(impactCameraShake(round, true)).toEqual({ x: 0, y: 0 })
  })
})
