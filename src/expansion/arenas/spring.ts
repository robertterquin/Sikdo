import { drawMaterialSway, drawWaveRegion, makeRng, mistLight, TAU, wrap, type Region } from '../../render/motion-helpers'
import type { Motion } from '../arenas'

// Each lip has its own height, horizontal run and landing point.
const falls = [
  [263, 229, 86, 335, -10], [418, 221, 173, 337, -20],
  [662, 220, 44, 337, -13], [780, 199, 58, 255, -2], [777, 263, 63, 341, -17],
]
const linen: Region[] = [[62, 199, 85, 94], [138, 209, 44, 73], [178, 210, 37, 64]]
const surface: Region = [114, 345, 772, 56]
const random = makeRng(1805)
const streams = falls.map(([, , width]) => Array.from({ length: Math.ceil(width * .37) }, () => ({
  offset: random(), speed: 1.05 + random() * .58, spread: random() * 14 - 7, size: .45 + random() * 1.45,
})))

const spring: Motion = (ctx, art, t, compact) => {
  const opacity = ctx.globalAlpha
  linen.forEach((region, i) => drawMaterialSway(ctx, art, region, t, 3.6, 2, i * .8, 'top', compact))
  drawWaveRegion(ctx, art, surface, t, 2.6, .9, .33, -3, true, true)
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#f4ffff'
  ctx.fillStyle = '#e5ffff'
  const mist = mistLight()
  falls.forEach(([left, top, width, base, run], index) => {
    const height = base - top
    ctx.globalAlpha = opacity
    drawWaveRegion(ctx, art, [left, top, width, height], t, .85, 2, .13, -12, true, true)
    const drops = streams[index]
    for (let i = 0; i < drops.length; i += compact ? 2 : 1) {
      const { speed, offset, spread, size } = drops[i]
      const p = wrap(t * speed + offset, 1)
      const x = left + width * i / drops.length
      const dx = run + spread
      // A brighter thread stretches as gravity accelerates the water.
      const y = top + height * (.26 * p + .74 * p * p)
      ctx.globalAlpha = opacity * (.43 * Math.sin(Math.PI * p))
      ctx.lineWidth = size
      ctx.beginPath()
      ctx.moveTo(x + dx * p, y)
      ctx.quadraticCurveTo(x + dx * (p + .05) + spread * .23, y + 3, x + dx * (p + .1), y + 4 + p * 13)
      ctx.stroke()
      const age = wrap(p + .07, 1)
      ctx.globalAlpha = opacity * (.75 * Math.sin(Math.PI * age))
      ctx.beginPath()
      ctx.arc(x + dx + spread * age * 2, base - 8 * size * 4 * age * (1 - age), size * .65, 0, TAU)
      ctx.fill()
    }
    for (let i = 0; i < 6; i++) {
      const p = wrap(t * .54 + i / 6, 1)
      const x = left + run + width * (i + .5) / 6
      ctx.globalAlpha = opacity * (.58 * Math.sin(p * Math.PI))
      ctx.drawImage(mist, x - 30 + 14 * p, base - 12 - p * 26, 54 + p * 25, 24 + p * 15)
      if (base < 300) continue
      ctx.globalAlpha = opacity * (.42 * Math.sin(Math.PI * p) * (1 - p))
      ctx.lineWidth = .9
      ctx.beginPath()
      ctx.ellipse(x, base + 5 + p * 18, 4 + p * 43, 1 + p * 6, 0, 0, Math.PI)
      ctx.stroke()
    }
  })
}
export default spring
