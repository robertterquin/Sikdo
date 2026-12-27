import type { CombatName } from '../expansion/combatants'
import type { HomeId } from '../expansion/catalog'
import { attackKeys } from './attack-frames'
import { arena, attackPhase, ECHO_CUE, THROW_TRAVEL_TICKS, type Direction, type FeedbackTrait, type Fighter, type Round } from '../game/combat'
import { footworkProfiles, getStep, movementPose } from '../game/footwork'
import { fighters, type FighterName } from '../game/moves'
import { DEFAULT_STAGE, stageSurface, type StageId } from '../game/stages'
import type { Pose } from './art'
import { drawKomiksVfxSprite } from './vfx-sprites'

/**
 * Rigid-upper-body / articulated-lower-leg human motion rig:
 * - While standing/guarding, feet stay 100% locked to the ground while knees & hips shift weight.
 * - While walking/dashing, lower legs articulate smoothly through a continuous stride swing (legSwing).
 * - Everything from the hips up (torso, arms, head, weapons) moves as ONE rigid solid piece
 *   so straight weapons and faces NEVER warp like rubber, enhanced with subtle chest breathing
 *   and critically-damped human inertia springs across every state transition.
 */
export type StanceRig = {
  /** Horizontal hip weight shift in sprite-local pixels (+ = forward toward opponent). */
  hipShiftX: number
  /** Vertical knee-flex drop in sprite-local pixels (+ = drops down toward floor). */
  kneeDrop: number
  /** Subtle rigid upper-body pitch around the hips in radians (+ = leans forward). */
  upperPitch: number
  /** Continuous lower-leg stride swing in sprite-local pixels during walking/dashing (0 when planted). */
  legSwing?: number
  /** Subtle vertical chest-breathing lift in sprite-local pixels (independent slower breath cycle). */
  breathY?: number
  /** Smooth horizontal turn-pivot foreshortening when flipping facing (1 = normal, <1 = mid-turn). */
  turnScaleX?: number
}

export const ZERO_RIG: StanceRig = {
  hipShiftX: 0,
  kneeDrop: 0,
  upperPitch: 0,
  legSwing: 0,
  breathY: 0,
  turnScaleX: 1,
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
  rig: StanceRig
}

type StanceProfile = {
  /** Base martial-arts rhythm in cycles per second (boxing / eskrima footwork tempo). */
  tempo: number
  /** Horizontal weight shift between rear and lead foot (px). */
  weightShift: number
  /** Real knee-bend drop amplitude (px). */
  kneeFlex: number
  /** Subtle solid upper-body counter-pitch around the hips (rad). */
  pitch: number
  /** Seconds between subtle natural weight-reset / feint accents. */
  feintPeriod: number
  /** Natural human breathing frequency in Hz (~0.26–0.36 Hz). */
  breathRate: number
}

