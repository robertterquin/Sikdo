import type { Fighter } from '../game/combat'
import { byFighter, illustration } from '../expansion/illustrations'
import { newcomer, type CombatName } from '../expansion/combatants'
import type { Pose } from './art'
import type { Frame } from './komiks'
import belen from '../assets/fighters/belen-keys.webp'
import lira from '../assets/fighters/lira-keys.webp'
import dangal from '../assets/fighters/dangal-keys.webp'
import ines from '../assets/fighters/ines-keys.webp'
import sela from '../assets/fighters/sela-keys.webp'
import simo from '../assets/fighters/simo-keys.webp'
import kiko from '../assets/fighters/kiko-keys.webp'
import dalisay from '../assets/fighters/dalisay-keys.webp'
import mina from '../assets/fighters/mina-keys.webp'
import aris from '../assets/fighters/aris-keys.webp'
import tala from '../assets/fighters/tala-keys.webp'
import pilar from '../assets/fighters/pilar-keys.webp'
import tomas from '../assets/fighters/tomas-keys.webp'
import nardo from '../assets/fighters/nardo-keys.webp'
import ramon from '../assets/fighters/ramon-keys.webp'

type Cel = { frame: Frame; scaleHeight: number }
type Sheet = { url: string; first: Cel; second: Cel }

// Keep the standing reference separate from the crop. A low sweep must stay
// low, and an overhead weapon must not shrink the body beneath it.
export const techniqueSheets: Record<CombatName, Sheet> = {
  ...byFighter(name => {
    const { url, scaleHeight, frames } = illustration(name).signature
    return { url, first: { frame: frames.specialWindup, scaleHeight }, second: { frame: frames.specialContact, scaleHeight } }
  }),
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
  Kiko: {
    url: kiko,
    first: { frame: [18, 156, 766, 933, 357], scaleHeight: 785 },
    second: { frame: [786, 159, 1524, 933, 1155], scaleHeight: 785 },
  },
  Dalisay: {
    url: dalisay,
    first: { frame: [26, 131, 714, 939, 388], scaleHeight: 830 },
    second: { frame: [734, 168, 1490, 941, 1066], scaleHeight: 832 },
  },
  Mina: {
    url: mina,
    first: { frame: [43, 312, 561, 907, 271], scaleHeight: 867 },
    second: { frame: [591, 298, 1522, 907, 976], scaleHeight: 864 },
  },
  Aris: {
    url: aris,
    first: { frame: [52, 164, 553, 930, 300], scaleHeight: 772 },
    second: { frame: [625, 180, 1521, 937, 1018], scaleHeight: 777 },
  },
  Tala: {
    url: tala,
    first: { frame: [14, 119, 784, 688, 352, 671], scaleHeight: 730 },
    second: { frame: [876, 132, 1480, 921, 1110, 675], scaleHeight: 768 },
  },
  Pilar: {
    url: pilar,
    first: { frame: [68, 238, 662, 960, 370], scaleHeight: 942 },
    second: { frame: [785, 64, 1517, 803, 1120, 801], scaleHeight: 921 },
  },
  Tomas: {
    url: tomas,
    first: { frame: [32, 191, 635, 908, 328], scaleHeight: 765 },
    second: { frame: [674, 253, 1516, 902, 1031], scaleHeight: 774 },
  },
  Nardo: {
    url: nardo,
    first: { frame: [38, 32, 760, 996, 327], scaleHeight: 849 },
    second: { frame: [806, 204, 1481, 995, 1074], scaleHeight: 853 },
  },
  Ramon: {
    url: ramon,
    first: { frame: [18, 237, 725, 913, 335], scaleHeight: 850 },
    second: { frame: [758, 188, 1558, 913, 1149], scaleHeight: 859 },
  },
}

