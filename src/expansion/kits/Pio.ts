import { sequence } from '../../game/sequence'
import type { Kit } from '../kit'
import { techniques } from '../skills'

const names = techniques.Pio
export default {
  role: 'Sipa player · Aerial pressure', quote: 'Salo mo kung kaya mo!',
  width: 48, height: 115, speed: 4.95, dashSpeed: 13.1, strideLength: 48, jumpSpeed: 18.2, airSpeed: 8.25, color: '#7fbeda',
  footwork: { push: 3, brake: 4, pivot: 4, plant: 0.6, firstBeat: 0.85, lean: 0.103, load: 0.076, brace: 0.028, landing: { ticks: 5, compression: 0.106 } },
  echo: 'air', trait: 'Hit with a volley or spike to empower the next jumping kick.',
  moves: {
    light: { name: 'Toe Tap', guard: 'mid', startup: 6, active: 2, recovery: 13, reach: 74, damage: 6, combo: 'heavy', hitStun: 16 },
    low: { name: 'Heel Sweep', guard: 'low', startup: 10, active: 3, recovery: 16, reach: 87, damage: 9 },
    heavy: { name: 'Instep Drive', guard: 'mid', startup: 12, active: 3, recovery: 19, reach: 100, damage: 12 },
    forward: { name: 'Flying Knee', guard: 'mid', startup: 15, active: 3, recovery: 22, reach: 83, damage: 12, travel: 66, vault: { lift: 45 } },
    back: { name: 'Fade Kick', guard: 'mid', startup: 15, active: 3, recovery: 20, reach: 112, damage: 10, travel: -36 },
    air: { name: 'Scissor Kick', guard: 'overhead', startup: 5, active: 8, recovery: 11, reach: 85, damage: 10, trajectory: 'air' },
    antiAir: { name: 'Rising Heel', guard: 'mid', startup: 8, active: 4, recovery: 17, reach: 78, damage: 11, trajectory: 'antiAir' },
    ability: { name: names.ability, signaturePose: 'Pio', skillVfx: 'wind', guard: 'mid', startup: 7, active: 1, recovery: 5, reach: 0, damage: 0, summary: 'Toss the washer. Tap Skill again on the rise to volley.' },
    special: { name: names.special, skillVfx: 'wind', guard: 'overhead', startup: 13, active: 4, recovery: 20, reach: 100, damage: 11, travel: 33, vault: { lift: 46 }, summary: 'Spike a live toss or kick at close range.' },
  },
  ultimate: sequence(names.sukdulan, undefined, .058,
    ['mid', 18, 95, 6, { travel: 48 }],
    ['low', 5, 107, 6],
    ['mid', 6, 114, 7],
    ['overhead', 9, 120, 15, { vault: { lift: 61 }, pushback: 66 }]),
} satisfies Kit
