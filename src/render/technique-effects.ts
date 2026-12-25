import { fighters } from '../game/moves'
import { SALT_RADIUS, THREAD_RADIUS, arena, beatWindow, type Fighter, type Projectile } from '../game/combat'

// The local X axis follows flight. Folded dispatch slips stream behind the baton.
export function drawDispatchTrail(ctx: CanvasRenderingContext2D, shot: Projectile, reduced: boolean) {
  const returning = shot.pass === 'return'
  ctx.save()
  ctx.strokeStyle = returning ? '#ffe3a7' : '#acd8dc'
  ctx.lineWidth = 2
  if (shot.delay) {
    ctx.beginPath()
    ctx.arc(0, 0, 29, .3, Math.PI * 1.76)
    ctx.stroke()
  }
  if (!reduced && !shot.delay) {
    const t = shot.remaining / 65
    ctx.beginPath()
    ctx.moveTo(-84, 6)
    ctx.quadraticCurveTo(-48, -21 + Math.sin(t) * 8, -12, 0)
    ctx.stroke()
    for (let i = 0; i < 3; i++) {
      ctx.save()
      ctx.translate(-30 - i * 19, Math.sin(t + i * 2) * (6 + i * 4))
      ctx.rotate(.56 * Math.cos(t + i))
      ctx.scale(1 - i * .17, 1 - i * .17)
      ctx.fillStyle = '#f1deae'
      ctx.fillRect(-5, -3, 10, 6)
      ctx.strokeStyle = '#743c28'
      ctx.lineWidth = .9
      ctx.beginPath()
      ctx.moveTo(-5, -3)
      ctx.lineTo(0, 1)
      ctx.lineTo(5, -3)
      ctx.stroke()
      ctx.restore()
    }
  }
  ctx.restore()
}

// A short fissure travels with each crest. Debris falls back into the wake.
export function drawGroundWake(ctx: CanvasRenderingContext2D, shot: Projectile, reduced: boolean) {
  ctx.save()
  ctx.translate(0, shot.profile.altitude)
  ctx.beginPath()
  ctx.moveTo(-78, 1)
  ctx.lineTo(-43, -4)
  ctx.lineTo(-38, -1)
  ctx.lineTo(-9, -5)
  ctx.lineTo(17, 0)
  ctx.strokeStyle = '#211910'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = shot.pass ? '#ffdc95' : '#cf8852'
  ctx.lineWidth = 2
  ctx.stroke()
  if (!reduced) {
    for (let i = 0; i < 6; i++) {
      const t = (1 - (shot.remaining / 122 + i * .37) % 1)
      const height = (shot.pass ? 26 : 44) + (i % 3) * 7
      ctx.save()
      ctx.translate(12 - t * 96, -4 * height * t * (1 - t))
      ctx.rotate(t * 5 + i)
      ctx.fillStyle = i % 2 ? '#704634' : '#cca076'
      ctx.fillRect(-3, -1.5, 6, 3)
      ctx.restore()
    }
  }
  ctx.restore()
}

export function drawRisingCut(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, scale: number, p: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(facing * scale, scale)
  ctx.lineCap = 'round'
  ctx.globalAlpha *= 1 - p * .55
  ctx.beginPath()
  ctx.moveTo(36 + p * 17, -18 - 21 * p)
  ctx.quadraticCurveTo(83, -51, 51, -110 - 6 * p)
  ctx.strokeStyle = '#442f23'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = '#ffdc95'
  ctx.lineWidth = 2.5
  ctx.stroke()
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#bc8052' : '#ffe3a9'
    ctx.fillRect(53 + i * 2 + p * (i - 2) * 5, -80 - p * (12 + i * 7), 2, 4 + i)
  }
  ctx.restore()
}