/** Per-fighter grounded martial-arts stance cadence (distinct weight & rhythm per character). */
export const stanceProfiles: Record<CombatName, StanceProfile> = {
  Pio: { tempo: 1.48, weightShift: 8, kneeFlex: 7, pitch: .031, feintPeriod: 3.3, breathRate: .36 },
  Maya: { tempo: 1.21, weightShift: 7, kneeFlex: 5.8, pitch: .025, feintPeriod: 3.9, breathRate: .31 },
  Badong: { tempo: .83, weightShift: 5.5, kneeFlex: 5, pitch: .023, feintPeriod: 4.9, breathRate: .26 },
  Nena: { tempo: 1.17, weightShift: 6.8, kneeFlex: 6.3, pitch: .029, feintPeriod: 4.1, breathRate: .32 },
  Isko: { tempo: 1.06, weightShift: 6.1, kneeFlex: 5.3, pitch: .028, feintPeriod: 4.4, breathRate: .29 },
  // Lira: quick, springy eskrima / boxer weight shift on the balls of her feet.
  Lira: { tempo: 1.38, weightShift: 7.4, kneeFlex: 6.2, pitch: .030, feintPeriod: 3.8, breathRate: .35 },
  // Dangal: deliberate, heavy harbor-guard stance with deep rooted weight transfer.
  Dangal: { tempo: .88, weightShift: 5.4, kneeFlex: 4.8, pitch: .020, feintPeriod: 5.0, breathRate: .26 },
  // Sela: agile low-hip boatwright weave shifting smoothly front-to-back.
  Sela: { tempo: 1.22, weightShift: 8.0, kneeFlex: 6.6, pitch: .032, feintPeriod: 4.2, breathRate: .32 },
  // Simo: broad heavyweight grappler with slow, heavy shoulder roll & deep knee settle.
  Simo: { tempo: .78, weightShift: 6.0, kneeFlex: 5.4, pitch: .024, feintPeriod: 5.4, breathRate: .24 },
  // Ines: crisp syncopated drummer's bounce with tight forward-ready poise.
  Ines: { tempo: 1.30, weightShift: 6.6, kneeFlex: 5.8, pitch: .026, feintPeriod: 3.6, breathRate: .33 },
  // Belen: grounded anvil-stance weight shift with heavy deliberate poise.
  Belen: { tempo: .84, weightShift: 5.6, kneeFlex: 5.2, pitch: .022, feintPeriod: 5.2, breathRate: .25 },
  // Kiko: balanced river-boat sway shifting smoothly across wide footing.
  Kiko: { tempo: 1.14, weightShift: 7.0, kneeFlex: 5.8, pitch: .027, feintPeriod: 4.4, breathRate: .30 },
  // Mina: razor-quick weaver’s poise with tight, alert spring.
  Mina: { tempo: 1.44, weightShift: 6.8, kneeFlex: 6.0, pitch: .028, feintPeriod: 3.4, breathRate: .36 },
  // Aris: upright, watchful night-patrol stance with crisp measured sway.
  Aris: { tempo: 1.08, weightShift: 6.0, kneeFlex: 5.1, pitch: .022, feintPeriod: 4.6, breathRate: .29 },
  // Tala: springy mountain-runner bounce ready to vault at any instant.
  Tala: { tempo: 1.42, weightShift: 7.8, kneeFlex: 6.8, pitch: .034, feintPeriod: 3.5, breathRate: .36 },
  // Tomas: sun-baked steady coastal footing with measured raking sway.
  Tomas: { tempo: 1.02, weightShift: 6.4, kneeFlex: 5.4, pitch: .024, feintPeriod: 4.8, breathRate: .28 },
  // Dalisay: poised suspension-bridge sway with alert springy footwork.
  Dalisay: { tempo: 1.32, weightShift: 7.2, kneeFlex: 6.1, pitch: .030, feintPeriod: 3.7, breathRate: .34 },
  // Nardo: heavy lighthouse watch stance braced solidly against coastal gales.
  Nardo: { tempo: .96, weightShift: 5.8, kneeFlex: 4.9, pitch: .021, feintPeriod: 5.0, breathRate: .26 },
  // Pilar: poised nimble herbalist cadence with subtle deceptive bobbing.
  Pilar: { tempo: 1.38, weightShift: 7.6, kneeFlex: 6.4, pitch: .032, feintPeriod: 3.4, breathRate: .35 },
  // Ramon: crisp coiled arnis rhythm primed for instant twin-stick bursts.
  Ramon: { tempo: 1.44, weightShift: 7.4, kneeFlex: 6.2, pitch: .031, feintPeriod: 3.2, breathRate: .36 },
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3
const easeInOut = (t: number) => t * t * (3 - 2 * t)

type SpringChannel = { value: number; velocity: number }

/** Analytical critically-damped 2nd-order spring (unconditionally stable, C1 smooth, zero ringing). */
export function stepSpring(channel: SpringChannel, target: number, omega: number, dt: number): number {
  const clampedDt = Math.max(0, Math.min(dt, .05))
  if (clampedDt === 0) return channel.value
  const diff = channel.value - target
  const exp = Math.exp(-omega * clampedDt)
  const vTerm = channel.velocity + omega * diff
  const nextVal = target + (diff + vTerm * clampedDt) * exp
  channel.velocity = (channel.velocity - omega * vTerm * clampedDt) * exp
  channel.value = nextVal
  return nextVal
}

type SlotMotionState = {
  name: FighterName
  facing: Direction
  lastTime: number
  crouching: boolean
  guarding: boolean
  crouchAge: number
  guardAge: number
  turnAge: number
  hipShiftX: SpringChannel
  kneeDrop: SpringChannel
  upperPitch: SpringChannel
  legSwing: SpringChannel
  offset: SpringChannel
  tilt: SpringChannel
  liftOffset: SpringChannel
}

const slotStates = new Map<string, SlotMotionState>()

export function resetMotionSprings() {
  slotStates.clear()
}

function makeChannel(value: number): SpringChannel {
  return { value, velocity: 0 }
}

function snapSlot(state: SlotMotionState, raw: FighterTransform, fighter: Fighter, timeSeconds: number) {
  state.name = fighter.name
  state.facing = fighter.facing
  state.lastTime = timeSeconds
  state.crouching = fighter.crouching
  state.guarding = fighter.guarding
  state.hipShiftX = makeChannel(raw.rig.hipShiftX)
  state.kneeDrop = makeChannel(raw.rig.kneeDrop)
  state.upperPitch = makeChannel(raw.rig.upperPitch)
  state.legSwing = makeChannel(raw.rig.legSwing ?? 0)
  state.offset = makeChannel(raw.offset)
  state.tilt = makeChannel(raw.tilt)
  state.liftOffset = makeChannel(raw.liftOffset)
}

function sampleTransitions(slot: string, fighter: Fighter, timeSeconds: number, dt: number) {
  let state = slotStates.get(slot)
  const jumped = !state || state.name !== fighter.name || timeSeconds <= state.lastTime || (timeSeconds - state.lastTime) > .12
  if (!state) {
    state = {
      name: fighter.name,
      facing: fighter.facing,
      lastTime: timeSeconds,
      crouching: fighter.crouching,
      guarding: fighter.guarding,
      crouchAge: 1,
      guardAge: 1,
      turnAge: 1,
      hipShiftX: makeChannel(0),
      kneeDrop: makeChannel(0),
      upperPitch: makeChannel(0),
      legSwing: makeChannel(0),
      offset: makeChannel(0),
      tilt: makeChannel(0),
      liftOffset: makeChannel(0),
    }
    slotStates.set(slot, state)
    return { state, jumped: true }
  }
  if (jumped) {
    state.crouchAge = 1
    state.guardAge = 1
    state.turnAge = 1
    return { state, jumped: true }
  }
  if (state.crouching !== fighter.crouching) {
    state.crouching = fighter.crouching
    state.crouchAge = 0
  } else {
    state.crouchAge = Math.min(1, state.crouchAge + dt / .105)
  }
  if (state.guarding !== fighter.guarding) {
    state.guarding = fighter.guarding
    state.guardAge = 0
  } else {
    state.guardAge = Math.min(1, state.guardAge + dt / .09)
  }
  if (state.facing !== fighter.facing) {
    state.facing = fighter.facing
    state.turnAge = Math.min(1, Math.max(.18, dt / .11))
  } else {
    state.turnAge = Math.min(1, state.turnAge + dt / .11)
  }
  state.lastTime = timeSeconds
  return { state, jumped: false }
}

export function combatPose(fighter: Fighter): Pose | undefined {
  if (
    fighter.health <= 0 ||
    fighter.feedback?.kind === 'hit' ||
    fighter.feedback?.trait === 'guardBreak' ||
    fighter.thrown ||
    (fighter.stun > 0 && !fighter.guardStun && fighter.landing === 0 &&
      fighter.feedback?.trait !== 'clash' && fighter.feedback?.trait !== 'throwTech')
  ) return 'hurt'
  if (fighter.crouching) return 'crouch'
  if (fighter.guarding || fighter.parry > 0) return 'guard'
  const phase = attackPhase(fighter.attack)
  if (phase === 'recovery' && fighter.lift > 0) return 'jump'
  if (phase) return phase === 'active' ? 'strike' : phase === 'recovery' ? 'recover' : 'windup'
}

/**
 * Computes natural human standing weight-transfer & breathing over planted feet:
 * - Asymmetric knee bounce (crisp dip into the knees, buoyant rebound — real martial-arts rhythm).
 * - Half-tempo front-to-back weight shift between lead and rear leg.
 * - Independent slow ribcage breath cycle (~0.3 Hz) so torso feels alive even in brief pauses.
 * - Periodic subtle forward shoulder feint / weight reset every ~4–5s so idle never feels robotic.
 */
export function computeNaturalStance(
  name: FighterName,
  timeSeconds: number,
  phaseOffset = 0,
  strength = 1,
): StanceRig {
  if (strength <= 0) return ZERO_RIG
  const p = stanceProfiles[name]
  const beat = timeSeconds * p.tempo * Math.PI * 2 + phaseOffset

  // Asymmetric martial-arts knee rhythm: crisp sink on the downbeat, buoyant rise on the upbeat.
  const rawDip = .5 - .5 * Math.cos(beat)
  const kneeDip = Math.pow(rawDip, 1.35)

  // Slower natural weight transfer between rear foot and lead foot (1 full shift per 2 knee beats).
  const shiftWave = Math.sin(beat * .5 + .3)

  // Independent slow human chest breath (~3–4s per full inhale/exhale, out of phase with knees).
  const breath = Math.sin(timeSeconds * p.breathRate * Math.PI * 2 + phaseOffset * .7) * 1.45

  // Subtle organic micro-feint every ~4-5 seconds (real fighter checking distance & balance).
  const cycle = (timeSeconds + phaseOffset * 1.4) / p.feintPeriod
  const frac = cycle - Math.floor(cycle)
  const feint = frac > .78 && frac < .95
    ? Math.sin(((frac - .78) / .17) * Math.PI)
    : 0

  return {
    hipShiftX: (shiftWave * p.weightShift + feint * 5.8) * strength,
    kneeDrop: (kneeDip * p.kneeFlex + feint * 3.2) * strength,
    upperPitch: (Math.sin(beat * .5 - .25) * p.pitch + feint * .026) * strength,
    legSwing: 0,
    breathY: breath * strength,
    turnScaleX: 1,
  }
}

/** The two sides of a menu matchup take turns testing distance over planted feet. */
export function computeMenuStance(
  name: FighterName, time: number, facing: Direction, reduced: boolean, paired: boolean,
): StanceRig {
  const profile = stanceProfiles[name]
  const ready = { ...ZERO_RIG, kneeDrop: profile.kneeFlex, upperPitch: profile.pitch * 2 }
  if (reduced) return ready

  const rhythm = computeNaturalStance(name, time, facing === 1 ? 0 : 1.8, .65)
  const turn = 2.4
  const phase = (time + (paired && facing === -1 ? turn : 0)) % (2 * turn)
  // Ease back, commit quickly, then take longer to settle. The rival reacts just after the advance.
  const pulse = (start: number, peak: number, end: number) => {
    if (phase <= start || phase >= end) return 0
    return easeInOut(phase < peak ? (phase - start) / (peak - start) : (end - phase) / (end - peak))
  }
  const load = pulse(.28, .66, .87)
  const advance = pulse(.66, .88, 1.52)
  const check = paired ? pulse(turn + .76, turn + 1.02, turn + 1.6) : 0
  const drive = advance - .7 * load - .65 * check
  return {
    ...rhythm,
    hipShiftX: rhythm.hipShiftX + drive * profile.weightShift * 1.3,
    kneeDrop: ready.kneeDrop + rhythm.kneeDrop + (load + .55 * advance + .7 * check) * profile.kneeFlex,
    upperPitch: ready.upperPitch + rhythm.upperPitch + drive * profile.pitch * 1.6,
  }
}

function springOmegaFor(pose: Pose, fighter: Fighter): number {
  if (pose === 'strike' || pose === 'hurt' || fighter.parry > 0 || fighter.feedback?.kind === 'parry') return 36
  if (pose === 'windup') return 28
  if (fighter.dash || pose === 'guard' || pose === 'crouch') return 24
  if (fighter.lift > 0) return 22
  return 17
}

function computeTargetMotion(
  fighter: Fighter,
  timeSeconds: number,
  fraction: number,
  reduced: boolean,
  hitstop: number,
  phaseOffset: number,
  trans: SlotMotionState,
): FighterTransform {
  const strength = reduced ? .35 : 1
  const footProfile = footworkProfiles[fighter.name]
  const facing = fighter.facing
  const combat = combatPose(fighter)
  const turnWave = trans.turnAge < 1 ? Math.sin(trans.turnAge * Math.PI) : 0
  const turnScaleX = 1 - turnWave * .17 * strength
  const turnDip = turnWave * 4.2 * strength

  // High-frequency hitstop micro-vibration on landed blows & parries.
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

  // 1. Hit reaction / throw recoil: crisp torso snap-back while planted knees absorb the impact.
  if (combat === 'hurt') {
    const ticks = fighter.feedback?.ticks ?? 6
    const heavy = Boolean(fighter.feedback?.heavy || fighter.thrown)
    const decay = clamp(ticks / 12, 0, 1)
    const whip = easeOutCubic(decay)
    // The shoulder recoils first. The weighted waist catches up as the
    // knees absorb the hit, then releases before the standing pose returns.
    const recoil = heavy ? Math.sin((1 - decay) * Math.PI) ** 2 * attackKeys[fighter.name].carry : 0
    const settle = fighter.health <= 0 ? easeInOut(1 - decay) : 0
    const flight = fighter.thrown?.arc ? Math.sin(Math.PI * fighter.thrown.ticks / THROW_TRAVEL_TICKS) : 0
    const throwSpin = fighter.thrown ? Math.sign(fighter.thrown.speed) * (.14 + .72 * flight) * strength : 0
    return {
      pose: 'hurt',
      lean: 0,
      tilt: throwSpin,
      height: 1,
      width: 1,
      offset: -facing * (heavy ? 8 : 4.5) * whip * strength,
      liftOffset: heavy ? Math.sin(decay * Math.PI) * 3.5 * strength : 0,
      hitShakeX,
      hitShakeY,
      rig: fighter.thrown?.arc
        ? { ...ZERO_RIG, turnScaleX }
        : {
            hipShiftX: -((heavy ? 9.5 : 5.2) * whip + 3 * recoil + 6 * settle) * strength,
            kneeDrop: ((heavy ? 7.5 : 4.2) * whip + 6 * recoil + 29 * settle) * strength,
            upperPitch: (-(heavy ? .125 : .068) * whip + .034 * recoil + .12 * settle) * strength,
            legSwing: 0,
            breathY: 0,
            turnScaleX,
          },
    }
  }

  // 2. Combat attacks: Solid anticipation coil -> Explosive forward lunge -> Follow-through settle.
  if (fighter.attack && (combat === 'windup' || combat === 'strike' || combat === 'recover')) {
    const { move, age } = fighter.attack
    if (move.throwDistance && fighter.attack.contact === 'hit') {
      const t = clamp((age - move.startup + fraction) / THROW_TRAVEL_TICKS, 0, 1)
      const pull = Math.sin(Math.PI * t)
      const turn = fighter.attack.reverse ? 1 : 0
      const settle = 1 - easeInOut(clamp((age - move.startup - THROW_TRAVEL_TICKS) / 12, 0, 1))
      return {
        pose: combat, lean: 0, tilt: 0, height: 1, width: 1,
        offset: facing * 5 * settle * strength, liftOffset: 0, hitShakeX, hitShakeY,
        rig: {
          hipShiftX: (8 - pull * 14) * settle * strength,
          kneeDrop: (12 - 17 * pull) * settle * strength,
          upperPitch: (.16 - .32 * pull) * settle * strength,
          turnScaleX: 1 - turn * pull * .18 * strength,
        },
      }
    }
    const heavyMove = move.damage >= 12 || move.guard === 'overhead'
    const weight = heavyMove ? 1.25 : move.guard === 'low' ? 1.05 : .85
    const isVaulting = Boolean(move.vault && fighter.lift > 8)
    const keys = attackKeys[fighter.name]
    const planted = !isVaulting && !fighter.attack.airborne && !move.trajectory && !move.counterStance
    const isLow = move.guard === 'low'
    const isOverhead = move.guard === 'overhead'
    const isAntiAir = move.trajectory === 'antiAir'
    const reach = heavyMove ? 9.5 : 5.5
    const pitch = (move.rising ? -.18 : isOverhead ? .102 : isAntiAir ? -.072 : .068) * weight
    const dip = move.rising ? -4 : isLow ? 7.5 : isAntiAir ? -2.2 : 4.5
    const carry = planted ? keys.carry : 1

    if (combat === 'windup') {
      const p = clamp((age + fraction) / Math.max(1, move.startup), 0, 1)
      // Load through the rear leg, then lead with the hips before the
      // striking drawing appears. Quick weapons release earlier than hammers.
      const release = planted ? keys.release : .78
      const launch = easeInOut(clamp((p - release) / (1 - release), 0, 1))
      const coil = Math.sin(Math.min(1, p / release) * Math.PI * .5) - 1.45 * launch
      const high = isOverhead || isAntiAir
      const vaultTilt = isVaulting ? facing * ((move.travel ?? 0) < 0 ? -.16 : .14) * Math.sin(p * Math.PI) * strength : 0
      return {
        pose: 'windup',
        lean: 0,
        tilt: vaultTilt,
        height: 1,
        width: 1,
        offset: -facing * (heavyMove ? 5.5 : 2.8) * coil * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: isVaulting ? { ...ZERO_RIG, turnScaleX } : {
          hipShiftX: -9.4 * weight * coil * strength,
          kneeDrop: (isLow ? 8.8 : high ? 3.8 : 6.4) * weight * Math.max(0, coil) * strength + turnDip,
          upperPitch: -(high ? .102 : .076) * weight * coil * strength,
          legSwing: planted ? 0 : -3.5 * coil * strength,
          breathY: 0,
          turnScaleX,
        },
      }
    }

    if (combat === 'strike') {
      const p = clamp((age - move.startup + fraction) / Math.max(1, move.active), 0, 1)
      // Carry the weight slightly past impact, then meet the first
      // recovery key exactly. The weapon stays in its original contact pose.
      const travel = easeInOut(p)
      const drive = 1 + (.65 * carry - 1) * travel + .1 * Math.sin(p * Math.PI)
      const isAir = move.trajectory === 'air' || isVaulting
      return {
        pose: 'strike',
        lean: 0,
        tilt: isAir ? facing * .085 * drive * strength : 0,
        height: 1,
        width: 1,
        offset: facing * reach * (1 + (.5 * carry - 1) * travel) * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: isAir ? { ...ZERO_RIG, turnScaleX } : {
          hipShiftX: 9.2 * weight * drive * strength,
          kneeDrop: dip * (1 - .52 * travel) * strength + turnDip,
          upperPitch: pitch * drive * strength,
          legSwing: planted ? 0 : 4.5 * drive * strength,
          breathY: 0,
          turnScaleX,
        },
      }
    }

    // Recovery carries the strike's momentum through the retraction and back into stance.
    const p = clamp((age - move.startup - move.active + fraction) / Math.max(1, move.recovery), 0, 1)
    // Recoil while the arm retracts, then meet the current breathing cycle
    // before control returns. Sampling is based solely on the existing ticks.
    const retract = 1 - easeInOut(Math.min(1, p / .65))
    const rebound = Math.sin(Math.PI * clamp((p - .22) / .6, 0, 1))
    const drive = .65 * carry * retract - .18 * rebound
    const settle = easeInOut(clamp((p - .54) / .46, 0, 1))
    const stance = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * settle)
    return {
      pose: 'recover',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: facing * reach * .5 * carry * retract * strength,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: 9.2 * weight * drive * strength + stance.hipShiftX,
        kneeDrop: (dip * .48 * retract + 4 * carry * rebound) * strength + turnDip + stance.kneeDrop,
        upperPitch: pitch * drive * strength + stance.upperPitch,
        legSwing: planted ? 0 : 4.5 * drive * strength,
        breathY: stance.breathY,
        turnScaleX,
      },
    }
  }

  // 3. Guard & Parry (smooth brace settle, crisp block absorption, sharp forward parry snap)
  if (combat === 'guard') {
    const isParryFlash = fighter.feedback?.kind === 'parry' || fighter.parry > 0
    const isBlockRecoil = fighter.feedback?.kind === 'block'
    const feedbackDecay = fighter.feedback ? clamp(fighter.feedback.ticks / 12, 0, 1) : 0

    if (isParryFlash) {
      const snap = fighter.feedback?.kind === 'parry' ? easeOutCubic(feedbackDecay) : fighter.parry / 4
      return {
        pose: 'guard',
        lean: 0,
        tilt: 0,
        height: 1,
        width: 1,
        offset: facing * 5.5 * snap * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: 7.5 * snap * strength,
          kneeDrop: -1.5 * snap * strength,
          upperPitch: .06 * snap * strength,
          legSwing: 0,
          breathY: 0,
          turnScaleX,
        },
      }
    }

    if (isBlockRecoil) {
      const brace = easeOutCubic(feedbackDecay)
      const heavy = Boolean(fighter.feedback?.heavy)
      return {
        pose: 'guard',
        lean: 0,
        tilt: 0,
        height: 1,
        width: 1,
        offset: -facing * (heavy ? 6.5 : 3.8) * brace * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: -(heavy ? 7.5 : 4.2) * brace * strength,
          kneeDrop: (heavy ? 8.5 : 5.2) * brace * strength,
          upperPitch: -(heavy ? .06 : .034) * brace * strength,
          legSwing: 0,
          breathY: 0,
          turnScaleX,
        },
      }
    }

    const settle = 1 - easeOutCubic(trans.guardAge)
    const subtle = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * .45)
    return {
      pose: 'guard',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: subtle.hipShiftX - settle * 3.5 * strength,
        kneeDrop: subtle.kneeDrop + (2.8 + settle * 4.5) * strength + turnDip,
        upperPitch: subtle.upperPitch - settle * .024 * strength,
        legSwing: 0,
        breathY: (subtle.breathY ?? 0) * .7,
        turnScaleX,
      },
    }
  }

  // 4. Crouch (smooth eased knee drop into low stance + subtle tense weight shift)
  if (combat === 'crouch') {
    const dropIn = 1 - easeOutCubic(trans.crouchAge)
    const low = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * .48)
    return {
      pose: 'crouch',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: 0,
      liftOffset: dropIn * 16 * strength,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: low.hipShiftX + 2.4 * strength,
        kneeDrop: low.kneeDrop + turnDip * .6,
        upperPitch: low.upperPitch + .022 * strength,
        legSwing: 0,
        breathY: low.breathY ?? 0,
        turnScaleX,
      },
    }
  }

  // 5. Footwork, Dash, Jump, Landing & Natural Grounded Standing Stance
  const base = movementPose(fighter, fraction, reduced)

  // Full 5-stage jump physics: Takeoff push -> Rising reach -> Apex hang-float -> Descent brace
  if (fighter.lift > 0) {
    const jumpSpd = fighters[fighter.name].jumpSpeed
    const rise = clamp(fighter.velocity / jumpSpd, -1.2, 1.2)
    const horiz = clamp(fighter.lateralSpeed / fighters[fighter.name].airSpeed, -1, 1)
    const apexFloat = Math.max(0, 1 - Math.abs(rise) * 2.2)
    const takeoff = rise > .72 ? (rise - .72) / .28 : 0
    const descent = rise < -.35 ? clamp((-rise - .35) / .65, 0, 1) : 0
    const turn = typeof fighter.airStep === 'number' ? Math.sin(Math.PI * fighter.airStep / 12) : 0
    const pitch = (turn * (horiz || facing) * .34 + horiz * .115 - facing * rise * .045 + facing * descent * .038) * strength
    return {
      ...base,
      lean: 0,
      tilt: pitch,
      height: 1,
      width: 1,
      liftOffset: (takeoff * 4.5 + apexFloat * 2.0) * strength,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: horiz * facing * 4.5 * strength,
        kneeDrop: (apexFloat * -2.2 + descent * 4.0) * strength,
        upperPitch: (horiz * facing * .04 - takeoff * .04) * strength,
        legSwing: (horiz * facing * 5.5 + turn * 8) * strength,
        breathY: 0,
        turnScaleX,
      },
    }
  }

  if (fighter.dash) {
    const p = clamp((fighter.dash.age - 1 + fraction) / fighter.dash.duration, 0, 1)
    const drive = Math.sin(Math.PI * p)
    const forward = fighter.dash.direction === facing ? 1 : -1
    return {
      ...base,
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      liftOffset: (fighter.dash.back ? drive * 4.5 : drive * 2.0) * strength,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: forward * (fighter.dash.back ? 7.5 : 12.5) * drive * strength,
        kneeDrop: 7.2 * drive * strength,
        upperPitch: forward * (fighter.dash.back ? .05 : .10) * drive * strength,
        legSwing: forward * 11.5 * Math.sin(p * Math.PI * 1.5) * strength,
        breathY: 0,
        turnScaleX,
      },
    }
  }

  // Walking gait: real 4-phase human gait (push-off -> passing crest -> stride reach -> cushioned plant)
  // with continuous articulated lower-leg stride swing and forward vs. defensive backpedal posture!
  if (fighter.footwork) {
    const { phase: fwPhase, direction, origin } = fighter.footwork
    const forward = direction === facing ? 1 : -1
    const age = Math.max(0, fighter.footwork.age - 1 + fraction)

    if (fwPhase === 'gait') {
      const length = fighters[fighter.name].strideLength
      const dist = Math.max(0, fighter.stride - origin)
      // Match the illustrated passing foot and the game's actual footfall,
      // including the uneven steps of fighters like Ines.
      const step = getStep(footProfile, length, dist)
      const stepPhase = step.phase - footProfile.plant
      // Lowest at contact, highest as the free foot passes the planted leg.
      const contactDip = Math.cos(stepPhase * Math.PI * 2) * .5 + .5
      const stepDrop = (contactDip * 6.8 - (1 - contactDip) * 1.4) * strength
      // Continuous shin/foot stride swing synced to distance walked
      const swing = Math.sin(stepPhase * Math.PI * 2) * (forward === 1 ? 9.5 : 7.5) * strength
      // Assertive lean forward when advancing, measured defensive poise when stepping back
      const postureBias = forward === 1 ? 1.0 : -.68
      const torsoCounterBob = Math.sin(stepPhase * Math.PI * 2 - .5) * .022 * strength
      return {
        ...base,
        lean: 0,
        tilt: 0,
        height: 1,
        width: 1,
        offset: base.offset * .55,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: (postureBias * 5.2 + Math.sin(stepPhase * Math.PI * 2) * 3.0) * strength,
          kneeDrop: stepDrop + turnDip,
          upperPitch: (postureBias * (.044 + footProfile.lean * .28) + torsoCounterBob) * strength,
          legSwing: swing * forward,
          breathY: Math.sin(stepPhase * Math.PI * 2 - .8) * 1.2 * strength,
          turnScaleX,
        },
      }
    }

    // Push-off, pivot cut-step, and stopping brake inertia!
    const hold = 1 - Math.min(1, age / Math.max(1, footProfile[fwPhase]))
    const ease = easeOutCubic(hold)
    const drive = fwPhase === 'brake' ? -.55 : fwPhase === 'pivot' ? .62 : .88
    const dip = fwPhase === 'pivot' ? 8.8 : fwPhase === 'brake' ? 6.8 : 5.6
    return {
      ...base,
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: base.offset,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: forward * drive * 7.0 * ease * strength,
        kneeDrop: dip * ease * strength + turnDip,
        upperPitch: forward * drive * .058 * ease * strength,
        legSwing: forward * drive * 5.5 * ease * strength,
        breathY: 0,
        turnScaleX,
      },
    }
  }

  // Standing neutral (or settling from landing / stand-up):
  // Real human planted-foot weight transfer, knee bounce & calm ribcage breath — ZERO rubbery stretching!
  const idleFactor = fighter.landing > 0 ? .28 : 1
  const stance = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * idleFactor)
  const standUpDip = !fighter.crouching ? (1 - easeOutCubic(trans.crouchAge)) * 12 * strength : 0
  const landingDip = fighter.landing > 0
    ? easeOutCubic(fighter.landing / footProfile.landing.ticks) * (footProfile.landing.compression * 74) * strength
    : 0
  const landingPitch = fighter.landing > 0
    ? easeOutCubic(fighter.landing / footProfile.landing.ticks) * .045 * strength
    : 0
  return {
    pose: base.pose,
    lean: 0,
    tilt: 0,
    height: 1,
    width: 1,
    offset: base.offset,
    liftOffset: 0,
    hitShakeX,
    hitShakeY,
    rig: {
      hipShiftX: stance.hipShiftX,
      kneeDrop: stance.kneeDrop + landingDip + standUpDip + turnDip,
      upperPitch: stance.upperPitch + landingPitch,
      legSwing: 0,
      breathY: stance.breathY ?? 0,
      turnScaleX,
    },
  }
}

