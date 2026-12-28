import { expansion } from '../expansion/catalog'
import type { FighterName } from './moves'

export const stageNames = {
  harbor: 'Last Landing',
  market: 'River Lights',
  terraces: 'Cloud Terraces',
  mill: 'Harvest’s Weight',
  plaza: 'Festival Rhythm',
  courier: 'First Light',
  boatyard: 'Waves and Wood',
  forge: 'Iron Aflame',
  weavery: 'Threads of Light',
  watchtower: 'The Quiet Watch',
  saltpans: 'Salt Mirrors',
  canyon: 'Canyon Crossing',
  beacon: 'Storm Beacon',
  banyan: 'Banyan Courtyard',
  canefield: 'Cane Clearing',
  schoolyard: expansion.Pio.arena, theater: expansion.Maya.arena, kiln: expansion.Badong.arena,
  spring: expansion.Nena.arena, station: expansion.Isko.arena,
} as const

// Match the playable floor, even when the scenery behind it is different.
export const stageSurface = {
  harbor: 'wetStone', market: 'wetStone', beacon: 'wetStone',
  terraces: 'earth', boatyard: 'earth', saltpans: 'earth', canefield: 'earth',
  mill: 'timber', canyon: 'timber',
  plaza: 'cobble', courier: 'cobble', forge: 'cobble', weavery: 'cobble',
  watchtower: 'cobble', banyan: 'cobble',
  schoolyard: expansion.Pio.surface, theater: expansion.Maya.surface, kiln: expansion.Badong.surface,
  spring: expansion.Nena.surface, station: expansion.Isko.surface,
} as const satisfies Record<StageId, Surface>
export type Surface = 'wetStone' | 'timber' | 'earth' | 'cobble'

export const stageMoods: Record<StageId, string> = {
  harbor: 'Rainy dusk waterfront',
  market: 'Lantern-lit night market',
  terraces: 'Misty highland dawn',
  mill: 'Golden dusk sugar mill',
  plaza: 'Golden-hour fiesta square',
  courier: 'First light on the courier route',
  boatyard: 'Sea breeze through the boatyard',
  forge: 'Furnace glow over charcoal stone',
  weavery: 'Filtered daylight in the weaving yard',
  watchtower: 'Moonlight at the watchhouse',
  saltpans: 'Midday coastal salt pans',
  canyon: 'Suspended rope bridge over misty gorge',
  beacon: 'Twilight lighthouse terrace above crashing surf',
  banyan: 'Sun-dappled ancestral balete courtyard',
  canefield: 'Golden-dusk sugarcane clearing',
  schoolyard: 'Afternoon recess beneath Mayon',
  theater: 'Capiz lights on a wooden stage',
  kiln: 'Sunset at the pottery yard',
  spring: 'Morning mist over the washing stones',
  station: 'Last train through a rain-washed platform',
}

export type StageId = keyof typeof stageNames
export const stageIds = Object.keys(stageNames) as StageId[]
export const DEFAULT_STAGE = 'harbor'

export const stageOwners = {
  harbor: 'Dangal',
  market: 'Kiko',
  terraces: 'Tala',
  mill: 'Simo',
  plaza: 'Ines',
  courier: 'Lira',
  boatyard: 'Sela',
  forge: 'Belen',
  weavery: 'Mina',
  watchtower: 'Aris',
  saltpans: 'Tomas',
  canyon: 'Dalisay',
  beacon: 'Nardo',
  banyan: 'Pilar',
  canefield: 'Ramon',
  schoolyard: 'Pio', theater: 'Maya', kiln: 'Badong', spring: 'Nena', station: 'Isko',
} satisfies Record<StageId, FighterName>

export const stageRivals = {
  harbor: ['Dangal', 'Lira'],
  market: ['Kiko', 'Tomas'],
  terraces: ['Tala', 'Dalisay'],
  mill: ['Simo', 'Belen'],
  plaza: ['Ines', 'Kiko'],
  courier: ['Lira', 'Dangal'],
  boatyard: ['Sela', 'Tala'],
  forge: ['Belen', 'Sela'],
  weavery: ['Mina', 'Aris'],
  watchtower: ['Aris', 'Mina'],
  saltpans: ['Tomas', 'Nardo'],
  canyon: ['Dalisay', 'Simo'],
  beacon: ['Nardo', 'Pilar'],
  banyan: ['Pilar', 'Ramon'],
  canefield: ['Ramon', 'Ines'],
  schoolyard: ['Pio', 'Maya'],
  theater: ['Maya', 'Badong'],
  kiln: ['Badong', 'Nena'],
  spring: ['Nena', 'Isko'],
  station: ['Isko', 'Pio'],
} as const satisfies Record<StageId, readonly [FighterName, FighterName]>

export function homeStageFor(fighter: FighterName): StageId {
  return stageIds.find(stage => stageOwners[stage] === fighter)!
}

