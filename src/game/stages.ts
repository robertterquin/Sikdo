export const stageNames = {
  harbor: 'Lumang Pantalan',
  market: 'Pamilihan sa Gabi',
  terraces: 'Hagdan ng Palayan',
  mill: 'Bakuran ng Gilingan',
  plaza: 'Plasa ng Bayan',
} as const

export const stageMoods: Record<StageId, string> = {
  harbor: 'Rainy dusk waterfront',
  market: 'Lantern-lit night market',
  terraces: 'Misty highland dawn',
  mill: 'Golden dusk sugar mill',
  plaza: 'Golden-hour fiesta square',
}

export type StageId = keyof typeof stageNames
export const stageIds = Object.keys(stageNames) as StageId[]
export const DEFAULT_STAGE = 'harbor'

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
    title: 'Forge Heat',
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
}

export function randomStage(random = Math.random): StageId {
  return stageIds[Math.floor(random() * stageIds.length)]
}
