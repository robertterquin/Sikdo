import { expansion, type HomeId } from '../expansion/catalog'
import type { CombatName } from '../expansion/combatants'
import { fighters, type FighterName } from '../game/moves'
import type { Fighter } from '../game/combat'
import type { Match } from '../game/match'
import { footworkProfiles } from '../game/footwork'
import { DEFAULT_STAGE, stageSurface, type Surface, type StageId } from '../game/stages'

const ambienceProfiles = {
  schoolyard: { cutoff: 895, volume: .037 },
  theater: { cutoff: 380, volume: .028 },
  kiln: { cutoff: 325, volume: .067 },
  spring: { cutoff: 1640, volume: .084 },
  station: { cutoff: 240, volume: .062 },
  harbor: { cutoff: 720, volume: .11 },
  market: { cutoff: 1680, volume: .074 },
  terraces: { cutoff: 460, volume: .048 },
  mill: { cutoff: 180, volume: .089 },
  plaza: { cutoff: 950, volume: .041 },
  courier: { cutoff: 570, volume: .045 },
  boatyard: { cutoff: 890, volume: .082 },
  forge: { cutoff: 285, volume: .075 },
  weavery: { cutoff: 1130, volume: .035 },
  watchtower: { cutoff: 420, volume: .046 },
  saltpans: { cutoff: 1240, volume: .058 },
  canyon: { cutoff: 980, volume: .054 },
  beacon: { cutoff: 760, volume: .066 },
  banyan: { cutoff: 1080, volume: .044 },
  canefield: { cutoff: 940, volume: .052 },
} satisfies Record<StageId | HomeId, { cutoff: number; volume: number }>

export type WeaponTimbre = 'rattan' | 'staff' | 'mallet' | 'barehand' | 'drum' | 'hammer' | 'paddle' | 'shuttle' | 'baton' | 'pole' | 'rake' | 'rope' | 'bell' | 'pestle' | 'bahi' | 'washer' | 'fan' | 'clay' | 'linen' | 'brake'

export type HitLayer = {
  burstFreq: number
  burstQ: number
  burstDuration: number
  burstVolume: number
  toneFrom: number
  toneTo: number
  toneDuration: number
  toneVolume: number
  toneShape: OscillatorType
  overtoneFrom?: number
  overtoneTo?: number
  overtoneDuration?: number
  overtoneVolume?: number
  overtoneShape?: OscillatorType
  secondaryBurstFreq?: number
  secondaryBurstQ?: number
  secondaryBurstDuration?: number
  secondaryBurstVolume?: number
  secondaryBurstDelay?: number
}

export type WeaponAudioProfile = {
  timbre: WeaponTimbre
  wind: { freq: number; q: number; duration: number; volume: number }
  lightHit: HitLayer
  heavyHit: HitLayer
  block: {
    burstFreq: number
    burstQ: number
    burstDuration: number
    burstVolume: number
    toneFrom: number
    toneTo: number
    toneDuration: number
    toneVolume: number
    toneShape: OscillatorType
  }
  ability: {
    burstFreq: number
    burstQ: number
    burstDuration: number
    burstVolume: number
    toneFrom: number
    toneTo: number
    toneDuration: number
    toneVolume: number
    toneShape: OscillatorType
    overtoneFrom?: number
    overtoneTo?: number
    overtoneDuration?: number
    overtoneVolume?: number
  }
  parryTint: { from: number; to: number }
}

