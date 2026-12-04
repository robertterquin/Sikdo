import { arena, attackPhase, type Direction, type Fighter, type Round } from '../game/combat'
import { footworkProfiles, movementPose } from '../game/footwork'
import { fighters, type FighterName } from '../game/moves'
import type { Pose } from './art'

/**
 * Rigid-upper-body / planted-foot lower-leg articulation:
 * - Feet stay 100% locked to the ground.
 * - Knees & shins (bottom ~30% of sprite) flex cleanly to absorb hipShiftX and kneeDrop.
 * - Everything from the hips up (torso, arms, head, weapons) moves as ONE rigid solid piece
 *   so straight weapons and faces NEVER warp like rubber, while weight genuinely shifts from
 *   foot to foot like a real martial artist.
 */
export type StanceRig = {
  /** Horizontal hip weight shift in sprite-local pixels (+ = forward toward opponent). */
  hipShiftX: number
  /** Vertical knee-flex drop in sprite-local pixels (+ = drops down toward floor). */
  kneeDrop: number
  /** Subtle rigid upper-body pitch around the hips in radians (+ = leans forward). */
  upperPitch: number
}

export const ZERO_RIG: StanceRig = { hipShiftX: 0, kneeDrop: 0, upperPitch: 0 }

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
  /** Base martial-arts rhythm in cycles per second (Tekken / boxing footwork tempo). */
  tempo: number
  /** Horizontal weight shift between rear and lead foot (px). */
  weightShift: number
  /** Real knee-bend drop amplitude (px). */
  kneeFlex: number
  /** Subtle solid upper-body counter-pitch around the hips (rad). */
  pitch: number
  /** Seconds between subtle natural weight-reset / feint accents. */
  feintPeriod: number
}

/** Per-fighter grounded martial-arts stance cadence (distinct weight & rhythm per character). */
export const stanceProfiles: Record<FighterName, StanceProfile> = {
  // Lira: quick, springy eskrima / boxer weight shift on the balls of her feet.
  Lira: { tempo: 1.38, weightShift: 7.2, kneeFlex: 6.0, pitch: .028, feintPeriod: 3.8 },
  // Dangal: deliberate, heavy harbor-guard stance with deep rooted weight transfer.
  Dangal: { tempo: .88, weightShift: 5.0, kneeFlex: 4.4, pitch: .018, feintPeriod: 5.0 },
  // Sela: agile low-hip boatwright weave shifting smoothly front-to-back.
  Sela: { tempo: 1.22, weightShift: 7.8, kneeFlex: 6.4, pitch: .030, feintPeriod: 4.2 },
  // Simo: broad heavyweight grappler with slow, heavy shoulder roll & deep knee settle.
  Simo: { tempo: .78, weightShift: 5.6, kneeFlex: 5.0, pitch: .022, feintPeriod: 5.4 },
  // Ines: crisp syncopated drummer's bounce with tight forward-ready poise.
  Ines: { tempo: 1.30, weightShift: 6.4, kneeFlex: 5.6, pitch: .024, feintPeriod: 3.6 },
  // Belen: grounded anvil-stance weight shift with heavy deliberate poise.
  Belen: { tempo: .84, weightShift: 5.2, kneeFlex: 4.8, pitch: .020, feintPeriod: 5.2 },
  // Kiko: balanced river-boat sway shifting smoothly across wide footing.
  Kiko: { tempo: 1.14, weightShift: 6.8, kneeFlex: 5.5, pitch: .025, feintPeriod: 4.4 },
  // Mina: razor-quick weaver’s poise with tight, alert spring.
  Mina: { tempo: 1.44, weightShift: 6.6, kneeFlex: 5.8, pitch: .026, feintPeriod: 3.4 },
  // Aris: upright, watchful night-patrol stance with crisp measured sway.
  Aris: { tempo: 1.08, weightShift: 5.8, kneeFlex: 4.9, pitch: .020, feintPeriod: 4.6 },
  // Tala: springy mountain-runner bounce ready to vault at any instant.
  Tala: { tempo: 1.42, weightShift: 7.6, kneeFlex: 6.5, pitch: .032, feintPeriod: 3.5 },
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
 * Computes natural human standing weight-transfer over planted feet:
 * - Asymmetric knee bounce (crisp dip into the knees, elastic rebound — real boxing/Tekken rhythm).
 * - Half-tempo front-to-back weight shift between lead and rear leg.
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
  }
}

// Smooth visual transition memory (100% cosmetic — zero gameplay input delay) so crouch drops
// and guard raises ease into place instead of teleporting in 1 frame.
type TransitionState = {
  crouching: boolean
  guarding: boolean
  crouchAge: number
  guardAge: number
}
const transitions = new Map<string, TransitionState>()

