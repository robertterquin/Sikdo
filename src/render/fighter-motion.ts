import { arena, attackPhase, type Direction, type Fighter, type Round } from '../game/combat'
import { footworkProfiles, movementPose } from '../game/footwork'
import { fighters } from '../game/moves'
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
 * Computes solid-body combat & movement transforms (anticipation windup, explosive strike lunge,
 * follow-through recovery, hit-recoil & hitstop vibration, guard brace, parry deflection, and
 * airborne/dash pitch) without stretching or distorting crisp komiks sprites while standing idle.
 */
export function computeFighterMotion(
  fighter: Fighter,
  fraction: number,
  reduced: boolean,
  hitstop: number,
): FighterTransform {
  const strength = reduced ? .38 : 1
  const footProfile = footworkProfiles[fighter.name]
  const facing = fighter.facing
  const combat = combatPose(fighter)

  // High-frequency hitstop micro-vibration (classic MK / Tekken impact freeze shudder).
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

  // 1. Hit reaction / throw recoil
  if (combat === 'hurt') {
    const ticks = fighter.feedback?.ticks ?? 6
    const heavy = Boolean(fighter.feedback?.heavy || fighter.thrown)
    const decay = clamp(ticks / 12, 0, 1)
    const whip = easeOutCubic(decay)
    const throwSpin = fighter.thrown ? -facing * .12 * strength : 0
    return {
      pose: 'hurt',
      lean: facing * (heavy ? .12 : .075) * whip * strength,
      tilt: -facing * (heavy ? .06 : .032) * whip * strength + throwSpin,
      height: 1,
      width: 1,
      offset: -facing * (heavy ? 9 : 5) * whip * strength,
      liftOffset: heavy ? Math.sin(decay * Math.PI) * 3.5 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 2. Combat attacks: Windup anticipation -> Active strike lunge -> Follow-through recovery
  if (fighter.attack && (combat === 'windup' || combat === 'strike' || combat === 'recover')) {
    const { move, age } = fighter.attack
    const heavyMove = move.damage >= 12 || move.guard === 'overhead'
    const weight = heavyMove ? 1.25 : move.guard === 'low' ? 1.05 : .85

    if (combat === 'windup') {
      const p = clamp((age + fraction) / Math.max(1, move.startup), 0, 1)
      const coil = p < .78 ? Math.sin((p / .78) * Math.PI * .5) : Math.cos(((p - .78) / .22) * Math.PI * .65)
      return {
        pose: 'windup',
        lean: facing * .07 * weight * coil * strength,
        tilt: -facing * .03 * weight * coil * strength,
        height: 1,
        width: 1,
        offset: -facing * (heavyMove ? 6.5 : 3.5) * coil * strength,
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
      const drive = .45 + .55 * snap
      const isOverhead = move.guard === 'overhead'
      const isAntiAir = move.trajectory === 'antiAir'
      const isAir = move.trajectory === 'air'
      return {
        pose: 'strike',
        lean: -facing * (.075 + (heavyMove ? .035 : 0)) * drive * strength,
        tilt: facing * (isOverhead ? .055 : isAntiAir ? -.045 : isAir ? .06 : .03) * weight * drive * strength,
        height: 1,
        width: 1,
        offset: facing * (heavyMove ? 10 : 5.5) * (.35 + .65 * snap) * strength,
        liftOffset: isAntiAir ? 4 * snap * strength : 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

    const p = clamp((age - move.startup - move.active + fraction) / Math.max(1, move.recovery), 0, 1)
    const carry = 1 - easeOutCubic(p)
    return {
      pose: 'recover',
      lean: -facing * .045 * weight * carry * strength,
      tilt: facing * .02 * weight * carry * strength,
      height: 1,
      width: 1,
      offset: facing * (heavyMove ? 5 : 2.8) * carry * strength,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: p < .34 && !reduced ? 'strike' : null,
      blendAlpha: p < .34 && !reduced ? (1 - p / .34) * .45 : 0,
    }
  }

  // 3. Guard & Parry
  if (combat === 'guard') {
    const isParryFlash = fighter.feedback?.kind === 'parry' || fighter.parry > 0
    const isBlockRecoil = fighter.feedback?.kind === 'block'
    const feedbackDecay = fighter.feedback ? clamp(fighter.feedback.ticks / 12, 0, 1) : 0

    if (isParryFlash) {
      const snap = fighter.feedback?.kind === 'parry' ? easeOutCubic(feedbackDecay) : fighter.parry / 4
      return {
        pose: 'guard',
        lean: -facing * .055 * snap * strength,
        tilt: facing * .032 * snap * strength,
        height: 1,
        width: 1,
        offset: facing * 5.5 * snap * strength,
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
        lean: facing * (heavy ? .07 : .04) * brace * strength,
        tilt: -facing * (heavy ? .028 : .016) * brace * strength,
        height: 1,
        width: 1,
        offset: -facing * (heavy ? 6.5 : 3.5) * brace * strength,
        liftOffset: 0,
        hitShakeX,
        hitShakeY,
        blendPose: null,
        blendAlpha: 0,
      }
    }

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
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 4. Crouch
  if (combat === 'crouch') {
    return {
      pose: 'crouch',
      lean: 0,
      tilt: 0,
      height: 1,
      width: 1,
      offset: 0,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  // 5. Footwork, Dash, Jump, Landing & Crisp Neutral Stance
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
      blendPose: null,
      blendAlpha: 0,
    }
  }

  if (fighter.dash) {
    const p = clamp((fighter.dash.age - 1 + fraction) / fighter.dash.duration, 0, 1)
    const drive = Math.sin(Math.PI * p)
    const dashTilt = fighter.dash.direction * (fighter.dash.back ? .035 : .065) * drive * strength
    return {
      ...base,
      tilt: dashTilt,
      liftOffset: fighter.dash.back ? drive * 3 * strength : 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  if (fighter.footwork && fighter.footwork.phase === 'gait') {
    const tilt = fighter.footwork.direction * footProfile.lean * .2 * strength
    return {
      ...base,
      tilt,
      liftOffset: 0,
      hitShakeX,
      hitShakeY,
      blendPose: null,
      blendAlpha: 0,
    }
  }

  return {
    ...base,
    tilt: 0,
    liftOffset: 0,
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