const instruments = {
  // Crisp dry rattan stick (yantok) snap and crack
  Lira: {
    timbre: 'rattan',
    wind: { freq: 1680, q: 1.1, duration: .095, volume: .14 },
    lightHit: {
      burstFreq: 2420, burstQ: 2.3, burstDuration: .052, burstVolume: .21,
      toneFrom: 540, toneTo: 255, toneDuration: .072, toneVolume: .13, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 2150, burstQ: 2.1, burstDuration: .09, burstVolume: .23,
      toneFrom: 430, toneTo: 155, toneDuration: .12, toneVolume: .17, toneShape: 'triangle',
      secondaryBurstFreq: 2850, secondaryBurstQ: 2.6, secondaryBurstDuration: .045, secondaryBurstVolume: .13, secondaryBurstDelay: .022,
    },
    block: {
      burstFreq: 2680, burstQ: 2.6, burstDuration: .055, burstVolume: .16,
      toneFrom: 610, toneTo: 420, toneDuration: .065, toneVolume: .10, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 2180, burstQ: .85, burstDuration: .19, burstVolume: .19,
      toneFrom: 440, toneTo: 265, toneDuration: .20, toneVolume: .12, toneShape: 'sine',
      overtoneFrom: 660, overtoneTo: 420, overtoneDuration: .17, overtoneVolume: .05,
    },
    parryTint: { from: 1740, to: 1490 },
  },
  // Heavy hardwood harbor staff (tukod) deep thud
  Dangal: {
    timbre: 'staff',
    wind: { freq: 560, q: .65, duration: .165, volume: .18 },
    lightHit: {
      burstFreq: 720, burstQ: .9, burstDuration: .09, burstVolume: .19,
      toneFrom: 148, toneTo: 68, toneDuration: .12, toneVolume: .20, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 470, burstQ: .85, burstDuration: .155, burstVolume: .23,
      toneFrom: 108, toneTo: 42, toneDuration: .20, toneVolume: .24, toneShape: 'triangle',
      overtoneFrom: 216, overtoneTo: 92, overtoneDuration: .14, overtoneVolume: .09, overtoneShape: 'sine',
    },
    block: {
      burstFreq: 1120, burstQ: 1.1, burstDuration: .085, burstVolume: .18,
      toneFrom: 225, toneTo: 122, toneDuration: .11, toneVolume: .14, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 450, burstQ: .55, burstDuration: .32, burstVolume: .21,
      toneFrom: 146, toneTo: 50, toneDuration: .24, toneVolume: .16, toneShape: 'triangle',
      overtoneFrom: 96, overtoneTo: 42, overtoneDuration: .26, overtoneVolume: .10,
    },
    parryTint: { from: 1380, to: 1180 },
  },
  // Dense boatwright hardwood mallet (maso) hollow knock & thump
  Sela: {
    timbre: 'mallet',
    wind: { freq: 1160, q: .9, duration: .115, volume: .15 },
    lightHit: {
      burstFreq: 1280, burstQ: 1.85, burstDuration: .068, burstVolume: .18,
      toneFrom: 330, toneTo: 175, toneDuration: .095, toneVolume: .18, toneShape: 'triangle',
      overtoneFrom: 560, overtoneTo: 410, overtoneDuration: .06, overtoneVolume: .06, overtoneShape: 'sine',
    },
    heavyHit: {
      burstFreq: 960, burstQ: 1.75, burstDuration: .115, burstVolume: .22,
      toneFrom: 255, toneTo: 118, toneDuration: .155, toneVolume: .22, toneShape: 'triangle',
      overtoneFrom: 495, overtoneTo: 320, overtoneDuration: .095, overtoneVolume: .09, overtoneShape: 'sine',
    },
    block: {
      burstFreq: 1680, burstQ: 2.1, burstDuration: .068, burstVolume: .16,
      toneFrom: 375, toneTo: 245, toneDuration: .085, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 920, burstQ: 1.15, burstDuration: .22, burstVolume: .19,
      toneFrom: 245, toneTo: 105, toneDuration: .18, toneVolume: .15, toneShape: 'triangle',
      overtoneFrom: 460, overtoneTo: 280, overtoneDuration: .13, overtoneVolume: .07,
    },
    parryTint: { from: 1580, to: 1340 },
  },
  // Bare-hand dock porter palm slap & heavy shoulder thud
  Simo: {
    timbre: 'barehand',
    wind: { freq: 780, q: .55, duration: .11, volume: .16 },
    lightHit: {
      burstFreq: 860, burstQ: .55, burstDuration: .075, burstVolume: .20,
      toneFrom: 132, toneTo: 58, toneDuration: .11, toneVolume: .20, toneShape: 'sine',
      secondaryBurstFreq: 1480, secondaryBurstQ: .7, secondaryBurstDuration: .032, secondaryBurstVolume: .12,
    },
    heavyHit: {
      burstFreq: 610, burstQ: .5, burstDuration: .125, burstVolume: .23,
      toneFrom: 98, toneTo: 37, toneDuration: .19, toneVolume: .25, toneShape: 'sine',
      secondaryBurstFreq: 1280, secondaryBurstQ: .65, secondaryBurstDuration: .042, secondaryBurstVolume: .13,
    },
    block: {
      burstFreq: 980, burstQ: .65, burstDuration: .075, burstVolume: .17,
      toneFrom: 175, toneTo: 92, toneDuration: .095, toneVolume: .14, toneShape: 'sine',
    },
    ability: {
      burstFreq: 380, burstQ: .5, burstDuration: .26, burstVolume: .23,
      toneFrom: 112, toneTo: 35, toneDuration: .26, toneVolume: .22, toneShape: 'sine',
      overtoneFrom: 180, overtoneTo: 74, overtoneDuration: .16, overtoneVolume: .08,
    },
    parryTint: { from: 1440, to: 1210 },
  },
  // Procession drummer (tambol) resonant skin drum beat
  Ines: {
    timbre: 'drum',
    wind: { freq: 1440, q: 1.0, duration: .10, volume: .14 },
    lightHit: {
      burstFreq: 1860, burstQ: 1.9, burstDuration: .048, burstVolume: .14,
      toneFrom: 245, toneTo: 142, toneDuration: .155, toneVolume: .21, toneShape: 'sine',
      overtoneFrom: 430, overtoneTo: 315, overtoneDuration: .105, overtoneVolume: .08, overtoneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1620, burstQ: 1.85, burstDuration: .068, burstVolume: .17,
      toneFrom: 192, toneTo: 98, toneDuration: .245, toneVolume: .24, toneShape: 'sine',
      overtoneFrom: 375, overtoneTo: 268, overtoneDuration: .15, overtoneVolume: .10, overtoneShape: 'triangle',
    },
    block: {
      burstFreq: 2150, burstQ: 2.35, burstDuration: .055, burstVolume: .15,
      toneFrom: 465, toneTo: 325, toneDuration: .085, toneVolume: .12, toneShape: 'sine',
    },
    ability: {
      burstFreq: 1750, burstQ: 1.8, burstDuration: .11, burstVolume: .17,
      toneFrom: 168, toneTo: 82, toneDuration: .30, toneVolume: .23, toneShape: 'sine',
      overtoneFrom: 336, overtoneTo: 238, overtoneDuration: .22, overtoneVolume: .11,
    },
    parryTint: { from: 1820, to: 1540 },
  },
  // Blacksmith forging hammer & iron tongs — metallic anvil clank + deep forge thud
  Belen: {
    timbre: 'hammer',
    wind: { freq: 680, q: .75, duration: .145, volume: .17 },
    lightHit: {
      burstFreq: 1920, burstQ: 2.8, burstDuration: .062, burstVolume: .18,
      toneFrom: 168, toneTo: 72, toneDuration: .115, toneVolume: .20, toneShape: 'triangle',
      overtoneFrom: 1480, overtoneTo: 1210, overtoneDuration: .095, overtoneVolume: .07, overtoneShape: 'sine',
    },
    heavyHit: {
      burstFreq: 1680, burstQ: 3.0, burstDuration: .095, burstVolume: .22,
      toneFrom: 124, toneTo: 48, toneDuration: .19, toneVolume: .24, toneShape: 'triangle',
      overtoneFrom: 2240, overtoneTo: 1820, overtoneDuration: .16, overtoneVolume: .085, overtoneShape: 'sine',
    },
    block: {
      burstFreq: 2450, burstQ: 3.4, burstDuration: .075, burstVolume: .17,
      toneFrom: 520, toneTo: 360, toneDuration: .09, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1480, burstQ: 2.6, burstDuration: .18, burstVolume: .22,
      toneFrom: 118, toneTo: 42, toneDuration: .24, toneVolume: .22, toneShape: 'triangle',
      overtoneFrom: 2150, overtoneTo: 1640, overtoneDuration: .22, overtoneVolume: .095,
    },
    parryTint: { from: 2120, to: 1810 },
  },
  // River ferryman wooden bangka paddle — wide flat-blade slap & net cast
  Kiko: {
    timbre: 'paddle',
    wind: { freq: 860, q: .70, duration: .135, volume: .16 },
    lightHit: {
      burstFreq: 1080, burstQ: 1.25, burstDuration: .078, burstVolume: .19,
      toneFrom: 265, toneTo: 125, toneDuration: .10, toneVolume: .18, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 840, burstQ: 1.15, burstDuration: .135, burstVolume: .22,
      toneFrom: 205, toneTo: 86, toneDuration: .16, toneVolume: .22, toneShape: 'triangle',
      secondaryBurstFreq: 1560, secondaryBurstQ: .85, secondaryBurstDuration: .065, secondaryBurstVolume: .12, secondaryBurstDelay: .018,
    },
    block: {
      burstFreq: 1420, burstQ: 1.45, burstDuration: .072, burstVolume: .16,
      toneFrom: 315, toneTo: 195, toneDuration: .085, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1280, burstQ: .65, burstDuration: .26, burstVolume: .20,
      toneFrom: 295, toneTo: 140, toneDuration: .19, toneVolume: .13, toneShape: 'sine',
      overtoneFrom: 520, overtoneTo: 310, overtoneDuration: .14, overtoneVolume: .06,
    },
    parryTint: { from: 1510, to: 1290 },
  },
  // Night-market weaver twin wooden shuttle-sticks — rapid high-Q double clack
  Mina: {
    timbre: 'shuttle',
    wind: { freq: 1920, q: 1.35, duration: .082, volume: .13 },
    lightHit: {
      burstFreq: 2860, burstQ: 3.1, burstDuration: .042, burstVolume: .20,
      toneFrom: 620, toneTo: 315, toneDuration: .062, toneVolume: .12, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 2640, burstQ: 2.9, burstDuration: .068, burstVolume: .22,
      toneFrom: 495, toneTo: 205, toneDuration: .108, toneVolume: .16, toneShape: 'triangle',
      secondaryBurstFreq: 3120, secondaryBurstQ: 3.2, secondaryBurstDuration: .038, secondaryBurstVolume: .14, secondaryBurstDelay: .028,
    },
    block: {
      burstFreq: 2980, burstQ: 3.3, burstDuration: .046, burstVolume: .16,
      toneFrom: 690, toneTo: 490, toneDuration: .058, toneVolume: .10, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 2740, burstQ: 2.7, burstDuration: .11, burstVolume: .21,
      toneFrom: 560, toneTo: 240, toneDuration: .14, toneVolume: .15, toneShape: 'triangle',
      overtoneFrom: 980, overtoneTo: 640, overtoneDuration: .12, overtoneVolume: .07,
    },
    parryTint: { from: 1960, to: 1680 },
  },
  // Town night watchman brass-capped nightstick — hardwood baton crack + brass ring
  Aris: {
    timbre: 'baton',
    wind: { freq: 1260, q: .95, duration: .108, volume: .15 },
    lightHit: {
      burstFreq: 1640, burstQ: 2.0, burstDuration: .058, burstVolume: .19,
      toneFrom: 350, toneTo: 165, toneDuration: .088, toneVolume: .17, toneShape: 'triangle',
      overtoneFrom: 1760, overtoneTo: 1480, overtoneDuration: .072, overtoneVolume: .055, overtoneShape: 'sine',
    },
    heavyHit: {
      burstFreq: 1380, burstQ: 1.9, burstDuration: .098, burstVolume: .22,
      toneFrom: 275, toneTo: 112, toneDuration: .142, toneVolume: .21, toneShape: 'triangle',
      overtoneFrom: 1940, overtoneTo: 1580, overtoneDuration: .115, overtoneVolume: .075, overtoneShape: 'sine',
    },
    block: {
      burstFreq: 2120, burstQ: 2.5, burstDuration: .062, burstVolume: .17,
      toneFrom: 440, toneTo: 295, toneDuration: .078, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1520, burstQ: 1.75, burstDuration: .17, burstVolume: .21,
      toneFrom: 310, toneTo: 128, toneDuration: .17, toneVolume: .18, toneShape: 'triangle',
      overtoneFrom: 1880, overtoneTo: 1420, overtoneDuration: .16, overtoneVolume: .08,
    },
    parryTint: { from: 1880, to: 1600 },
  },
  // Highland terrace runner curved bamboo harvesting pole — whistling whip & hollow snap
  Tala: {
    timbre: 'pole',
    wind: { freq: 1860, q: 1.25, duration: .092, volume: .15 },
    lightHit: {
      burstFreq: 2180, burstQ: 1.95, burstDuration: .056, burstVolume: .19,
      toneFrom: 465, toneTo: 225, toneDuration: .082, toneVolume: .14, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1820, burstQ: 1.85, burstDuration: .102, burstVolume: .22,
      toneFrom: 375, toneTo: 148, toneDuration: .132, toneVolume: .18, toneShape: 'triangle',
      overtoneFrom: 740, overtoneTo: 480, overtoneDuration: .09, overtoneVolume: .065, overtoneShape: 'sine',
    },
    block: {
      burstFreq: 2340, burstQ: 2.2, burstDuration: .056, burstVolume: .16,
      toneFrom: 525, toneTo: 365, toneDuration: .068, toneVolume: .11, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 2050, burstQ: 1.05, burstDuration: .20, burstVolume: .20,
      toneFrom: 485, toneTo: 220, toneDuration: .18, toneVolume: .14, toneShape: 'sine',
      overtoneFrom: 820, overtoneTo: 510, overtoneDuration: .15, overtoneVolume: .06,
    },
    parryTint: { from: 1690, to: 1430 },
  },
  // Dry bamboo salt-rake (kalaykay) clatter & granular scrape
  Tomas: {
    timbre: 'rake',
    wind: { freq: 1180, q: .82, duration: .13, volume: .16 },
    lightHit: {
      burstFreq: 1760, burstQ: 1.7, burstDuration: .064, burstVolume: .20,
      toneFrom: 340, toneTo: 168, toneDuration: .086, toneVolume: .15, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1320, burstQ: 1.4, burstDuration: .115, burstVolume: .22,
      toneFrom: 255, toneTo: 98, toneDuration: .15, toneVolume: .19, toneShape: 'triangle',
      secondaryBurstFreq: 2520, secondaryBurstQ: 2.0, secondaryBurstDuration: .055, secondaryBurstVolume: .12, secondaryBurstDelay: .02,
    },
    block: {
      burstFreq: 2050, burstQ: 1.9, burstDuration: .065, burstVolume: .16,
      toneFrom: 430, toneTo: 270, toneDuration: .075, toneVolume: .11, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1580, burstQ: .7, burstDuration: .25, burstVolume: .20,
      toneFrom: 310, toneTo: 135, toneDuration: .22, toneVolume: .14, toneShape: 'triangle',
      overtoneFrom: 620, overtoneTo: 390, overtoneDuration: .19, overtoneVolume: .06,
    },
    parryTint: { from: 1620, to: 1380 },
  },
  // Braided hemp whip crack & weighted wooden tether pendulum thump
  Dalisay: {
    timbre: 'rope',
    wind: { freq: 1480, q: 1.05, duration: .12, volume: .17 },
    lightHit: {
      burstFreq: 2480, burstQ: 2.3, burstDuration: .052, burstVolume: .21,
      toneFrom: 390, toneTo: 185, toneDuration: .074, toneVolume: .14, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1880, burstQ: 1.8, burstDuration: .095, burstVolume: .23,
      toneFrom: 295, toneTo: 108, toneDuration: .14, toneVolume: .19, toneShape: 'triangle',
      secondaryBurstFreq: 3120, secondaryBurstQ: 2.6, secondaryBurstDuration: .045, secondaryBurstVolume: .14, secondaryBurstDelay: .015,
    },
    block: {
      burstFreq: 2240, burstQ: 2.0, burstDuration: .058, burstVolume: .16,
      toneFrom: 460, toneTo: 290, toneDuration: .068, toneVolume: .11, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 2150, burstQ: 1.2, burstDuration: .22, burstVolume: .21,
      toneFrom: 360, toneTo: 150, toneDuration: .20, toneVolume: .14, toneShape: 'triangle',
      overtoneFrom: 760, overtoneTo: 480, overtoneDuration: .16, overtoneVolume: .06,
    },
    parryTint: { from: 1740, to: 1490 },
  },
  // Cast-brass storm-bell clapper clang with resonant metallic harmonic decay
  Nardo: {
    timbre: 'bell',
    wind: { freq: 920, q: .75, duration: .14, volume: .17 },
    lightHit: {
      burstFreq: 1620, burstQ: 2.1, burstDuration: .068, burstVolume: .20,
      toneFrom: 420, toneTo: 245, toneDuration: .10, toneVolume: .16, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1240, burstQ: 1.9, burstDuration: .125, burstVolume: .24,
      toneFrom: 310, toneTo: 138, toneDuration: .18, toneVolume: .20, toneShape: 'triangle',
      secondaryBurstFreq: 2180, secondaryBurstQ: 2.8, secondaryBurstDuration: .09, secondaryBurstVolume: .14, secondaryBurstDelay: .012,
    },
    block: {
      burstFreq: 1940, burstQ: 2.5, burstDuration: .075, burstVolume: .17,
      toneFrom: 520, toneTo: 360, toneDuration: .09, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1480, burstQ: 1.6, burstDuration: .26, burstVolume: .22,
      toneFrom: 360, toneTo: 195, toneDuration: .28, toneVolume: .17, toneShape: 'triangle',
      overtoneFrom: 880, overtoneTo: 660, overtoneDuration: .26, overtoneVolume: .09,
    },
    parryTint: { from: 1540, to: 1320 },
  },
  // Dense turned-brass mortar pestle rap & brisk kamangyan incense whoosh
  Pilar: {
    timbre: 'pestle',
    wind: { freq: 1640, q: 1.15, duration: .10, volume: .15 },
    lightHit: {
      burstFreq: 2180, burstQ: 2.2, burstDuration: .054, burstVolume: .19,
      toneFrom: 480, toneTo: 260, toneDuration: .082, toneVolume: .15, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 1680, burstQ: 1.9, burstDuration: .102, burstVolume: .22,
      toneFrom: 350, toneTo: 158, toneDuration: .152, toneVolume: .19, toneShape: 'triangle',
      secondaryBurstFreq: 2680, secondaryBurstQ: 2.5, secondaryBurstDuration: .062, secondaryBurstVolume: .12, secondaryBurstDelay: .014,
    },
    block: {
      burstFreq: 2360, burstQ: 2.4, burstDuration: .060, burstVolume: .16,
      toneFrom: 560, toneTo: 390, toneDuration: .076, toneVolume: .11, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 1920, burstQ: .9, burstDuration: .20, burstVolume: .19,
      toneFrom: 410, toneTo: 220, toneDuration: .18, toneVolume: .13, toneShape: 'triangle',
      overtoneFrom: 820, overtoneTo: 540, overtoneDuration: .16, overtoneVolume: .06,
    },
    parryTint: { from: 1790, to: 1510 },
  },
  // Dense dark bahi hardwood twin-stick clack (doble baston) with crisp double transient
  Ramon: {
    timbre: 'bahi',
    wind: { freq: 1840, q: 1.25, duration: .095, volume: .16 },
    lightHit: {
      burstFreq: 2640, burstQ: 2.6, burstDuration: .046, burstVolume: .21,
      toneFrom: 510, toneTo: 280, toneDuration: .072, toneVolume: .15, toneShape: 'triangle',
    },
    heavyHit: {
      burstFreq: 2040, burstQ: 2.2, burstDuration: .088, burstVolume: .23,
      toneFrom: 380, toneTo: 165, toneDuration: .132, toneVolume: .19, toneShape: 'triangle',
      secondaryBurstFreq: 2920, secondaryBurstQ: 2.9, secondaryBurstDuration: .042, secondaryBurstVolume: .15, secondaryBurstDelay: .018,
    },
    block: {
      burstFreq: 2780, burstQ: 2.8, burstDuration: .052, burstVolume: .18,
      toneFrom: 610, toneTo: 420, toneDuration: .064, toneVolume: .12, toneShape: 'triangle',
    },
    ability: {
      burstFreq: 2280, burstQ: 1.5, burstDuration: .18, burstVolume: .21,
      toneFrom: 440, toneTo: 215, toneDuration: .17, toneVolume: .15, toneShape: 'triangle',
      overtoneFrom: 920, overtoneTo: 610, overtoneDuration: .14, overtoneVolume: .07,
    },
    parryTint: { from: 1860, to: 1580 },
  },
} satisfies Record<string, WeaponAudioProfile>

