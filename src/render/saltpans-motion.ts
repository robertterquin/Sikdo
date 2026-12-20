import { drawDistantBird, makeRng, TAU, windGust, wrap } from './motion-helpers'
import { camera } from './resolution'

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
const waveFronts = Array.from({ length: 18 }, (_, i) => ({
  u: random(),
  v: (i + .15 + random() * .7) / 18,
  span: .18 + random() * .26,
  phase: random() * TAU,
  drift: .55 + random() * .75,
}))
const flecks = Array.from({ length: 28 }, () => ({
  u: random(),
  v: random(),
  phase: random() * TAU,
  size: .32 + random() * .68,
  driftRate: .14 + random() * .22,
}))

export function drawSaltpans(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time, .9)
  const sx = art.naturalWidth / camera.width
  const sy = art.naturalHeight / camera.height

  for (let poolIdx = 0; poolIdx < pools.length; poolIdx++) {
    const [top, bottom, left, right, nearLeft, nearRight] = pools[poolIdx]
    const depth = bottom - top
    const near = depth > 30
    const poolSpeed = (near ? 1 : .76) + (poolIdx % 3) * .11
    const poolPhase = poolIdx * 1.87

    // 1. Short refracted wave fronts sampled from the painted reflected clouds so each pool
    // breaks up sky reflections organically while keeping dikes, salt piles, and rakes sharp.
    const bandCount = near ? waveFronts.length : depth >= 14 ? 7 : 3
    const bandStep = compact ? 2 : 1
    for (let i = 0; i < bandCount; i += bandStep) {
      const wf = waveFronts[i]
      const progress = wrap(time * (.085 * poolSpeed) + wf.v + poolIdx * .23, 1)
      const bandH = near ? 3.2 + progress * 2.4 : Math.min(2.6, depth * .35)
      const maxY = Math.max(top, bottom - bandH)
      const y = top + (maxY - top) * progress
      const start = left + (nearLeft - left) * progress
      const end = right + (nearRight - right) * progress
      const avail = end - start
      if (avail <= 12) continue

      const width = Math.min(avail * .82, Math.max(16, avail * wf.span * (.8 + .25 * Math.sin(time * .9 + wf.phase))))
      const wander = wrap(wf.u + Math.sin(time * .24 * wf.drift + wf.phase + poolPhase) * .16, 1)
      const x = start + (avail - width) * wander
      const maxShift = (near ? 3.8 : 2.1) * (.7 + .4 * gust)
      const shift = (
        Math.sin(time * 2.15 * poolSpeed + wf.phase + poolPhase - y * .24) * .68
        + Math.sin(time * 3.45 * poolSpeed + wf.phase * 1.7 + poolIdx) * .32
      ) * maxShift
      const srcX = Math.max(0, Math.min(camera.width - width, x - shift))
      const fade = Math.sin(progress * Math.PI)
      ctx.globalAlpha = alpha * fade * (near ? .72 : .54)
      ctx.drawImage(art, srcX * sx, y * sy, width * sx, bandH * sy, x, y, width, bandH)
    }

    // 2. Varied capillary ripple troughs and sunlit wave crests with non-repeating horizontal drift.
    const count = near ? flecks.length : depth >= 14 ? 9 : 4
    const period = (near ? 6.8 : 9.6) + (poolIdx % 3) * 1.15
    for (let i = 0; i < count; i += compact ? 2 : 1) {
      const { u, v, phase, size, driftRate } = flecks[i]
      const age = wrap(time / period + v + poolIdx * .29, 1)
      const h = (near ? .9 : .5) * size
      const maxY = Math.max(top, bottom - h * 2.1)
      const y = top + (maxY - top) * age
      const start = left + (nearLeft - left) * age
      const end = right + (nearRight - right) * age
      const crest = time * (1.85 + (poolIdx % 3) * .28) - y * .47 + phase + poolPhase
      const length = Math.min((end - start) * .45, (near ? 13 : 6) * size * (.72 + .28 * Math.sin(crest)))
      if (length <= 1) continue
      const uOffset = wrap(u + Math.sin(time * driftRate + phase + poolPhase) * .22 + age * .07 * (poolIdx % 2 ? 1 : -1), 1)
      const x = start + (end - start - length * 2) * uOffset + length
      const fade = Math.sin(age * Math.PI)
      ctx.globalAlpha = alpha * fade * (near ? .24 : .12)
      ctx.fillStyle = '#355762'
      ctx.fillRect(x - length, y, length * 2, h)
      ctx.globalAlpha = alpha * fade * (near ? .52 : .24) * (.55 + .45 * Math.cos(crest))
      ctx.fillStyle = '#fff5cf'
      ctx.beginPath()
      ctx.ellipse(x, y + h, length, h, 0, 0, TAU)
      ctx.fill()
    }
  }

  ctx.globalAlpha = alpha
  // Signature salt-flat moment: a lone white coastal egret gliding low above the mirrored pans in slow strokes.
  const egretTravel = wrap(time * .038 + .25, 1)
  const egretX = 80 + egretTravel * 840
  const egretY = 228 + Math.sin(time * .95) * 7
  const egretGlide = .45 + .55 * Math.sin(time * 1.1) ** 2
  const egretFlap = Math.sin(time * 4.2) * 4.2 * egretGlide
  ctx.strokeStyle = 'rgba(248, 245, 234, 0.78)'
  ctx.lineWidth = 1.65
  ctx.globalAlpha = alpha * Math.sin(egretTravel * Math.PI) * .9
  drawDistantBird(ctx, egretX, egretY, 8.2, egretFlap)

  ctx.globalAlpha = alpha
  ctx.strokeStyle = 'rgba(58,76,92,.46)'
  ctx.lineWidth = 1.15
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 340 + time * (20 + i * 4), 1120) - 60
    const y = 112 + i * 20 + Math.sin(time * 1.3 + i) * 7
    drawDistantBird(ctx, x, y, 4.4, Math.sin(time * 5.6 + i * 1.9) * 2.6)
  }
}
