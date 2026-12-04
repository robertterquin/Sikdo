import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { computeFighterMotion, impactCameraShake } from '../src/render/fighter-motion'

describe('realistic fighter kinematics', () => {
  it.each(roster)('gives %s a living martial-arts idle breathing rhythm', name => {
    const round = createRound(name)
    const a = computeFighterMotion(round.player, 0.1, 1, false, 0)
    const b = computeFighterMotion(round.player, 0.65, 1, false, 0)
    expect(a.pose).toBe('ready')
    expect(a.height).not.toBeCloseTo(b.height, 3)
  })

  it('coils backward during windup, lunges forward during active strike, and carries follow-through into recovery', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy

    // Mid-windup: coils backward away from facing (+1)
    for (let i = 0; i < Math.floor(move.startup * 0.5); i++) stepRound(round, idleInput)
    const windup = computeFighterMotion(round.player, 1, 0.5, false, 0)
    expect(windup.pose).toBe('windup')
    expect(windup.offset).toBeLessThan(0)
    expect(windup.lean).toBeGreaterThan(0)

    // Active strike: snaps forward into the target
    while (round.player.attack && round.player.attack.age < move.startup) stepRound(round, idleInput)
    const active = computeFighterMotion(round.player, 1.2, 0.1, false, 0)
    expect(active.pose).toBe('strike')
    expect(active.offset).toBeGreaterThan(0)
    expect(active.lean).toBeLessThan(0)

    // Early recovery: blends smoothly from strike follow-through
    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    const recover = computeFighterMotion(round.player, 1.4, 0.1, false, 0)
    expect(recover.pose).toBe('recover')
    expect(recover.blendPose).toBe('strike')
    expect(recover.blendAlpha).toBeGreaterThan(0)
  })

  it('adds hitstop micro-vibration and whip-back recoil on landed heavy hits', () => {
    const round = createRound('Simo')
    round.opponent.feedback = { kind: 'hit', ticks: 11, heavy: true }
    round.hitstop = 4

    const full = computeFighterMotion(round.opponent, 1, 1, false, round.hitstop)
    expect(full.pose).toBe('hurt')
    expect(Math.abs(full.hitShakeX)).toBeGreaterThan(2)
    expect(Math.abs(full.tilt)).toBeGreaterThan(0.05)

    const reduced = computeFighterMotion(round.opponent, 1, 1, true, round.hitstop)
    expect(reduced.hitShakeX).toBe(0)
    expect(Math.abs(reduced.tilt)).toBeLessThan(Math.abs(full.tilt))
  })

  it('distinguishes block brace recoil from parry forward deflection and triggers damped camera shake', () => {
    const round = createRound('Lira')
    round.player.guarding = true
    round.player.feedback = { kind: 'block', ticks: 10, heavy: true }
    const blocked = computeFighterMotion(round.player, 1, 1, false, 0)
    expect(blocked.pose).toBe('guard')
    expect(blocked.offset).toBeLessThan(0)

    round.player.feedback = { kind: 'parry', ticks: 11, heavy: true }
    round.hitstop = 4
    const parried = computeFighterMotion(round.player, 1, 1, false, round.hitstop)
    expect(parried.pose).toBe('guard')
    expect(parried.offset).toBeGreaterThan(0)

    const shake = impactCameraShake(round, false)
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(1)
    expect(impactCameraShake(round, true)).toEqual({ x: 0, y: 0 })
  })
})
