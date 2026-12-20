import { drawDistantBird, drawMaterialSway, mistLight, type Region, TAU, warmLampGlow, windGust, wrap } from './motion-helpers'

// Start, bend and landing on the art. The right cascade breaks on a shelf.
const falls = [
  [297, 252, 317, 261, 327, 366, 11, 1.39],
  [573, 232, 568, 239, 557, 286, 3, 2.18],
  [765, 204, 759, 211, 745, 304, 10, 1.53],
  [731, 315, 713, 321, 700, 366, 13, 1.12],
] as const
const fronds: Region[] = [[87, 21, 80, 114], [877, 17, 79, 121], [821, 179, 78, 84]]

function cascadePoint(
  x: number, y: number, cx: number, cy: number, endX: number, endY: number, t: number,
) {
  const inv = 1 - t
  return {
    px: inv * inv * x + 2 * inv * t * cx + t * t * endX,
    py: inv * inv * y + 2 * inv * t * cy + t * t * endY,
    dx: 2 * inv * (cx - x) + 2 * t * (endX - cx),
    dy: 2 * inv * (cy - y) + 2 * t * (endY - cy),
  }
}

export function drawCanyon(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  const spray = mistLight()

  for (let fIdx = 0; fIdx < falls.length; fIdx++) {
    const [x, y, cx, cy, endX, endY, spread, duration] = falls[fIdx]

    // 1. Continuous aerated cascade core veils (broad overlapping ribbons so falls read as flowing sheets).
    const sheetCount = compact ? 3 : 5
    ctx.strokeStyle = 'rgba(232, 248, 254, 0.85)'
    for (let s = 0; s < sheetCount; s++) {
      const surge = wrap(time / duration + s / sheetCount + fIdx * .19, 1)
      const t0 = Math.max(0, surge - .34)
      const t1 = Math.min(1, surge + .06)
      const tm = (t0 + t1) * .5
      const lane = ((s / Math.max(1, sheetCount - 1)) - .5) * spread * .85
      const p0 = cascadePoint(x, y, cx, cy, endX, endY, t0)
      const pm = cascadePoint(x, y, cx, cy, endX, endY, tm)
      const p1 = cascadePoint(x, y, cx, cy, endX, endY, t1)
      ctx.globalAlpha = alpha * (.18 + .14 * Math.sin(surge * Math.PI))
      ctx.lineWidth = Math.max(1.4, spread * (.24 + (s % 2) * .12))
      ctx.beginPath()
      ctx.moveTo(p0.px + lane * (.45 + t0 * .55), p0.py)
      ctx.quadraticCurveTo(pm.px + lane * (.5 + tm * .55), pm.py, p1.px + lane * (.55 + t1 * .55), p1.py)
      ctx.stroke()
    }

    // 2. Varied-thickness fast foam strands accelerating along the cascade curve.
    ctx.strokeStyle = '#f2fbff'
    const strandCount = compact ? 13 : 24
    for (let i = 0; i < strandCount; i++) {
      const t = wrap(time / (duration * (.92 + (i % 5) * .045)) + i * .618 + fIdx * .13, 1)
      const lane = Math.sin(i * 31 + fIdx * 7) * spread
      const { px, py, dx, dy } = cascadePoint(x, y, cx, cy, endX, endY, t)
      const jitterX = px + lane * (.48 + t * .62)
      const streak = .07 + (i % 4) * .026
      ctx.globalAlpha = alpha * (.26 + (i % 3) * .11) * Math.sin(t * Math.PI)
      ctx.lineWidth = .6 + (i % 4) * (.22 + spread * .038)
      ctx.beginPath()
      ctx.moveTo(jitterX, py)
      ctx.lineTo(jitterX - dx * streak, py - dy * streak)
      ctx.stroke()
    }

    // 3. Shelf-timed landing spray bursts synchronized with the arriving cascade surges, kept behind the bridge deck.
    const burstCount = compact ? 3 : 5
    for (let i = 0; i < burstCount; i++) {
      const surgePhase = wrap(time / duration + i / burstCount + fIdx * .19, 1)
      // Spray blooms right as each surge reaches the shelf (t -> 1), then disperses upward in the canyon draft.
      const impact = wrap(surgePhase - .86, 1)
      const size = (11 + spread * 1.9) * (.72 + impact * 1.15)
      const driftX = Math.sin(i * 4.7 + fIdx * 2.1) * spread * .68 + impact * spread * (1.2 + gust * .75)
      const height = size * .62
      const top = Math.min(386 - height, endY - height * .62 - impact * (14 + spread * .55))
      const env = Math.min(1, impact * 7) * Math.pow(1 - impact, 1.35)
      ctx.globalAlpha = alpha * .76 * env
      ctx.drawImage(spray, endX - size / 2 + driftX, top, size, height)
    }
  }

  // Flowing river current shimmer through the central gorge (strictly above the bridge railing).
  ctx.strokeStyle = 'rgba(218, 245, 248, 0.55)'
  for (let i = 0; i < (compact ? 5 : 9); i++) {
    const flow = wrap(time * (.18 + (i % 3) * .045) + i * .37, 1)
    const ry = 304 + flow * 56
    const halfSpan = 16 + flow * 42
    const rx = 506 - flow * 16 + Math.sin(i * 3.1 + flow * 5) * halfSpan * .45
    const segW = 8 + flow * 14
    ctx.globalAlpha = alpha * .36 * Math.sin(flow * Math.PI)
    ctx.lineWidth = .7 + flow * .7
    ctx.beginPath()
    ctx.moveTo(rx - segW, ry)
    ctx.quadraticCurveTo(rx, ry + 1.5, rx + segW, ry)
    ctx.stroke()
  }

  // The low bank of mist follows the river inside the cliffs, above the railing.
  for (let i = 0; i < 3; i++) {
    const age = wrap(time / 8 + i / 3, 1)
    ctx.globalAlpha = alpha * .5 * Math.sin(age * Math.PI)
    ctx.drawImage(spray, 472 - age * 68, 296 + age * 44, 109, 27)
  }
  // Signature canyon moment: warm sunlit spray prism blooming gently at the right cascade rock shelf above the bridge rope.
  if (!compact) {
    const prism = .5 + .5 * Math.sin(time * (TAU / 1.12) - 1.1)
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = alpha * (.08 + prism * .16)
    ctx.drawImage(warmLampGlow(), 688, 302, 68, 40)
    ctx.restore()
  }
  ctx.globalAlpha = alpha
  for (const [i, region] of fronds.entries()) {
    drawMaterialSway(ctx, art, region, time, 2.1 + gust, 1.4, i * 2, i === 2 ? 'bottom' : 'top', compact)
  }
  // Loose ends at the two lashings move independently of the load-bearing rope (railing stays completely still).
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