// A contracting ring meets the drum on the input beat. Keep the timing cue
// present in reduced effects mode without animating its radius.
export function drawBeatCue(ctx: CanvasRenderingContext2D, attack: NonNullable<Fighter['attack']>, x: number, y: number, reduced: boolean) {
  const beat = attack.move.beat
  if (!beat || attack.timing === 'early') return
  const window = beatWindow(attack)
  const hit = attack.timing === 'onBeat'
  if (!hit && !window) return
  const open = window === 'onBeat'
  const gap = reduced ? 0 : 22 * Math.max(0, 1 - attack.age / beat.open)
  ctx.save()
  ctx.translate(x, y)
  ctx.strokeStyle = '#23182b'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(0, 0, 24 + gap, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = hit ? '#fff6d3' : open ? '#ffc255' : '#c5a5cf'
  ctx.lineWidth = open ? 3.5 : 2
  ctx.stroke()
  if (open || hit) {
    ctx.beginPath()
    ctx.arc(0, 0, hit ? 32 : 19, 0, Math.PI * 2)
    ctx.stroke()
    if (hit) {
      ctx.fillStyle = '#ffda89'
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4)
        ctx.beginPath()
        ctx.moveTo(-2, -34)
        ctx.lineTo(0, i % 2 ? -42 : -49)
        ctx.lineTo(2, -34)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

export function drawForgeHeat(ctx: CanvasRenderingContext2D, fighter: Fighter, scale: number, reduced: boolean, swinging: boolean) {
  const cast = fighter.attack
  const slam = cast?.move.signaturePose === 'forge-slam'
  const heat = slam ? (cast.move.damage - fighters.Belen.moves.ability.damage) / 3 : fighter.heat
  if (!heat) return
  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift)
  ctx.scale(fighter.facing * scale, scale)
  if (slam) {
    const age = cast.age - cast.move.startup
    const fade = Math.max(0, 1 - Math.max(0, age) / 11)
    if (swinging) ctx.translate(49, -135)
    else ctx.translate(age < 0 ? -26 : 51.5, age < 0 ? -135 : -43.3)
    ctx.globalAlpha *= fade * (age < 0 ? .5 + .5 * cast.age / cast.move.startup : 1)
    const radius = 18 + heat * 7
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
    glow.addColorStop(0, '#ffe69b')
    glow.addColorStop(.35, '#ff842d9c')
    glow.addColorStop(1, '#f1461100')
    ctx.fillStyle = glow
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2)
    if (!reduced) {
      for (let i = 0; i < heat * 7; i++) {
        const t = age < 0 ? (cast.age / 21 + i * .37) % 1 : 1 - fade
        const x = Math.cos(4 * i) * (age < 0 ? 15 : t * 55)
        const y = age < 0 ? -19 * t : -4 * t * (1 - t) * (15 + i * 2)
        ctx.fillStyle = i % 2 ? '#fff3b4' : '#ff8c44'
        ctx.fillRect(x, y, 1.7, 4)
      }
    }
  } else {
    ctx.translate(-30, 5)
    ctx.rotate(Math.PI / 4)
    for (let i = 0; i < heat; i++) {
      ctx.fillStyle = '#492217'
      ctx.fillRect(-5, -5, 10, 10)
      ctx.fillStyle = heat === 2 ? '#ffdc74' : '#ff9348'
      ctx.fillRect(-3, -3, 6, 6)
      ctx.translate(9, -9)
    }
  }
  ctx.restore()
}

export function drawTether(ctx: CanvasRenderingContext2D, x: number, y: number, endX: number, endY: number, sag: number, color: string) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo((x + endX) / 2, (y + endY) / 2 + sag, endX, endY)
  ctx.strokeStyle = '#30231c'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()
}

export function drawThread(ctx: CanvasRenderingContext2D, field: NonNullable<Fighter['field']>, reduced: boolean) {
  ctx.save()
  ctx.translate(field.x, arena.floor)
  const progress = reduced || field.spent ? 1 : Math.min(1, field.age / 8)
  const snap = field.spent ? field.age / field.duration : 0
  ctx.globalAlpha *= Math.min(1, (field.duration - field.age) / 10)
  for (const side of [-1, 1]) {
    const x = side * THREAD_RADIUS * progress
    ctx.fillStyle = '#492919'
    ctx.fillRect(x - 3, -26, 6, 26)
    ctx.fillStyle = '#ffda8b'
    ctx.fillRect(x - 2, -24, 4, 7)
    for (let i = 0; i < 3; i++) {
      drawTether(ctx, x, -20 + i * 6, x * snap, -9 - i * (3 + snap * 16), 2, field.age < 8 ? '#a38457' : '#e4ed9f')
    }
  }
  ctx.restore()
}