// Sample only simulation time. A frozen contact, replay or rollback lands
// on the same drawing, even when the display skips or repeats a frame.
export function techniqueFrameFor(fighter: Fighter, pose: Pose, tightening = false): Cel | undefined {
  if (newcomer(fighter.name)) return // attackDrawing selects both skills and their branches.
  const sheet = techniqueSheets[fighter.name]
  const { first, second } = sheet
  const attack = fighter.attack
  // The catch is on the rival and can outlast the cast at long range.
  if (fighter.name === 'Kiko' && tightening &&
    (pose === 'ready' || (pose === 'recover' && attack?.move.skillVfx === 'net'))) return second
  if (fighter.name === 'Tala' && !attack && pose === 'jump' && fighter.lift > 0
    && typeof fighter.airStep === 'number' && fighter.airStep > 0) return first
  if (!attack || attack.age < 0) return
  const { age, move } = attack
  const until = move.startup - age
  const recovery = age - move.startup - move.active
  if (move.skillVfx === 'salt' && move.projectile) {
    if (pose === 'windup' && age >= 2) return first
    if (pose === 'strike' || (pose === 'recover' && recovery < 14)) return second
  }
  if (move.aftershock) {
    if (pose === 'windup' && until <= 5) return first
    if (pose === 'recover' && recovery >= 6 && recovery < move.recovery - 2) return second
  }
  if (move.skillVfx === 'bahi' && !move.signaturePose && !move.counterStance) {
    if (pose === 'strike' || (pose === 'recover' && recovery < 6)) return move.guard === 'low' ? first : second
  }
  if (move.signaturePose === 'terrace-dive' && attack.airborne && pose === 'windup' && until <= 5) return second
  if (move.decoy) {
    if (pose === 'windup' && fighter.lift <= 22) return first
    if (!move.damage && fighter.lift > 0 && (pose === 'windup' || pose === 'strike')) return second
    if (pose === 'recover' && recovery < 6) return first
  }
  if (move.trap) {
    if (pose === 'windup') return first
    if (pose === 'strike' || (pose === 'recover' && recovery < 7)) return second
    if (pose === 'recover' && recovery < move.recovery - 4) return first
  }
  if (move.counterStance?.sidestep) {
    if (pose === 'windup') return first
    // A successful counter skips directly to recovery.
    if (pose === 'strike' || (pose === 'recover' && recovery < 7)) return second
  }
  if (move.skillVfx === 'net' && pose === 'windup' && until <= 5) return first
  if (move.skillVfx === 'rope' && move.pullDistance && attack.contact === 'hit'
    && (pose === 'strike' || pose === 'recover') && age - move.startup >= 2 && recovery < 9) {
    return attack.selfPull ? second : first
  }
  if (move.throwDistance) {
    // Hold the reaching grab through hitstop; once confirmed into recovery, show the lift.
    if (pose === 'windup' && until <= 6) return first
    if (pose === 'strike') return first
    if (pose === 'recover' && attack.contact === 'hit' && age - move.startup < 12) return second
  }
  if (move.finisher?.rising || move.rising) {
    // Carry the low drawing into the confirmed branch before the mallet rises.
    if (pose === 'windup' && (move.rising || until <= 10)) return first
    if (pose === 'strike' || (pose === 'recover' && recovery < 13)) return move.rising ? second : first
  }
  if (move.signaturePose === 'courier-cast') {
    if (pose === 'windup' && until <= 5) return first
    // The airborne baton belongs to the projectile. Follow through empty-handed.
    if (pose === 'recover' && recovery >= 3 && recovery < 19) return second
  }
  if (move.skillVfx === 'wave' && move.projectile) {
    if (pose === 'windup') return first
    if (pose === 'strike' || (pose === 'recover' && recovery < move.recovery - 4)) return second
  }
  if (move.beat) {
    if (pose === 'windup' && age >= move.beat.open) return first
    if (pose === 'recover' && recovery >= 5 && recovery < 16) return second
  }
  if (move.signaturePose === 'forge-slam') {
    if (pose === 'windup' && until <= 5) return first
    if (pose === 'recover' && recovery >= 6 && recovery < 19) return second
  }
}
