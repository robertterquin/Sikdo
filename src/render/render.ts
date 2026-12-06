import { createArt, type Pose } from './art'
import { arena, attackPhase, createRound, echoLift, echoPosition, hurtbox, projectileBox, strikeZone, type Fighter, type Projectile, type Rect, type Round } from '../game/combat'
import { fighters, type FighterName } from '../game/moves'
import {
  computeFighterMotion,
  computeNaturalStance,
  drawStrikeArc,
  impactCameraShake,
  updateAndDrawFighterDust,
  updateAndDrawKomiksImpacts,
  ZERO_RIG,
} from './fighter-motion'
import { artDensity, camera, duelCamera } from './resolution'
import { drawKomiksFighter, drawKomiksShowcase, prewarmStageFighter } from './komiks'
import { drawStage } from './stage-art'
import { computeFighterShadow } from './stage-lighting'
import type { StageId } from '../game/stages'

const ink = '#172834'
const duelFighterScale = 1.35
let sourceDensity = 0
let fallback: ReturnType<typeof createArt> | undefined
let lastRenderTime = 0

function fallbackArt(ctx: CanvasRenderingContext2D) {
  const density = artDensity(ctx.getTransform().a)
  if (!fallback || density !== sourceDensity) {
    sourceDensity = density
    fallback = createArt(density)
  }
  return fallback
}

export type MovementSample = Pick<Fighter, 'x' | 'lift' | 'stride' | 'velocity'>

type RenderOptions = {
  hitboxes: boolean
  reduced: boolean
  stage: StageId
  previousStage?: StageId
  stageReveal: number
  weatherTime?: number
  koProgress?: number
  scene: 'title' | 'home' | 'select' | 'faceoff' | 'matchResult' | 'duel'
  featured?: FighterName | null
  motion?: { previous: [MovementSample, MovementSample]; progress: number }
}

