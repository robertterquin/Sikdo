import { arc, flecks } from '../ink'
import type { Style } from '../motion'

export function paintLid(ctx: CanvasRenderingContext2D, x: number, y: number, spin: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(spin)
  ctx.strokeStyle = '#512c24'
  ctx.lineWidth = 1.6
  for (const r of [19, 16, 5]) {
    ctx.fillStyle = r === 16 ? '#b2613d' : '#e39657'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  }
  arc(ctx, '#ffd38a', 0, 0, 14, 1.5, 3.7, 1.6)
  ctx.restore()
}

export default {
  breath: .066, anticipation: .088, recoil: .096,
  beats: ['mid', 'ability', 'special'],
  gesture: m => m.technique === 'roll' ? 'ability' : m.technique === 'shatter' ? 'special' : m.guard,
  paint(ctx, { gesture, phase, reduced }) {
    const burst = gesture === 'special'
    const y = burst ? -77 : -12
    arc(ctx, '#f6b876', 61, y, 13 + 18 * phase, -.97, 1.25, 3)
    if (reduced) return
    flecks(ctx, '#ffc184', 63, y, phase, 11, 1.6)
    flecks(ctx, '#ae5034', 74, y + 6, phase, 8, 2.5)
  },
} satisfies Style