// Retain each material’s impact envelope, tuning pitch and the moving air independently.
function voice(base: WeaponAudioProfile, timbre: WeaponTimbre, pitch: number, air: number, resonance: number): WeaponAudioProfile {
  const tune = (hit: HitLayer) => ({
    ...hit, burstFreq: hit.burstFreq * pitch, toneFrom: hit.toneFrom * pitch, toneTo: hit.toneTo * pitch,
  })
  return {
    timbre, wind: { ...base.wind, freq: air },
    lightHit: tune(base.lightHit), heavyHit: tune(base.heavyHit), block: tune(base.block),
    ability: { ...tune(base.ability), burstFreq: air, overtoneFrom: resonance, overtoneTo: resonance * .62,
      overtoneDuration: .14, overtoneVolume: .045 },
    parryTint: { from: resonance, to: resonance * .81 },
  }
}

export const weaponAudioProfiles: Record<CombatName, WeaponAudioProfile> = {
  ...instruments,
  Pio: voice(instruments.Simo, 'washer', 1.47, 1950, 2310),
  Maya: voice(instruments.Mina, 'fan', 1.18, 3060, 1650),
  Badong: voice(instruments.Sela, 'clay', .77, 590, 945),
  Nena: voice(instruments.Kiko, 'linen', .82, 2260, 680),
  Isko: voice(instruments.Belen, 'brake', .86, 745, 1320),
}

