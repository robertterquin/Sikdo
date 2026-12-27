import type { Fighter } from './combat'
import { sequence } from './sequence'
import { kits, type CombatName } from '../expansion/combatants'

// Keep the underlying attack for cases where the ultimate isn't available.
export function sukdulanChord(skillEdge: boolean, heavyEdge: boolean, skillHeld: boolean, heavyHeld: boolean) {
  if ((skillEdge && (heavyEdge || heavyHeld)) || (heavyEdge && skillHeld)) return { sukdulan: true }
}

export const SUKDULAN_HP = 40

export function sukdulanReady(f: Pick<Fighter, 'health' | 'sukdulanSpent'>, practice: boolean) {
  return f.health > 0 && (practice || (!f.sukdulanSpent && f.health <= SUKDULAN_HP))
}

export const sukdulan = {
  Lira: sequence('Habol ng Hangin', 'wind', .055,
    ['mid', 19, 94, 8, { travel: 72 }],
    ['low', 5, 106, 7],
    ['overhead', 8, 120, 15, { vault: { lift: 42 }, pushback: 48 }]),
  Dangal: sequence('Galit ng Dagat', 'wave', .032,
    ['low', 27, 184, 12, { shockwave: { radius: 184 }, signaturePose: 'harbor-stamp' }],
    ['low', 12, 222, 15, { shockwave: { radius: 222 }, pushback: 76 }]),
  Sela: sequence('Daluyong', 'timber', .054,
    ['low', 21, 98, 11, { travel: 46 }],
    ['mid', 9, 118, 17, { rising: true, pushback: 70 }]),
  Simo: sequence('Bigat ng Daigdig', 'iron', .065,
    ['mid', 21, 60, 8, { travel: 20, signaturePose: 'porter-rush' }],
    ['mid', 8, 72, 23, { throwDistance: 150 }]),
  Ines: sequence('Himig ng Bayan', 'drum', .037,
    ['mid', 23, 146, 7, { shockwave: { radius: 146 }, signaturePose: 'drum-resonance' }],
    ['mid', 7, 168, 8, { shockwave: { radius: 168 } }],
    ['mid', 13, 198, 14, { shockwave: { radius: 198 }, pushback: 60, signaturePose: 'drum-resonance' }]),
  Belen: sequence('Apoy ng Pandayan', 'forge', .072,
    ['overhead', 29, 108, 31, { travel: 33, pushback: 82, signaturePose: 'forge-slam' }]),
  Kiko: sequence('Hila ng Agos', 'water', .045,
    ['mid', 24, 182, 10, { pullDistance: 105, skillVfx: 'net', signaturePose: 'net-cast' }],
    ['overhead', 11, 122, 17, { pushback: 84 }]),
  Mina: sequence('Huling Habi', 'loom', .06,
    ['mid', 20, 121, 8, { pullDistance: 60, signaturePose: 'shuttle-rush' }],
    ['low', 6, 110, 7, { travel: 25 }],
    ['mid', 6, 114, 15, { pushback: 38, signaturePose: 'shuttle-rush' }]),
  Aris: sequence('Huling Ronda', 'lantern', .051,
    ['mid', 20, 95, 10, { travel: 42 }],
    ['overhead', 10, 118, 18, { signaturePose: 'lantern-hook', pushback: 55 }]),
  Tala: sequence('Bagsak ng Agila', 'terrace', .025,
    ['overhead', 28, 92, 20, { vault: { lift: 158 }, travel: 106, signaturePose: 'terrace-dive' }],
    ['low', 5, 160, 8, { shockwave: { radius: 160 }, pushback: 58 }]),
  Tomas: sequence('Alon ng Asin', 'salt', .035,
    ['low', 24, 152, 11, { pullDistance: 62, signaturePose: 'salt-snare' }],
    ['mid', 11, 135, 16, { travel: 18, pushback: 64 }]),
  Dalisay: sequence('Ugong ng Bangin', 'rope', .031,
    ['mid', 26, 211, 9, { pullDistance: 112, signaturePose: 'rope-lash' }],
    ['overhead', 13, 125, 17, { vault: { lift: 58 }, travel: 32, pushback: 52 }]),
  Nardo: sequence('Huling Kalembang', 'bell', .034,
    ['mid', 26, 176, 14, { shockwave: { radius: 176 }, signaturePose: 'bell-toll' }],
    ['low', 16, 212, 13, { shockwave: { radius: 212 }, pushback: 80 }]),
  Pilar: sequence('Tabing ng Usok', 'incense', .048,
    ['low', 22, 87, 9, { travel: 85, decoy: true, signaturePose: 'incense-dash' }],
    ['overhead', 10, 108, 19, { pushback: 44 }]),
  Ramon: sequence('Bagyo ng Baston', 'bahi', .056,
    ['mid', 18, 98, 6, { travel: 32, signaturePose: 'sinawali-slash' }],
    ['low', 5, 109, 6],
    ['overhead', 5, 110, 8],
    ['mid', 7, 118, 13, { pushback: 54, signaturePose: 'sinawali-slash' }]),
  Pio: kits.Pio.ultimate,
  Maya: kits.Maya.ultimate,
  Badong: kits.Badong.ultimate,
  Nena: kits.Nena.ultimate,
  Isko: kits.Isko.ultimate,
} satisfies Record<CombatName, ReturnType<typeof sequence>>
