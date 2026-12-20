import { cloudDark, drawMaterialSway, makeRng, mistDawn, type Region, warmLampGlow, windGust } from './motion-helpers'

const leaves: Region[] = [[208, 53, 132, 108], [334, 79, 94, 79], [391, 91, 133, 117], [571, 98, 87, 126]]
const lamps = [[126, 310, 33], [418, 310, 29], [245, 293, 16], [312, 294, 16]] as const
const random = makeRng(212387)
// Project each paving shadow & companion canopy-gap sunlight dapple from one of the 4 overhead leaf clusters
// along the arena's sunlight direction (left-up -> right-down) so ground light moves in exact lockstep with leaves.
const dapples = Array.from({ length: 24 }, (_, idx) => {
  const cluster = idx % leaves.length
  const [lx, , lw] = leaves[cluster]
  const t = random()
  // Cast gently down-right across the open stone courtyard (keeping shrine walls and banyan roots still).
  const y = 432 + t * 88
  const sunShift = (y - 220) * .42
  const x = Math.max(145, Math.min(820, lx + lw * (.15 + random() * .75) + sunShift + (random() - .5) * 90))
  return {
    cluster,
    x,
    y,
    width: 34 + random() * 64,
    lit: idx % 3 !== 0,
    phase: (random() - .5) * .28,
  }
})

function incense(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, alpha: number, compact: boolean) {
  const mist = mistDawn()
  // Sample the breeze at emission time so each curl travels up the column.
  for (let i = 0; i < 36; i += compact ? 2 : 1) {
    const age = i / 36
    const born = time - age * 3.1
    const curl = Math.sin(born * 2.6 + x) * 8 + Math.sin(born * 5 + y) * 3.5
    const center = x + age * (curl + windGust(born) * 23)
    const radius = 3 + age * 15
    ctx.globalAlpha = alpha * (.44 - .33 * age) * (1 - age * age)
    ctx.drawImage(mist, center - radius, y - 95 * age - radius * 2, radius * 2, radius * 2)
  }
}

export function drawBanyan(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  const breeze = windGust(time)
  const shadeSprite = cloudDark()
  const light = warmLampGlow()
  const clusterSway: number[] = []
  for (const [i, region] of leaves.entries()) {
    const phase = -i * .53
    drawMaterialSway(ctx, art, region, time, 2.8 + breeze, 1.36, phase, 'top', compact)
    const bend = time * 1.36 + phase - 1.15
    clusterSway.push(.76 * Math.sin(bend) + .24 * Math.sin(bend * 1.63 + .7))
  }

  // Canopy gaps drive dappled sunlight and branch shadows together on the stone paving while trunks & shrine stay fixed.
  const step = compact ? 2 : 1
  for (let i = 0; i < dapples.length; i += step) {
    const d = dapples[i]
    const sway = clusterSway[d.cluster] + d.phase * .22
    const shiftX = sway * (5.2 + breeze * 6.8)
    const height = d.width * .24
    const drawX = Math.max(120, Math.min(990 - d.width, d.x + shiftX))
    ctx.globalAlpha = alpha * Math.max(.08, .28 - .11 * sway)
    ctx.drawImage(shadeSprite, drawX, d.y, d.width, height)
  }
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < dapples.length; i += step) {
    const d = dapples[i]
    if (!d.lit) continue
    const sway = clusterSway[d.cluster] + d.phase * .22
    const shiftX = sway * (5.8 + breeze * 7.2)
    const gapW = d.width * (.72 + .14 * Math.max(0, sway))
    const gapH = gapW * .26
    const drawX = Math.max(130, Math.min(990 - gapW, d.x + shiftX + 12))
    ctx.globalAlpha = alpha * Math.max(.06, .16 + .12 * sway)
    ctx.drawImage(light, drawX, d.y - 2, gapW, gapH)
  }
  ctx.restore()

  const smoke = alpha * (compact ? 1.8 : 1) * (climax ? 1.16 : 1)
  incense(ctx, 212, 370, time, smoke, compact)
  incense(ctx, 387, 365, time, smoke, compact)

  // Signature shrine moment: delicate live candle flame tips dancing atop the painted altar candles.
  ctx.save()
  for (const [cx, cy] of [[245, 292], [312, 293]] as const) {
    const lean = Math.sin(time * 6.8 + cx) * 1.1 + breeze * .55
    const h = 5.4 + Math.sin(time * 9.4 + cy) * 1.1
    ctx.globalAlpha = alpha * .86
    ctx.fillStyle = '#ffd27a'
    ctx.beginPath()
    ctx.moveTo(cx - 1.5, cy)
    ctx.quadraticCurveTo(cx - 1.2 + lean * .5, cy - h * .55, cx + lean, cy - h)
    ctx.quadraticCurveTo(cx + 1.2 + lean * .5, cy - h * .55, cx + 1.5, cy)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  ctx.globalCompositeOperation = 'screen'
  for (const [x, y, radius] of lamps) {
    const flicker = Math.sin(time * 6.5 + x) * .058 + Math.sin(time * 10.3 + y) * .037
    ctx.globalAlpha = alpha * (.29 + flicker + (climax ? .08 : 0))
    ctx.drawImage(light, x - radius, y - radius, radius * 2, radius * 2)
  }
}
