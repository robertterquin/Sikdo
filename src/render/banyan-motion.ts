import { cloudDark, drawMaterialSway, makeRng, mistDawn, type Region, warmLampGlow, windGust } from './motion-helpers'

const leaves: Region[] = [[208, 53, 132, 108], [334, 79, 94, 79], [391, 91, 133, 117], [571, 98, 87, 126]]
const lamps = [[126, 310, 33], [418, 310, 29], [245, 293, 16], [312, 294, 16]] as const
const random = makeRng(212387)
const shade = Array.from({ length: 34 }, () => ({
  x: 152 + random() * 691, y: 424 + random() * 84, width: 37 + random() * 80, phase: random() * 6,
}))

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
  for (const [i, region] of leaves.entries()) {
    drawMaterialSway(ctx, art, region, time, 2.8 + breeze, 1.36, -i * .53, 'top', compact)
  }

  // Filtered sunlight follows the same breeze as the crown. Keep the roots fixed.
  for (const patch of shade) {
    const sway = Math.sin(time * 1.36 - patch.x / 170 + patch.phase)
    ctx.globalAlpha = alpha * (.34 + .13 * sway)
    ctx.drawImage(shadeSprite, patch.x + sway * (4 + breeze * 6), patch.y, patch.width, patch.width * .24)
  }
  const smoke = alpha * (compact ? 1.8 : 1) * (climax ? 1.16 : 1)
  incense(ctx, 212, 370, time, smoke, compact)
  incense(ctx, 387, 365, time, smoke, compact)

  ctx.globalCompositeOperation = 'screen'
  for (const [x, y, radius] of lamps) {
    const flicker = Math.sin(time * 6.5 + x) * .058 + Math.sin(time * 10.3 + y) * .037
    ctx.globalAlpha = alpha * (.29 + flicker + (climax ? .08 : 0))
    ctx.drawImage(light, x - radius, y - radius, radius * 2, radius * 2)
  }
}
