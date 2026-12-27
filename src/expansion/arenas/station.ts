import { cloudDark, mistDawn, TAU, warmLampGlow, wrap } from '../../render/motion-helpers'
import type { Motion } from '../arenas'

const scale = .42
const speed = 142
const rail = 370

// A full cycle includes a quiet stretch with both the light and exhaust offstage.
export function trainPosition(seconds: number) {
  const x = wrap(seconds * speed + 1010, 2770) - 1250
  return { x, angle: x / (scale * 75) }
}

function drive(ctx: CanvasRenderingContext2D, angle: number) {
  // Native locomotive coordinates. Only the spokes turn inside the painted rims.
  const axles = [1521, 1675, 1827]
  for (const x of axles) {
    ctx.save()
    ctx.translate(x, 511)
    ctx.rotate(angle)
    ctx.fillStyle = '#141313'
    ctx.beginPath()
    ctx.arc(0, 0, 61, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = '#584735'
    ctx.lineWidth = 6
    ctx.beginPath()
    for (let i = 0; i < 12; i++) {
      ctx.moveTo(0, 0)
      ctx.lineTo(60 * Math.cos(i * TAU / 12), 60 * Math.sin(i * TAU / 12))
    }
    ctx.stroke()
    ctx.restore()
  }
  const dx = Math.cos(angle) * 29, dy = Math.sin(angle) * 29
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(1521 + dx, 511 + dy)
  ctx.lineTo(1827 + dx, 511 + dy)
  ctx.moveTo(1675 + dx, 511 + dy)
  ctx.lineTo(1880, 473)
  ctx.strokeStyle = '#2e2115'
  ctx.lineWidth = 17
  ctx.stroke()
  ctx.strokeStyle = '#ac7f40'
  ctx.lineWidth = 9
  ctx.stroke()
  for (const x of axles) {
    ctx.beginPath()
    ctx.arc(x + dx, 511 + dy, 11, 0, TAU)
    ctx.fillStyle = '#5b4028'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.stroke()
  }
}

const station: Motion = (ctx, _art, t, compact, train) => {
  const opacity = ctx.globalAlpha
  const { x, angle } = trainPosition(t)
  const lamp = warmLampGlow()
  for (const light of compact ? [104, 455] : [104, 286, 455]) {
    ctx.globalAlpha = opacity * (.42 + .12 * Math.sin(3.1 * t + light))
    ctx.drawImage(lamp, light - 42, 198, 84, 84)
  }
  ctx.globalAlpha = opacity * (.32 + .14 * Math.cos(t * 2.7))
  ctx.drawImage(lamp, 887, 136, 57, 57)
  if (!train || x > 1000 || x < -1200) return

  const stack = x + scale * 2000
  for (let i = 0; i < 26; i += compact ? 2 : 1) {
    const p = wrap(t / 2.2 + i / 26, 1)
    const w = 32 + p * 161
    ctx.globalAlpha = opacity * ((compact ? .97 : .56) * (1 - p) * Math.min(1, p * 15))
    ctx.drawImage(i % 3 ? cloudDark() : mistDawn(),
      stack - 262 * p - w / 2, 215 - p * 116 - w * .27 + 5 * Math.sin(i + p * 6), w, w * .6)
  }

  ctx.globalAlpha = opacity
  ctx.save()
  ctx.translate(x, rail - scale * 588)
  ctx.scale(scale, scale)
  ctx.drawImage(train, 0, 0, train.naturalWidth, train.naturalHeight)
  drive(ctx, angle)
  ctx.restore()

  ctx.globalCompositeOperation = 'screen'
  const nose = x + scale * 2095
  ctx.globalAlpha = opacity * (.79)
  ctx.drawImage(lamp, nose - 47, 195, 108, 91)
  ctx.globalAlpha = opacity * (.43)
  ctx.drawImage(lamp, nose - 14, 216, 268, 61)
  ctx.drawImage(lamp, nose - 67, 383, 174, 146)
  // Broken vertical highlights follow each carriage window along the wet stone.
  for (let i = 0; i < 11; i++) {
    const light = x + scale * (155 + i * 92)
    ctx.globalAlpha = opacity * (.27 + .045 * Math.sin(i * 1.34 + 4 * t))
    ctx.drawImage(lamp, light - 26, 388, 52, 118)
    ctx.drawImage(lamp, light - 38, 404, 76, 19)
  }
}
export default station
