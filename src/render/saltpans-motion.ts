import { drawDistantBird, makeRng, TAU, wrap } from './motion-helpers'

// Safe water spans in the painting, leaving space around rake teeth, salt and dikes.
// Each row gives top, bottom, left/right at the far edge, left/right at the near edge.
const pools = [
  [265, 270, 430, 512, 421, 519],
  [278, 299, 397, 490, 357, 490],
  [280, 297, 230, 353, 210, 316],
  [313, 395, 325, 529, 174, 529],
  [384, 395, 636, 796, 636, 811],
] as const
const random = makeRng(1571)
const flecks = Array.from({ length: 30 }, () => ({
  u: random(), v: random(), phase: random() * TAU, size: .3 + random() * .7,
}))

export function drawSaltpans(ctx: CanvasRenderingContext2D, _art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  for (const [top, bottom, left, right, nearLeft, nearRight] of pools) {
    const depth = bottom - top
    const near = depth > 30
    const count = near ? flecks.length : 10
    const period = near ? 6.5 : 10
    for (let i = 0; i < count; i += compact ? 2 : 1) {
      const { u, v, phase, size } = flecks[i]
      const age = wrap(time / period + v + top * .03, 1)
      const y = top + depth * age
      const start = left + (nearLeft - left) * age
      const end = right + (nearRight - right) * age
      const crest = time * 2.1 - y * .53 + phase
      const length = (near ? 14 : 6) * size * (.76 + .24 * Math.sin(crest))
      const x = start + (end - start - length * 2) * u + length
      const h = (near ? .95 : .52) * size
      const fade = Math.sin(age * Math.PI)
      // The shaded trough leads the narrow sunlit edge of each ripple.
      ctx.globalAlpha = alpha * fade * (near ? .26 : .13)
      ctx.fillStyle = '#355762'
      ctx.fillRect(x - length, y, length * 2, h)
      ctx.globalAlpha = alpha * fade * (near ? .59 : .27) * (.6 + .4 * Math.cos(crest))
      ctx.fillStyle = '#fff5cf'
      ctx.beginPath()
      ctx.ellipse(x, y + h, length, h, 0, 0, TAU)
      ctx.fill()
    }
  }

  ctx.globalAlpha = alpha
  ctx.strokeStyle = 'rgba(58,76,92,.46)'
  ctx.lineWidth = 1.15
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 340 + time * (20 + i * 4), 1120) - 60
    const y = 112 + i * 20 + Math.sin(time * 1.3 + i) * 7
    drawDistantBird(ctx, x, y, 4.4, Math.sin(time * 5.6 + i * 1.9) * 2.6)
  }
}
