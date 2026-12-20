import { drawDistantBird, drawMaterialSway, mistDawn, type Region, warmLampGlow, windGust, wrap } from './motion-helpers'
import { camera } from './resolution'

// Solid split-bamboo fence rails and posts directly in front of the glowing hearth pile,
// overpainted from the original art so rising smoke passes continuously behind real bamboo poles.
const fenceOcclusionPoles: readonly Region[] = [
  [592, 323, 96, 8],   // Top horizontal bamboo rail
  [592, 353, 96, 9],   // Middle horizontal bamboo rail
  [592, 381, 96, 9],   // Lower horizontal bamboo rail
  [598, 309, 10, 94],  // Center vertical bamboo post
  [670, 309, 10, 94],  // Right vertical bamboo post beside cart
]

// Non-overlapping varied cane segments across the full field (above the rigid fence and loaded cart),
// each with its own natural frequency and stiffness so neighboring stalks respond organically without double overdraw.
const caneSegments: ReadonlyArray<{ region: Region; speed: number; phase: number; flex: number; essential?: boolean }> = [
  { region: [14, 33, 102, 255], speed: 1.46, phase: .15, flex: .96, essential: true },
  { region: [108, 56, 74, 232], speed: 1.98, phase: 2.35, flex: 1.08 },
  { region: [176, 74, 104, 214], speed: 1.62, phase: 1.15, flex: .92, essential: true },
  { region: [272, 118, 106, 174], speed: 1.84, phase: 3.1, flex: 1.02, essential: true },
  { region: [372, 223, 82, 76], speed: 2.18, phase: .65, flex: 1.06 },
  { region: [448, 220, 102, 78], speed: 1.54, phase: 2.55, flex: .90, essential: true },
  { region: [544, 214, 102, 84], speed: 1.92, phase: 1.45, flex: .98, essential: true },
  { region: [640, 181, 74, 91], speed: 2.12, phase: 3.7, flex: 1.05 },
  { region: [708, 172, 80, 96], speed: 1.68, phase: .95, flex: .94 },
  { region: [782, 160, 102, 78], speed: 2.04, phase: 2.8, flex: 1.02, essential: true },
  { region: [878, 145, 110, 106], speed: 1.58, phase: 1.75, flex: .95, essential: true },
]

export function drawCanefield(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  for (const seg of caneSegments) {
    if (compact && !seg.essential) continue
    const localTime = time - seg.region[0] / 195
    const bend = (1.9 + windGust(localTime) * 3.1) * seg.flex * Math.min(1, seg.region[3] / 140)
    drawMaterialSway(ctx, art, seg.region, localTime, bend, seg.speed, seg.phase, 'bottom', compact)
  }

  const heat = .26 + Math.sin(time * 5) * .06 + Math.sin(time * 8.1) * .04
  ctx.globalAlpha = alpha * heat
  ctx.drawImage(warmLampGlow(), 614, 363, 43, 18)

  // Let hearth smoke rise smoothly without boxy mid-fence seams, then restore only the solid bamboo poles from art.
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
  // Signature clearing moment: warm hearth embers drifting upward behind the split-bamboo fence rails.
  ctx.fillStyle = '#ffbe66'
  for (let i = 0; i < 10; i += compact ? 2 : 1) {
    const age = wrap(time / 3.4 + i / 10 + (i % 3) * .07, 1)
    const born = time - age * 3.4
    const drift = 52 + Math.sin(born * 2.1 + i) * 14 + 18 * windGust(born)
    const ex = 626 + (i % 4) * 7 + drift * age * age + Math.sin(time * 4.5 + i * 2.3) * 4.5
    const ey = 368 - 144 * age
    const r = (1.05 + (i % 3) * .35) * (1 - age * .45)
    ctx.globalAlpha = alpha * Math.sin(age * Math.PI) * (climax ? .78 : .58)
    ctx.beginPath()
    ctx.arc(ex, ey, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const sx = art.naturalWidth / camera.width
  const sy = art.naturalHeight / camera.height
  ctx.globalAlpha = alpha
  for (const [fx, fy, fw, fh] of fenceOcclusionPoles) {
    ctx.drawImage(art, fx * sx, fy * sy, fw * sx, fh * sy, fx, fy, fw, fh)
  }

  ctx.globalAlpha = alpha
  ctx.strokeStyle = 'rgba(72,54,58,.46)'
  ctx.lineWidth = 1.1
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 330 + time * (19 + i * 4), 1120) - 60
    const y = 104 + i * 18 + Math.sin(time * 1.2 + i) * 6
    drawDistantBird(ctx, x, y, 4.2, Math.sin(time * 5.8 + i * 1.7) * 2.5)
  }
}