export type TensionBeat =
  | { kind: 'drum'; from: number; to: number; duration: number; volume: number }
  | { kind: 'stick'; freq: number; q: number; duration: number; volume: number }

export const TENSION_PATTERN_STEPS = 8
export const DUEL_RHYTHM_STEPS = 16

export type KulintangNote = {
  kind: 'gong' | 'agong' | 'dabakan'
  freq: number
  duration: number
  volume: number
}

// Related locations share an existing rhythmic theme at their own tempo.
const homeThemes = {
  schoolyard: 'plaza', theater: 'market', kiln: 'forge', spring: 'terraces', station: 'watchtower',
} as const satisfies Record<HomeId, StageId>
function rhythmTheme(stage: StageId | HomeId) {
  return Object.hasOwn(homeThemes, stage) ? homeThemes[stage as HomeId] : stage as Exclude<StageId, HomeId>
}

const stageKulintangScales: Record<Exclude<StageId, HomeId>, readonly [number, number, number, number, number]> = {
  harbor: [293.66, 349.23, 392.0, 440.0, 523.25],
  market: [329.63, 392.0, 440.0, 493.88, 587.33],
  terraces: [261.63, 293.66, 329.63, 392.0, 440.0],
  mill: [220.0, 261.63, 293.66, 329.63, 392.0],
  plaza: [392.0, 440.0, 493.88, 587.33, 659.25],
  courier: [293.66, 329.63, 369.99, 440.0, 493.88],
  boatyard: [261.63, 311.13, 349.23, 392.0, 466.16],
  forge: [196.0, 233.08, 261.63, 293.66, 349.23],
  weavery: [349.23, 392.0, 440.0, 523.25, 587.33],
  watchtower: [246.94, 293.66, 329.63, 369.99, 440.0],
  saltpans: [329.63, 369.99, 440.0, 493.88, 587.33],
  canyon: [293.66, 329.63, 392.0, 440.0, 523.25],
  beacon: [220.0, 261.63, 293.66, 329.63, 392.0],
  banyan: [261.63, 293.66, 349.23, 392.0, 466.16],
  canefield: [293.66, 349.23, 392.0, 440.0, 523.25],
}

