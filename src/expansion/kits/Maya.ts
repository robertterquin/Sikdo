import { sequence } from '../../game/sequence'
import type { Kit } from '../kit'
import { techniques } from '../skills'

const names = techniques.Maya
export default {
  role: 'Zarzuela dancer · Reflect and punish', quote: 'Bukas na ang tanghalan.',
  width: 47, height: 118, speed: 4.55, dashSpeed: 12.6, strideLength: 46, jumpSpeed: 16.8, airSpeed: 7.6, color: '#e98a73',
  footwork: { push: 3, brake: 4, pivot: 4, plant: 0.61, firstBeat: 0.89, lean: 0.068, load: 0.073, brace: 0.022, landing: { ticks: 6, compression: 0.107 } },
  echo: 'back', trait: 'Deflect a projectile to extend the next Tiklop thrust.',
  moves: {
    light: { name: 'Silk Tap', guard: 'mid', startup: 6, active: 2, recovery: 13, reach: 81, damage: 6, combo: 'heavy', hitStun: 16 },
    low: { name: 'Hem Sweep', guard: 'low', startup: 10, active: 3, recovery: 15, reach: 97, damage: 8 },
    heavy: { name: 'Lacquer Point', guard: 'mid', startup: 13, active: 3, recovery: 18, reach: 107, damage: 12 },
    forward: { name: 'Curtain Call', guard: 'mid', startup: 15, active: 4, recovery: 21, reach: 107, damage: 12, travel: 45 },
    back: { name: 'Parting Arc', guard: 'mid', startup: 15, active: 3, recovery: 18, reach: 120, damage: 10, travel: -40 },
    air: { name: 'Silk Drop', guard: 'overhead', startup: 6, active: 7, recovery: 11, reach: 76, damage: 10, trajectory: 'air' },
    antiAir: { name: 'Fan Lift', guard: 'mid', startup: 9, active: 4, recovery: 16, reach: 82, damage: 11, trajectory: 'antiAir' },
    ability: { name: names.ability, signaturePose: 'Maya', skillVfx: 'loom', guard: 'mid', startup: 9, active: 1, recovery: 16, reach: 0, damage: 0, summary: 'Reflect one shot to extend Tiklop. Only a guard parry charges Echo.' },
    special: { name: names.special, skillVfx: 'loom', guard: 'mid', startup: 12, active: 3, recovery: 21, reach: 115, damage: 13, travel: 35, summary: 'Lunge with the folded fan. A deflection extends reach.' },
  },
  ultimate: sequence(names.sukdulan, undefined, .049,
    ['low', 21, 115, 8, { travel: 35 }],
    ['overhead', 7, 120, 9],
    ['mid', 9, 139, 14, { travel: 30, pushback: 68 }]),
} satisfies Kit
