import type { MoveId } from '../game/moves'
import type { NewFighter } from './catalog'

// Separate move intent from hit detection. A replay needs the same branch
// from the same input and fighter state, independent of animation timing.
type Skill = Extract<MoveId, 'ability' | 'special'>
export const techniques = {
  Pio: { ability: 'Saló', special: 'Sipa sa Ere', passive: 'Momentum', sukdulan: 'Huling Sipa' },
  Maya: { ability: 'Bukás', special: 'Tiklop', passive: 'Graceful Step', sukdulan: 'Huling Yugto' },
  Badong: { ability: 'Gulong', special: 'Basag', passive: 'Hardened Clay', sukdulan: 'Lakas ng Lupa' },
  Nena: { ability: 'Piga', special: 'Baligtad', passive: 'Firm Grip', sukdulan: 'Buhos ng Talon' },
  Isko: { ability: 'Abante', special: 'Preno', passive: 'Full Steam', sukdulan: 'Huling Biyahe' },
} as const satisfies Record<NewFighter, Record<Skill | 'passive' | 'sukdulan', string>>

// Conditional move data shared by combat and the command list.
export const sipaShots = {
  volley: { startup: 6, damage: 9, reach: 405, recovery: 16 },
  spike: { startup: 11, damage: 15, reach: 260, recovery: 22 },
}
export const catchMid = { window: 7, boosted: 10, damage: 15, reach: 78 }
export const rushTiming = { brakeFrom: 4, brakeThrough: 16, fullSteamDistance: 80, bonus: 4 }

export type SkillState =
  | { name: 'Pio'; sipa: 'held' | 'rising' | 'falling' }
  | { name: 'Maya'; deflected: boolean }
  | { name: 'Badong'; lid: 'held' | 'rolling' | 'broken' }
  | { name: 'Nena' }
  | { name: 'Isko'; rushing: boolean }

// null means this resource is unavailable. The caller must not spend a turn.
export function skillIntent(state: SkillState, input: Skill) {
  const primary = input === 'ability'
  switch (state.name) {
    case 'Pio':
      if (!primary) return state.sipa === 'held' ? 'kick' : 'spike'
      if (state.sipa === 'falling') return null
      return state.sipa === 'held' ? 'toss' : 'volley'
    case 'Maya':
      if (primary) return 'deflect'
      return state.deflected ? 'extendedThrust' : 'thrust'
    case 'Badong':
      if (state.lid !== 'held') return null
      return primary ? 'roll' : 'shatter'
    case 'Nena':
      return primary ? 'wring' : 'catchMid'
    case 'Isko':
      if (state.rushing) return primary ? null : 'brake'
      return primary ? 'rush' : 'lanternSwing'
  }
}
