import { drawDistantBird, drawMaterialSway, mistLight, type Region, TAU, windGust, wrap } from './motion-helpers'

// Start, bend and landing on the art. The right cascade breaks on a shelf.
const falls = [
  [297, 252, 317, 261, 327, 368, 11, 1.39],
  [573, 232, 568, 239, 557, 286, 3, 2.18],
  [765, 204, 759, 211, 745, 304, 10, 1.53],
  [731, 315, 713, 321, 700, 368, 13, 1.12],
] as const
const fronds: Region[] = [[87, 21, 80, 114], [877, 17, 79, 121], [821, 179, 78, 84]]

export function drawCanyon(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  const spray = mistLight()
  ctx.strokeStyle = '#f2fbff'
  for (const [x, y, cx, cy, endX, endY, spread, duration] of falls) {
    // The vertical component accelerates while the streams spread apart.
    for (let i = 0; i < (compact ? 13 : 22); i++) {
      const t = wrap(time / (duration + i % 4 * .07) + i * .618, 1)
      const offset = Math.sin(i * 31) * spread
      const dx = cx - x + (endX - 2 * cx + x) * t
      const dy = cy - y + (endY - 2 * cy + y) * t
      const px = x + (cx - x + dx) * t + offset * (.52 + t * .6)
      const py = y + (cy - y + dy) * t
      ctx.globalAlpha = alpha * .44 * Math.sin(t * Math.PI)
      ctx.lineWidth = .52 + (i % 3) * .37
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px - dx * .11, py - dy * .11)
      ctx.stroke()
    }
    for (let i = 0; i < 4; i += compact ? 2 : 1) {
      const age = wrap(time / (duration * 1.8) + i / 4, 1)
      const size = (12 + spread * 2) * (1 + age)
      ctx.globalAlpha = alpha * .84 * Math.sin(age * Math.PI)
      ctx.drawImage(spray, endX - size / 2 + age * spread * (1.6 + gust),
        endY - size * .36 - 16 * age, size, size * .66)
    }
  }
  // The low bank of mist follows the river inside the cliffs, above the railing.
  for (let i = 0; i < 3; i++) {
    const age = wrap(time / 8 + i / 3, 1)
    ctx.globalAlpha = alpha * .54 * Math.sin(age * Math.PI)
    ctx.drawImage(spray, 472 - age * 68, 296 + age * 47, 109, 27)
  }
  ctx.globalAlpha = alpha
  for (const [i, region] of fronds.entries()) {
    drawMaterialSway(ctx, art, region, time, 2.1 + gust, 1.4, i * 2, i === 2 ? 'bottom' : 'top', compact)
  }
  // Loose ends at the two lashings move independently of the load-bearing rope.
  for (const x of [281, 713]) {
    const sway = 3 * gust + 1.7 * Math.sin(time * 3 + x)
    ctx.strokeStyle = '#583a1f'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(x, 375)
    ctx.quadraticCurveTo(x + 6, 381, x + 4 + sway, 392)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(48,58,64,.55)'
  ctx.lineWidth = 1.1
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 320 + time * (24 + i * 5), 1140) - 70
    const y = 96 + i * 24 + Math.sin(time * 1.4 + i * 1.3) * 8
    drawDistantBird(ctx, x, y, 4.6, Math.sin(time * TAU + i * 2.1) * 2.8)
  }
}
