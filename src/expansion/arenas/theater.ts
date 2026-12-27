import { drawMaterialSway, makeRng, warmLampGlow, wrap, type Region } from '../../render/motion-helpers'
import type { Motion } from '../arenas'

const curtains: Region[] = [
  [91, 98, 190, 192], [719, 98, 190, 192],
  [94, 281, 61, 125], [845, 281, 61, 125],
]
const random = makeRng(1702)
const dust = Array.from({ length: 84 }, () => ({
  x: random() * 333, phase: random(), drift: 6 + random() * 12, size: .35 + random() * .9,
}))

const theater: Motion = (ctx, art, t, compact) => {
  const opacity = ctx.globalAlpha
  curtains.forEach((region, i) => {
    const hem = i >= 2
    drawMaterialSway(ctx, art, region, t, hem ? 3.2 : 2.25, 1.25, i % 2 * 2.7,
      hem ? 'top' : 'both', compact)
  })

  // Light from each capiz lamp and its reflection share a single flame.
  ctx.globalCompositeOperation = 'screen'
  const glow = warmLampGlow()
  for (const x of [63, 939]) {
    const phase = x + t * 3
    const flame = .74 + .14 * Math.sin(phase) + .08 * Math.sin(phase * 2.61) + .04 * Math.cos(phase * 4.2)
    ctx.globalAlpha = opacity * (flame * .63)
    ctx.drawImage(glow, x - 99, 92, 198, 217)
    ctx.globalAlpha = opacity * (flame * .38)
    ctx.drawImage(glow, x - 91, 394, 182, 150)
    ctx.globalAlpha = opacity * (flame * .21)
    ctx.drawImage(glow, x - 160, 132, 320, 412)
  }
  ctx.fillStyle = '#ffdfa2'
  for (let i = 0; i < dust.length; i += compact ? 2 : 1) {
    const { x, phase, drift, size } = dust[i]
    const p = wrap(phase + t * drift / 285, 1)
    const side = i % 4 < 2 ? 1 : -1
    const offset = x + Math.sin(t * .75 + phase * 18) * 13 + 40 * p
    ctx.globalAlpha = opacity * ((.67 - x * .0016) * Math.sin(Math.PI * p) ** 2)
    ctx.beginPath()
    ctx.arc((side === 1 ? 0 : 1000) + side * offset, 141 + p * 285, size, 0, Math.PI * 2)
    ctx.fill()
  }
}

export default theater
