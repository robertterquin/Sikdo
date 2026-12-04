export const stageNames = {
  harbor: 'Lumang Pantalan',
  market: 'Pamilihan sa Gabi',
  terraces: 'Hagdan ng Palayan',
  mill: 'Bakuran ng Gilingan',
  plaza: 'Plasa ng Bayan',
} as const

export type StageId = keyof typeof stageNames
export const stageIds = Object.keys(stageNames) as StageId[]
export const DEFAULT_STAGE = 'harbor'

export function randomStage(random = Math.random): StageId {
  return stageIds[Math.floor(random() * stageIds.length)]
}