/**
 * Computes fluid, lifelike fighter motion across all states by feeding anatomical targets
 * through a per-slot critically-damped 2nd-order human inertia spring (100% cosmetic — zero input delay).
 */
export function computeFighterMotion(
  fighter: Fighter,
  timeSeconds: number,
  fraction: number,
  reduced: boolean,
  hitstop: number,
  phaseOffset = 0,
  slot = 'p',
  dtSeconds = 1 / 60,
): FighterTransform {
  const { state, jumped } = sampleTransitions(slot, fighter, timeSeconds, dtSeconds)
  const target = computeTargetMotion(fighter, timeSeconds, fraction, reduced, hitstop, phaseOffset, state)

  if (jumped || reduced) {
    snapSlot(state, target, fighter, timeSeconds)
    return target
  }

  const omega = springOmegaFor(target.pose, fighter)
  // The hands and weapon follow the shoulder line. Let heavy grips trail
  // the hips through changes of direction without delaying contact poses.
  const transferring = target.pose === 'recover' ||
    (target.pose === 'ready' && (fighter.footwork || fighter.dash))
  const shoulderOmega = transferring ? omega / attackKeys[fighter.name].carry : omega
  return {
    ...target,
    offset: stepSpring(state.offset, target.offset, omega, dtSeconds),
    tilt: stepSpring(state.tilt, target.tilt, omega, dtSeconds),
    liftOffset: stepSpring(state.liftOffset, target.liftOffset, omega, dtSeconds),
    rig: {
      hipShiftX: stepSpring(state.hipShiftX, target.rig.hipShiftX, omega, dtSeconds),
      kneeDrop: stepSpring(state.kneeDrop, target.rig.kneeDrop, omega, dtSeconds),
      upperPitch: stepSpring(state.upperPitch, target.rig.upperPitch, shoulderOmega, dtSeconds),
      legSwing: stepSpring(state.legSwing, target.rig.legSwing ?? 0, omega, dtSeconds),
      breathY: target.rig.breathY ?? 0,
      turnScaleX: target.rig.turnScaleX ?? 1,
    },
  }
}

