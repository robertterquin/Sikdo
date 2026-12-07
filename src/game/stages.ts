export const stageNames = {
  harbor: 'Lumang Pantalan',
  market: 'Pamilihan sa Gabi',
  terraces: 'Hagdan ng Palayan',
  mill: 'Bakuran ng Gilingan',
  plaza: 'Plasa ng Bayan',
} as const

export const stageMoods: Record<StageId, string> = {
  harbor: 'Maulang takipsilim sa daungan',
  market: 'Pamilihang may ilaw-parol sa gabi',
  terraces: 'Maulap na bukang-liwayway sa bundok',
  mill: 'Ginintuang hapon sa gilingan ng tubo',
  plaza: 'Takipsilim ng pista sa plasa',
}

export type StageId = keyof typeof stageNames
export const stageIds = Object.keys(stageNames) as StageId[]
export const DEFAULT_STAGE = 'harbor'

export function randomStage(random = Math.random): StageId {
  return stageIds[Math.floor(random() * stageIds.length)]
}