const stageKulintangMelodies: Record<Exclude<StageId, HomeId>, readonly (number | null)[]> = {
  harbor:   [0, null, 2, null, 3, null, 2, 1,   0, null, 4, null, 3, 2, 1, null],
  market:   [0, 2, null, 3, 4, null, 3, 2,      0, 3, null, 4, 2, null, 1, 2],
  terraces: [0, null, null, 2, 4, null, 3, null, 2, null, null, 1, 0, null, 2, null],
  mill:     [0, null, 1, 2, null, 3, 2, null,   0, null, 2, 4, null, 3, 1, null],
  plaza:    [0, 2, 3, null, 4, null, 3, 2,      4, 3, 2, null, 1, 2, 0, null],
  courier:  [0, null, 1, 2, null, 4, 3, null,  1, null, 2, 3, 4, null, 2, null],
  boatyard: [0, null, 3, null, 2, 1, null, 2,  0, null, 4, 3, null, 1, 2, null],
  forge:    [0, 0, null, 2, null, 1, 3, null,  0, 1, null, 2, null, 4, 2, null],
  weavery:  [0, 2, 1, null, 3, 2, 4, null,     2, 3, 2, null, 4, 3, 1, null],
  watchtower: [0, null, null, 3, 1, null, 2, null, 0, null, 2, null, 4, null, 1, null],
  saltpans: [0, null, 2, 3, null, 4, 2, null,  0, 1, null, 3, 4, null, 2, 1],
  canyon:   [0, 2, null, 4, 3, null, 2, 1,     0, null, 3, 4, null, 2, 1, null],
  beacon:   [0, null, 3, null, 2, 1, null, 4,  0, null, 2, 3, null, 1, 0, null],
  banyan:   [0, 1, null, 3, 2, null, 4, 3,     1, null, 2, 0, null, 3, 2, null],
  canefield:[0, 2, 3, null, 4, 2, null, 1,     0, 3, null, 4, 2, null, 1, 0],
}

const stageRhythmTempoMs: Record<StageId | HomeId, number> = {
  schoolyard: 178, theater: 225, kiln: 212, spring: 236, station: 190,
  harbor: 235,
  market: 205,
  terraces: 255,
  mill: 215,
  plaza: 210,
  courier: 225,
  boatyard: 242,
  forge: 200,
  weavery: 218,
  watchtower: 265,
  saltpans: 222,
  canyon: 212,
  beacon: 232,
  banyan: 208,
  canefield: 196,
}

export function duelRhythmIntervalMs(stage: StageId, intense: boolean): number {
  const base = stageRhythmTempoMs[stage]
  return intense ? Math.round(base * .88) : base
}

/** Synthesizes a 16-step Filipino kulintang, agong, and dabakan pattern tailored to each arena. */
export function duelRhythmStep(stage: StageId, step: number, intense: boolean): KulintangNote[] {
  const slot = ((step % DUEL_RHYTHM_STEPS) + DUEL_RHYTHM_STEPS) % DUEL_RHYTHM_STEPS
  const scale = stageKulintangScales[rhythmTheme(stage)]
  const notes: KulintangNote[] = []

  // Deep resonant agong gong anchoring phrase downbeats
  if (slot === 0 || slot === 8) {
    notes.push({ kind: 'agong', freq: scale[0] * .25, duration: .62, volume: intense ? .042 : .032 })
  }
  // Crisp dabakan hand-drum cadence
  if (slot === 0 || slot === 4 || slot === 6 || slot === 10 || slot === 12 || (intense && slot === 14)) {
    const accent = slot === 0 || slot === 12
    notes.push({ kind: 'dabakan', freq: accent ? 124 : 158, duration: accent ? .11 : .075, volume: accent ? .034 : .022 })
  }
  // Melodic pentatonic kulintang bronze gong-chime
  const degree = stageKulintangMelodies[rhythmTheme(stage)][slot]
  if (degree !== null) {
    notes.push({
      kind: 'gong',
      freq: scale[degree],
      duration: .34,
      volume: intense ? .030 : .024,
    })
  }
  return notes
}

export function isDecisiveRound(match: Match | null, isArcadeFinalBout = false): boolean {
  if (!match || match.status !== 'playing') return false
  const winCounts = Object.values(match.wins).filter((wins): wins is number => typeof wins === 'number')
  const tiedAtMatchPoint = winCounts.filter(wins => wins >= 1).length >= 2
  const arcadeMatchPoint = isArcadeFinalBout && winCounts.some(wins => wins >= 1)
  return tiedAtMatchPoint || arcadeMatchPoint
}

export function tensionStepIntervalMs(urgent: boolean): number {
  return urgent ? 245 : 272
}

export function tensionPatternStep(step: number, urgent: boolean): TensionBeat[] {
  const slot = ((step % TENSION_PATTERN_STEPS) + TENSION_PATTERN_STEPS) % TENSION_PATTERN_STEPS
  if (slot === 0) return [{ kind: 'drum', from: 112, to: 56, duration: .16, volume: .068 }]
  if (slot === 2) return [{ kind: 'stick', freq: 1680, q: 4.5, duration: .032, volume: .022 }]
  if (slot === 3) return [{ kind: 'drum', from: 138, to: 82, duration: .11, volume: .036 }]
  if (slot === 5) return [{ kind: 'stick', freq: 1940, q: 4.8, duration: .03, volume: .026 }]
  if (slot === 6) return [{ kind: 'drum', from: 120, to: 62, duration: .14, volume: .052 }]
  if (slot === 7 && urgent) return [{ kind: 'stick', freq: 2240, q: 5.0, duration: .028, volume: .024 }]
  return []
}

export type StageFootstepAcoustic = {
  surface: Surface
  freqScale: number
  splashFreq?: number
  splashVolume?: number
}

export const stageFootstepAcoustics: Record<StageId | HomeId, StageFootstepAcoustic> = {
  schoolyard: { surface: expansion.Pio.surface, freqScale: 1.06 },
  theater: { surface: expansion.Maya.surface, freqScale: 1.12 },
  kiln: { surface: expansion.Badong.surface, freqScale: .83 },
  spring: { surface: expansion.Nena.surface, freqScale: 1.13, splashFreq: 2740, splashVolume: .054 },
  station: { surface: expansion.Isko.surface, freqScale: .94, splashFreq: 1930, splashVolume: .034 },
  harbor: { surface: stageSurface.harbor, freqScale: 1.08, splashFreq: 2550, splashVolume: .048 },
  market: { surface: stageSurface.market, freqScale: 1.12, splashFreq: 2350, splashVolume: .042 },
  terraces: { surface: stageSurface.terraces, freqScale: .76 },
  mill: { surface: stageSurface.mill, freqScale: .88 },
  plaza: { surface: stageSurface.plaza, freqScale: 1.18 },
  courier: { surface: stageSurface.courier, freqScale: 1.06 },
  boatyard: { surface: stageSurface.boatyard, freqScale: .84 },
  forge: { surface: stageSurface.forge, freqScale: .91 },
  weavery: { surface: stageSurface.weavery, freqScale: 1.14 },
  watchtower: { surface: stageSurface.watchtower, freqScale: .98 },
  saltpans: { surface: stageSurface.saltpans, freqScale: .94 },
  canyon: { surface: stageSurface.canyon, freqScale: 1.04 },
  beacon: { surface: stageSurface.beacon, freqScale: .88, splashFreq: 2180, splashVolume: .039 },
  banyan: { surface: stageSurface.banyan, freqScale: 1.08 },
  canefield: { surface: stageSurface.canefield, freqScale: 1.02 },
}

// Capture scalar values before stepping. The simulation mutates shot delays
// in place and can consume a projectile on the exact tick it starts moving.
export function skillSoundState(f: Fighter) {
  return {
    returnDelay: f.projectile?.pass === 'return' ? f.projectile.delay : undefined,
    repeatDelay: f.followShot?.delay,
    bellAge: f.field?.kind === 'bell' ? f.field.age : undefined,
    thread: f.field?.kind === 'thread' && !f.field.spent,
    tight: f.feedback?.net === 'tight',
  }
}

