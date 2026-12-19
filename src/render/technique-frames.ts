import type { Fighter } from '../game/combat'
import type { FighterName } from '../game/moves'
import type { Pose } from './art'
import type { Frame } from './komiks'
import belen from '../assets/fighters/belen-keys.webp'
import lira from '../assets/fighters/lira-keys.webp'
import dangal from '../assets/fighters/dangal-keys.webp'
import ines from '../assets/fighters/ines-keys.webp'
import sela from '../assets/fighters/sela-keys.webp'
import simo from '../assets/fighters/simo-keys.webp'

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
  Sela: {
    url: sela,
    first: { frame: [15, 365, 720, 962, 358], scaleHeight: 820 },
    second: { frame: [787, 51, 1521, 962, 1110], scaleHeight: 822 },
  },
  Simo: {
    url: simo,
    first: { frame: [43, 204, 861, 1000, 352], scaleHeight: 853 },
    second: { frame: [905, 16, 1555, 998, 1224], scaleHeight: 865 },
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
  if (move.throwDistance) {
    // Do not lift on a miss. Reverse throws turn around the existing frame-eight pivot.
    if (pose === 'windup' && until <= 6) return first
    if (pose === 'strike') return first
    if (pose === 'recover' && attack.contact === 'hit' && age - move.startup < 12) return second
  }
  if (move.finisher?.rising || move.rising) {
    // Carry the low drawing into the confirmed branch before the mallet rises.
    if (pose === 'windup' && (move.rising || until <= 4)) return first
    if (pose === 'strike' || (pose === 'recover' && recovery < 6)) return move.rising ? second : first
  }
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
