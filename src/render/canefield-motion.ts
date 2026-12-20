import { drawDistantBird, drawMaterialSway, mistDawn, type Region, warmLampGlow, windGust, wrap } from './motion-helpers'

// Broad background cane swells (staying strictly above the rigid bamboo fence and loaded cart),
// each with distinct natural frequency and phase so sections don't move as synchronized blocks.
const caneCrowns: ReadonlyArray<{ region: Region; speed: number; phase: number; flex: number }> = [
  { region: [14, 33, 134, 255], speed: 1.42, phase: .15, flex: .88 },
  { region: [146, 68, 114, 218], speed: 1.68, phase: 1.25, flex: .82 },
  { region: [252, 118, 138, 174], speed: 1.51, phase: 2.4, flex: .85 },
  { region: [388, 223, 132, 76], speed: 1.76, phase: .7, flex: .78 },
  { region: [520, 214, 116, 84], speed: 1.61, phase: 1.95, flex: .80 },
  { region: [642, 181, 108, 91], speed: 1.48, phase: 3.1, flex: .82 },
  { region: [747, 163, 116, 75], speed: 1.72, phase: .45, flex: .78 },
  { region: [862, 145, 126, 106], speed: 1.54, phase: 2.2, flex: .84 },
]

// Narrower individual stalk tufts overlaid across the cane line so neighboring stalks respond
// at distinct angles and rhythms inside the same passing gust.
const caneStalks: ReadonlyArray<{ region: Region; speed: number; phase: number; flex: number }> = [
  { region: [26, 46, 62, 232], speed: 1.94, phase: 1.8, flex: 1.12 },
  { region: [92, 54, 58, 224], speed: 2.18, phase: 3.4, flex: 1.04 },
  { region: [164, 78, 56, 202], speed: 1.86, phase: .6, flex: 1.08 },
  { region: [224, 108, 60, 178], speed: 2.12, phase: 2.9, flex: 1.05 },
  { region: [294, 134, 64, 156], speed: 1.98, phase: 4.1, flex: 1.02 },
  { region: [414, 226, 64, 72], speed: 2.26, phase: 1.35, flex: 1.06 },
  { region: [552, 218, 62, 78], speed: 2.08, phase: 3.85, flex: 1.04 },
  { region: [684, 184, 60, 86], speed: 1.92, phase: 2.1, flex: 1.08 },
  { region: [792, 166, 62, 72], speed: 2.22, phase: .95, flex: 1.04 },
  { region: [898, 152, 66, 98], speed: 2.04, phase: 3.25, flex: 1.10 },
]

export function drawCanefield(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  for (const crown of caneCrowns) {
    const localTime = time - crown.region[0] / 205
    const bend = (1.6 + windGust(localTime) * 2.8) * crown.flex * Math.min(1, crown.region[3] / 145)
    drawMaterialSway(ctx, art, crown.region, localTime, bend, crown.speed, crown.phase, 'bottom', compact)
  }
  for (let i = 0; i < caneStalks.length; i += compact ? 2 : 1) {
    const stalk = caneStalks[i]
    const localTime = time - stalk.region[0] / 185 - (i % 3) * .11
    const bend = (1.8 + windGust(localTime) * 3.1) * stalk.flex * Math.min(1, stalk.region[3] / 135)
    drawMaterialSway(ctx, art, stalk.region, localTime, bend, stalk.speed, stalk.phase, 'bottom', compact)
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
