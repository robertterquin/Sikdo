import { arc, flecks } from '../ink'
import type { Style } from '../motion'

export default {
  breath: .08, anticipation: .086, recoil: .047,
  beats: ['ability', 'low', 'special'],
  gesture: m => m.technique === 'wring' ? 'ability' : m.technique === 'catchMid' ? 'special' : m.guard,
  paint(ctx, { phase, gesture, reduced }) {
    const throwing = gesture === 'special'
    const x = throwing ? 5 : 53
    const y = throwing ? -53 : -70
    const r = throwing ? 72 : 16 + phase * 32
    arc(ctx, '#9cd4cd', x, y, r, .4, .4 - phase * (throwing ? 3.5 : 1.8), 4)
    if (reduced) return
    arc(ctx, '#e9fff7', x, y, r + 4, .25, .25 - phase * (throwing ? 3 : 1.65), 1.5)
    flecks(ctx, '#c5f6f2', x + 10, y, phase, 14, 1.4)
  },
} satisfies Style
