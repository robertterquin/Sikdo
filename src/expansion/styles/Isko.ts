import { arc, flecks } from '../ink'
import type { Style } from '../motion'

export default {
  breath: .092, anticipation: .105, recoil: .083,
  beats: ['ability', 'mid', 'special'],
  gesture: m => m.technique === 'rush' ? 'ability' : m.technique ? 'special' : m.guard,
  paint(ctx, { phase, gesture, reduced, move }) {
    const rush = gesture === 'ability'
    const brake = move.technique === 'brake'
    const x = rush ? -34 : 51
    const y = rush ? -98 : brake ? -10 : -76
    if (!reduced) {
      const lamp = ctx.createRadialGradient(x, y, 0, x, y, 36)
      lamp.addColorStop(0, '#ffb747bb')
      lamp.addColorStop(1, '#e84a2300')
      ctx.fillStyle = lamp
      ctx.fillRect(x - 36, y - 36, 72, 72)
      flecks(ctx, '#f9c27c', brake ? 26 : -35, -9, phase, 9, 1.35)
    }
    if (!rush && !brake) arc(ctx, '#ff7643', 0, -62, 73, .6, .6 - phase * 1.8, 3)
    else arc(ctx, '#ffbd76', x, y - 85, 85, 1.4, 1.4 + phase * .95, 3)
  },
} satisfies Style