function sampleTransition(slot: string, crouching: boolean, guarding: boolean, dt: number) {
  const prev = transitions.get(slot)
  if (!prev) {
    const init = { crouching, guarding, crouchAge: 1, guardAge: 1 }
    transitions.set(slot, init)
    return init
  }
  if (prev.crouching !== crouching) {
    prev.crouching = crouching
    prev.crouchAge = 0
  } else {
    prev.crouchAge = Math.min(1, prev.crouchAge + dt / .10)
  }
  if (prev.guarding !== guarding) {
    prev.guarding = guarding
    prev.guardAge = 0
  } else {
    prev.guardAge = Math.min(1, prev.guardAge + dt / .085)
  }
  return prev
}

/**
 * Computes natural solid-body fighter motion across all states:
 * - Standing neutral: real planted-foot knee flex & front-to-back weight transfer (zero rubber warping).
 * - Walking: inverted-pendulum human gait bounce + stride lean.
 * - Crouching & Guarding: smooth knee-drop / brace entry + grounded tension.
 * - Attacks & Hits: anticipation coil, explosive forward lunge, hit-recoil stagger & hitstop vibration.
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
  const strength = reduced ? .35 : 1
  const footProfile = footworkProfiles[fighter.name]
  const facing = fighter.facing
  const combat = combatPose(fighter)
  const trans = sampleTransition(slot, fighter.crouching, fighter.guarding, dtSeconds)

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
    const throwSpin = fighter.thrown ? -facing * .14 * strength : 0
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
      rig: {
        hipShiftX: -(heavy ? 9 : 5) * whip * strength,
        kneeDrop: (heavy ? 7 : 4) * whip * strength,
        upperPitch: -(heavy ? .12 : .065) * whip * strength,
      },
    }
  }

  // 2. Combat attacks: Solid anticipation coil -> Explosive forward lunge -> Follow-through settle.
  if (fighter.attack && (combat === 'windup' || combat === 'strike' || combat === 'recover')) {
    const { move, age } = fighter.attack
    const heavyMove = move.damage >= 12 || move.guard === 'overhead'
    const weight = heavyMove ? 1.25 : move.guard === 'low' ? 1.05 : .85

    if (combat === 'windup') {
      const p = clamp((age + fraction) / Math.max(1, move.startup), 0, 1)
      const coil = p < .78 ? Math.sin((p / .78) * Math.PI * .5) : Math.cos(((p - .78) / .22) * Math.PI * .65)
      const isLow = move.guard === 'low'
      const isOverhead = move.guard === 'overhead' || move.trajectory === 'antiAir'
      return {
        pose: 'windup',
        lean: 0,
        tilt: 0,
        height: 1,
        width: 1,
        offset: -facing * (heavyMove ? 5 : 2.5) * coil * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: -7.5 * weight * coil * strength,
          kneeDrop: (isLow ? 8 : isOverhead ? 3 : 5.5) * weight * Math.max(0, coil) * strength,
          upperPitch: -(isOverhead ? .085 : .06) * weight * coil * strength,
        },
      }
    }

    if (combat === 'strike') {
      const p = clamp((age - move.startup + fraction) / Math.max(1, move.active), 0, 1)
      const snap = Math.exp(-p * 2.4)
      const drive = .45 + .55 * snap
      const isOverhead = move.guard === 'overhead'
      const isAntiAir = move.trajectory === 'antiAir'
      const isLow = move.guard === 'low'
      const isAir = move.trajectory === 'air'
      return {
        pose: 'strike',
        lean: 0,
        tilt: isAir ? facing * .065 * drive * strength : 0,
        height: 1,
        width: 1,
        offset: facing * (heavyMove ? 9 : 5) * (.35 + .65 * snap) * strength,
        liftOffset: isAntiAir ? 4.5 * snap * strength : 0,
        hitShakeX,
        hitShakeY,
        rig: isAir ? ZERO_RIG : {
          hipShiftX: 8.5 * weight * drive * strength,
          kneeDrop: (isLow ? 7 : isAntiAir ? -2 : 4) * snap * strength,
          upperPitch: (isOverhead ? .095 : isAntiAir ? -.065 : .06) * weight * drive * strength,
        },
      }
    }

    const p = clamp((age - move.startup - move.active + fraction) / Math.max(1, move.recovery), 0, 1)
    const carry = 1 - easeOutCubic(p)
    return {
      pose: 'recover',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: facing * (heavyMove ? 4.5 : 2.5) * carry * strength,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: 5.5 * weight * carry * strength,
        kneeDrop: (3.5 * carry + Math.sin(p * Math.PI) * 2.2) * strength,
        upperPitch: .04 * weight * carry * strength,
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
        offset: facing * 5 * snap * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: 7 * snap * strength,
          kneeDrop: -1.5 * snap * strength,
          upperPitch: .055 * snap * strength,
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
        offset: -facing * (heavy ? 6 : 3.5) * brace * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        rig: {
          hipShiftX: -(heavy ? 7 : 4) * brace * strength,
          kneeDrop: (heavy ? 8 : 5) * brace * strength,
          upperPitch: -(heavy ? .055 : .03) * brace * strength,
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
        hipShiftX: subtle.hipShiftX - settle * 3 * strength,
        kneeDrop: subtle.kneeDrop + (2.5 + settle * 4) * strength,
        upperPitch: subtle.upperPitch - settle * .02 * strength,
      },
    }
  }

  // 4. Crouch (smooth eased knee drop into low stance + subtle tense weight shift)
  if (combat === 'crouch') {
    const dropIn = 1 - easeOutCubic(trans.crouchAge)
    const low = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * .45)
    return {
      pose: 'crouch',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: 0,
      liftOffset: dropIn * 14 * strength,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: low.hipShiftX + 2 * strength,
        kneeDrop: low.kneeDrop,
        upperPitch: low.upperPitch + .018 * strength,
      },
    }
  }

  // 5. Footwork, Dash, Jump, Landing & Natural Grounded Standing Stance
  const base = movementPose(fighter, fraction, reduced)

  if (fighter.lift > 0) {
    const rise = fighter.velocity / fighters[fighter.name].jumpSpeed
    const horiz = fighter.lateralSpeed / fighters[fighter.name].airSpeed
    const pitch = horiz * .1 * strength - facing * rise * .035 * strength
    return {
      ...base,
      tilt: pitch,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: ZERO_RIG,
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
      liftOffset: fighter.dash.back ? drive * 3 * strength : 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: forward * (fighter.dash.back ? 6 : 11) * drive * strength,
        kneeDrop: 6.5 * drive * strength,
        upperPitch: forward * (fighter.dash.back ? .04 : .085) * drive * strength,
      },
    }
  }

  // Walking gait: real inverted-pendulum human walk bounce (rises on passing, drops on foot contact)
  // + natural forward/back lean over the planted foot.
  if (fighter.footwork && fighter.footwork.phase === 'gait') {
    const length = fighters[fighter.name].strideLength
    const dist = Math.max(0, fighter.stride - fighter.footwork.origin)
    const phase = (dist % length) / length
    const forward = fighter.footwork.direction === facing ? 1 : -1
    // Human gait drops at contact (phase ~0 / ~0.5) and rises smoothly while passing over stance leg.
    const stepDrop = (1 - Math.sin(phase * Math.PI)) * 5.2 * strength
    return {
      ...base,
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      rig: {
        hipShiftX: (forward * 4.5 + Math.sin(phase * Math.PI * 2) * 2.5) * strength,
        kneeDrop: stepDrop,
        upperPitch: forward * (.038 + footProfile.lean * .25) * strength,
      },
    }
  }

  // Standing neutral (or settling from landing/brake/stand-up):
  // Real human planted-foot weight transfer & knee bounce, ZERO rubbery stretching!
  const idleFactor = fighter.landing > 0 || fighter.footwork ? .35 : 1
  const stance = computeNaturalStance(fighter.name, timeSeconds, phaseOffset, strength * idleFactor)
  const standUpDip = !fighter.crouching ? (1 - easeOutCubic(trans.crouchAge)) * 11 * strength : 0
  const landingDip = fighter.landing > 0
    ? easeOutCubic(fighter.landing / footProfile.landing.ticks) * (footProfile.landing.compression * 68) * strength
    : 0
  return {
    pose: base.pose,
    lean: base.lean * .4,
    tilt: 0,
    height: 1,
    width: 1,
    offset: base.offset,
    liftOffset: 0,
    hitShakeX,
    hitShakeY,
    rig: {
      hipShiftX: stance.hipShiftX,
      kneeDrop: stance.kneeDrop + landingDip + standUpDip,
      upperPitch: stance.upperPitch,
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
    transitions.clear()
  }
  lastRoundElapsed = round.elapsed
  if (reduced) {
    dustPool.length = 0
    return
  }

  for (const [slot, f] of [['p', round.player], ['o', round.opponent]] as const) {
    const prev = lastSnapshots.get(slot)
    const heavyBody = f.name === 'Simo' || f.name === 'Dangal' || f.name === 'Belen'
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
