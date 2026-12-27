import { drawDistantBird, drawMaterialSway, mistDawn, windGust, wrap, type Region } from '../../render/motion-helpers'
import type { Motion } from '../arenas'

const crown: Region = [443, 60, 409, 157]
const palms: Region = [636, 243, 198, 83]
const dyes = ['#b94d32', '#cf993d', '#39787c', '#efe0b4', '#9c4236', '#54779b']

// Both cord ends are fixed to the eaves and tree. Gusts reach the flags in sequence.
export function cord(u: number, t: number) {
  const bow = 4 * u * (1 - u)
  return 196 - 44 * u + bow * (91 + 2.2 * Math.sin(t * 1.7 - 6 * u))
}

const schoolyard: Motion = (ctx, art, t, compact) => {
  const opacity = ctx.globalAlpha
  const wind = windGust(t)
  drawMaterialSway(ctx, art, crown, t, 3.6, 1.4, 0, 'top', compact)
  drawMaterialSway(ctx, art, palms, t, 2.5, 1.55, 2, 'bottom', compact)
  for (let i = 0; i < 12; i += compact ? 2 : 1) {
    const p = wrap(t / 7 + i / 12, 1)
    const width = 7 + 38 * p
    ctx.globalAlpha = opacity * (.55 * Math.sin(p * Math.PI))
    ctx.drawImage(mistDawn(), 521 + 42 * p * p - width / 2, 227 - 44 * p, width, width * .55)
  }
  ctx.lineWidth = .95
  ctx.strokeStyle = '#2f393c'
  for (let i = 0; i < 5; i++) {
    const p = wrap(t / 18 + .38, 1)
    ctx.globalAlpha = opacity * (Math.min(.83, Math.sin(Math.PI * p) * 3))
    drawDistantBird(ctx, 295 + 391 * p - i * 10, 193 - 33 * p + Math.sin(i * 3.7 + t) * 7,
      3.5, Math.sin(t * 6.8 + i * 1.3) * 2.6)
  }
  ctx.globalAlpha = opacity * (.84)
  ctx.strokeStyle = '#4f4031'
  ctx.beginPath()
  for (let i = 0; i <= 48; i++) ctx.lineTo(260 + 550 * i / 48, cord(i / 48, t))
  ctx.stroke()
  for (let i = 0; i < 22; i++) {
    const u = (i + .5) / 22
    const x = 260 + 550 * u
    const a = cord(u - .015, t), b = cord(u + .015, t)
    const roll = t * 4.6 - 12 * u + Math.sin(i * 5 + t * 2)
    const tilt = wind * (.46 + .26 * Math.sin(roll)) + .09 * Math.sin(roll * 2)
    const tip = x + 19 * Math.sin(tilt)
    const bottom = (a + b) / 2 + 19 * Math.cos(tilt)
    ctx.fillStyle = dyes[i % dyes.length]
    ctx.beginPath()
    ctx.moveTo(x - 8.25, a)
    ctx.lineTo(x + 8.25, b)
    ctx.quadraticCurveTo(x + 9, b + 8, tip, bottom)
    ctx.quadraticCurveTo(x - 6 + tilt, a + 7, x - 8.25, a)
    ctx.fill()
    ctx.fillStyle = 'rgba(48,25,18,.21)'
    ctx.beginPath()
    ctx.moveTo(x - 8, a)
    ctx.lineTo(x + 3 * Math.cos(roll), (a + b) / 2)
    ctx.lineTo(tip, bottom)
    ctx.fill()
  }
}
export default schoolyard
