import type { Fighter } from '../game/combat'
import type { FighterName } from '../game/moves'
import type { Pose } from './art'
import type { Frame } from './komiks'
import belen from '../assets/fighters/belen-keys.webp'
import lira from '../assets/fighters/lira-keys.webp'
import dangal from '../assets/fighters/dangal-keys.webp'
import ines from '../assets/fighters/ines-keys.webp'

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
  Lira: {
    url: lira,
    first: { frame: [19, 81, 735, 967, 369], scaleHeight: 797 },
    second: { frame: [792, 176, 1513, 967, 1143], scaleHeight: 797 },
  },
  Dangal: {
    url: dangal,
    first: { frame: [29, 45, 750, 994, 390], scaleHeight: 800 },
    second: { frame: [801, 334, 1567, 994, 1163], scaleHeight: 805 },
  },
  Ines: {
    url: ines,
    first: { frame: [33, 9, 674, 1010, 343], scaleHeight: 884 },
    second: { frame: [791, 140, 1503, 1010, 1132], scaleHeight: 875 },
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
  if (move.signaturePose === 'courier-cast') {
    if (pose === 'windup' && until <= 5) return first
    // The airborne baton belongs to the projectile. Follow through empty-handed.
    if (pose === 'recover' && recovery >= 3 && recovery < 19) return second
  }
  if (move.skillVfx === 'wave' && move.projectile) {
    if (pose === 'windup' && age >= 5) return first
    if (pose === 'strike' || (pose === 'recover' && recovery < 12)) return second
  }
  if (move.beat) {
    if (pose === 'windup' && age >= move.beat.open) return first
    if (pose === 'recover' && recovery >= 5 && recovery < 16) return second
  }
  if (move.signaturePose === 'forge-slam') {
    if (pose === 'windup' && until <= 5) return first
    if (pose === 'recover' && recovery >= 7 && recovery < 19) return second
  }
}
