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
  mill: 'Sunlit sugar mill courtyard',
  plaza: 'Golden-hour fiesta square',
}

export type StageId = keyof typeof stageNames
export const stageIds = Object.keys(stageNames) as StageId[]
export const DEFAULT_STAGE = 'harbor'

export function randomStage(random = Math.random): StageId {
  return stageIds[Math.floor(random() * stageIds.length)]
}