// The simulation stops on the final contact. Advance only the presentation
// so hit flashes dissipate and airborne losers come down during slow motion.
export function finishPose(fighter: Fighter, progress?: number): Fighter {
  if (progress === undefined || fighter.health > 0) return fighter
  const p = clamp(progress, 0, 1)
  const fall = Math.min(1, p / .82)
  return {
    ...fighter,
    attack: null,
    lift: fighter.lift * (1 - fall * fall),
    feedback: fighter.feedback
      ? { ...fighter.feedback, kind: 'hit', ticks: fighter.feedback.ticks * (1 - easeInOut(Math.min(1, p / .76))) }
      : fighter.feedback,
  }
}

/** Computes a subtle damped camera micro-shake on heavy impacts and parries (Tekken/MK weight). */
export function impactCameraShake(round: Round, reduced: boolean): { x: number; y: number } {
  if (reduced) return { x: 0, y: 0 }
  let mag = 0
  const seed = round.elapsed * 3 + round.hitstop
  if (round.clash && round.clash.ticks > 5) {
    const clashFresh = clamp((round.clash.ticks - 5) / 9, 0, 1)
    mag = Math.max(mag, 4.8 * clashFresh)
  }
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

export type ImpactCameraEmphasis = {
  kind: 'clash' | 'parry' | 'guardBreak' | 'echo'
  zoomBoost: number
  flashAlpha: number
  vignetteAlpha: number
  focusLinesAlpha: number
  tintRgb: string
}

/**
 * Computes mid-fight komiks camera punch and peripheral ink emphasis on Sikdo's signature
 * turning-point events: PINGKIAN! (clash), SALAG! (perfect parry), GUARD BREAK!, and ALINGAWNGAW! (echo cue).
 */
export function impactCameraEmphasis(round: Round, reduced: boolean): ImpactCameraEmphasis | null {
  if (reduced) return null
  if (round.clash && round.clash.ticks > 5) {
    const t = clamp((round.clash.ticks - 5) / 9, 0, 1)
    return {
      kind: 'clash',
      zoomBoost: .048 * t,
      flashAlpha: .21 * t,
      vignetteAlpha: .26 * t,
      focusLinesAlpha: .48 * t,
      tintRgb: '246,222,162',
    }
  }
  for (const f of [round.player, round.opponent]) {
    if (f.feedback?.kind === 'parry' && f.feedback.ticks > 6) {
      const t = clamp((f.feedback.ticks - 6) / 6, 0, 1)
      return {
        kind: 'parry',
        zoomBoost: .036 * t,
        flashAlpha: .17 * t,
        vignetteAlpha: .22 * t,
        focusLinesAlpha: .38 * t,
        tintRgb: '174,236,228',
      }
    }
  }
  for (const f of [round.player, round.opponent]) {
    if (f.feedback?.trait === 'guardBreak' && f.feedback.ticks > 6) {
      const t = clamp((f.feedback.ticks - 6) / 8, 0, 1)
      return {
        kind: 'guardBreak',
        zoomBoost: .032 * t,
        flashAlpha: .16 * t,
        vignetteAlpha: .20 * t,
        focusLinesAlpha: .32 * t,
        tintRgb: '246,171,70',
      }
    }
  }
  for (const f of [round.player, round.opponent]) {
    if (f.echo && f.echo.age < 0) {
      const progress = clamp(1 - Math.abs(f.echo.age) / ECHO_CUE, 0, 1)
      const pulse = Math.sin(progress * Math.PI)
      if (pulse > .05) {
        return {
          kind: 'echo',
          zoomBoost: .028 * pulse,
          flashAlpha: .14 * pulse,
          vignetteAlpha: .24 * pulse,
          focusLinesAlpha: .28 * pulse,
          tintRgb: '204,154,255',
        }
      }
    }
  }
  return null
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

export type StageFloorPalette = {
  /** Primary airborne dust puff RGB triplet. */
  dustPrimary: string
  /** Secondary airborne dust puff RGB triplet. */
  dustSecondary: string
  /** Grounded floor scuff / sandal skid RGB triplet matching planks, cobbles, or earth. */
  scuffRgb: string
}

const stageFloorPalettes: Record<StageId | HomeId, StageFloorPalette> = {
  schoolyard: { dustPrimary: '227,195,142', dustSecondary: '179,133,90', scuffRgb: '83,57,38' },
  theater: { dustPrimary: '224,180,120', dustSecondary: '165,118,81', scuffRgb: '62,37,32' },
  kiln: { dustPrimary: '233,172,117', dustSecondary: '185,108,65', scuffRgb: '81,42,35' },
  spring: { dustPrimary: '191,225,209', dustSecondary: '124,176,158', scuffRgb: '28,53,47' },
  station: { dustPrimary: '188,209,235', dustSecondary: '135,153,187', scuffRgb: '28,32,54' },
  harbor: { dustPrimary: '190,204,210', dustSecondary: '154,172,182', scuffRgb: '24,38,48' },
  market: { dustPrimary: '196,178,156', dustSecondary: '158,144,136', scuffRgb: '28,26,38' },
  terraces: { dustPrimary: '198,194,174', dustSecondary: '164,162,140', scuffRgb: '56,52,40' },
  mill: { dustPrimary: '224,202,162', dustSecondary: '188,162,126', scuffRgb: '78,56,36' },
  plaza: { dustPrimary: '228,208,176', dustSecondary: '192,168,136', scuffRgb: '68,48,38' },
  courier: { dustPrimary: '224,197,174', dustSecondary: '168,144,130', scuffRgb: '58,45,43' },
  boatyard: { dustPrimary: '218,200,160', dustSecondary: '177,150,117', scuffRgb: '73,56,37' },
  forge: { dustPrimary: '193,153,128', dustSecondary: '143,109,91', scuffRgb: '54,34,27' },
  weavery: { dustPrimary: '209,194,176', dustSecondary: '152,138,125', scuffRgb: '49,42,36' },
  watchtower: { dustPrimary: '173,177,184', dustSecondary: '121,129,138', scuffRgb: '32,35,40' },
  saltpans: { dustPrimary: '240,234,218', dustSecondary: '198,184,158', scuffRgb: '82,66,46' },
  canyon: { dustPrimary: '214,194,162', dustSecondary: '162,138,108', scuffRgb: '64,49,35' },
  beacon: { dustPrimary: '198,194,186', dustSecondary: '142,146,152', scuffRgb: '48,50,56' },
  banyan: { dustPrimary: '212,202,174', dustSecondary: '148,154,126', scuffRgb: '52,54,44' },
  canefield: { dustPrimary: '226,196,148', dustSecondary: '168,128,84', scuffRgb: '68,48,32' },
}

export function stageFloorPaletteFor(stage: StageId): StageFloorPalette {
  return stageFloorPalettes[stage]
}

type ScuffMark = {
  x: number
  y: number
  length: number
  direction: Direction
  kind: 'skid' | 'impact'
  age: number
  life: number
  alpha: number
  rgb: string
}

const dustPool: DustPuff[] = []
const scuffPool: ScuffMark[] = []
const lastSnapshots = new Map<string, FighterSnapshot>()
let lastRoundElapsed = -1
let dustMatchup = ''
let dustStage: StageId | undefined

function emitDust(x: number, direction: Direction, count: number, power: number, heavy: boolean, palette: StageFloorPalette) {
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
      color: i % 2 === 0 ? palette.dustPrimary : palette.dustSecondary,
    })
  }
  if (dustPool.length > 60) dustPool.splice(0, dustPool.length - 60)
}