function line(ctx: CanvasRenderingContext2D, points: [number, number][], color: string, width: number) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i])
  ctx.stroke()
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  ghost: boolean,
  figureScale = 1,
  fraction = 1,
  reduced = false,
  timeSeconds = 0,
  hitstop = 0,
  phaseOffset = 0,
  slot = 'p',
  dtSeconds = 1 / 60,
  stage?: StageId,
  alternatePalette = false,
) {
  const motion = computeFighterMotion(fighter, timeSeconds, fraction, reduced, hitstop, phaseOffset, slot, dtSeconds)
  const { pose, lean, tilt, height: heightScale, width: widthScale, offset, liftOffset, hitShakeX, hitShakeY, rig } = motion
  const positioned = hitShakeX || hitShakeY
    ? { ...fighter, x: fighter.x + hitShakeX, lift: fighter.lift - hitShakeY }
    : fighter

  // Subtle speed-trail afterimages during fast dash bursts, acrobatic vaults, and lunging active strikes.
  if (!ghost && !reduced) {
    if (fighter.dash && fighter.dash.age >= 2 && fighter.dash.age <= fighter.dash.duration - 2) {
      const dir = fighter.dash.direction
      for (const [step, alpha] of [[18, .22], [34, .11]] as const) {
        ctx.save()
        ctx.globalAlpha *= alpha
        drawKomiksFighter(
          ctx, { ...positioned, x: positioned.x - dir * step }, pose, false, figureScale,
          lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette,
        )
        ctx.restore()
      }
    } else if (fighter.attack && (fighter.attack.move.vault || (pose === 'strike' && Math.abs(fighter.attack.move.travel ?? 0) >= 42))) {
      const travelSign = (fighter.attack.move.travel ?? 0) < 0 ? -fighter.facing : fighter.facing
      const liftTrail = fighter.attack.move.vault && fighter.lift > 10 ? 8 : 0
      ctx.save()
      ctx.globalAlpha *= .15
      drawKomiksFighter(
        ctx, { ...positioned, x: positioned.x - travelSign * 16, lift: Math.max(0, positioned.lift - liftTrail) },
        pose, false, figureScale, lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette,
      )
      ctx.restore()
    }
  }

  if (drawKomiksFighter(
    ctx, positioned, pose, ghost, figureScale,
    lean, heightScale, widthScale, offset, tilt, liftOffset, timeSeconds, phaseOffset, reduced, rig, stage, alternatePalette,
  )) return

  const art = fallbackArt(ctx)
  const scale = fighters[fighter.name].height / 220 * figureScale
  const sprite = art.sprite(fighter.name, pose, ghost, ctx.getTransform().a * scale)
  const { width, height, x, y } = art.cell
  const foot = arena.floor - positioned.lift - liftOffset
  const heavyBuild = fighter.name === 'Dangal' || fighter.name === 'Simo' || fighter.name === 'Belen'
  const inkColor = ghost ? '#57426a' : ink

  ctx.save()
  ctx.translate(positioned.x, foot)
  if (tilt) ctx.rotate(tilt)
  ctx.transform(widthScale, 0, lean, heightScale, offset, 0)
  ctx.scale(fighter.facing, 1)
  ctx.drawImage(sprite, -x * scale, -y * scale, width * scale, height * scale)
  ctx.scale(scale, scale)

  // The hand and weapon track the combat pose so a windup anticipates its contact height.
  const attack = fighter.attack
  const rising = attack?.move.trajectory === 'antiAir'
  const guard = rising ? 'overhead' : attack?.move.guard ?? 'mid'
  const armHeight = heavyBuild ? -145 : -134
  const shoulder: [number, number] = [pose === 'strike' ? 39 : 25, armHeight + (pose === 'crouch' ? 43 : 3)]
  const hands: Record<Pose, [number, number]> = {
    ready: [45, -111], step: [59, -98], crouch: [43, -70], jump: [60, -108],
    guard: [53, fighter.crouching ? -70 : -125], hurt: [28, -98],
    windup: guard === 'low' ? [42, -70] : guard === 'overhead' ? [21, -200] : [22, -117],
    strike: [heavyBuild ? 104 : 92, guard === 'low' ? -60 : guard === 'overhead' ? -127 : -121],
    recover: [64, -102],
  }
  const hand: [number, number] = rising && pose === 'strike' ? [56, -163] : hands[pose]
  const angle = pose === 'windup' ? (guard === 'low' ? .24 : -1.62)
    : pose === 'strike' ? (rising ? -1.08 : guard === 'low' ? .06 : guard === 'overhead' ? .38 : -.05)
    : pose === 'guard' ? -1.13 : fighter.name === 'Kiko' || fighter.name === 'Dangal' ? -.18 : -.72
  const weaponReach: Partial<Record<FighterName, [front: number, rear: number]>> = {
    Simo: [0, 0],
    Dangal: [153, 113],
    Belen: [72, 18],
    Kiko: [132, 92],
    Mina: [64, 16],
    Aris: [88, 18],
    Tala: [112, 42],
  }
  const [front, rear] = weaponReach[fighter.name] ?? [75, 14]
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const tipX = hand[0] + dx * front
  const tipY = hand[1] + dy * front
  const weapon: [number, number][] = [
    [hand[0] - dx * rear, hand[1] - dy * rear], [tipX, tipY],
  ]
  if (front > 0) {
    const shaftColor = ghost ? '#d4bbef'
      : fighter.name === 'Aris' ? '#4a3531'
      : fighter.name === 'Belen' ? '#7a5840'
      : fighter.name === 'Tala' ? '#bfa265'
      : '#c7a170'
    line(ctx, weapon, inkColor, heavyBuild ? 13 : 10.5)
    line(ctx, weapon, shaftColor, heavyBuild ? 6.5 : 5)

    // Fighter-specific authentic trade weapon heads
    if (fighter.name === 'Belen') {
      // Forged blacksmith hammer head perpendicular to shaft
      const px = -dy * 18
      const py = dx * 18
      line(ctx, [[tipX - px * .85, tipY - py * .85], [tipX + px, tipY + py]], inkColor, 20)
      line(ctx, [[tipX - px * .8, tipY - py * .8], [tipX + px * .95, tipY + py * .95]], ghost ? '#cbb2eb' : '#58626b', 12)
      line(ctx, [[tipX - px * .4, tipY - py * .4], [tipX + px * .8, tipY + py * .8]], ghost ? '#e6d7fa' : '#9aa6af', 3.2)
    } else if (fighter.name === 'Kiko') {
      // Wide flat wooden bangka paddle blade
      ctx.save()
      ctx.translate(tipX - dx * 22, tipY - dy * 22)
      ctx.rotate(angle)
      ctx.beginPath()
      ctx.moveTo(-26, -5)
      ctx.quadraticCurveTo(10, -18, 34, -10)
      ctx.lineTo(38, 0)
      ctx.lineTo(34, 10)
      ctx.quadraticCurveTo(10, 18, -26, 5)
      ctx.closePath()
      ctx.fillStyle = ghost ? '#cbb2eb' : '#b78c5c'
      ctx.strokeStyle = inkColor
      ctx.lineWidth = 3.6
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    } else if (fighter.name === 'Mina') {
      // Tapered wooden loom shuttle with brass tip
      line(ctx, [[tipX - dx * 14, tipY - dy * 14], [tipX + dx * 6, tipY + dy * 6]], ghost ? '#e6d7fa' : '#e0b873', 4.5)
    } else if (fighter.name === 'Aris') {
      // Brass end-cap and nightstick collar
      line(ctx, [[tipX - dx * 14, tipY - dy * 14], [tipX, tipY]], inkColor, 13)
      line(ctx, [[tipX - dx * 13, tipY - dy * 13], [tipX - dx * 1, tipY - dy * 1]], ghost ? '#e6d7fa' : '#e3b96f', 6.5)
    } else if (fighter.name === 'Tala') {
      // Curved highland harvesting pole hook
      const px = -dy * 22
      const py = dx * 22
      const hookTipX = tipX - dx * 10 + px
      const hookTipY = tipY - dy * 10 + py
      line(ctx, [[tipX - dx * 4, tipY - dy * 4], [tipX + dx * 8 + px * .55, tipY + dy * 8 + py * .55], [hookTipX, hookTipY]], inkColor, 10)
      line(ctx, [[tipX - dx * 4, tipY - dy * 4], [tipX + dx * 8 + px * .55, tipY + dy * 8 + py * .55], [hookTipX, hookTipY]], ghost ? '#e6d7fa' : '#d6b66f', 4.5)
    }
  }
  const sleeveColors: Partial<Record<FighterName, string>> = {
    Lira: '#608498',
    Dangal: '#b9533c',
    Belen: '#525960',
    Kiko: '#5e9e8b',
    Mina: '#93a96e',
    Aris: '#dfd2b8',
    Tala: '#cfa85f',
  }
  const sleeveColor = ghost ? '#9e82bc' : sleeveColors[fighter.name] ?? '#608498'
  const elbow: [number, number] = [hand[0] * .57 + shoulder[0] * .43 - 6, hand[1] * .45 + shoulder[1] * .55 + 18]
  line(ctx, [shoulder, elbow, hand], inkColor, heavyBuild ? 33 : 26)
  line(ctx, [shoulder, elbow, hand], ghost ? '#b799d3' : heavyBuild ? '#b77b58' : '#c78e65', heavyBuild ? 24 : 18)
  line(ctx, [shoulder, [elbow[0] - 4, elbow[1] - 4]], sleeveColor, heavyBuild ? 29 : 23)
  ctx.restore()
}

