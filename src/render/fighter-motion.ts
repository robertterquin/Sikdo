import { arena, attackPhase, type Direction, type Fighter, type Round } from '../game/combat'
import { footworkProfiles, movementPose } from '../game/footwork'
import { fighters, type FighterName } from '../game/moves'
import type { Pose } from './art'

/**
 * Multi-joint articulated body deformation offsets (in sprite-local pixels before figureScale)
 * applied via a smooth 2D mesh grid so feet stay planted while knees flex, hips shift weight,
 * shoulders counter-weave, head stabilizes, lead hands/weapons pump, and hair/cloth flutter.
 */
export type BodyArticulation = {
  hipX: number
  hipDrop: number
  torsoX: number
  torsoBob: number
  headX: number
  headY: number
  leadHandX: number
  leadHandY: number
  rearLimbX: number
  rearLimbY: number
  hairWave: number
  clothWave: number
}

export const ZERO_ARTICULATION: BodyArticulation = {
  hipX: 0,
  hipDrop: 0,
  torsoX: 0,
  torsoBob: 0,
  headX: 0,
  headY: 0,
  leadHandX: 0,
  leadHandY: 0,
  rearLimbX: 0,
  rearLimbY: 0,
  hairWave: 0,
  clothWave: 0,
}

export type FighterTransform = {
  pose: Pose
  lean: number
  tilt: number
  height: number
  width: number
  offset: number
  liftOffset: number
  hitShakeX: number
  hitShakeY: number
  blendPose: Pose | null
  blendAlpha: number
  body: BodyArticulation
}

type IdleProfile = {
  cadence: number
  breath: number
  rock: number
  kneeDrop: number
  hipShift: number
  handPump: number
  rearPump: number
  hairAmt: number
  clothAmt: number
  guardCheckPeriod: number
}

