import { computeFighterMotion, computeNaturalStance } from '../src/render/fighter-motion'
import { expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters, roster, type FighterName, type MoveId } from '../src/game/moves'
import { transitionDrawing } from '../src/render/attack-frames'

function attacking(name: FighterName, id: MoveId, age = 0) {
  const player = createRound(name).player
  const move = fighters[name].moves[id]
  const attack = { move, age, x: player.x, facing: player.facing, contact: null, comboQueued: false }
  return { ...player, attack }
}

it.each(roster)('gives %s heavy attacks a preparation and a planted return inside existing ticks', name => {
  const fighter = attacking(name, 'heavy')
  const { startup, active, recovery } = fighter.attack.move
  expect(transitionDrawing(fighter, 'windup')).toBeDefined()
  fighter.attack.age = startup - 1
  expect(transitionDrawing(fighter, 'windup')).toBeUndefined()
  fighter.attack.age = startup + active
  expect(transitionDrawing(fighter, 'recover')).toBeUndefined()
  fighter.attack.age += Math.floor(recovery * .7)
  expect(transitionDrawing(fighter, 'recover')).toBeDefined()
  fighter.attack.age = startup + active + recovery - 1
  expect(transitionDrawing(fighter, 'recover')).toBeUndefined()
})

it.each(roster)('keeps %s contact frames, quick tells and aerial silhouettes intact', name => {
  for (const id of Object.keys(fighters[name].moves) as MoveId[]) {
    const fighter = attacking(name, id)
    const { move } = fighter.attack
    if (move.signaturePose || move.vault || move.trajectory || id === 'light') {
      expect(transitionDrawing(fighter, 'windup')).toBeUndefined()
    }
    for (let tick = move.startup; tick < move.startup + move.active; tick++) {
      fighter.attack.age = tick
      expect(transitionDrawing(fighter, 'strike')).toBeUndefined()
    }
    fighter.lift = 30
    fighter.attack.age = 1
    expect(transitionDrawing(fighter, 'windup')).toBeUndefined()
  }
})

it('distinguishes a forward step, hammer lift and a low opening', () => {
  expect(transitionDrawing(attacking('Lira', 'forward'), 'windup')).toBe('step')
  expect(transitionDrawing(attacking('Belen', 'heavy'), 'windup')).toBe('guard')
  expect(transitionDrawing(attacking('Lira', 'low'), 'windup')).toBe('crouch')
})

it.each(roster)('carries %s through contact and returns to the same idle rhythm without sliding the feet', name => {
  const f = attacking(name, 'heavy')
  const { startup, active, recovery } = f.attack.move
  const sample = (age: number, fraction: number) => {
    f.attack.age = age
    // One time stamp samples raw keys without history from the spring.
    return computeFighterMotion(f, 4, fraction, false, 0, 0, 'keys')
  }
  const last = startup + active
  const strike = sample(last - 1, 1)
  const recoil = sample(last, 0)
  expect(recoil.offset).toBeCloseTo(strike.offset)
  expect(recoil.rig.hipShiftX).toBeCloseTo(strike.rig.hipShiftX)
  expect(recoil.rig.kneeDrop).toBeCloseTo(strike.rig.kneeDrop)
  expect(recoil.rig.upperPitch).toBeCloseTo(strike.rig.upperPitch)
  const settled = sample(last + recovery - 1, 1)
  const idle = computeNaturalStance(name, 4)
  expect(settled.rig.hipShiftX).toBeCloseTo(idle.hipShiftX)
  expect(settled.rig.kneeDrop).toBeCloseTo(idle.kneeDrop)
  expect(settled.rig.upperPitch).toBeCloseTo(idle.upperPitch)
  for (let age = 0; age < last + recovery; age++) {
    const frame = sample(age, .5)
    expect(frame.rig.legSwing).toBe(0)
    expect(frame.height).toBe(1)
    expect(frame.width).toBe(1)
    expect(frame.liftOffset).toBe(0)
  }
})

it.each([
  ['Sela', 'windup-low', 'ready'],
  ['Tala', 'windup-low', 'ready'],
  ['Nardo', 'windup-mid', 'guard'],
  ['Ramon', 'ready', 'ready'],
] as const)('retracts %s along the strike path before raising the weapon', (name, retract, settle) => {
  const f = attacking(name, 'heavy')
  const { startup, active, recovery } = f.attack.move
  const at = (p: number) => {
    f.attack.age = startup + active + Math.floor(recovery * p)
    return transitionDrawing(f, 'recover')
  }
  expect(at(.15)).toBeUndefined()
  expect(at(.4)).toBe(retract)
  expect(at(.72)).toBe(settle)
  expect(at(.96)).toBeUndefined()
})
