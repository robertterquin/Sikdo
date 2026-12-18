import { drawDistantBird, drawMaterialSway, mistDawn, type Region, warmLampGlow, windGust, wrap } from './motion-helpers'

// Stagger the gust through the crowns, stopping above the rigid fence and loaded cart.
const cane: Region[] = [
  [14, 33, 148, 257], [151, 68, 113, 219], [252, 118, 144, 176],
  [388, 223, 135, 76], [520, 214, 116, 84], [642, 181, 108, 91],
  [747, 163, 116, 75], [862, 145, 127, 107],
]

export function drawCanefield(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  for (const region of cane) {
    const localTime = time - region[0] / 205
    const bend = (2 + windGust(localTime) * 3.6) * Math.min(1, region[3] / 140)
    drawMaterialSway(ctx, art, region, localTime, bend, 1.55, 0, 'bottom', compact)
  }

  const heat = .26 + Math.sin(time * 5) * .06 + Math.sin(time * 8.1) * .04
  ctx.globalAlpha = alpha * heat
  ctx.drawImage(warmLampGlow(), 614, 363, 43, 18)
  ctx.save()
  ctx.beginPath()
  // Only the gaps between the bamboo rails and the open air above them.
  ctx.rect(608, 364, 61, 19)
  ctx.rect(608, 331, 61, 22)
  ctx.rect(570, 102, 258, 219)
  ctx.clip()
  const puff = mistDawn()
  for (let i = 0; i < 24; i += compact ? 2 : 1) {
    const age = wrap(time / 5.6 + i / 24, 1)
    const born = time - age * 5.6
    const drift = 95 + Math.sin(born * 1.9) * 12 + 24 * windGust(born)
    const x = 636 + drift * age * age + Math.sin(i * 4.2) * 5
    const y = 373 - 188 * age
    const radius = 8 + age * 37
    ctx.globalAlpha = alpha * (compact ? 1.65 : 1) * (climax ? .46 : .34) * Math.min(1, age * 12) * (1 - age)
    ctx.drawImage(puff, x - radius, y - radius, radius * 2, radius * 2)
  }
  ctx.restore()

  ctx.globalAlpha = alpha
  ctx.strokeStyle = 'rgba(72,54,58,.46)'
  ctx.lineWidth = 1.1
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 330 + time * (19 + i * 4), 1120) - 60
    const y = 104 + i * 18 + Math.sin(time * 1.2 + i) * 6
    drawDistantBird(ctx, x, y, 4.2, Math.sin(time * 5.8 + i * 1.7) * 2.5)
  }
}