export function drawWatchLight(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, reduced: boolean) {
  ctx.save()
  ctx.translate(x, y)
  const size = reduced ? 22 : 25 + 4 * Math.sin(age * 2)
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size)
  glow.addColorStop(0, '#fff2af')
  glow.addColorStop(1, '#ff961800')
  ctx.fillStyle = glow
  ctx.fillRect(-32, -32, 64, 64)
  ctx.strokeStyle = '#402617'
  ctx.fillStyle = '#ffe894'
  ctx.lineWidth = 2
  ctx.fillRect(-7, -10, 14, 20)
  ctx.strokeRect(-7, -10, 14, 20)
  ctx.fillStyle = '#723324'
  ctx.fillRect(-10, -13, 20, 4)
  ctx.fillRect(-10, 9, 20, 4)
  ctx.restore()
}

export function drawSalt(ctx: CanvasRenderingContext2D, field: NonNullable<Fighter['field']>, rival: Fighter, reduced: boolean) {
  const t = reduced ? 1 : Math.min(1, field.age / 10)
  ctx.save()
  ctx.translate(field.x, arena.floor)
  ctx.globalAlpha *= Math.min(1, (field.duration - field.age) / 16)
  ctx.fillStyle = '#ebf6ed57'
  ctx.beginPath()
  ctx.ellipse(0, 0, SALT_RADIUS, 6, 0, 0, Math.PI * 2)
  ctx.fill()
  const walking = !reduced && (rival.walking || rival.dash) && !rival.lift
  for (let i = 0; i < (reduced ? 18 : 40); i++) {
    const x = ((i * .618 % 1) * 2 - 1) * SALT_RADIUS * t
    const kick = walking && Math.abs(rival.x - field.x - x) < 19 ? Math.abs(Math.sin(i + field.age * .23)) * 14 : 0
    const y = Math.sin(i * 17) * 5 - 4 * t * (1 - t) * (i % 24) - kick
    ctx.fillStyle = '#504a41'
    ctx.fillRect(x, y + 1, 4, 3)
    ctx.fillStyle = i % 2 ? '#fff5ca' : '#dbf8ff'
    ctx.fillRect(x, y, 4, 3)
  }
  ctx.restore()
}

export function drawBellPulse(ctx: CanvasRenderingContext2D, field: NonNullable<Fighter['field']>, reduced: boolean) {
  const pulse = fighters.Nardo.moves.ability.aftershock!
  const t = Math.min(1, field.age / pulse.startup)
  const active = t === 1
  ctx.save()
  ctx.translate(field.x, arena.floor - 10)
  ctx.globalAlpha *= Math.min(1, (field.duration - field.age) / pulse.recovery) * (.38 + t * .62)
  for (let i = 0; i < (reduced ? 1 : 2); i++) {
    const radius = reduced ? pulse.reach : (pulse.reach - 22 * i) * (.18 + .82 * t * t)
    ctx.beginPath()
    ctx.ellipse(0, 0, radius, radius * .105, 0, 0, Math.PI * 2)
    ctx.strokeStyle = '#452e18'
    ctx.lineWidth = active ? 6 : 3
    ctx.stroke()
    ctx.strokeStyle = active ? '#fff3bf' : '#f3bb53'
    ctx.lineWidth = active ? 3 : 1.5
    ctx.stroke()
  }
  ctx.restore()
}

export function drawIncense(ctx: CanvasRenderingContext2D, field: NonNullable<Fighter['field']>, scale: number, reduced: boolean) {
  ctx.save()
  ctx.translate(field.x, arena.floor)
  ctx.scale(field.facing * scale, scale)
  const t = reduced ? .3 : field.age / field.duration
  for (let i = 0; i < (reduced ? 2 : 5); i++) {
    const x = 28 * Math.sin(i * 4 + t * 5)
    const y = -12 - (i * 19 + t * 62)
    const mist = ctx.createRadialGradient(x, y, 0, x, y, 38)
    mist.addColorStop(0, '#d9ebcbc9')
    mist.addColorStop(1, '#97b8ae00')
    ctx.fillStyle = mist
    ctx.fillRect(x - 38, y - 38, 76, 76)
    ctx.strokeStyle = '#d8ebd892'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x - 28, y - 5, x + 28, y - 14, x + 3, y - 35)
    ctx.stroke()
  }
  ctx.restore()
}
