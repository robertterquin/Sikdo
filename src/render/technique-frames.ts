import type { Fighter } from '../game/combat'
import type { FighterName } from '../game/moves'
import type { Pose } from './art'
import type { Frame } from './komiks'
import belen from '../assets/fighters/belen-keys.webp'

type Cel = { frame: Frame; scaleHeight: number }
type Sheet = { url: string; first: Cel; second: Cel }

// Keep the standing reference separate from the crop. A low sweep must stay
// low, and an overhead weapon must not shrink the body beneath it.
export const techniqueSheets: Partial<Record<FighterName, Sheet>> = {
  Belen: {
    url: belen,
    first: { frame: [39, 15, 759, 1006, 357], scaleHeight: 850 },
    second: { frame: [782, 160, 1464, 1006, 1118], scaleHeight: 850 },
  },
}

// Sample only simulation time. A frozen contact, replay or rollback lands
// on the same drawing, even when the display skips or repeats a frame.
export function techniqueFrameFor(fighter: Fighter, pose: Pose): Cel | undefined {
  const sheet = techniqueSheets[fighter.name]
  if (!sheet) return
  const { first, second } = sheet
  const attack = fighter.attack
  if (!attack || attack.age < 0) return
  const { age, move } = attack
  const until = move.startup - age
  const recovery = age - move.startup - move.active
  if (move.signaturePose === 'forge-slam') {
    if (pose === 'windup' && until <= 5) return first
    if (pose === 'recover' && recovery >= 7 && recovery < 19) return second
  }
}
