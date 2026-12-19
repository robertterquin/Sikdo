import type { Projectile } from '../game/combat'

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
