import { beatWindow, type Fighter, type Projectile } from '../game/combat'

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
  ctx.moveTo(22 + p * 27, -13 - 18 * p)
  ctx.quadraticCurveTo(100, -25, 87, -72 - 45 * p)
  ctx.strokeStyle = '#442f23'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.strokeStyle = '#ffdc95'
  ctx.lineWidth = 2.5
  ctx.stroke()
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#bc8052' : '#ffe3a9'
    ctx.fillRect(76 + i * 5 + p * (i - 2) * 6, -36 - p * (47 + i * 9), 2, 4 + i)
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
