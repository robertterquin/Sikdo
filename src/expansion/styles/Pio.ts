import { arc, flecks } from '../ink'
import type { Style } from '../motion'

// Six frayed silk tails trail the brass ring. Draw the washer separately from
// the leg so it stays visible through both the setup and the actual volley.
export function paintSipa(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  for (let i = 0; i < 6; i++) {
    ctx.rotate(.14)
    arc(ctx, i % 2 ? '#c54926' : '#ffd474', 0, -15, 15, 1.6, 3 + i * .07, 3)
  }
  ctx.strokeStyle = '#482d21'
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.arc(0, 0, 5, 0, Math.PI * 2)
  ctx.stroke()
  ctx.lineWidth = 2.6
  ctx.strokeStyle = '#ffce68'
  ctx.stroke()
  ctx.restore()
}

export default {
  breath: .107, anticipation: .085, recoil: .063,
  beats: ['mid', 'low', 'ability', 'special'],
  gesture: m => m.technique === 'volley' || m.technique === 'toss' ? 'ability'
    : m.technique || m.trajectory === 'air' ? 'special' : m.guard,
  paint(ctx, { phase, gesture, reduced }) {
    const high = gesture === 'special'
    const t = high ? -1.1 : -.55
    arc(ctx, '#f4bf5e', 12, -33, 72, .3, t * phase, 3.1)
    if (!reduced) {
      arc(ctx, '#df5130', 12, -33, 75, .17, t * phase, 1.6)
      flecks(ctx, '#ffdda0', 69, high ? -99 : -65, phase, 6, 1)
    }
  },
} satisfies Style
