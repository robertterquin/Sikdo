import type { Frame, Sprite } from '../render/komiks'

// Keep the ready art at selection resolution. The portrait is a source crop,
// never a second, downsampled copy. All other drawings use the renderer's
// exclusive right/bottom edges and absolute foot pivots in sheet pixels.
export const poses = {
  showcase: ['showcase', 'portrait'],
  walk: ['walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6'],
  stance: ['ready', 'step', 'crouch', 'jump', 'guard', 'hurt'],
  combat: ['windup-mid', 'strike-mid', 'windup-low', 'strike-low', 'windup-overhead', 'strike-overhead'],
  signature: ['abilityWindup', 'abilityContact', 'specialWindup', 'specialContact'],
} as const

export type Sheet = keyof typeof poses
export type SheetData<K extends Sheet> = {
  url: string
  size: readonly [number, number]
  // Standing reference per sheet. Never stretch a crouch to standing height.
  scaleHeight: number
  frames: Record<typeof poses[K][number], Frame>
}
export type FighterArt = { [K in Sheet]: SheetData<K> }

export function combatDrawing(art: FighterArt, pose: Sprite) {
  const frames: Record<Sprite, Frame> = { ...art.stance.frames, ...art.combat.frames }
  const sheet = Object.hasOwn(art.stance.frames, pose) ? 'stance' : 'combat'
  return { sheet, frame: frames[pose], scaleHeight: art[sheet].scaleHeight } as const
}