const impactSpark = new Path2D('M-20 0 -6 -4 0 -19 4 -6 17 -11 10 0 19 8 5 6 0 16 -6 5Z')

function flash(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size, size)
  ctx.fillStyle = color
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.8
  ctx.fill(impactSpark)
  ctx.stroke(impactSpark)
  ctx.restore()
}

const dispatchShape = new Path2D('M-30 6 Q-5 -13 22 -3 L12 5 Q-5 12 -26 10 L-12 2Z')
const surgeShape = new Path2D('M-32 12 Q-17 7 -11 -7 L-3 -3 Q5 -15 18 -12 L29 4 Q13 13 -32 12Z')
const netShape = new Path2D('M-28 0 Q-12 -15 14 -12 L28 -3 Q18 14 -12 13 Q-24 10 -28 0Z')

function drawProjectile(ctx: CanvasRenderingContext2D, projectile: Projectile, reduced: boolean) {
  const { x, facing, profile } = projectile
  const low = projectile.move.guard === 'low'
  const isNet = projectile.move.name === 'Hila ng Lambat'
  ctx.save()
  ctx.translate(x, arena.floor - profile.altitude)
  ctx.scale(facing, 1)
  ctx.fillStyle = isNet ? '#4d7f73c8' : low ? '#bf744b' : '#649cad'
  ctx.strokeStyle = isNet ? '#e5d0a3' : low ? '#ffcf99' : '#cef3f4'
  ctx.lineWidth = 2
  const shape = isNet ? netShape : low ? surgeShape : dispatchShape
  ctx.fill(shape)
  ctx.stroke(shape)
  if (isNet) {
    line(ctx, [[-16, -8], [10, 9]], '#e5d0a3', 1.4)
    line(ctx, [[-14, 9], [14, -9]], '#e5d0a3', 1.4)
    line(ctx, [[-2, -12], [2, 12]], '#e5d0a3', 1.3)
  } else if (!reduced) {
    const streak = low ? '#e1a575be' : '#a9e8eacf'
    line(ctx, [[-40, 9], [-25, 5], [-7, 2]], streak, 2.5)
    line(ctx, [[-53, low ? 15 : -3], [-34, low ? 15 : -5]], streak, 1.5)
  }
  ctx.restore()
}