export function followSound(before: ReturnType<typeof skillSoundState>, f: Fighter) {
  if (before.returnDelay === 1) return 'returnWind'
  if (before.repeatDelay === 1) return 'secondTremor'
  if (before.bellAge === fighters.Nardo.moves.ability.aftershock!.startup - 1 && f.field?.kind === 'bell') return 'toll'
  if (before.thread && f.field?.kind === 'thread' && f.field.spent) return 'snap'
  if (!before.tight && f.feedback?.net === 'tight') return 'cinch'
}

type Cue = NonNullable<ReturnType<typeof followSound>> | 'drumBeat' | 'beatConfirm' | 'jump' | 'airStep' | 'dash' | 'passive' | 'wind' | 'ability' | 'hit' | 'block' | 'parry' | 'guardBreak' | 'armor' | 'clash' | 'throwTech' | 'wallBounce' | 'echo' | 'echoReady' | 'count' | 'fight' | 'finish' | 'step' | 'land' | 'uiMove' | 'uiConfirm'

const LOOKAHEAD_SEC = .12
const SCHEDULER_POLL_MS = 25

export class FightAudio {
  effects = true
  ambience = true
  music = true
  private context: AudioContext | null = null
  private master: AudioNode | null = null
  private ambienceGain: GainNode | null = null
  private ambienceFilter: BiquadFilterNode | null = null
  private tensionGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private stage: StageId = DEFAULT_STAGE
  private noise: AudioBuffer | null = null
  private noiseCursor = 0x51a7c3
  private pendingCue: { cue: Cue; fighter?: FighterName; heavyHit: boolean; queuedAt: number } | null = null
  private active = false
  private duelMusicActive = false
  private tension = false
  private tensionUrgent = false
  private tensionStep = 0
  private tensionTimer: number | null = null
  private nextTensionTime = 0
  private musicStep = 0
  private musicTimer: number | null = null
  private nextMusicTime = 0

