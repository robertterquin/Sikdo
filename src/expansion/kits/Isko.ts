import { sequence } from '../../game/sequence'
import type { Kit } from '../kit'
import { techniques } from '../skills'

const names = techniques.Isko
export default {
  role: 'Railway brakeman · Rush and brake', quote: 'Huling biyahe na!',
  width: 54, height: 128, speed: 4.22, dashSpeed: 13.8, strideLength: 57, jumpSpeed: 16.5, airSpeed: 7.1, color: '#ed8961',
  footwork: { push: 5, brake: 7, pivot: 6, plant: 0.68, firstBeat: 0.98, lean: 0.136, load: 0.091, brace: 0.044, landing: { ticks: 8, compression: 0.142 } },
  echo: 'forward', trait: 'Travel at least 80 units during Abante for a stronger shoulder check.',
  moves: {
    light: { name: 'Ticket Punch', guard: 'mid', startup: 7, active: 2, recovery: 13, reach: 83, damage: 7, combo: 'heavy', hitStun: 17 },
    low: { name: 'Rail Sweep', guard: 'low', startup: 12, active: 3, recovery: 18, reach: 98, damage: 9 },
    heavy: { name: 'Express Cross', guard: 'mid', startup: 14, active: 3, recovery: 20, reach: 102, damage: 13 },
    forward: { name: 'Running Hook', guard: 'mid', startup: 17, active: 3, recovery: 22, reach: 86, damage: 13, travel: 68 },
    back: { name: 'Sway Back', guard: 'mid', startup: 16, active: 3, recovery: 21, reach: 114, damage: 11, travel: -29 },
    air: { name: 'Signal Drop', guard: 'overhead', startup: 6, active: 7, recovery: 12, reach: 75, damage: 10, trajectory: 'air' },
    antiAir: { name: 'Rising Signal', guard: 'mid', startup: 10, active: 4, recovery: 18, reach: 81, damage: 12, trajectory: 'antiAir' },
    ability: { name: names.ability, signaturePose: 'Isko', skillVfx: 'lantern', guard: 'mid', startup: 21, active: 4, recovery: 24, reach: 84, damage: 12, travel: 124, pushback: 33, summary: 'Charge forward. Down + Skill brakes before impact.' },
    special: { name: names.special, skillVfx: 'lantern', guard: 'mid', startup: 11, active: 4, recovery: 20, reach: 91, damage: 12, rising: true, pushback: 34, summary: 'Swing the lamp from neutral. During Abante, brake early to cancel the hit.' },
  },
  ultimate: sequence(names.sukdulan, undefined, .047,
    ['mid', 22, 90, 8, { travel: 85 }],
    ['mid', 6, 111, 8, { travel: 16 }],
    ['overhead', 10, 120, 16, { rising: true, pushback: 71 }]),
} satisfies Kit