function effects(ctx: CanvasRenderingContext2D, fighter: Fighter, reduced: boolean) {
  const contact = fighter.feedback
  const frontOffset = fighter.facing * (fighters[fighter.name].width / 2 + 12)
  const front = fighter.x + frontOffset
  const guardFront = fighter.x + frontOffset * duelFighterScale
  const y = arena.floor - fighter.lift - (fighter.crouching ? 49 : 79) * duelFighterScale
  if (fighter.guarding || fighter.parry > 0) {
    const direction = fighter.facing
    ctx.beginPath()
    ctx.strokeStyle = '#e3eee0'
    ctx.lineWidth = 2
    ctx.moveTo(guardFront, y - 18)
    ctx.quadraticCurveTo(guardFront + 24 * direction, y, guardFront, y + 20)
    ctx.stroke()
  }
  const cast = fighter.attack
  const phase = attackPhase(cast)
  if (cast && !reduced) {
    const move = cast.move
    // Super armor bronze brace brackets during windup/active
    if (move.armor && !cast.armorUsed && (phase === 'windup' || phase === 'active')) {
      ctx.save()
      ctx.strokeStyle = '#e7bd74'
      ctx.lineWidth = 3
      for (const side of [-1, 1] as const) {
        const bx = fighter.x + side * (fighters[fighter.name].width * .68 * duelFighterScale)
        ctx.beginPath()
        ctx.moveTo(bx - side * 8, y - 34)
        ctx.lineTo(bx + side * 6, y - 16)
        ctx.lineTo(bx + side * 6, y + 16)
        ctx.lineTo(bx - side * 8, y + 34)
        ctx.stroke()
      }
      ctx.restore()
    }
    // Counter stance (Mina's Balik-Sikdo) woven hablon diamond sigil during stance window
    if (move.counterStance && cast.age >= 1 && cast.age <= move.counterStance.window) {
      const pulse = 1 + Math.sin(cast.age * .9) * .12
      const sx = fighter.x + fighter.facing * 26
      const r = 24 * pulse
      ctx.save()
      ctx.strokeStyle = '#c8de92'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(sx, y - r)
      ctx.lineTo(sx + r * .72, y)
      ctx.lineTo(sx, y + r)
      ctx.lineTo(sx - r * .72, y)
      ctx.closePath()
      ctx.stroke()
      line(ctx, [[sx - 18, y - 18], [sx + 18, y + 18]], '#f1dfba', 2.2)
      line(ctx, [[sx - 18, y + 18], [sx + 18, y - 18]], '#f1dfba', 2.2)
      ctx.restore()
    }
    // Radial shockwave (Ines's drum rings, Dangal's Tide Stomp ground tremor)
    if (move.shockwave && phase === 'active') {
      const progress = Math.min(1, (cast.age - move.startup + 1) / Math.max(1, move.active))
      const radius = move.shockwave.radius * (.45 + progress * .55)
      ctx.save()
      if (move.skillVfx === 'drum') {
        ctx.strokeStyle = `rgba(227,184,239,${1 - progress * .45})`
        ctx.lineWidth = 3.2
        ctx.beginPath()
        ctx.ellipse(fighter.x, y + 12, radius, radius * .42, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.strokeStyle = `rgba(241,223,186,${.85 - progress * .4})`
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.ellipse(fighter.x, y + 12, radius * .72, radius * .28, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        ctx.strokeStyle = `rgba(235,176,112,${1 - progress * .4})`
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.ellipse(fighter.x, arena.floor - 6, radius, 16, 0, Math.PI, Math.PI * 2)
        ctx.stroke()
        line(ctx, [[fighter.x - radius, arena.floor - 4], [fighter.x + radius, arena.floor - 4]], '#f2d2a0', 2.4)
      }
      ctx.restore()
    }
    // Signature active skill flourishes
    if (phase === 'active' && move.skillVfx) {
      const dir = fighter.facing
      const tipX = front + dir * Math.min(move.reach, 130)
      if (move.skillVfx === 'forge') {
        flash(ctx, tipX, y - 10, '#ffb464', .92)
        line(ctx, [[tipX - dir * 18, y - 30], [tipX + dir * 16, y - 6]], '#ffe1a8', 2.4)
        line(ctx, [[tipX - dir * 12, y + 12], [tipX + dir * 20, y - 16]], '#e27b47', 2.2)
      } else if (move.skillVfx === 'lantern') {
        flash(ctx, tipX, y - 22, '#ffe092', 1.05)
        ctx.save()
        ctx.strokeStyle = 'rgba(255,224,146,.75)'
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.arc(tipX, y - 22, 24, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      } else if (move.skillVfx === 'wind' || move.skillVfx === 'terrace') {
        const ribbon = move.skillVfx === 'wind' ? '#a9e8ea' : '#ebd08a'
        line(ctx, [[fighter.x - dir * 48, y + 10], [fighter.x - dir * 8, y - 14], [tipX, y - 6]], ribbon, 3)
        line(ctx, [[fighter.x - dir * 36, y + 26], [fighter.x + dir * 12, y + 6]], '#f1dfba', 1.8)
      } else if (move.skillVfx === 'water') {
        line(ctx, [[front, arena.floor - 16], [tipX - dir * 18, arena.floor - 46], [tipX + dir * 12, arena.floor - 22]], '#9ed8d0', 3.2)
      } else if (move.skillVfx === 'loom') {
        line(ctx, [[tipX - dir * 26, y - 22], [tipX + dir * 18, y + 16]], '#c8de92', 2.6)
        line(ctx, [[tipX - dir * 26, y + 16], [tipX + dir * 18, y - 22]], '#f1dfba', 2.2)
      }
    }
  }
  if (!reduced && cast?.move.trajectory === 'antiAir' && phase === 'active') {
    ctx.beginPath()
    ctx.strokeStyle = fighters[fighter.name].color + 'd6'
    ctx.lineWidth = 3
    const arc = cast.move.reach * fighter.facing
    ctx.moveTo(front + arc * .2, arena.floor - 134)
    ctx.quadraticCurveTo(front + arc, arena.floor - 176, front + arc * .45, arena.floor - 214)
    ctx.stroke()
  }
  if (!reduced && cast?.move.projectile && cast.age >= cast.move.startup - 5 && phase === 'windup') {
    const height = arena.floor - cast.move.projectile.altitude
    const castColor = fighter.name === 'Lira' ? '#a9e8ea' : fighter.name === 'Kiko' ? '#9fdac4' : '#efb57b'
    flash(ctx, front, height, castColor, .38)
  }
  if (contact?.kind === 'parry' && contact.ticks > 5) {
    const isCounter = contact.trait === 'counterStance'
    flash(ctx, guardFront, y, isCounter ? '#cde48c' : '#ffdb80', reduced ? .54 : 1.25)
    if (!reduced) {
      const p = 1 - (contact.ticks - 5) / 9
      ctx.save()
      ctx.strokeStyle = isCounter ? `rgba(205,228,140,${(1 - p) * .85})` : `rgba(255,236,168,${(1 - p) * .75})`
      ctx.lineWidth = isCounter ? 3 : 2.4
      ctx.beginPath()
      ctx.arc(guardFront, y, 16 + p * 42, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  } else if (contact?.kind === 'block' && contact.ticks > 5) {
    const direction = fighter.facing
    if (contact.trait === 'guardBreak') {
      flash(ctx, guardFront, y, '#ffaa6b', reduced ? .6 : 1.3)
      if (!reduced) {
        // Shattered guard crack bolts
        line(ctx, [[guardFront - 6, y - 28], [guardFront + 14 * direction, y - 8], [guardFront + 4 * direction, y + 10], [guardFront + 22 * direction, y + 28]], '#ffd7a6', 3.2)
        line(ctx, [[guardFront + 10 * direction, y - 22], [guardFront - 12 * direction, y + 18]], '#e57b4a', 2.6)
      }
    } else if (contact.trait === 'armor') {
      flash(ctx, fighter.x, y, '#e7bd74', reduced ? .5 : 1.0)
      if (!reduced) {
        const s = 22
        line(ctx, [[fighter.x, y - s], [fighter.x + s, y], [fighter.x, y + s], [fighter.x - s, y], [fighter.x, y - s]], '#f4deb6', 2.6)
      }
    } else {
      const span = reduced ? 10 : 18
      line(ctx, [[guardFront, y - span], [guardFront + span * direction, y], [guardFront, y + span]], '#bce7ef', reduced ? 2 : 3)
    }
  } else if (contact?.kind === 'hit' && !reduced && contact.ticks > 6) {
    flash(ctx, fighter.x, y, contact.heavy ? '#ffc388' : '#f6e4bd', contact.heavy ? 1.25 : .68)
    if (contact.trait === 'pull') {
      const dir = fighter.facing
      line(ctx, [[fighter.x - dir * 12, y - 10], [fighter.x + dir * 56, y - 2]], '#e5d0a3', 2.4)
      line(ctx, [[fighter.x - dir * 10, y + 12], [fighter.x + dir * 52, y + 6]], '#9ed8d0', 2.0)
    }
    if (contact.heavy) {
      const p = 1 - (contact.ticks - 6) / 6
      ctx.save()
      ctx.strokeStyle = `rgba(255,212,158,${(1 - p) * .68})`
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.ellipse(fighter.x, y, 14 + p * 34, 10 + p * 24, 0, 0, Math.PI * 2)
      ctx.stroke()
      ctx.restore()
    }
  }
}

export function drawArena(ctx: CanvasRenderingContext2D, round: Round, options: RenderOptions) {
  const cameraOffset = camera.height - arena.height
  const roster = options.scene === 'duel' ? renderFighters(round, options) : null
  const animTime = options.weatherTime ?? round.elapsed / 60
  const dt = Math.max(0, Math.min(.05, animTime - lastRenderTime || 1 / 60))
  lastRenderTime = animTime

  ctx.save()
  if (roster && !options.reduced) {
    const { zoom: baseZoom, left, top } = duelCamera(roster[0].fighter.x, roster[1].fighter.x)
    const koEase = options.koProgress ? 1 - (1 - Math.min(1, options.koProgress)) ** 3 : 0
    const zoom = baseZoom * (1 + koEase * .065)
    const cx = left + camera.width / (2 * baseZoom)
    const cy = top + camera.height / (2 * baseZoom)
    const adjustedLeft = cx - camera.width / (2 * zoom)
    const adjustedTop = cy - camera.height / (2 * zoom)
    const shake = impactCameraShake(round, options.reduced)
    ctx.scale(zoom, zoom)
    ctx.translate(-adjustedLeft + shake.x, -adjustedTop + shake.y)
  } else if ((options.scene === 'title' || options.scene === 'home') && !options.reduced) {
    // Gentle atmospheric panorama drift across the living Philippine world.
    const drift = .5 - .5 * Math.cos(animTime * .24)
    const zoom = 1 + drift * .032
    const panX = (zoom - 1) * camera.width * (.42 + drift * .16)
    const panY = (zoom - 1) * camera.height * .42
    ctx.scale(zoom, zoom)
    ctx.translate(-panX / zoom, -panY / zoom)
  }
  if (!drawStage(ctx, options.stage, options.weatherTime, options.stageReveal, options.previousStage)) {
    ctx.fillStyle = '#b7aa8b'
    ctx.fillRect(0, 0, camera.width, camera.height)
    ctx.drawImage(fallbackArt(ctx).harbor, 0, cameraOffset, arena.width, arena.height)
  }

  ctx.translate(0, cameraOffset)
  if (options.scene === 'faceoff') {
    const mirror = round.player.name === round.opponent.name
    prewarmStageFighter(round.player.name, options.stage, 1, false)
    prewarmStageFighter(round.opponent.name, options.stage, -1, mirror)
    for (const [index, [fighter, position]] of ([[round.player, .21], [round.opponent, .79]] as const).entries()) {
      drawShowcase(ctx, {
        ...fighter, x: arena.width * position, lift: -198, guarding: fighter.name === 'Lira',
      }, fighter.name === 'Lira' ? 4.25 : 4.05, false, animTime, options.reduced, index * 1.9)
    }
  } else if (options.scene === 'select' || options.scene === 'matchResult') {
    const name = options.featured ?? round.player.name
    const selection = options.scene === 'select'
    drawShowcase(ctx, {
      ...showcaseTemplate, name, x: arena.width * (selection ? .69 : .29), lift: -48,
      facing: selection && name !== 'Lira' ? -1 : 1,
    }, 2.9, false, animTime, options.reduced)
  } else if (roster) {
    drawCombatants(ctx, round, roster, options, animTime, dt)
  }
  ctx.restore()

  // Crisp komiks dramatic finish lighting during slow-mo K.O. (no neon or glow clutter).
  if (options.koProgress !== undefined && !options.reduced) {
    const p = Math.max(0, Math.min(1, options.koProgress))
    ctx.save()
    if (p < .24) {
      const flashAlpha = Math.sin((p / .24) * Math.PI) * .34
      ctx.fillStyle = `rgba(241,223,186,${flashAlpha})`
      ctx.fillRect(0, 0, camera.width, camera.height)
    }
    const vignette = Math.sin(Math.min(1, p * 1.15) * Math.PI * .5) * .34
    const gr = ctx.createRadialGradient(
      camera.width * .5, camera.height * .5, camera.width * .24,
      camera.width * .5, camera.height * .5, camera.width * .66,
    )
    gr.addColorStop(0, 'rgba(16,35,41,0)')
    gr.addColorStop(1, `rgba(16,35,41,${vignette})`)
    ctx.fillStyle = gr
    ctx.fillRect(0, 0, camera.width, camera.height)
    ctx.restore()
  }
}

const showcaseTemplate = createRound('Lira').player

function drawShowcase(
  ctx: CanvasRenderingContext2D, fighter: Fighter, scale: number, ghost = false,
  timeSeconds = 0, reduced = false, phaseOffset = 0,
) {
  const rig = reduced || ghost
    ? ZERO_RIG
    : computeNaturalStance(fighter.name, timeSeconds, phaseOffset, .7)
  if (!drawKomiksShowcase(ctx, fighter, scale, ghost, rig)) {
    drawCharacter(ctx, fighter, ghost, scale, 1, reduced, timeSeconds, 0, phaseOffset)
  }
}

type SlottedFighter = { fighter: Fighter; slot: 'p' | 'o' }

function renderFighters(round: Round, options: RenderOptions): SlottedFighter[] {
  return ([round.player, round.opponent] as const).map((fighter, index): SlottedFighter => {
    const slot: 'p' | 'o' = index === 0 ? 'p' : 'o'
    if (!options.motion || options.hitboxes) return { fighter, slot }
    const { previous, progress } = options.motion
    const sample = previous[index]
    return {
      slot,
      fighter: {
        ...fighter,
        x: sample.x + (fighter.x - sample.x) * progress,
        lift: sample.lift + (fighter.lift - sample.lift) * progress,
        velocity: sample.lift === 0 ? fighter.velocity : sample.velocity + (fighter.velocity - sample.velocity) * progress,
        stride: sample.stride + (fighter.stride - sample.stride) * progress,
      },
    }
  }).sort((a, b) => a.fighter.lift - b.fighter.lift)
}

function drawCombatants(
  ctx: CanvasRenderingContext2D,
  round: Round,
  roster: SlottedFighter[],
  options: RenderOptions,
  timeSeconds: number,
  dtSeconds: number,
) {
  const mirrorMatch = round.player.name === round.opponent.name
  for (const edge of [arena.left, arena.right]) {
    line(ctx, [[edge - 9, arena.floor + 3], [edge + 9, arena.floor + 3]], '#e2cfaa', 3)
  }

  for (const { fighter } of roster) {
    const echo = fighter.echo
    const x = echoPosition(fighter)
    if (!echo || x === null) continue
    ctx.beginPath()
    ctx.strokeStyle = '#efd8ff'
    ctx.lineWidth = 3
    ctx.ellipse(x, arena.floor + 3, fighters[fighter.name].width * .88 * duelFighterScale, 8 * duelFighterScale, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.save()
    ctx.globalAlpha = options.reduced ? .71 : echo.age < 0 ? .49 : .79
    drawCharacter(ctx, {
      ...fighter, x, lift: echoLift(fighter), facing: echo.facing, attack: echo, guarding: false,
      crouching: false, walking: false, dash: null, landing: 0, parry: 0, feedback: null,
    }, true, duelFighterScale, options.motion?.progress ?? 1, options.reduced, timeSeconds, 0, 1.3)
    ctx.restore()
  }

  updateAndDrawFighterDust(ctx, round, dtSeconds, options.reduced, options.stage)

  for (const { fighter, slot } of roster) {
    const isPlayer = slot === 'p'
    const phaseOffset = isPlayer ? 0 : 2.15
    const alternatePalette = mirrorMatch && !isPlayer
    // Two-layer grounded shadow: directional stage cast shadow + crisp heel-contact anchor.
    const shadow = computeFighterShadow(
      options.stage,
      fighter.x,
      fighters[fighter.name].width,
      fighter.lift,
      fighter.crouching,
      fighter.landing,
      duelFighterScale,
    )
    const [sr, sg, sb] = shadow.rgb
    ctx.save()
    ctx.beginPath()
    ctx.fillStyle = `rgba(${sr},${sg},${sb},${shadow.castAlpha})`
    ctx.ellipse(
      shadow.castX,
      arena.floor + 4,
      shadow.castRadiusX,
      shadow.castRadiusY,
      0, 0, Math.PI * 2,
    )
    ctx.fill()
    if (shadow.contactAlpha > .01) {
      ctx.beginPath()
      ctx.fillStyle = `rgba(12,22,28,${shadow.contactAlpha})`
      ctx.ellipse(
        shadow.contactX,
        arena.floor + 2.5,
        shadow.contactRadiusX,
        shadow.contactRadiusY,
        0, 0, Math.PI * 2,
      )
      ctx.fill()
    }
    ctx.restore()

    drawCharacter(
      ctx, fighter, false, duelFighterScale,
      options.motion?.progress ?? 1, options.reduced, timeSeconds, round.hitstop, phaseOffset,
      slot, dtSeconds, options.stage, alternatePalette,
    )
    drawStrikeArc(ctx, fighter, duelFighterScale, options.motion?.progress ?? 1, options.reduced)
    effects(ctx, fighter, options.reduced)
  }
  for (const { fighter } of roster) {
    if (fighter.projectile) drawProjectile(ctx, fighter.projectile, options.reduced)
  }
  if (round.clash) {
    const { x, y, ticks } = round.clash
    const progress = 1 - ticks / 14
    const alpha = Math.max(0, 1 - progress * 1.05)
    ctx.save()
    ctx.globalAlpha = alpha
    const ringRadius = 16 + progress * 44
    ctx.strokeStyle = '#fff1be'
    ctx.lineWidth = Math.max(1.2, 4 * (1 - progress))
    ctx.beginPath()
    ctx.arc(x, y, ringRadius, 0, Math.PI * 2)
    ctx.stroke()
    flash(ctx, x, y, '#ffd985', (1.15 - progress * .45) * duelFighterScale)
    if (!options.reduced) {
      for (let ray = 0; ray < 8; ray++) {
        const angle = (ray / 8) * Math.PI * 2 + .22
        const inner = 10 + progress * 14
        const outer = 28 + progress * 42
        line(
          ctx,
          [[x + Math.cos(angle) * inner, y + Math.sin(angle) * inner], [x + Math.cos(angle) * outer, y + Math.sin(angle) * outer]],
          ray % 2 === 0 ? '#fff5cc' : '#e6a65d',
          ray % 2 === 0 ? 2.6 : 1.8,
        )
      }
    }
    ctx.restore()
  }
  if (round.wallBounce) {
    const { x, y, side, ticks } = round.wallBounce
    const progress = 1 - ticks / 14
    const alpha = Math.max(0, 1 - progress * 1.05)
    const inward = -side
    ctx.save()
    ctx.globalAlpha = alpha
    // Vertical komiks shockwave arc against the arena boundary
    ctx.strokeStyle = '#efe0bc'
    ctx.lineWidth = Math.max(1.5, 4.2 * (1 - progress))
    ctx.beginPath()
    const spreadY = 34 + progress * 34
    const bowX = inward * (12 + progress * 24)
    ctx.moveTo(x, y - spreadY)
    ctx.quadraticCurveTo(x + bowX, y, x, y + spreadY)
    ctx.stroke()
    if (!options.reduced) {
      for (const offsetY of [-26, 0, 26]) {
        const px = x + inward * (8 + progress * 36)
        const py = y + offsetY * (1 + progress * .5)
        const r = (6 - Math.abs(offsetY) * .08) * (1 - progress * .45)
        ctx.fillStyle = '#e7d2a8'
        ctx.strokeStyle = ink
        ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.arc(px, py, Math.max(1.5, r), 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  updateAndDrawKomiksImpacts(ctx, round, dtSeconds, options.reduced)
  if (!options.hitboxes) return

  const drawBox = (rect: Rect, fill: string, stroke: string) => {
    const { x, y, width, height } = rect
    ctx.fillStyle = fill
    ctx.fillRect(x, y, width, height)
    ctx.strokeStyle = stroke
    ctx.lineWidth = 1.5
    ctx.strokeRect(x, y, width, height)
  }
  for (const { fighter } of roster) {
    drawBox(hurtbox(fighter), '#a0fff638', '#b2eee6')
    if (fighter.attack && !fighter.attack.move.projectile && attackPhase(fighter.attack) === 'active') {
      drawBox(strikeZone(fighter.name, fighter.x, fighter.attack, fighter.lift), '#ffb26b58', '#ffe19c')
    }
    if (fighter.projectile) drawBox(projectileBox(fighter.projectile), '#ffb26b58', '#ffe19c')
    const x = echoPosition(fighter)
    if (fighter.echo && x !== null && attackPhase(fighter.echo) === 'active') {
      drawBox(strikeZone(fighter.name, x, fighter.echo, echoLift(fighter)), '#dfb8ff58', '#f1dbff')
    }
  }
}
