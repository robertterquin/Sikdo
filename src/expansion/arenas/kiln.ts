import { cloudDark, cloudWarm, drawMaterialSway, warmLampGlow, windGust, wrap, type Region } from '../../render/motion-helpers'
import type { Motion } from '../arenas'

const flowers: Region = [675, 188, 240, 141]
const mango: Region = [510, 15, 324, 173]

const kiln: Motion = (ctx, art, t, compact) => {
  const opacity = ctx.globalAlpha
  drawMaterialSway(ctx, art, flowers, t, 3.5, 1.6, 1.2, 'bottom', compact)
  drawMaterialSway(ctx, art, mango, t, 3, 1.3, 2, 'top', compact)
  const breeze = windGust(t)
  const smoke = cloudDark()
  for (let i = 0; i < 16; i++) {
    const p = wrap(t / 4 + i / 16, 1)
    const size = 25 + 63 * p
    ctx.globalAlpha = opacity * (.67 * Math.sin(Math.PI * Math.sqrt(p)))
    ctx.drawImage(smoke, 106 + (24 + 60 * breeze) * p ** 1.4 - size / 2, 59 - p * 89 - size * .35, size, size * .7)
  }

  // Keep the tongues inside the arched opening. Each rises from the coal bed.
  const flame = .72 + .17 * Math.sin(6 * t) + .07 * Math.cos(14 * t) + .04 * Math.sin(23 * t)
  const glow = warmLampGlow()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = opacity * (flame * .69)
  ctx.drawImage(glow, 68, 318, 184, 123)
  ctx.globalAlpha = opacity * (flame * .35)
  ctx.drawImage(glow, 49, 384, 215, 56)
  ctx.drawImage(glow, 14, 491, 113, 24)
  for (let i = 0; i < 10; i++) {
    const p = wrap(t * 1.43 + i * .37, 1)
    const x = 139 + i * 4.5
    const height = (13 + 13 * Math.sin(i * .33)) * (.54 + p)
    const curl = Math.sin(t * 9 + i) * 5
    ctx.globalAlpha = opacity * (.78 * Math.sin(Math.PI * p))
    ctx.fillStyle = i % 2 ? '#ffad37' : '#fa5414'
    ctx.beginPath()
    ctx.moveTo(x - 4, 382)
    ctx.bezierCurveTo(x - 6, 374, x + curl, 373, x + curl, 382 - height)
    ctx.quadraticCurveTo(x + 8, 378, x + 4, 382)
    ctx.fill()
  }
  ctx.fillStyle = '#ffd062'
  for (let i = 0; i < (compact ? 9 : 18); i++) {
    const p = wrap(t / (1.4 + i % 5 * .25) + i * .618, 1)
    const x = 158 + Math.sin(i * 37) * 22 + p * (breeze * 32 + 8 * Math.sin(i + p * 9))
    const y = 379 - (42 + i * 3) * p
    ctx.globalAlpha = opacity * (.9 * Math.sin(p * Math.PI) ** 2)
    ctx.fillRect(x, y, 1.1, 1.7)
  }
  ctx.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 7; i++) {
    const p = wrap(t * .48 + i / 7, 1)
    ctx.globalAlpha = opacity * (.21 * Math.sin(Math.PI * p))
    ctx.drawImage(cloudWarm(), 137 + 27 * p * breeze - 25 * p, 365 - 97 * p, 49 + 60 * p, 28 + 23 * p)
  }
}
export default kiln
