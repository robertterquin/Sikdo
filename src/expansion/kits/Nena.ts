import { sequence } from '../../game/sequence'
import type { Kit } from '../kit'
import { techniques } from '../skills'

const names = techniques.Nena
export default {
  role: 'Laundress · Close reversals', quote: 'Huwag kang magpapahuli.',
  width: 59, height: 113, speed: 4.05, dashSpeed: 11.7, strideLength: 42, jumpSpeed: 16.4, airSpeed: 6.9, color: '#91c290',
  footwork: { push: 4, brake: 5, pivot: 4, plant: 0.67, firstBeat: 0.93, lean: 0.086, load: 0.098, brace: 0.046, landing: { ticks: 8, compression: 0.153 } },
  echo: 'ability', trait: 'A clean Piga briefly extends the next catch window.',
  moves: {
    light: { name: 'Cloth Jab', guard: 'mid', startup: 7, active: 3, recovery: 13, reach: 76, damage: 7, combo: 'heavy', hitStun: 17 },
    low: { name: 'Rinse Sweep', guard: 'low', startup: 11, active: 4, recovery: 17, reach: 95, damage: 9 },
    heavy: { name: 'Linen Cross', guard: 'mid', startup: 13, active: 3, recovery: 20, reach: 90, damage: 13 },
    forward: { name: 'Laundry Rush', guard: 'mid', startup: 16, active: 4, recovery: 20, reach: 88, damage: 12, travel: 44 },
    back: { name: 'Twist Away', guard: 'mid', startup: 15, active: 3, recovery: 19, reach: 96, damage: 12, travel: -28 },
    air: { name: 'River Drop', guard: 'overhead', startup: 7, active: 7, recovery: 10, reach: 69, damage: 11, trajectory: 'air' },
    antiAir: { name: 'Snap Up', guard: 'mid', startup: 8, active: 5, recovery: 19, reach: 70, damage: 12, trajectory: 'antiAir' },
    ability: { name: names.ability, signaturePose: 'Nena', skillVfx: 'water', guard: 'mid', startup: 12, active: 4, recovery: 17, reach: 115, damage: 10, summary: 'Snap a short splash to prime Firm Grip.' },
    special: { name: names.special, skillVfx: 'water', guard: 'mid', startup: 11, active: 1, recovery: 21, reach: 0, damage: 0, summary: 'Catch a close mid strike and throw the attacker behind you.' },
  },
  ultimate: sequence(names.sukdulan, undefined, .046,
    ['mid', 19, 94, 7, { travel: 34 }],
    ['low', 7, 102, 8, { pullDistance: 58 }],
    ['mid', 10, 119, 15, { throwDistance: 82 }]),
} satisfies Kit