/** Per-fighter Tekken / Mortal Kombat inspired martial-arts stance dynamics. */
export const idleProfiles: Record<FighterName, IdleProfile> = {
  // Lira: springy eskrima / boxing stance — fast knee bounce, active lead fist pump, lively ponytail.
  Lira: {
    cadence: 2.35, breath: .012, rock: .012,
    kneeDrop: 5.2, hipShift: 5.8, handPump: 5.4, rearPump: 3.2, hairAmt: 6.4, clothAmt: 3.0, guardCheckPeriod: 4.3,
  },
  // Dangal: rooted, heavy harbor-guard staff stance — deep weight transfer, steady staff tip check, whipping headband.
  Dangal: {
    cadence: 1.48, breath: .011, rock: .007,
    kneeDrop: 3.8, hipShift: 4.2, handPump: 3.8, rearPump: 3.6, hairAmt: 7.2, clothAmt: 2.4, guardCheckPeriod: 5.4,
  },
  // Sela: coiled low-hip boatwright stance — sweeping hip weave, weighty mallet heft, fluttering headscarf & apron.
  Sela: {
    cadence: 2.05, breath: .012, rock: .014,
    kneeDrop: 5.6, hipShift: 6.2, handPump: 4.8, rearPump: 4.5, hairAmt: 6.8, clothAmt: 4.8, guardCheckPeriod: 4.7,
  },
  // Simo: broad heavyweight grappler — deliberate shoulder roll, active grappling hands, swaying woven sash.
  Simo: {
    cadence: 1.32, breath: .015, rock: .009,
    kneeDrop: 4.2, hipShift: 4.8, handPump: 5.0, rearPump: 4.6, hairAmt: 1.6, clothAmt: 5.4, guardCheckPeriod: 5.8,
  },
  // Ines: percussive drummer's martial stance — crisp syncopated bounce, rhythmic drumstick taps, sweeping braid.
  Ines: {
    cadence: 2.18, breath: .013, rock: .011,
    kneeDrop: 5.0, hipShift: 5.2, handPump: 6.0, rearPump: 4.8, hairAmt: 6.6, clothAmt: 3.2, guardCheckPeriod: 4.1,
  },
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const easeInOut = (t: number) => t * t * (3 - 2 * t)

export function combatPose(fighter: Fighter): Pose | undefined {
  if (fighter.feedback?.kind === 'hit' || fighter.thrown) return 'hurt'
  if (fighter.crouching) return 'crouch'
  if (fighter.guarding || fighter.parry > 0) return 'guard'
  const phase = attackPhase(fighter.attack)
  if (phase === 'recovery' && fighter.lift > 0) return 'jump'
  if (phase) return phase === 'active' ? 'strike' : phase === 'recovery' ? 'recover' : 'windup'
}

/**
 * Computes organic standing idle articulation: planted feet, rhythmic knee flex, figure-8 hip weight shift,
 * delayed shoulder roll, stabilized opponent-locked head, active weapon/hand bobbing, fluttering hair/cloth,
 * and periodic Tekken/MK-style guard-check / weight-feint micro-actions.
 */
export function computeIdleArticulation(
  name: FighterName,
  timeSeconds: number,
  phaseOffset: number,
  strength: number,
  activityScale = 1,
): { body: BodyArticulation; guardCheck: number } {
  const p = idleProfiles[name]
  const s = strength * activityScale
  const omega = p.cadence * Math.PI
  const t = timeSeconds * omega + phaseOffset

  // Asymmetric martial-arts bounce: crisp drop into the knees, springy recovery (boxer/Tekken footwork feel).
  const rawBounce = Math.sin(t)
  const bounce = rawBounce > 0 ? Math.pow(rawBounce, 1.35) : -Math.pow(-rawBounce, .85)
  // Slower weight transfer across front/back foot (half-frequency figure-8 weave).
  const weightShift = Math.sin(t * .5 + .35)
  // Upper-body counter-weave slightly lagging behind the hip shift for natural biomechanics.
  const delayedShift = Math.sin(t * .5 - .32)
  // Slow deep chest breathing independent of the faster knee rhythm.
  const breath = Math.sin(timeSeconds * 1.45 + phaseOffset * 1.3)

  // Periodic subtle idle micro-actions every ~4–6 seconds:
  // Alternate between a crisp guard-check dip and a subtle forward weight feint.
  const cyclePos = (timeSeconds + phaseOffset * 1.7) / p.guardCheckPeriod
  const cycleIndex = Math.floor(cyclePos)
  const cycleFrac = cyclePos - cycleIndex
  const actionWindow = cycleFrac > .76 && cycleFrac < .94
    ? Math.sin(((cycleFrac - .76) / .18) * Math.PI)
    : 0
  const isGuardCheck = cycleIndex % 2 === 0
  const guardCheck = isGuardCheck ? actionWindow * s : 0
  const feintPulse = !isGuardCheck ? actionWindow * s : 0

  const hipDrop = ((.5 + .5 * bounce) * p.kneeDrop + guardCheck * 4.2 + feintPulse * 2.5) * s
  const hipX = (weightShift * p.hipShift + feintPulse * 5.2 - guardCheck * 2.0) * s
  // Torso rolls slightly forward on feints, braces upright on guard checks, counter-balances hip weave.
  const torsoX = (delayedShift * p.hipShift * .65 + feintPulse * 7.5 - guardCheck * 1.5) * s
  const torsoBob = (Math.sin(t - .55) * p.kneeDrop * .58 - breath * 2.2 - guardCheck * 2.2) * s

  // Head stabilizes on the opponent (counters part of the body weave) with subtle intense focus nods.
  const headX = (delayedShift * p.hipShift * .22 + feintPulse * 3.8) * s
  const headY = (Math.sin(t - .8) * p.kneeDrop * .34 + guardCheck * 1.6) * s

  // Lead hand / weapon actively pumps in fighting rhythm (syncopated slightly ahead of shoulder roll).
  const handBeat = Math.sin(t + .45)
  const handCross = Math.cos(t * .5 + .8)
  const leadHandX = (handCross * p.handPump * .75 + feintPulse * 6.5 - guardCheck * 3.2) * s
  const leadHandY = (handBeat * p.handPump - guardCheck * 5.5 + feintPulse * 1.8) * s

  // Rear weapon / mallet / drumstick counter-pumps to keep balance.
  const rearLimbX = (-handCross * p.rearPump * .65 - feintPulse * 3.0) * s
  const rearLimbY = (-Math.sin(t - .35) * p.rearPump + guardCheck * 2.5) * s

  // Hair / ponytail / headband / braid: wind flutter + secondary bounce lag.
  const wind = Math.sin(timeSeconds * 3.1 + phaseOffset) * .55 + Math.sin(timeSeconds * 5.4 + phaseOffset * 2) * .45
  const hairWave = (wind * p.hairAmt * .65 + Math.sin(t - 1.25) * p.hairAmt * .55) * s

  // Cloth (apron / sash / satchel): delayed swing behind hip motion.
  const clothWave = (Math.sin(t * .5 - .85) * p.clothAmt + wind * p.clothAmt * .35) * s

  return {
    body: {
      hipX,
      hipDrop,
      torsoX,
      torsoBob,
      headX,
      headY,
      leadHandX,
      leadHandY,
      rearLimbX,
      rearLimbY,
      hairWave,
      clothWave,
    },
    guardCheck,
  }
}

/**
 * Computes realistic martial-arts transforms (articulated stance dynamics, anticipation coil,
 * explosive strike lunge, follow-through recovery, hit-recoil & hitstop vibration, guard brace,
 * and airborne pitch).
 */
export function computeFighterMotion(
  fighter: Fighter,
  timeSeconds: number,
  fraction: number,
  reduced: boolean,
  hitstop: number,
  phaseOffset = 0,
): FighterTransform {
  const strength = reduced ? .35 : 1
  const profile = idleProfiles[fighter.name]
  const footProfile = footworkProfiles[fighter.name]
  const facing = fighter.facing
  const combat = combatPose(fighter)
  const wind = Math.sin(timeSeconds * 3.2 + phaseOffset) * .6 + Math.sin(timeSeconds * 5.7 + phaseOffset) * .4

  // High-frequency hitstop micro-vibration (classic Tekken/MK punch-feel freeze shudder).
  let hitShakeX = 0
  let hitShakeY = 0
  if (!reduced && hitstop > 0 && fighter.feedback) {
    const amp = fighter.feedback.kind === 'hit'
      ? (fighter.feedback.heavy ? 4.4 : 2.5)
      : fighter.feedback.kind === 'parry' ? 2.8 : 1.8
    const dir = hitstop % 2 === 0 ? 1 : -1
    hitShakeX = dir * amp * (.65 + .35 * (hitstop / 6))
    hitShakeY = ((hitstop % 3) - 1) * amp * .28
  }

  // 1. Hit reaction / throw recoil: head & upper torso whip violently back while planted legs brace.
  if (combat === 'hurt') {
    const ticks = fighter.feedback?.ticks ?? 6
    const heavy = Boolean(fighter.feedback?.heavy || fighter.thrown)
    const decay = clamp(ticks / 12, 0, 1)
    const whip = easeOutCubic(decay)
    const recoil = (heavy ? .13 : .08) * whip * strength
    const throwSpin = fighter.thrown ? -facing * .14 * strength : 0
    return {
      pose: 'hurt',
      lean: facing * recoil,
      tilt: -facing * (heavy ? .06 : .032) * whip * strength + throwSpin,
      height: 1 - (heavy ? .04 : .02) * Math.sin(decay * Math.PI) * strength,
      width: 1 + (heavy ? .04 : .02) * whip * strength,
      offset: -facing * (heavy ? 8 : 4.5) * whip * strength,
      liftOffset: heavy ? Math.sin(decay * Math.PI) * 4 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
      body: {
        hipX: -(heavy ? 5 : 3) * whip * strength,
        hipDrop: (heavy ? 7 : 4) * whip * strength,
        torsoX: -(heavy ? 14 : 8) * whip * strength,
        torsoBob: (heavy ? 4 : 2) * whip * strength,
        headX: -(heavy ? 18 : 11) * whip * strength,
        headY: -(heavy ? 3 : 1.5) * whip * strength,
        leadHandX: -(heavy ? 10 : 6) * whip * strength,
        leadHandY: -(heavy ? 9 : 5) * whip * strength,
        rearLimbX: -(heavy ? 11 : 6) * whip * strength,
        rearLimbY: (heavy ? 4 : 2) * whip * strength,
        hairWave: (-(heavy ? 14 : 8) * whip + wind * 3) * strength,
        clothWave: -(heavy ? 9 : 5) * whip * strength,
      },
    }
  }

  // 2. Combat attacks: Articulated spine coil -> Explosive hip-to-shoulder snap -> Follow-through recovery
  if (fighter.attack && (combat === 'windup' || combat === 'strike' || combat === 'recover')) {
    const { move, age } = fighter.attack
    const heavyMove = move.damage >= 12 || move.guard === 'overhead'
    const weight = heavyMove ? 1.32 : move.guard === 'low' ? 1.08 : .86

    if (combat === 'windup') {
      const p = clamp((age + fraction) / Math.max(1, move.startup), 0, 1)
      const coil = p < .78 ? Math.sin((p / .78) * Math.PI * .5) : Math.cos(((p - .78) / .22) * Math.PI * .65)
      const isOverhead = move.guard === 'overhead' || move.trajectory === 'antiAir'
      const isLow = move.guard === 'low'
      return {
        pose: 'windup',
        lean: facing * .075 * weight * coil * strength,
        tilt: -facing * (isOverhead ? .048 : .034) * weight * coil * strength,
        height: 1 + (isOverhead ? .035 : isLow ? -.065 : -.04) * weight * Math.max(0, coil) * strength,
        width: 1 + (isLow ? .05 : .03) * weight * Math.max(0, coil) * strength,
        offset: -facing * (heavyMove ? 6 : 3.2) * coil * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
        body: {
          hipX: -4.5 * weight * coil * strength,
          hipDrop: (isLow ? 9 : isOverhead ? 3 : 6) * weight * Math.max(0, coil) * strength,
          torsoX: -9.5 * weight * coil * strength,
          torsoBob: (isOverhead ? -5 : 4) * weight * Math.max(0, coil) * strength,
          headX: -6.5 * weight * coil * strength,
          headY: (isOverhead ? -3 : 2) * weight * Math.max(0, coil) * strength,
          leadHandX: -11 * weight * coil * strength,
          leadHandY: (isOverhead ? -10 : isLow ? 7 : -2) * weight * coil * strength,
          rearLimbX: -8 * weight * coil * strength,
          rearLimbY: (isOverhead ? -6 : 3) * weight * coil * strength,
          hairWave: (8 * coil + wind * 3) * strength,
          clothWave: 6 * coil * strength,
        },
      }
    }

    if (combat === 'strike') {
      const p = clamp((age - move.startup + fraction) / Math.max(1, move.active), 0, 1)
      const snap = Math.exp(-p * 2.4)
      const isOverhead = move.guard === 'overhead'
      const isAntiAir = move.trajectory === 'antiAir'
      const isLow = move.guard === 'low'
      const isAir = move.trajectory === 'air'
      const drive = .45 + .55 * snap
      return {
        pose: 'strike',
        lean: -facing * (.085 + (heavyMove ? .04 : 0)) * drive * strength,
        tilt: facing * (isOverhead ? .062 : isAntiAir ? -.048 : isAir ? .065 : .034) * weight * drive * strength,
        height: 1 + (isAntiAir ? .06 : isLow ? -.055 : isOverhead ? -.025 : .015) * snap * strength,
        width: 1 + (isLow ? .05 : .025) * snap * strength,
        offset: facing * (heavyMove ? 9.5 : 5.5) * (.35 + .65 * snap) * strength,
        liftOffset: isAntiAir ? 5 * snap * strength : 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
        body: {
          hipX: 6.5 * weight * drive * strength,
          hipDrop: (isLow ? 8 : isAntiAir ? -4 : 4) * snap * strength,
          torsoX: 11.5 * weight * drive * strength,
          torsoBob: (isOverhead ? 6 : isAntiAir ? -7 : 2) * snap * strength,
          headX: 8.5 * weight * drive * strength,
          headY: (isOverhead ? 4 : isAntiAir ? -5 : 1) * snap * strength,
          leadHandX: 14 * weight * snap * strength,
          leadHandY: (isOverhead ? 11 : isAntiAir ? -12 : isLow ? 8 : -2) * snap * strength,
          rearLimbX: -6 * snap * strength,
          rearLimbY: 3 * snap * strength,
          hairWave: (-12 * snap + wind * 3) * strength,
          clothWave: -8 * snap * strength,
        },
      }
    }

    // Recovery: carry momentum follow-through and smoothly settle back into living stance.
    const p = clamp((age - move.startup - move.active + fraction) / Math.max(1, move.recovery), 0, 1)
    const carry = 1 - easeOutCubic(p)
    const settle = Math.sin(p * Math.PI) * .02
    return {
      pose: 'recover',
      lean: -facing * .05 * weight * carry * strength,
      tilt: facing * .025 * weight * carry * strength,
      height: 1 - (.022 * carry + settle) * strength,
      width: 1 + .02 * carry * strength,
      offset: facing * (heavyMove ? 5 : 2.8) * carry * strength,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: p < .36 && !reduced ? 'strike' : null,
      blendAlpha: p < .36 && !reduced ? (1 - p / .36) * .46 : 0,
      body: {
        hipX: 4 * weight * carry * strength,
        hipDrop: (3.5 * carry + Math.sin(p * Math.PI) * 2.5) * strength,
        torsoX: 7 * weight * carry * strength,
        torsoBob: 2 * carry * strength,
        headX: 5 * weight * carry * strength,
        headY: 1 * carry * strength,
        leadHandX: 8 * weight * carry * strength,
        leadHandY: 3 * carry * strength,
        rearLimbX: -3 * carry * strength,
        rearLimbY: 1.5 * carry * strength,
        hairWave: (-7 * carry + wind * 3.5) * strength,
        clothWave: -5 * carry * strength,
      },
    }
  }

  // 3. Guard & Parry (articulated brace absorption, parry snap, and tense defensive micro-shift)
  if (combat === 'guard') {
    const isParryFlash = fighter.feedback?.kind === 'parry' || fighter.parry > 0
    const isBlockRecoil = fighter.feedback?.kind === 'block'
    const feedbackDecay = fighter.feedback ? clamp(fighter.feedback.ticks / 12, 0, 1) : 0

    if (isParryFlash) {
      const snap = fighter.feedback?.kind === 'parry' ? easeOutCubic(feedbackDecay) : fighter.parry / 4
      return {
        pose: 'guard',
        lean: -facing * .06 * snap * strength,
        tilt: facing * .038 * snap * strength,
        height: 1 + .028 * snap * strength,
        width: 1 - .01 * snap * strength,
        offset: facing * 5 * snap * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
        body: {
          hipX: 4 * snap * strength,
          hipDrop: -2 * snap * strength,
          torsoX: 8 * snap * strength,
          torsoBob: -4 * snap * strength,
          headX: 5 * snap * strength,
          headY: -2 * snap * strength,
          leadHandX: 11 * snap * strength,
          leadHandY: -9 * snap * strength,
          rearLimbX: -4 * snap * strength,
          rearLimbY: -3 * snap * strength,
          hairWave: (-9 * snap + wind * 3) * strength,
          clothWave: -5 * snap * strength,
        },
      }
    }

    if (isBlockRecoil) {
      const brace = easeOutCubic(feedbackDecay)
      const heavy = Boolean(fighter.feedback?.heavy)
      return {
        pose: 'guard',
        lean: facing * (heavy ? .075 : .045) * brace * strength,
        tilt: -facing * (heavy ? .032 : .018) * brace * strength,
        height: 1 - (heavy ? .045 : .025) * brace * strength,
        width: 1 + (heavy ? .04 : .02) * brace * strength,
        offset: -facing * (heavy ? 6 : 3.5) * brace * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
        body: {
          hipX: -(heavy ? 5 : 3) * brace * strength,
          hipDrop: (heavy ? 8 : 5) * brace * strength,
          torsoX: -(heavy ? 10 : 6) * brace * strength,
          torsoBob: (heavy ? 4 : 2.5) * brace * strength,
          headX: -(heavy ? 7 : 4) * brace * strength,
          headY: (heavy ? 2.5 : 1.5) * brace * strength,
          leadHandX: -(heavy ? 9 : 5) * brace * strength,
          leadHandY: (heavy ? 3 : 1.5) * brace * strength,
          rearLimbX: -(heavy ? 6 : 3) * brace * strength,
          rearLimbY: 2 * brace * strength,
          hairWave: (-(heavy ? 9 : 5) * brace + wind * 3) * strength,
          clothWave: -(heavy ? 6 : 3.5) * brace * strength,
        },
      }
    }

    const tense = computeIdleArticulation(fighter.name, timeSeconds, phaseOffset, strength, .52).body
    return {
      pose: 'guard',
      lean: facing * .014 * strength,
      tilt: 0,
      height: 1 - .015 * strength,
      width: 1 + .012 * strength,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
      body: {
        ...tense,
        hipDrop: tense.hipDrop + 2.5 * strength,
        leadHandY: tense.leadHandY - 2 * strength,
      },
    }
  }

  // 4. Crouch stance: low tense coiled readiness with subtle shoulder/hand/hair motion
  if (combat === 'crouch') {
    const low = computeIdleArticulation(fighter.name, timeSeconds, phaseOffset, strength, .62).body
    return {
      pose: 'crouch',
      lean: -facing * .015 * strength,
      tilt: 0,
      height: 1,
      width: 1,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
      body: low,
    }
  }

  // 5. Footwork, Dash, Jump, Landing & Full Articulated Living Idle Stance
  const base = movementPose(fighter, fraction, reduced)

  if (fighter.lift > 0) {
    const rise = fighter.velocity / fighters[fighter.name].jumpSpeed
    const horiz = fighter.lateralSpeed / fighters[fighter.name].airSpeed
    const pitch = horiz * .115 * strength - facing * rise * .045 * strength
    return {
      ...base,
      tilt: pitch,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
      body: {
        ...ZERO_ARTICULATION,
        hairWave: (-horiz * 9 + rise * 7 + wind * 4) * strength,
        clothWave: (-horiz * 7 + rise * 5) * strength,
      },
    }
  }

  if (fighter.dash) {
    const p = clamp((fighter.dash.age - 1 + fraction) / fighter.dash.duration, 0, 1)
    const drive = Math.sin(Math.PI * p)
    const forward = fighter.dash.direction === facing ? 1 : -1
    const dashTilt = fighter.dash.direction * (fighter.dash.back ? .038 : .075) * drive * strength
    return {
      ...base,
      tilt: dashTilt,
      liftOffset: fighter.dash.back ? drive * 3.5 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
      body: {
        ...ZERO_ARTICULATION,
        hipX: forward * 4 * drive * strength,
        hipDrop: 5.5 * drive * strength,
        torsoX: forward * 9 * drive * strength,
        headX: forward * 6 * drive * strength,
        leadHandX: forward * 8 * drive * strength,
        hairWave: (-forward * 13 * drive + wind * 3) * strength,
        clothWave: -forward * 10 * drive * strength,
      },
    }
  }

  // Walking gait: articulated stride with planted-foot flex, shoulder counter-swing, and hair/cloth motion.
  if (fighter.footwork && fighter.footwork.phase === 'gait') {
    const length = fighters[fighter.name].strideLength
    const dist = Math.max(0, fighter.stride - fighter.footwork.origin)
    const phase = (dist % length) / length
    const forward = fighter.footwork.direction === facing ? 1 : -1
    const strideWave = Math.sin(phase * Math.PI * 2)
    const stepDrop = (1 - Math.abs(Math.sin(phase * Math.PI))) * 4.5 * strength
    const tilt = fighter.footwork.direction * footProfile.lean * .25 * strength
    const transitionBand = Math.abs(phase - .16) < .09 || Math.abs(phase - footProfile.plant) < .09
    return {
      ...base,
      tilt,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: transitionBand && !reduced ? (base.pose === 'step' ? 'ready' : 'step') : null,
      blendAlpha: transitionBand && !reduced ? .26 : 0,
      body: {
        hipX: forward * 3.5 * strength,
        hipDrop: stepDrop,
        torsoX: (forward * 5.5 + strideWave * 2.5) * strength,
        torsoBob: -Math.abs(strideWave) * 2.5 * strength,
        headX: forward * 3.2 * strength,
        headY: -Math.abs(strideWave) * 1.4 * strength,
        leadHandX: (strideWave * 4.8 + forward * 2) * strength,
        leadHandY: -Math.cos(phase * Math.PI * 2) * 3.5 * strength,
        rearLimbX: -strideWave * 4.2 * strength,
        rearLimbY: Math.cos(phase * Math.PI * 2) * 2.8 * strength,
        hairWave: (-forward * 6 + Math.sin(phase * Math.PI * 2 - .8) * profile.hairAmt * .65 + wind * 3.5) * strength,
        clothWave: (-forward * 5 + Math.sin(phase * Math.PI * 2 - .6) * profile.clothAmt * .7) * strength,
      },
    }
  }

  // Standing neutral (or settling from landing/brake): FULL articulated Tekken/MK fighting stance!
  const idleFactor = fighter.landing > 0 || fighter.footwork ? .38 : 1
  const { body, guardCheck } = computeIdleArticulation(fighter.name, timeSeconds, phaseOffset, strength, idleFactor)
  const settleDrop = fighter.landing > 0 ? (fighter.landing / footProfile.landing.ticks) * 6.5 * strength : 0
  return {
    pose: base.pose,
    lean: base.lean,
    tilt: 0,
    height: base.height,
    width: base.width,
    offset: base.offset,
    liftOffset: 0,
    hitShakeX,
    hitShakeY,
    // Subtle Tekken/MK periodic guard-check blend when standing neutral.
    blendPose: !reduced && guardCheck > .18 && idleFactor === 1 ? 'guard' : null,
    blendAlpha: !reduced && guardCheck > .18 && idleFactor === 1 ? guardCheck * .34 : 0,
    body: {
      ...body,
      hipDrop: body.hipDrop + settleDrop,
    },
  }
}

/** Computes a subtle damped camera micro-shake on heavy impacts and parries (Tekken/MK weight). */
export function impactCameraShake(round: Round, reduced: boolean): { x: number; y: number } {
  if (reduced) return { x: 0, y: 0 }
  let mag = 0
  const seed = round.elapsed * 3 + round.hitstop
  for (const f of [round.player, round.opponent]) {
    if (!f.feedback) continue
    const fresh = clamp((f.feedback.ticks - 6) / 6, 0, 1)
    if (f.feedback.kind === 'hit' && f.feedback.heavy) mag = Math.max(mag, 4.2 * (round.hitstop > 0 ? 1 : fresh))
    else if (f.feedback.kind === 'parry') mag = Math.max(mag, 3.2 * (round.hitstop > 0 ? 1 : fresh))
    else if (f.feedback.kind === 'hit' && round.hitstop > 0) mag = Math.max(mag, 2.0)
    else if (f.feedback.kind === 'block' && f.feedback.heavy && round.hitstop > 0) mag = Math.max(mag, 1.8)
  }
  if (mag <= .1) return { x: 0, y: 0 }
  return {
    x: Math.sin(seed * 2.9) * mag,
    y: Math.cos(seed * 3.7) * mag * .65,
  }
}

// ==================== GROUNDED KINETIC DUST & FOOTWORK PARTICLES ====================
type DustPuff = {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  age: number
  life: number
  alpha: number
  color: string
}

type FighterSnapshot = {
  x: number
  lift: number
  dash: boolean
  footworkPhase: string | null
  feedbackTicks: number
}

const dustPool: DustPuff[] = []
const lastSnapshots = new Map<string, FighterSnapshot>()
let lastRoundElapsed = -1

function emitDust(x: number, direction: Direction, count: number, power: number, heavy: boolean) {
  for (let i = 0; i < count; i++) {
    const spread = (i / Math.max(1, count - 1) - .5) * 2
    const speed = (18 + Math.abs(spread) * 22 + (i % 3) * 8) * power
    dustPool.push({
      x: x + spread * (heavy ? 18 : 10),
      y: arena.floor + 2 - (i % 2) * 2,
      vx: -direction * speed + spread * 14,
      vy: -(12 + (i % 3) * 9) * power,
      radius: (heavy ? 7.5 : 4.5) + (i % 3) * 2.5,
      age: 0,
      life: .28 + (i % 3) * .09,
      alpha: heavy ? .38 : .26,
      color: i % 2 === 0 ? '216,204,184' : '178,168,152',
    })
  }
  if (dustPool.length > 60) dustPool.splice(0, dustPool.length - 60)
}

export function updateAndDrawFighterDust(
  ctx: CanvasRenderingContext2D,
  round: Round,
  dtSeconds: number,
  reduced: boolean,
) {
  if (round.elapsed < lastRoundElapsed) {
    dustPool.length = 0
    lastSnapshots.clear()
  }
  lastRoundElapsed = round.elapsed
  if (reduced) {
    dustPool.length = 0
    return
  }

  for (const [slot, f] of [['p', round.player], ['o', round.opponent]] as const) {
    const prev = lastSnapshots.get(slot)
    const heavyBody = f.name === 'Simo' || f.name === 'Dangal'
    if (prev) {
      if (prev.lift > 6 && f.lift === 0) {
        emitDust(f.x, f.facing, heavyBody ? 8 : 5, heavyBody ? 1.25 : .9, heavyBody)
      }
      if (prev.lift === 0 && f.lift > 4) {
        emitDust(f.x, f.facing, 4, .75, false)
      }
      if (!prev.dash && f.dash) {
        emitDust(f.x, f.dash.direction, 6, 1.15, heavyBody)
      }
      const curPhase = f.footwork?.phase ?? null
      if (curPhase && curPhase !== prev.footworkPhase && (curPhase === 'pivot' || curPhase === 'brake')) {
        emitDust(f.x, f.footwork?.direction ?? f.facing, 3, .7, false)
      }
      const fbTicks = f.feedback?.ticks ?? 0
      if (fbTicks > prev.feedbackTicks && f.lift === 0 && (f.feedback?.kind === 'block' || f.feedback?.heavy)) {
        emitDust(f.x, f.facing, 5, .95, Boolean(f.feedback?.heavy))
      }
    }
    lastSnapshots.set(slot, {
      x: f.x,
      lift: f.lift,
      dash: Boolean(f.dash),
      footworkPhase: f.footwork?.phase ?? null,
      feedbackTicks: f.feedback?.ticks ?? 0,
    })
  }

  if (dustPool.length === 0) return
  ctx.save()
  const stepDt = clamp(dtSeconds, 0, .05)
  for (let i = dustPool.length - 1; i >= 0; i--) {
    const p = dustPool[i]
    p.age += stepDt
    if (p.age >= p.life) {
      dustPool.splice(i, 1)
      continue
    }
    const progress = p.age / p.life
    p.x += p.vx * stepDt
    p.y += p.vy * stepDt
    p.vx *= Math.pow(.08, stepDt)
    p.vy += 26 * stepDt
    const r = p.radius * (1 + progress * 1.45)
    const alpha = p.alpha * (1 - easeInOut(progress))
    ctx.fillStyle = `rgba(${p.color},${alpha})`
    ctx.beginPath()
    ctx.ellipse(p.x, p.y, r, r * .52, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

/** Draws a sleek Tekken/MK-inspired kinetic weapon & strike motion-blur arc during active attack frames. */
export function drawStrikeArc(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  scale: number,
  fraction: number,
  reduced: boolean,
) {
  const attack = fighter.attack
  if (reduced || !attack || attack.move.projectile) return
  const phase = attackPhase(attack)
  if (phase !== 'active' && !(phase === 'recovery' && attack.age < attack.move.startup + attack.move.active + 2)) return

  const progress = clamp((attack.age - attack.move.startup + fraction) / (attack.move.active + 2), 0, 1)
  const alpha = Math.sin(Math.min(1, progress) * Math.PI) * .62
  if (alpha <= .04) return

  const { move } = attack
  const reach = move.reach * scale * .82
  const footY = arena.floor - fighter.lift
  const facing = fighter.facing
  const heavy = move.damage >= 12 || move.guard === 'overhead'
  const coreColor = heavy ? 'rgba(255,232,190,' : 'rgba(235,244,248,'
  const edgeColor = fighters[fighter.name].color

  ctx.save()
  ctx.translate(fighter.x, footY)
  ctx.scale(facing, 1)
  ctx.lineCap = 'round'

  const drawRibbon = (cx: number, cy: number, rx: number, ry: number, start: number, end: number, ccw = false) => {
    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, 0, start, end, ccw)
    ctx.strokeStyle = edgeColor
    ctx.globalAlpha = alpha * .55
    ctx.lineWidth = heavy ? 13 : 8
    ctx.stroke()

    ctx.beginPath()
    ctx.ellipse(cx, cy, rx, ry, 0, start + (ccw ? -.12 : .12), end, ccw)
    ctx.strokeStyle = `${coreColor}${alpha})`
    ctx.globalAlpha = 1
    ctx.lineWidth = heavy ? 4.5 : 3
    ctx.stroke()
  }

  if (move.trajectory === 'antiAir') {
    drawRibbon(reach * .25, -135 * scale, reach * .72, 74 * scale, .35, -1.55, true)
  } else if (move.guard === 'overhead') {
    drawRibbon(reach * .2, -112 * scale, reach * .86, 86 * scale, -1.65, .28, false)
  } else if (move.guard === 'low') {
    drawRibbon(reach * .25, -34 * scale, reach * .9, 26 * scale, -2.35, .15, false)
  } else if (move.trajectory === 'air') {
    drawRibbon(reach * .22, -72 * scale, reach * .78, 52 * scale, -1.1, .65, false)
  } else {
    drawRibbon(reach * .18, -98 * scale, reach * .88, 34 * scale, -.72, .26, false)
  }

  ctx.restore()
}
