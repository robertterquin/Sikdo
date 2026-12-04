import { arena, attackPhase, type Direction, type Fighter, type Round } from '../game/combat'
import { footworkProfiles, movementPose } from '../game/footwork'
import { fighters, type FighterName } from '../game/moves'
import type { Pose } from './art'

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
}

type IdleProfile = {
  cadence: number
  breath: number
  rock: number
  bob: number
  tilt: number
}

/** Per-fighter martial arts ready rhythm inspired by Tekken / Mortal Kombat grounded stances. */
export const idleProfiles: Record<FighterName, IdleProfile> = {
  // Nimble eskrima/boxer cadence on the balls of the feet.
  Lira: { cadence: 2.85, breath: .018, rock: .016, bob: 1.5, tilt: .012 },
  // Deep, slow, rooted staff stance.
  Dangal: { cadence: 1.75, breath: .015, rock: .009, bob: .9, tilt: .007 },
  // Coiled low-hip predatory shift.
  Sela: { cadence: 2.45, breath: .017, rock: .019, bob: 1.3, tilt: .014 },
  // Heavyweight broad-chested breathing.
  Simo: { cadence: 1.55, breath: .022, rock: .012, bob: 1.0, tilt: .009 },
  // Crisp rhythmic percussive bounce.
  Ines: { cadence: 2.60, breath: .019, rock: .015, bob: 1.6, tilt: .011 },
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
 * Computes realistic martial-arts transforms (breathing, anticipation coil, explosive strike lunge,
 * follow-through recovery, hit-recoil & hitstop vibration, guard brace, and airborne pitch).
 */
export function computeFighterMotion(
  fighter: Fighter,
  timeSeconds: number,
  fraction: number,
  reduced: boolean,
  hitstop: number,
  phaseOffset = 0,
): FighterTransform {
  const strength = reduced ? .38 : 1
  const profile = idleProfiles[fighter.name]
  const footProfile = footworkProfiles[fighter.name]
  const facing = fighter.facing
  const combat = combatPose(fighter)

  // Subtle breathing pulse used in idle, guard, and crouch so fighters never freeze like cardboard.
  const breathWave = Math.sin(timeSeconds * profile.cadence * Math.PI + phaseOffset)
  const secondaryWave = Math.sin(timeSeconds * profile.cadence * Math.PI * .5 + phaseOffset + 1.1)

  // High-frequency hitstop micro-vibration (classic Tekken/MK punch-feel freeze shudder).
  let hitShakeX = 0
  let hitShakeY = 0
  if (!reduced && hitstop > 0 && fighter.feedback) {
    const amp = fighter.feedback.kind === 'hit'
      ? (fighter.feedback.heavy ? 4.4 : 2.5)
      : fighter.feedback.kind === 'parry' ? 2.8 : 1.8
    const dir = (hitstop % 2 === 0 ? 1 : -1)
    hitShakeX = dir * amp * (0.65 + 0.35 * (hitstop / 6))
    hitShakeY = ((hitstop % 3) - 1) * amp * .28
  }

  // 1. Hit reaction / throw recoil (whip-back snap + damped spring recovery)
  if (combat === 'hurt') {
    const ticks = fighter.feedback?.ticks ?? 6
    const heavy = Boolean(fighter.feedback?.heavy || fighter.thrown)
    const decay = clamp(ticks / 12, 0, 1)
    const whip = easeOutCubic(decay)
    const recoil = (heavy ? .185 : .115) * whip * strength
    const throwSpin = fighter.thrown ? -facing * .14 * strength : 0
    return {
      pose: 'hurt',
      lean: facing * recoil,
      tilt: -facing * (heavy ? .095 : .052) * whip * strength + throwSpin,
      height: 1 - (heavy ? .07 : .04) * Math.sin(decay * Math.PI) * strength,
      width: 1 + (heavy ? .055 : .03) * whip * strength,
      offset: -facing * (heavy ? 11 : 6) * whip * strength,
      liftOffset: heavy ? Math.sin(decay * Math.PI) * 4 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 2. Combat attacks: Anticipation Windup -> Explosive Active Lunge -> Follow-through Recovery
  if (fighter.attack && (combat === 'windup' || combat === 'strike' || combat === 'recover')) {
    const { move, age } = fighter.attack
    const heavyMove = move.damage >= 12 || move.guard === 'overhead'
    const weight = heavyMove ? 1.32 : move.guard === 'low' ? 1.08 : .86

    if (combat === 'windup') {
      const p = clamp((age + fraction) / Math.max(1, move.startup), 0, 1)
      // Load weight onto back leg, then begin snapping forward in the final 22% before active frame 1.
      const coil = p < .78 ? Math.sin((p / .78) * Math.PI * .5) : Math.cos(((p - .78) / .22) * Math.PI * .65)
      const isOverhead = move.guard === 'overhead' || move.trajectory === 'antiAir'
      const isLow = move.guard === 'low'
      return {
        pose: 'windup',
        lean: facing * .115 * weight * coil * strength,
        tilt: -facing * (isOverhead ? .075 : .055) * weight * coil * strength,
        height: 1 + (isOverhead ? .055 : isLow ? -.10 : -.065) * weight * Math.max(0, coil) * strength,
        width: 1 + (isLow ? .07 : .045) * weight * Math.max(0, coil) * strength,
        offset: -facing * (heavyMove ? 8.5 : 4.5) * coil * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

    if (combat === 'strike') {
      const p = clamp((age - move.startup + fraction) / Math.max(1, move.active), 0, 1)
      const snap = Math.exp(-p * 2.4)
      const isOverhead = move.guard === 'overhead'
      const isAntiAir = move.trajectory === 'antiAir'
      const isLow = move.guard === 'low'
      const isAir = move.trajectory === 'air'
      return {
        pose: 'strike',
        lean: -facing * (.125 + (heavyMove ? .055 : 0)) * (0.45 + 0.55 * snap) * strength,
        tilt: facing * (isOverhead ? .095 : isAntiAir ? -.07 : isAir ? .085 : .052) * weight * (0.4 + 0.6 * snap) * strength,
        height: 1 + (isAntiAir ? .095 : isLow ? -.085 : isOverhead ? -.04 : .02) * snap * strength,
        width: 1 + (isLow ? .07 : .035) * snap * strength,
        offset: facing * (heavyMove ? 12 : 7) * (0.35 + 0.65 * snap) * strength,
        liftOffset: isAntiAir ? 5 * snap * strength : 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

    // Recovery: carry momentum follow-through and smoothly settle back into ready stance.
    const p = clamp((age - move.startup - move.active + fraction) / Math.max(1, move.recovery), 0, 1)
    const carry = (1 - easeOutCubic(p))
    const settle = Math.sin(p * Math.PI) * .025
    return {
      pose: 'recover',
      lean: -facing * .075 * weight * carry * strength,
      tilt: facing * .038 * weight * carry * strength,
      height: 1 - (.035 * carry + settle) * strength,
      width: 1 + .028 * carry * strength,
      offset: facing * (heavyMove ? 6.5 : 3.5) * carry * strength,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: p < .36 && !reduced ? 'strike' : null,
      blendAlpha: p < .36 && !reduced ? (1 - p / .36) * .48 : 0,
    }
  }

  // 3. Guard & Parry (grounded defensive brace, block impact recoil, parry deflection snap)
  if (combat === 'guard') {
    const isParryFlash = fighter.feedback?.kind === 'parry' || fighter.parry > 0
    const isBlockRecoil = fighter.feedback?.kind === 'block'
    const feedbackDecay = fighter.feedback ? clamp(fighter.feedback.ticks / 12, 0, 1) : 0

    if (isParryFlash) {
      const snap = fighter.feedback?.kind === 'parry' ? easeOutCubic(feedbackDecay) : fighter.parry / 4
      return {
        pose: 'guard',
        lean: -facing * .09 * snap * strength,
        tilt: facing * .055 * snap * strength,
        height: 1 + .04 * snap * strength,
        width: 1 - .015 * snap * strength,
        offset: facing * 6.5 * snap * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

    if (isBlockRecoil) {
      const brace = easeOutCubic(feedbackDecay)
      const heavy = Boolean(fighter.feedback?.heavy)
      return {
        pose: 'guard',
        lean: facing * (heavy ? .11 : .065) * brace * strength,
        tilt: -facing * (heavy ? .048 : .028) * brace * strength,
        height: 1 - (heavy ? .075 : .045) * brace * strength,
        width: 1 + (heavy ? .055 : .03) * brace * strength,
        offset: -facing * (heavy ? 8 : 4.5) * brace * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

    return {
      pose: 'guard',
      lean: (facing * .02 + secondaryWave * .008) * strength,
      tilt: breathWave * .006 * strength,
      height: 1 - (.022 + breathWave * profile.breath * .6) * strength,
      width: 1 + (.018 + breathWave * .006) * strength,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 4. Crouch stance (grounded low breathing & ready lean)
  if (combat === 'crouch') {
    return {
      pose: 'crouch',
      lean: (-facing * .025 + secondaryWave * .01) * strength,
      tilt: facing * .014 * strength,
      height: 1 + breathWave * profile.breath * .8 * strength,
      width: 1 - breathWave * .008 * strength,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 5. Footwork, Dash, Jump, Landing & Living Idle Stance
  const base = movementPose(fighter, fraction, reduced)

  // Airborne dynamic pitch matching horizontal travel & climb/fall arc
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
    }
  }

  // Dash forward/back pitch & low drive
  if (fighter.dash) {
    const p = clamp((fighter.dash.age - 1 + fraction) / fighter.dash.duration, 0, 1)
    const drive = Math.sin(Math.PI * p)
    const dashTilt = fighter.dash.direction * (fighter.dash.back ? .045 : .095) * drive * strength
    return {
      ...base,
      tilt: dashTilt,
      liftOffset: fighter.dash.back ? drive * 3.5 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // Walking gait: add subtle torso pitch & smooth step/ready micro-crossfade for fluid strides
  if (fighter.footwork && fighter.footwork.phase === 'gait') {
    const length = fighters[fighter.name].strideLength
    const dist = Math.max(0, fighter.stride - fighter.footwork.origin)
    const phase = (dist % length) / length
    const strideBob = Math.sin(phase * Math.PI * 2) * 1.4 * strength
    const tilt = fighter.footwork.direction * footProfile.lean * .36 * strength
    const transitionBand = Math.abs(phase - .16) < .09 || Math.abs(phase - footProfile.plant) < .09
    return {
      ...base,
      tilt,
      liftOffset: Math.max(0, strideBob),
      hitShakeX,
      hitShakeY,
      blendPose: transitionBand && !reduced ? (base.pose === 'step' ? 'ready' : 'step') : null,
      blendAlpha: transitionBand && !reduced ? .26 : 0,
    }
  }

  // Standing idle (or landing/braking settle): living martial-arts fighting stance rhythm!
  const idleFactor = fighter.landing > 0 || fighter.footwork ? .35 : 1
  const bounce = Math.max(0, breathWave) * profile.bob * idleFactor * strength
  const rockLean = (secondaryWave * profile.rock - facing * .012) * idleFactor * strength
  const breathH = breathWave * profile.breath * idleFactor * strength
  return {
    pose: base.pose,
    lean: base.lean + rockLean,
    tilt: secondaryWave * profile.tilt * idleFactor * strength,
    height: base.height + breathH,
    width: base.width - breathH * .45,
    offset: base.offset + secondaryWave * 1.6 * idleFactor * strength,
    liftOffset: bounce,
    hitShakeX,
    hitShakeY,
    blendPose: null,
    blendAlpha: 0,
  }
}

/** Computes a subtle damped camera micro-shake on heavy impacts and parries (Tekken/MK weight). */
export function impactCameraShake(round: Round, reduced: boolean): { x: number; y: number } {
  if (reduced) return { x: 0, y: 0 }
  let mag = 0
  let seed = round.elapsed * 3 + round.hitstop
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
      // Landing impact dust
      if (prev.lift > 6 && f.lift === 0) {
        emitDust(f.x, f.facing, heavyBody ? 8 : 5, heavyBody ? 1.25 : .9, heavyBody)
      }
      // Jump takeoff dust
      if (prev.lift === 0 && f.lift > 4) {
        emitDust(f.x, f.facing, 4, .75, false)
      }
      // Dash burst dust
      if (!prev.dash && f.dash) {
        emitDust(f.x, f.dash.direction, 6, 1.15, heavyBody)
      }
      // Sharp brake / pivot skid dust
      const curPhase = f.footwork?.phase ?? null
      if (curPhase && curPhase !== prev.footworkPhase && (curPhase === 'pivot' || curPhase === 'brake')) {
        emitDust(f.x, f.footwork?.direction ?? f.facing, 3, .7, false)
      }
      // Block pushback / heavy hit floor skid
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
    // Crisp horizontal/diagonal slash or thrust streak
    drawRibbon(reach * .18, -98 * scale, reach * .88, 34 * scale, -.72, .26, false)
  }

  ctx.restore()
}