function emitScuff(
  x: number,
  direction: Direction,
  kind: 'skid' | 'impact',
  heavy: boolean,
  palette: StageFloorPalette,
) {
  scuffPool.push({
    x,
    y: arena.floor + 2.5,
    length: kind === 'skid' ? (heavy ? 36 : 26) : (heavy ? 28 : 18),
    direction,
    kind,
    age: 0,
    life: heavy ? 1.55 : 1.15,
    alpha: heavy ? .38 : .28,
    rgb: palette.scuffRgb,
  })
  if (scuffPool.length > 28) scuffPool.shift()
}

export function updateAndDrawFighterDust(
  ctx: CanvasRenderingContext2D,
  round: Round,
  dtSeconds: number,
  reduced: boolean,
  stage: StageId = DEFAULT_STAGE,
) {
  const matchup = `${round.player.name}:${round.opponent.name}:${round.practice}`
  if (matchup !== dustMatchup || stage !== dustStage || round.elapsed < lastRoundElapsed || (round.elapsed === 0 && lastRoundElapsed > 0)) {
    dustMatchup = matchup
    dustStage = stage
    dustPool.length = 0
    scuffPool.length = 0
    lastSnapshots.clear()
    slotStates.clear()
  }
  lastRoundElapsed = round.elapsed
  if (reduced) {
    dustPool.length = 0
    scuffPool.length = 0
    lastSnapshots.clear()
    return
  }

  // Wet floors use spray instead of dry dust and scuffs.
  if (stageSurface[stage] === 'wetStone') return
  const palette = stageFloorPalettes[stage]
  for (const [slot, f] of [['p', round.player], ['o', round.opponent]] as const) {
    const prev = lastSnapshots.get(slot)
    const heavyBody = f.name === 'Simo' || f.name === 'Dangal' || f.name === 'Belen'
    if (prev) {
      if (prev.lift > 0 && f.lift === 0) {
        emitDust(f.x, f.facing, heavyBody ? 8 : 5, heavyBody ? 1.25 : .9, heavyBody, palette)
        emitScuff(f.x, f.facing, 'impact', heavyBody || prev.lift > 68, palette)
      }
      if (prev.lift === 0 && f.lift > 4) {
        emitDust(f.x, f.facing, 4, .75, false, palette)
      }
      if (!prev.dash && f.dash) {
        emitDust(f.x, f.dash.direction, 6, 1.15, heavyBody, palette)
        emitScuff(f.x, f.dash.direction, 'skid', heavyBody, palette)
      }
      const curPhase = f.footwork?.phase ?? null
      if (curPhase && curPhase !== prev.footworkPhase && (curPhase === 'pivot' || curPhase === 'brake')) {
        emitDust(f.x, f.footwork?.direction ?? f.facing, 3, .7, false, palette)
        if (curPhase === 'brake') emitScuff(f.x, f.footwork?.direction ?? f.facing, 'skid', false, palette)
      }
      const fbTicks = f.feedback?.ticks ?? 0
      if (fbTicks > prev.feedbackTicks && f.lift === 0 && (f.feedback?.kind === 'block' || f.feedback?.heavy)) {
        emitDust(f.x, f.facing, 5, .95, Boolean(f.feedback?.heavy), palette)
        if (f.feedback?.heavy) emitScuff(f.x, f.facing, 'skid', true, palette)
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

  const stepDt = clamp(dtSeconds, 0, .05)
  if (scuffPool.length > 0) {
    ctx.save()
    ctx.lineCap = 'round'
    for (let i = scuffPool.length - 1; i >= 0; i--) {
      const s = scuffPool[i]
      s.age += stepDt
      if (s.age >= s.life) {
        scuffPool.splice(i, 1)
        continue
      }
      const progress = s.age / s.life
      const alpha = s.alpha * (1 - easeInOut(progress))
      ctx.strokeStyle = `rgba(${s.rgb},${alpha})`
      if (s.kind === 'skid') {
        const back = -s.direction
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(s.x - back * 4, s.y - 1.2)
        ctx.lineTo(s.x + back * s.length, s.y - .4)
        ctx.stroke()

        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(s.x - back * 1, s.y + 2.4)
        ctx.lineTo(s.x + back * (s.length * .78), s.y + 3.0)
        ctx.stroke()
      } else {
        // Splayed heel-impact landing scuff marks on the arena floor
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.moveTo(s.x - s.length * .55, s.y + .6)
        ctx.lineTo(s.x - s.length * .16, s.y + 1.8)
        ctx.moveTo(s.x + s.length * .55, s.y + .6)
        ctx.lineTo(s.x + s.length * .16, s.y + 1.8)
        ctx.stroke()
      }
    }
    ctx.restore()
  }

  if (dustPool.length === 0) return
  ctx.save()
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

export type WeaponArcStyle = {
  /** Primary weapon-material smear color (rattan, iron, timber, brass, river spray, etc.). */
  bodyColor: string
  /** Crisp leading highlight edge along the tip of the strike. */
  highlightColor: string
  /** Relative ribbon thickness multiplier reflecting weapon heft (thin shuttle vs heavy hammer). */
  weight: number
}

const weaponArcStyles: Record<CombatName, WeaponArcStyle> = {
  Pio: { bodyColor: '#cf7341', highlightColor: '#fff5b7', weight: .84 },
  Maya: { bodyColor: '#dc6378', highlightColor: '#ffe0ce', weight: .82 },
  Badong: { bodyColor: '#b86741', highlightColor: '#ffcf90', weight: 1.23 },
  Nena: { bodyColor: '#55acb2', highlightColor: '#d8fff9', weight: .96 },
  Isko: { bodyColor: '#d7974c', highlightColor: '#ffe39b', weight: 1.14 },
  Lira: { bodyColor: '#d9b176', highlightColor: '#fff3d4', weight: .95 },
  Dangal: { bodyColor: '#c97b4c', highlightColor: '#ffe2a6', weight: 1.2 },
  Sela: { bodyColor: '#b89162', highlightColor: '#f6e9cc', weight: 1.1 },
  Simo: { bodyColor: '#c7bca6', highlightColor: '#f5ebd6', weight: 1.25 },
  Ines: { bodyColor: '#d98b5f', highlightColor: '#ffefd0', weight: .95 },
  Belen: { bodyColor: '#6e7b86', highlightColor: '#ffbe73', weight: 1.25 },
  Kiko: { bodyColor: '#5ea095', highlightColor: '#e7f7f2', weight: 1.1 },
  Mina: { bodyColor: '#8d9f6c', highlightColor: '#ffe49c', weight: .85 },
  Aris: { bodyColor: '#765d54', highlightColor: '#f3cb7a', weight: 1.0 },
  Tala: { bodyColor: '#d8b86a', highlightColor: '#f8f1d4', weight: 1.05 },
  Tomas: { bodyColor: '#cfb584', highlightColor: '#f7fbff', weight: 1.12 },
  Dalisay: { bodyColor: '#c9a063', highlightColor: '#f5d2a4', weight: .96 },
  Nardo: { bodyColor: '#d4ac5c', highlightColor: '#fff0bf', weight: 1.25 },
  Pilar: { bodyColor: '#9bc098', highlightColor: '#f5e8ba', weight: .92 },
  Ramon: { bodyColor: '#c98e4c', highlightColor: '#ffebc2', weight: .94 },
}

export function weaponArcStyleFor(name: FighterName): WeaponArcStyle {
  return weaponArcStyles[name]
}

/** Draws a hand-inked komiks weapon smear arc tinted to each fighter's authentic trade weapon material. */
export function drawStrikeArc(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  scale: number,
  fraction: number,
  reduced: boolean,
) {
  const attack = fighter.attack
  if (reduced || !attack || !attack.move.damage || attack.move.trap || attack.move.projectile || attack.move.throwDistance) return
  // A signature already owns its weapon path. A second generic crescent
  // reads as an extra strike and can cross the fighter's face.
  if (attack.move.skillVfx) return
  const phase = attackPhase(attack)
  if (phase !== 'active' && !(phase === 'recovery' && attack.age < attack.move.startup + attack.move.active + 2)) return

  const progress = clamp((attack.age - attack.move.startup + fraction) / (attack.move.active + 2), 0, 1)
  const alpha = Math.sin(Math.min(1, progress) * Math.PI) * .72
  if (alpha <= .04) return

  const { move } = attack
  const reach = move.reach * scale * .74
  const footY = arena.floor - fighter.lift
  const facing = fighter.facing
  const heavy = move.damage >= 12 || move.guard === 'overhead'
  const style = weaponArcStyles[fighter.name]
  const widthScale = style.weight * (heavy ? 1.18 : .95)

  // Hand-painted dry-brush Filipino komiks weapon slash crescent when atlas is loaded
  const slashW = Math.max(96, reach * (heavy ? 1.24 : 1.04))
  const slashH = slashW * (move.guard === 'low' ? .42 : move.guard === 'overhead' ? .88 : .68)
  const slashCfg = move.trajectory === 'antiAir'
    ? { x: fighter.x + facing * reach * .42, y: footY - 128 * scale, rot: -1.15, flipY: true }
    : move.guard === 'overhead'
      ? { x: fighter.x + facing * reach * .45, y: footY - 102 * scale, rot: .12, flipY: false }
      : move.guard === 'low'
        ? { x: fighter.x + facing * reach * .52, y: footY - 26 * scale, rot: -.08, flipY: true }
        : move.trajectory === 'air'
          ? { x: fighter.x + facing * reach * .42, y: footY - 72 * scale, rot: .28, flipY: false }
          : { x: fighter.x + facing * reach * .48, y: footY - 92 * scale, rot: -.14, flipY: false }
  if (drawKomiksVfxSprite(ctx, 'slash', slashCfg.x, slashCfg.y, slashW, slashH, {
    facing,
    rotation: slashCfg.rot,
    flipY: slashCfg.flipY,
    alpha: alpha * (heavy ? .96 : .78),
  })) {
    return
  }

  ctx.save()
  ctx.translate(fighter.x, footY)
  ctx.scale(facing, 1)

  // Razor-tapered painterly blade-smear crescent (0px tail -> swelling leading edge -> 0px tip, zero thick black pipe border)
  const drawCrescent = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    start: number,
    end: number,
    peakThickness: number,
    color: string,
    layerAlpha: number,
  ) => {
    const steps = 14
    const outerX: number[] = []
    const outerY: number[] = []
    const innerX: number[] = []
    const innerY: number[] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const a = start + (end - start) * t
      const taper = Math.sin(t * Math.PI) ** .75 * (.22 + .78 * t)
      const w = peakThickness * taper
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      outerX.push(cx + cos * rx)
      outerY.push(cy + sin * ry)
      innerX.push(cx + cos * Math.max(4, rx - w))
      innerY.push(cy + sin * Math.max(4, ry - w * .82))
    }
    ctx.beginPath()
    ctx.moveTo(outerX[0], outerY[0])
    for (let i = 1; i <= steps; i++) ctx.lineTo(outerX[i], outerY[i])
    for (let i = steps; i >= 0; i--) ctx.lineTo(innerX[i], innerY[i])
    ctx.closePath()
    ctx.fillStyle = color
    ctx.globalAlpha = layerAlpha
    ctx.fill()
  }

  const drawRibbon = (cx: number, cy: number, rx: number, ry: number, start: number, end: number) => {
    const baseWidth = (heavy ? 18 : 12) * widthScale
    // 1. Soft translucent painted motion-blur sweep
    drawCrescent(cx, cy, rx, ry, start, end, baseWidth, style.bodyColor, alpha * .44)
    // 2. Crisp leading weapon-edge sheen along the outer blade path
    const edgeStart = start + (end - start) * .22
    drawCrescent(cx, cy, rx + 1.5, ry + 1.0, edgeStart, end, baseWidth * .36, style.highlightColor, alpha * .74)
  }

  if (move.trajectory === 'antiAir') {
    drawRibbon(reach * .22, -126 * scale, reach * .68, 68 * scale, .35, -1.55)
  } else if (move.guard === 'overhead') {
    drawRibbon(reach * .18, -104 * scale, reach * .78, 76 * scale, -1.55, .28)
  } else if (move.guard === 'low') {
    drawRibbon(reach * .22, -30 * scale, reach * .84, 24 * scale, -2.25, .15)
  } else if (move.trajectory === 'air') {
    drawRibbon(reach * .2, -68 * scale, reach * .74, 48 * scale, -1.05, .62)
  } else {
    drawRibbon(reach * .16, -94 * scale, reach * .82, 30 * scale, -.68, .26)
  }

  ctx.restore()
}

type KomiksImpact = {
  text: string
  x: number
  y: number
  fill: string
  size: number
  tilt: number
  age: number
  life: number
}

type FeedbackStamp = { key: string; ticks: number } | null
const komiksImpacts: KomiksImpact[] = []
let lastImpactMatchup = ''
let lastImpactElapsed = -1
let lastImpactClashKey = ''
let lastImpactClashTicks = 0
let lastImpactWallKey = ''
let lastImpactWallTicks = 0
let lastImpactResultKey = ''
let lastPlayerFeedback: FeedbackStamp = null
let lastOpponentFeedback: FeedbackStamp = null

function feedbackStamp(fb: Fighter['feedback']): FeedbackStamp {
  if (!fb) return null
  return {
    key: `${fb.kind}:${fb.trait ?? ''}:${fb.heavy ? 1 : 0}:${fb.moveName ?? ''}:${fb.sukdulanBeat ?? ''}:${fb.echo ? 1 : 0}`,
    ticks: fb.ticks,
  }
}

function isNewFeedback(next: FeedbackStamp, prev: FeedbackStamp): boolean {
  if (!next) return false
  return !prev || next.key !== prev.key || next.ticks > prev.ticks
}

const HEAVY_SOUND_FIGHTERS = new Set<FighterName>(['Dangal', 'Simo', 'Belen', 'Sela'])

/** Selects an authentic Filipino komiks onomatopoeia word & palette for notable combat impacts. */
export function selectKomiksImpactWord(
  kind: 'hit' | 'block' | 'parry',
  trait: FeedbackTrait | undefined,
  heavy: boolean,
  attackerName: FighterName,
): { text: string; fill: string; size: number } | null {
  if (trait === 'clash') return { text: 'PINGKIAN!', fill: '#ffd985', size: 28 }
  if (trait === 'throwTech') return { text: 'KAWALA!', fill: '#d6efe2', size: 26 }
  if (trait === 'wallBounce') return { text: 'BLAG!', fill: '#f2b179', size: 30 }
  if (trait === 'guardBreak') return { text: 'BASAG!', fill: '#f48e66', size: 28 }
  if (kind === 'parry') return { text: 'KLANG!', fill: '#fff1c2', size: 27 }
  if (trait === 'armor') return { text: 'TIGAS!', fill: '#e7bd74', size: 25 }
  if (kind === 'hit' && (heavy || trait === 'counterHit')) {
    return HEAVY_SOUND_FIGHTERS.has(attackerName)
      ? { text: 'TUG!', fill: '#f2c480', size: 27 }
      : { text: 'PAK!', fill: '#f8e6be', size: 26 }
  }
  return null
}

function pushKomiksImpact(text: string, x: number, y: number, fill: string, size: number, side: number) {
  const clampedX = clamp(x, arena.left + 64, arena.right - 64)
  const clampedY = clamp(y, 92, arena.floor - 54)
  komiksImpacts.push({
    text,
    x: clampedX,
    y: clampedY,
    fill,
    size,
    tilt: (side >= 0 ? -.11 : .11) + ((komiksImpacts.length % 3) - 1) * .035,
    age: 0,
    life: .52,
  })
  if (komiksImpacts.length > 8) komiksImpacts.shift()
}

/** Updates and renders hand-inked Filipino komiks onomatopoeia bursts on canvas over combat impacts. */
export function updateAndDrawKomiksImpacts(
  ctx: CanvasRenderingContext2D,
  round: Round,
  dtSeconds: number,
  reduced: boolean,
) {
  const impactMatchup = `${round.player.name}:${round.opponent.name}:${round.practice}`
  if (impactMatchup !== lastImpactMatchup || round.elapsed < lastImpactElapsed || (round.elapsed === 0 && lastImpactElapsed > 0)) {
    lastImpactMatchup = impactMatchup
    komiksImpacts.length = 0
    lastImpactClashKey = ''
    lastImpactClashTicks = 0
    lastImpactWallKey = ''
    lastImpactWallTicks = 0
    lastImpactResultKey = ''
    lastPlayerFeedback = null
    lastOpponentFeedback = null
  }
  lastImpactElapsed = round.elapsed
  const clashKey = round.clash ? `${Math.round(round.clash.x)}:${Math.round(round.clash.y)}` : ''
  const clashTicks = round.clash?.ticks ?? 0
  const wallKey = round.wallBounce ? `${round.wallBounce.side}:${Math.round(round.wallBounce.x)}:${Math.round(round.wallBounce.y)}` : ''
  const wallTicks = round.wallBounce?.ticks ?? 0
  const resultKey = round.result ? `${round.result.winner ?? 'draw'}:${round.result.reason}` : ''
  const p1Stamp = feedbackStamp(round.player.feedback)
  const p2Stamp = feedbackStamp(round.opponent.feedback)
  if (reduced) {
    komiksImpacts.length = 0
    lastImpactClashKey = clashKey
    lastImpactClashTicks = clashTicks
    lastImpactWallKey = wallKey
    lastImpactWallTicks = wallTicks
    lastImpactResultKey = resultKey
    lastPlayerFeedback = p1Stamp
    lastOpponentFeedback = p2Stamp
    return
  }

  if (round.clash && (clashKey !== lastImpactClashKey || clashTicks > lastImpactClashTicks)) {
    pushKomiksImpact('PINGKIAN!', round.clash.x, round.clash.y - 34, '#ffd985', 28, 1)
  }
  if (round.wallBounce && (wallKey !== lastImpactWallKey || wallTicks > lastImpactWallTicks)) {
    pushKomiksImpact('BLAG!', round.wallBounce.x - round.wallBounce.side * 46, round.wallBounce.y - 24, '#f2b179', 30, -round.wallBounce.side)
  }
  if (round.result && resultKey !== lastImpactResultKey && round.result.reason === 'knockout') {
    const midX = (round.player.x + round.opponent.x) * .5
    // Let the finish own the panel. Move lettering into open space
    // when both fighters are pressed against the same wall.
    komiksImpacts.length = 0
    const x = midX + (arena.width / 2 - midX) * .42
    pushKomiksImpact('BAGSAK!', x, arena.floor - 222, '#ffe49e', 34, 1)
  }

  const pairs: Array<[Fighter, Fighter, FeedbackStamp, FeedbackStamp]> = [
    [round.player, round.opponent, p1Stamp, lastPlayerFeedback],
    [round.opponent, round.player, p2Stamp, lastOpponentFeedback],
  ]
  let sawThrowTech = false
  for (const [defender, attacker, nextStamp, prevStamp] of pairs) {
    const fb = defender.feedback
    if (!fb || !isNewFeedback(nextStamp, prevStamp) || round.result?.reason === 'knockout') continue
    if (fb.trait === 'clash' || fb.trait === 'wallBounce') continue
    // A close counter reports the parry and the riposte on the same tick.
    // Keep the hit lettering and leave the lantern and weapon visible.
    if (fb.trait === 'counterStance' && attacker.feedback?.trait === 'counterHit') continue
    if (fb.trait === 'throwTech') {
      if (sawThrowTech) continue
      sawThrowTech = true
      pushKomiksImpact('KAWALA!', (defender.x + attacker.x) * .5, arena.floor - 165, '#d6efe2', 26, defender.facing)
      continue
    }
    const word = selectKomiksImpactWord(fb.kind, fb.trait, fb.heavy, attacker.name)
    if (!word) continue
    const x = defender.x + defender.facing * 22
    const y = arena.floor - defender.lift - (defender.crouching ? 115 : 158)
    pushKomiksImpact(word.text, x, y, word.fill, word.size, attacker.facing)
  }

  lastImpactClashKey = clashKey
  lastImpactClashTicks = clashTicks
  lastImpactWallKey = wallKey
  lastImpactWallTicks = wallTicks
  lastImpactResultKey = resultKey
  lastPlayerFeedback = p1Stamp
  lastOpponentFeedback = p2Stamp

  if (komiksImpacts.length === 0) return
  const stepDt = clamp(dtSeconds, 0, .05)
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineJoin = 'round'
  for (let i = komiksImpacts.length - 1; i >= 0; i--) {
    const item = komiksImpacts[i]
    item.age += stepDt
    if (item.age >= item.life) {
      komiksImpacts.splice(i, 1)
      continue
    }
    const p = item.age / item.life
    const pop = p < .18 ? .62 + (p / .18) * .5 : p < .34 ? 1.12 - ((p - .18) / .16) * .12 : 1
    const alpha = p > .68 ? Math.max(0, 1 - (p - .68) / .32) : 1
    const rise = p * 22

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(item.x, item.y - rise)
    ctx.rotate(item.tilt)
    ctx.scale(pop, pop)
    ctx.font = `900 italic ${item.size}px "Trebuchet MS", "Arial Narrow", Impact, sans-serif`
    // Solid print-offset komiks ink drop shadow (zero blurry glow)
    ctx.fillStyle = '#172834'
    ctx.fillText(item.text, 3, 3)
    ctx.strokeStyle = '#172834'
    ctx.lineWidth = 5.5
    ctx.strokeText(item.text, 0, 0)
    ctx.fillStyle = item.fill
    ctx.fillText(item.text, 0, 0)
    ctx.restore()
  }
  ctx.restore()
}
