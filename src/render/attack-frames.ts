import type { CombatName } from '../expansion/combatants'
import type { Fighter } from '../game/combat'
import type { Pose } from './art'

// A ready hold uses the full showcase unless the fighter has a distinct planted pose.
type Drawing = 'ready' | 'step' | 'guard' | 'crouch' | 'windup-mid' | 'windup-low'
type AttackKeys = {
  prepare: Drawing
  retract: Drawing
  /** Point in startup at which the fighter starts driving out of the windup. */
  release: number
  /** Weight carried past contact, relative to a short baton strike. */
  carry: number
}

export const attackKeys: Record<CombatName, AttackKeys> = {
  Pio:     { prepare: 'step', retract: 'ready', release: .64, carry: .90 },
  Maya:    { prepare: 'guard', retract: 'ready', release: .66, carry: .82 },
  Badong:  { prepare: 'guard', retract: 'step', release: .79, carry: 1.22 },
  Nena:    { prepare: 'ready', retract: 'guard', release: .71, carry: .99 },
  Isko:    { prepare: 'step', retract: 'ready', release: .73, carry: 1.13 },
  Lira:    { prepare: 'ready', retract: 'ready', release: .67, carry: .82 },
  Dangal:  { prepare: 'guard', retract: 'ready', release: .78, carry: 1.16 },
  Sela:    { prepare: 'guard', retract: 'windup-low', release: .71, carry: 1.05 },
  Simo:    { prepare: 'step',  retract: 'step', release: .8, carry: 1.25 },
  Ines:    { prepare: 'guard', retract: 'ready', release: .69, carry: .86 },
  Belen:   { prepare: 'guard', retract: 'windup-low', release: .79, carry: 1.22 },
  Kiko:    { prepare: 'ready', retract: 'ready', release: .73, carry: 1.05 },
  Mina:    { prepare: 'guard', retract: 'ready', release: .62, carry: .75 },
  Aris:    { prepare: 'guard', retract: 'ready', release: .74, carry: .9 },
  Tala:    { prepare: 'guard', retract: 'windup-low', release: .65, carry: .9 },
  Tomas:   { prepare: 'guard', retract: 'ready', release: .75, carry: 1.12 },
  Dalisay: { prepare: 'guard', retract: 'ready', release: .64, carry: .94 },
  Nardo:   { prepare: 'guard', retract: 'windup-mid', release: .77, carry: 1.15 },
  Pilar:   { prepare: 'ready', retract: 'ready', release: .66, carry: .8 },
  Ramon:   { prepare: 'ready', retract: 'ready', release: .63, carry: .85 },
}

/** Extra illustrated holds use strike age, so replay, rollback and hitstop
 * sample the same drawing. Never replace an active attack or its initial hold. */
export function transitionDrawing(fighter: Fighter, pose: Pose): Drawing | undefined {
  const attack = fighter.attack
  if (!attack || attack.age < 0 || attack.airborne || fighter.lift > 0) return
  const { age, move } = attack
  if (move.counterStance || move.trajectory || move.vault || move.throwDistance) return
  const keys = attackKeys[fighter.name]
  if (pose === 'windup') {
    // Short checks start directly on their tell. For a run-in, spend the
    // opening part of travel on the leading foot before planting to strike.
    if (move.signaturePose || move.trap || (move.skillVfx === 'wave' && move.projectile) || move.startup < 10 || age >= Math.round(move.startup * .26)) return
    if (move.guard === 'low') return 'crouch'
    if ((move.travel ?? 0) >= 30) return 'step'
    return keys.prepare
  }
  if (pose !== 'recover') return
  // Bespoke signature and full-technique skills already return cleanly to the showcase stance.
  if (move.signaturePose || move.trap || (move.skillVfx === 'wave' && move.projectile)) return
  const progress = (age - move.startup - move.active) / move.recovery
  if (progress < .25 || progress >= .82) return
  // Descending weapons must finish below the waist before the fighter rises.
  // Going through high guard first makes the hammer or hook swing twice.
  if (move.guard === 'overhead' && keys.retract === 'windup-low') {
    return progress < .57 ? 'windup-low' : 'ready'
  }
  // Draw the staff back along its thrust line before lifting it. The twin
  // sticks close into Ramon's crossed stance only once, at the very end.
  if (fighter.name === 'Nardo' && move.guard === 'mid' && !move.signaturePose) {
    return progress < .57 ? 'windup-mid' : 'guard'
  }
  if (fighter.name === 'Ramon' && move.guard === 'mid') return 'ready'
  if (progress < .57) return
  // Rise out of a low sweep with the weapon down. Never swing a hammer
  // downward after a straight jab, or replay the tell of a special.
  if (move.guard === 'low') return 'windup-low'
  if (keys.retract === 'windup-low' && move.guard !== 'overhead') return 'ready'
  return keys.retract
}
