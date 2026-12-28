import { sequence } from '../../game/sequence'
import type { Kit } from '../kit'
import { techniques } from '../skills'

const names = techniques.Badong
export default {
  role: 'Burnay potter · Rolling pressure', quote: 'Sa apoy hinubog ang tapang.',
  width: 68, height: 126, speed: 3.45, dashSpeed: 10.2, strideLength: 53, jumpSpeed: 15.9, airSpeed: 6.3, color: '#d59759',
  footwork: { push: 6, brake: 8, pivot: 7, plant: 0.74, firstBeat: 1, lean: 0.081, load: 0.11, brace: 0.071, landing: { ticks: 10, compression: 0.19 } },
  echo: 'heavy', trait: 'With the lid in hand, grounded blocks reduce chip damage.',
  moves: {
    light: { name: 'Knuckle Press', guard: 'mid', startup: 8, active: 3, recovery: 15, reach: 76, damage: 8, combo: 'heavy', hitStun: 20 },
    low: { name: 'Kiln Sweep', guard: 'low', startup: 13, active: 4, recovery: 19, reach: 84, damage: 10 },
    heavy: { name: 'Clay Cross', guard: 'mid', startup: 16, active: 4, recovery: 22, reach: 96, damage: 15 },
    forward: { name: 'Kiln Drive', guard: 'mid', startup: 20, active: 4, recovery: 25, reach: 88, damage: 15, travel: 52, pushback: 35 },
    back: { name: 'Turning Palm', guard: 'mid', startup: 17, active: 4, recovery: 21, reach: 103, damage: 13, travel: -21, counterBonus: 2 },
    air: { name: 'Potter’s Drop', guard: 'overhead', startup: 8, active: 6, recovery: 14, reach: 69, damage: 12, trajectory: 'air' },
    antiAir: { name: 'Wheel Lift', guard: 'mid', startup: 11, active: 5, recovery: 20, reach: 72, damage: 13, trajectory: 'antiAir' },
    ability: { name: names.ability, signaturePose: 'Badong', skillVfx: 'timber', guard: 'low', startup: 18, active: 2, recovery: 23, reach: 370, damage: 11, projectile: { art: 'lid', speed: 9, width: 40, height: 39, altitude: 21, second: { kind: 'return', delay: 4, damage: 0 } }, summary: 'Roll the lid low. Wait for its harmless return.' },
    special: { name: names.special, skillVfx: 'timber', guard: 'mid', startup: 19, active: 4, recovery: 28, reach: 115, damage: 17, pushback: 58, summary: 'Break the lid into shards. A replacement takes two seconds.' },
  },
  ultimate: sequence(names.sukdulan, undefined, .042,
    ['mid', 24, 92, 9, { travel: 38 }],
    ['mid', 8, 102, 8, { travel: 20 }],
    ['overhead', 13, 124, 17, { pushback: 75 }]),
} satisfies Kit