export type StageTwist = {
  title: string
  summary: string
  /** Multiplier on dash speed (1 = standard). */
  dashScale: number
  /** Symmetric inward wall inset in px on both left & right arena boundaries (0 = standard). */
  wallInset: number
  /** Multiplier on jump velocity (1 = standard). */
  jumpScale: number
  /** Bonus non-lethal chip damage on blocked heavy/guard-break strikes (0 = standard). */
  heavyBlockChip: number
  /** Bonus HP restored on a non-echo SALAG! perfect parry (0 = standard). */
  parryHeal: number
}

export const STANDARD_TWIST: StageTwist = {
  title: 'Standard',
  summary: 'Tournament-pure rules with no stage modifiers',
  dashScale: 1,
  wallInset: 0,
  jumpScale: 1,
  heavyBlockChip: 0,
  parryHeal: 0,
}

export const stageTwists: Record<StageId, StageTwist> = {
  schoolyard: { ...STANDARD_TWIST, title: 'High Kick', summary: '+8% jump lift and +4% dash speed', jumpScale: 1.08, dashScale: 1.04 },
  theater: { ...STANDARD_TWIST, title: 'Curtain Call', summary: 'Walls 36 px closer and +2 HP on parry', wallInset: 36, parryHeal: 2 },
  kiln: { ...STANDARD_TWIST, title: 'Fired Clay', summary: 'Walls 24 px closer and +1 heavy chip', wallInset: 24, heavyBlockChip: 1 },
  spring: { ...STANDARD_TWIST, title: 'Cool Current', summary: '+4% jump lift and +3 HP on parry', jumpScale: 1.04, parryHeal: 3 },
  station: { ...STANDARD_TWIST, title: 'Last Call', summary: '+8% dash speed and +1 heavy chip', dashScale: 1.08, heavyBlockChip: 1 },
  harbor: {
    title: 'Slick Pier',
    summary: '+16% dash momentum & farther wall slams',
    dashScale: 1.16,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 0,
  },
  market: {
    title: 'Tight Alley',
    summary: 'Narrower walls for fast close-quarters scrambles',
    dashScale: 1,
    wallInset: 56,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 0,
  },
  terraces: {
    title: 'Highland Gust',
    summary: '+10% jump lift for aerials and anti-airs',
    dashScale: 1,
    wallInset: 0,
    jumpScale: 1.10,
    heavyBlockChip: 0,
    parryHeal: 0,
  },
  mill: {
    title: 'Mill Heat',
    summary: 'Blocked heavy strikes deal +2 chip pressure',
    dashScale: 1,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 2,
    parryHeal: 0,
  },
  plaza: {
    title: 'Fiesta Crowd',
    summary: 'Perfect SALAG! parries restore +4 HP',
    dashScale: 1,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 4,
  },
  courier: {
    title: 'Tailwind Sprint',
    summary: '+10% dash speed & +6% jump lift for brisk road exchanges',
    dashScale: 1.10,
    wallInset: 0,
    jumpScale: 1.06,
    heavyBlockChip: 0,
    parryHeal: 0,
  },
  boatyard: {
    title: 'Timber Slip',
    summary: 'Compact slipway walls & +8% dash momentum',
    dashScale: 1.08,
    wallInset: 36,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 0,
  },
  forge: {
    title: 'Furnace Pressure',
    summary: 'Tighter hearth walls & +3 chip on blocked heavy strikes',
    dashScale: 1,
    wallInset: 24,
    jumpScale: 1,
    heavyBlockChip: 3,
    parryHeal: 0,
  },
  weavery: {
    title: 'Loom Cadence',
    summary: '+6% jump lift & +3 HP on perfect SALAG! parries',
    dashScale: 1,
    wallInset: 0,
    jumpScale: 1.06,
    heavyBlockChip: 0,
    parryHeal: 3,
  },
  watchtower: {
    title: 'High Parapet',
    summary: 'Narrow stone ledge & +3 HP on perfect SALAG! parries',
    dashScale: 1,
    wallInset: 42,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 3,
  },
  saltpans: {
    title: 'Salt Crust',
    summary: '+8% dash burst traction & +2 HP on SALAG! parry',
    dashScale: 1.08,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 2,
  },
  canyon: {
    title: 'Gorge Updraft',
    summary: '+6% jump lift & +2 HP on SALAG! parry',
    dashScale: 1,
    wallInset: 0,
    jumpScale: 1.06,
    heavyBlockChip: 0,
    parryHeal: 2,
  },
  beacon: {
    title: 'Gale Surge',
    summary: '+10% dash momentum & +2 blocked heavy chip',
    dashScale: 1.10,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 2,
    parryHeal: 0,
  },
  banyan: {
    title: 'Balete Shade',
    summary: '+10% dash speed & +3 HP on SALAG! parry',
    dashScale: 1.10,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 3,
  },
  canefield: {
    title: 'Harvest Wind',
    summary: '+12% dash burst & +2 HP on SALAG! parry',
    dashScale: 1.12,
    wallInset: 0,
    jumpScale: 1,
    heavyBlockChip: 0,
    parryHeal: 2,
  },
}

export function randomStage(random = Math.random): StageId {
  return stageIds[Math.floor(random() * stageIds.length)]
}
