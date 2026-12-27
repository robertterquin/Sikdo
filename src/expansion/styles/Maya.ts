import { arc, flecks } from '../ink'
import type { Style } from '../motion'

export default {
  breath: .075, anticipation: .047, recoil: .043,
  beats: ['low', 'ability', 'special'],
  gesture: m => m.technique === 'deflect' ? 'ability' : m.technique ? 'special' : m.guard,
  paint(ctx, { phase, gesture, reduced, move }) {
    if (gesture === 'special') {
      const reach = move.technique === 'extendedThrust' ? 117 : 97
      arc(ctx, '#fff0cb', 61, -172, 91, 2.1, 1.5 - phase * .55, 2.1)
      if (!reduced) flecks(ctx, '#f69278', reach, -83, phase, 7, 1.2)
      return
    }
    // Seven thin strokes spread around the fan pivot.
    for (let i = 0; i < (reduced ? 2 : 7); i++) {
      const r = 27 + i * 2
      arc(ctx, i % 2 ? '#ff9073' : '#fff0d1', 32, -85, r, -1.14, -1.14 + phase * 2.35, 1.2)
    }
  },
} satisfies Style