  unlock() {
    if (!this.effects && !this.ambience && !this.music) return
    if (!this.context || this.context.state === 'closed') {
      const AudioCtor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return
      const context = new AudioCtor()
      // An unavailable output device can leave the reported rate at zero.
      // Give the two-second noise buffer its own valid rate during startup.
      const rate = context.sampleRate || 48000
      this.noise = context.createBuffer(1, rate * 2, rate)
      this.context = context
      const samples = this.noise.getChannelData(0)
      let seed = 0x31d92b
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        samples[i] = seed / 2147483648 - 1
      }

      // Route every voice through a gentle master limiter so stacked KO/clash/wall-bounce peaks never digitally clip.
      if (typeof context.createDynamicsCompressor === 'function') {
        const limiter = context.createDynamicsCompressor()
        limiter.threshold.value = -4
        limiter.knee.value = 8
        limiter.ratio.value = 10
        limiter.attack.value = .003
        limiter.release.value = .08
        limiter.connect(context.destination)
        this.master = limiter
      } else {
        this.master = context.destination
      }

      const atmosphere = context.createBufferSource()
      atmosphere.buffer = this.noise
      atmosphere.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = ambienceProfiles[this.stage].cutoff
      this.ambienceFilter = filter
      this.ambienceGain = context.createGain()
      this.ambienceGain.gain.value = 0
      atmosphere.connect(filter).connect(this.ambienceGain).connect(this.master)
      atmosphere.start()

      this.tensionGain = context.createGain()
      this.tensionGain.gain.value = 0
      this.tensionGain.connect(this.master)

      this.musicGain = context.createGain()
      this.musicGain.gain.value = 0
      this.musicGain.connect(this.master)
    }
    if (this.context.state !== 'running') {
      void this.context.resume().then(() => {
        this.levels()
        const pending = this.pendingCue
        this.pendingCue = null
        if (pending && Date.now() - pending.queuedAt <= 350) {
          this.play(pending.cue, pending.fighter, pending.heavyHit)
        }
      }).catch(() => {})
    }
    this.levels()
  }

  ensureRunning() {
    if (this.context?.state === 'running') return
    this.unlock()
  }

  resumeIfCreated() {
    if (!this.context || this.context.state === 'running') return
    this.unlock()
  }

  setActive(active: boolean, stage: StageId = DEFAULT_STAGE, duelMusic = false) {
    this.active = active
    this.stage = stage
    this.duelMusicActive = active && duelMusic
    if (!active) {
      this.tension = false
      this.tensionUrgent = false
    }
    this.levels()
  }

  setTension(active: boolean, urgent = false) {
    const changed = this.tension !== active || this.tensionUrgent !== urgent
    this.tension = active
    this.tensionUrgent = urgent
    if (changed) this.levels()
  }

  levels() {
    const context = this.context
    const shouldPlayMusic = this.music && this.active && this.duelMusicActive
    // Layer decisive-round tension percussion cleanly underneath kulintang BGM (or solo if BGM is off).
    const shouldPulse = this.music && this.active && this.tension
    if (context && this.ambienceGain) {
      const profile = ambienceProfiles[this.stage]
      this.ambienceFilter?.frequency.setTargetAtTime(profile.cutoff, context.currentTime, .12)
      this.ambienceGain.gain.setTargetAtTime(this.ambience && this.active ? profile.volume : 0, context.currentTime, .12)
      const tensionLevel = shouldPulse ? (shouldPlayMusic ? .58 : 1) : 0
      this.tensionGain?.gain.setTargetAtTime(tensionLevel, context.currentTime, shouldPulse ? .18 : .14)
      this.musicGain?.gain.setTargetAtTime(shouldPlayMusic ? 1 : 0, context.currentTime, shouldPlayMusic ? .22 : .16)
    }
    this.syncTensionLoop(shouldPulse)
    this.syncMusicLoop(shouldPlayMusic)
  }

  playSukdulan(f: Fighter) {
    if (!this.effects || this.context?.state !== 'running' || !f.attack) return
    const { wind, heavyHit, parryTint } = weaponAudioProfiles[f.name]
    const duration = f.attack.move.startup / 60
    // A short downbeat, then the weapon's own overtone rises to the release.
    this.tone(130, 52, .17, .13, 'sine')
    this.burst(wind.freq, duration * .7, .075, wind.q)
    this.tone(heavyHit.toneTo, heavyHit.toneFrom, duration * .86, .07, heavyHit.toneShape)
    this.tone(parryTint.to, parryTint.from, duration * .5, .04, 'sine', .04)
  }

  playRelease(f: Fighter) {
    if (!this.effects || this.context?.state !== 'running' || !f.attack) return
    const { move } = f.attack
    if (move.sukdulan !== undefined) {
      const hit = weaponAudioProfiles[f.name].heavyHit
      this.tone(hit.toneFrom, hit.toneTo, hit.toneDuration, hit.toneVolume * .6, hit.toneShape)
      if (move.skillVfx === 'bell') this.play('toll')
      if (move.skillVfx === 'wave' && move.sukdulan > 0) this.play('secondTremor')
      if (move.skillVfx === 'loom' && move.sukdulan === 0) this.play('snap')
    }
    if (move.decoy && !move.damage) {
      this.burst(960, .18, .072, .7)
      return
    }
    if (move.skillVfx === 'bahi' && !move.signaturePose && !move.counterStance) {
      const low = move.guard === 'low'
      this.burst(low ? 1670 : 2560, .044, .13, 1.65)
      this.tone(low ? 369 : 615, low ? 144 : 267, .082, .11, 'triangle')
      return
    }
    this.play(move.skillVfx ? 'ability' : 'wind', f.name)
    if (move.signaturePose === 'forge-slam' || move.skillVfx === 'wave' || move.skillVfx === 'salt') {
      const floor = stageFootstepAcoustics[this.stage]
      if (floor.splashFreq) this.burst(floor.splashFreq, .126, .088, 1.35, .015)
      else if (floor.surface === 'timber') this.tone(184, 81, .15, .093, 'triangle', .01)
      else this.burst(540 * floor.freqScale, .103, .081, .83, .018)
      if (move.signaturePose === 'forge-slam' && move.damage > fighters.Belen.moves.ability.damage) {
        this.tone(1283, 1252, .26, .046, 'sine')
        this.burst(3320, .14, .044, 1.25, .03)
      }
    }
  }

  play(cue: Cue, fighter?: FighterName, heavyHit = false) {
    if (!this.effects) return
    if (!this.context) return
    if (this.context.state !== 'running') {
      // Buffer the first gesture cue (e.g. Safari/iOS first tap) so it plays right after resume() resolves.
      this.pendingCue = { cue, fighter, heavyHit, queuedAt: Date.now() }
      return
    }
    const profile = weaponAudioProfiles[fighter ?? 'Lira']

    if (cue === 'returnWind') {
      this.burst(2520, .13, .09, 1.8)
      this.tone(920, 315, .15, .045, 'sine')
    } else if (cue === 'secondTremor') {
      this.tone(127, 44, .19, .14, 'sine')
      this.burst(310, .13, .09)
    } else if (cue === 'toll') {
      this.tone(218, 212, .48, .12, 'sine')
      this.tone(534, 526, .31, .065, 'sine')
      this.tone(856, 850, .19, .034, 'sine', .012)
    } else if (cue === 'snap' || cue === 'cinch') {
      const thread = cue === 'snap'
      this.burst(thread ? 3780 : 1600, thread ? .035 : .094, .095, 1.7)
      this.tone(thread ? 1280 : 440, thread ? 480 : 196, .076, .065, 'triangle')
    } else if (cue === 'drumBeat') {
      this.burst(880, .028, .08, 1.2)
      this.tone(236, 112, .14, .17, 'sine')
    } else if (cue === 'beatConfirm') {
      // Crisp double-rim resonance when Ines lands on-beat Tibok ng Bayan.
      this.burst(2150, .036, .085, 2.2)
      this.tone(392, 587, .12, .11, 'triangle')
      this.tone(784, 880, .14, .065, 'sine', .028)
    } else if (cue === 'jump') {
      const surface = stageFootstepAcoustics[this.stage]
      this.burst(920 * surface.freqScale, .065, .052, 1.1)
      this.tone(185, 340, .085, .042, 'sine')
    } else if (cue === 'airStep') {
      // Crisp highland wind-snap on Tala's midair redirect.
      this.burst(1680, .07, .072, 1.8)
      this.tone(420, 690, .095, .055, 'triangle')
    } else if (cue === 'dash') {
      const surface = stageFootstepAcoustics[this.stage]
      this.burst(1160 * surface.freqScale, .072, .062, 1.4)
      this.tone(220, 130, .065, .042, 'triangle')
    } else if (cue === 'passive') {
      // Subtle signature shimmer for Forge Heat ember bank, River Flow / Incense Veil evade, or Rope Tension tipper.
      this.tone(profile.parryTint.from * .85, profile.parryTint.to * 1.08, .15, .06, 'sine')
      this.tone(profile.parryTint.to * 1.18, profile.parryTint.to * 1.32, .11, .038, 'triangle', .024)
    } else if (cue === 'wind') {
      const { freq, q, duration, volume } = profile.wind
      this.burst(freq, duration, volume, q)
    } else if (cue === 'ability') {
      const a = profile.ability
      this.burst(a.burstFreq, a.burstDuration, a.burstVolume, a.burstQ)
      this.tone(a.toneFrom, a.toneTo, a.toneDuration, a.toneVolume, a.toneShape)
      if (a.overtoneFrom && a.overtoneTo && a.overtoneDuration && a.overtoneVolume) {
        this.tone(a.overtoneFrom, a.overtoneTo, a.overtoneDuration, a.overtoneVolume, 'sine')
      }
    } else if (cue === 'hit') {
      const hit = heavyHit ? profile.heavyHit : profile.lightHit
      this.burst(hit.burstFreq, hit.burstDuration, hit.burstVolume, hit.burstQ)
      this.tone(hit.toneFrom, hit.toneTo, hit.toneDuration, hit.toneVolume, hit.toneShape)
      if (hit.overtoneFrom && hit.overtoneTo && hit.overtoneDuration && hit.overtoneVolume) {
        this.tone(hit.overtoneFrom, hit.overtoneTo, hit.overtoneDuration, hit.overtoneVolume, hit.overtoneShape ?? 'sine')
      }
      if (hit.secondaryBurstFreq && hit.secondaryBurstDuration && hit.secondaryBurstVolume) {
        this.burst(
          hit.secondaryBurstFreq,
          hit.secondaryBurstDuration,
          hit.secondaryBurstVolume,
          hit.secondaryBurstQ ?? .8,
          hit.secondaryBurstDelay ?? 0,
        )
      }
    } else if (cue === 'block') {
      const b = profile.block
      this.burst(b.burstFreq, b.burstDuration, b.burstVolume, b.burstQ)
      this.tone(b.toneFrom, b.toneTo, b.toneDuration, b.toneVolume, b.toneShape)
    } else if (cue === 'parry') {
      this.tone(1110, 940, .2, .19, 'triangle')
      this.tone(profile.parryTint.from, profile.parryTint.to, .28, .085, 'sine')
    } else if (cue === 'guardBreak') {
      this.burst(1980, .14, .23, 1.4)
      this.tone(420, 118, .24, .22, 'sawtooth')
      this.tone(1320, 680, .19, .10, 'triangle')
    } else if (cue === 'armor') {
      this.burst(1240, .09, .18, 2.4)
      this.tone(310, 220, .14, .19, 'triangle')
      this.tone(920, 740, .16, .08, 'sine')
    } else if (cue === 'clash') {
      // Sharp weapon-on-weapon Pingkian clack + ringing overtone
      this.burst(2850, .065, .24, 3.2)
      this.burst(1640, .095, .17, 2.0, .016)
      this.tone(profile.parryTint.from * 1.12, profile.parryTint.to * .86, .22, .16, 'triangle')
      this.tone(920, 480, .14, .13, 'sawtooth')
    } else if (cue === 'throwTech') {
      // Crisp cloth/grip break snap + low shove thump (Kawala)
      this.burst(1480, .07, .21, 1.4)
      this.tone(360, 155, .12, .17, 'triangle')
      this.tone(620, 410, .10, .09, 'sine', .018)
    } else if (cue === 'wallBounce') {
      // Heavy corner wall-slam thud + splintering rumble
      this.burst(340, .16, .25, .65)
      this.tone(112, 38, .22, .25, 'triangle')
      this.burst(980, .09, .14, 1.3, .02)
    } else if (cue === 'echo') {
      // Rich 3-layer kulintang/agong harmonic bloom for Alingawngaw manifestation
      this.tone(196, 440, .30, .16, 'sine')
      this.tone(330, 660, .28, .085, 'triangle')
      this.tone(880, 990, .22, .065, 'sine', .042)
    } else if (cue === 'echoReady') {
      // Crisp ascending 2-note kulintang chime when Echo charge becomes ready
      this.tone(523, 587, .12, .08, 'triangle')
      this.tone(784, 880, .18, .075, 'sine', .055)
    } else if (cue === 'count') this.tone(395, 360, .18, .11, 'triangle')
    else if (cue === 'fight') {
      this.tone(610, 520, .25, .12, 'triangle')
      this.tone(305, 220, .28, .08, 'sine')
    } else if (cue === 'finish') {
      // Dramatic agong drop + crisp komiks shock crack on K.O.
      this.burst(420, .18, .22, .8)
      this.tone(245, 112, .34, .18, 'triangle')
      this.tone(132, 48, .42, .22, 'sine')
    } else if (cue === 'uiMove') {
      // Subtle bamboo woodblock tick on menu focus / fighter browse
      this.burst(1680, .024, .055, 3.6)
      this.tone(740, 620, .032, .035, 'triangle')
    } else if (cue === 'uiConfirm') {
      // Crisp 2-note kulintang confirm tap
      this.tone(587, 660, .07, .065, 'triangle')
      this.tone(880, 990, .095, .05, 'sine', .03)
    } else if (fighter) {
      const weight = footworkProfiles[fighter].landing.compression
      const surface = stageFootstepAcoustics[this.stage]
      if (cue === 'land') {
        this.burst((720 - weight * 1650) * surface.freqScale, .11, weight * .79)
        this.tone(110 - weight * 120, 49, .11, weight * .40, 'triangle')
        if (surface.splashFreq && surface.splashVolume) {
          this.burst(surface.splashFreq, .075, surface.splashVolume * 1.45, 1.8, .01)
        }
      } else {
        this.burst((845 - weight * 2100) * surface.freqScale, .065, weight * .55)
        if (surface.splashFreq && surface.splashVolume) {
          this.burst(surface.splashFreq, .048, surface.splashVolume, 2.1)
        }
      }
    }
  }

  private syncTensionLoop(shouldPulse: boolean) {
    if (!shouldPulse) {
      if (this.tensionTimer !== null) {
        window.clearInterval(this.tensionTimer)
        this.tensionTimer = null
      }
      this.tensionStep = 0
      this.nextTensionTime = 0
      return
    }
    if (this.tensionTimer !== null) return
    const schedule = () => {
      if (!this.music || !this.active || !this.tension) {
        if (this.tensionTimer !== null) {
          window.clearInterval(this.tensionTimer)
          this.tensionTimer = null
        }
        return
      }
      const context = this.context
      if (!context || context.state !== 'running' || !this.tensionGain) return
      if (this.nextTensionTime < context.currentTime - .15) {
        this.nextTensionTime = context.currentTime + .02
      }
      while (this.nextTensionTime < context.currentTime + LOOKAHEAD_SEC) {
        const delay = Math.max(0, this.nextTensionTime - context.currentTime)
        const beats = tensionPatternStep(this.tensionStep, this.tensionUrgent)
        for (const beat of beats) {
          if (beat.kind === 'drum') {
            this.tone(beat.from, beat.to, beat.duration, beat.volume, 'sine', delay, this.tensionGain)
          } else {
            this.burst(beat.freq, beat.duration, beat.volume, beat.q, delay, this.tensionGain)
          }
        }
        this.tensionStep = (this.tensionStep + 1) % TENSION_PATTERN_STEPS
        this.nextTensionTime += tensionStepIntervalMs(this.tensionUrgent) / 1000
      }
    }
    schedule()
    this.tensionTimer = window.setInterval(schedule, SCHEDULER_POLL_MS)
  }

  private syncMusicLoop(shouldPlay: boolean) {
    if (!shouldPlay) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer)
        this.musicTimer = null
      }
      this.musicStep = 0
      this.nextMusicTime = 0
      return
    }
    if (this.musicTimer !== null) return
    const schedule = () => {
      if (!this.music || !this.active || !this.duelMusicActive) {
        if (this.musicTimer !== null) {
          window.clearInterval(this.musicTimer)
          this.musicTimer = null
        }
        return
      }
      const context = this.context
      if (!context || context.state !== 'running' || !this.musicGain) return
      if (this.nextMusicTime < context.currentTime - .15) {
        this.nextMusicTime = context.currentTime + .02
      }
      while (this.nextMusicTime < context.currentTime + LOOKAHEAD_SEC) {
        const delay = Math.max(0, this.nextMusicTime - context.currentTime)
        const intense = this.tension || this.tensionUrgent
        const notes = duelRhythmStep(this.stage, this.musicStep, intense)
        for (const note of notes) {
          if (note.kind === 'gong') {
            // Bronze kulintang bossed gong: warm fundamental + slightly inharmonic shimmer overtone
            this.tone(note.freq, note.freq * .996, note.duration, note.volume, 'triangle', delay, this.musicGain)
            this.tone(note.freq * 2.02, note.freq * 2.0, note.duration * .55, note.volume * .38, 'sine', delay, this.musicGain)
          } else if (note.kind === 'agong') {
            this.tone(note.freq, note.freq * .97, note.duration, note.volume, 'sine', delay, this.musicGain)
            this.tone(note.freq * 1.5, note.freq * 1.48, note.duration * .6, note.volume * .35, 'triangle', delay, this.musicGain)
          } else {
            this.tone(note.freq, note.freq * .56, note.duration, note.volume, 'sine', delay, this.musicGain)
          }
        }
        this.musicStep = (this.musicStep + 1) % DUEL_RHYTHM_STEPS
        this.nextMusicTime += duelRhythmIntervalMs(this.stage, intense) / 1000
      }
    }
    schedule()
    this.musicTimer = window.setInterval(schedule, SCHEDULER_POLL_MS)
  }

  private nextNoiseOffset(duration: number): number {
    this.noiseCursor = (Math.imul(this.noiseCursor, 1664525) + 1013904223) >>> 0
    const length = this.noise?.duration ?? 2
    const maxOffset = Math.max(0, length - duration - .05)
    return maxOffset > 0 ? (this.noiseCursor / 4294967296) * maxOffset : 0
  }

  private tone(
    from: number,
    to: number,
    duration: number,
    volume: number,
    shape: OscillatorType,
    delay = 0,
    destination?: AudioNode,
  ) {
    const context = this.context!
    const now = context.currentTime + delay
    const oscillator = context.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(from, now)
    oscillator.frequency.exponentialRampToValueAtTime(to, now + duration)
    const envelope = this.envelope(context, now, volume, duration, destination)
    oscillator.connect(envelope)
    oscillator.start(now)
    oscillator.stop(now + duration)
  }

  private burst(
    frequency: number,
    duration: number,
    volume: number,
    q = .65,
    delay = 0,
    destination?: AudioNode,
  ) {
    const context = this.context!
    const now = context.currentTime + delay
    const source = context.createBufferSource()
    source.buffer = this.noise
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = q
    source.connect(filter).connect(this.envelope(context, now, volume, duration, destination))
    source.start(now, this.nextNoiseOffset(duration), duration)
  }

  private envelope(
    context: AudioContext,
    now: number,
    volume: number,
    duration: number,
    destination: AudioNode = this.master ?? context.destination,
  ) {
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(.0001, now)
    envelope.gain.exponentialRampToValueAtTime(volume, now + .009)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration)
    envelope.connect(destination)
    return envelope
  }
}
