import { arena, type Fighter } from '../game/combat'
import { fighters, type FighterName, type GuardType } from '../game/moves'
import type { Pose } from './art'
import liraUrl from '../assets/fighters/lira-komiks.webp'
import dangalUrl from '../assets/fighters/dangal-komiks.webp'
import liraShowcaseUrl from '../assets/fighters/lira-showcase.webp'
import dangalShowcaseUrl from '../assets/fighters/dangal-showcase.webp'
import selaUrl from '../assets/fighters/sela-komiks.webp'
import simoUrl from '../assets/fighters/simo-komiks.webp'
import inesUrl from '../assets/fighters/ines-komiks.webp'
import selaShowcaseUrl from '../assets/fighters/sela-showcase.webp'
import simoShowcaseUrl from '../assets/fighters/simo-showcase.webp'
import inesShowcaseUrl from '../assets/fighters/ines-showcase.webp'
import echoShowcaseUrl from '../assets/fighters/lira-echo-showcase.webp'

export type Frame = [left: number, top: number, right: number, bottom: number, footCenter: number]
export type Sprite = 'ready' | 'step' | 'crouch' | 'jump' | 'guard' | 'hurt' | `windup-${GuardType}` | `strike-${GuardType}`

export type MultiFrameClip = {
  /** Image sheet containing the animation frames (loaded lazily via Vite asset URL). */
  sheet: HTMLImageElement
  /** Ordered frames [left, top, right, bottom, footCenter] in source sheet pixels. */
  frames: readonly Frame[]
  /** Playback cadence: time-driven FPS for idle/stance loops, or stride-driven distance sync for walk cycles. */
  mode: 'time' | 'stride'
  /** Frames per second when mode === 'time', or full cycle distance in arena pixels when mode === 'stride'. */
  rate: number
}

export type ClipSlot = 'idle' | 'walk'

const frames: Record<FighterName, Record<Sprite, Frame>> = {
  Lira: {
    ready: [63, 20, 310, 317, 186],
    step: [465, 11, 683, 316, 566],
    crouch: [830, 114, 1066, 316, 948],
    jump: [1219, 16, 1418, 234, 1297],
    guard: [50, 353, 310, 654, 180],
    hurt: [440, 368, 693, 654, 578],
    'windup-mid': [777, 388, 1052, 649, 934],
    'strike-mid': [1181, 378, 1521, 654, 1317],
    'windup-low': [45, 727, 279, 1004, 162],
    'strike-low': [382, 794, 770, 1001, 520],
    'windup-overhead': [814, 689, 1081, 1003, 949],
    'strike-overhead': [1150, 751, 1491, 1003, 1274],
  },
  Dangal: {
    ready: [34, 34, 313, 335, 168],
    step: [407, 28, 656, 337, 523],
    crouch: [770, 117, 1041, 331, 896],
    jump: [1142, 19, 1400, 258, 1209],
    guard: [28, 385, 302, 704, 165],
    hurt: [392, 402, 665, 704, 515],
    'windup-mid': [709, 413, 1014, 703, 867],
    'strike-mid': [1076, 409, 1444, 702, 1225],
    'windup-low': [16, 802, 305, 1069, 160],
    'strike-low': [349, 852, 715, 1068, 517],
    'windup-overhead': [735, 739, 1033, 1069, 891],
    'strike-overhead': [1105, 795, 1435, 1069, 1226],
  },
  Sela: {
    ready: [72, 12, 288, 352, 173],
    step: [435, 13, 646, 354, 545],
    crouch: [795, 94, 1015, 352, 899],
    jump: [1130, 12, 1412, 251, 1238],
    guard: [68, 374, 285, 713, 176],
    hurt: [401, 375, 645, 714, 550],
    'windup-mid': [773, 380, 1042, 709, 898],
    'strike-mid': [1125, 380, 1433, 711, 1252],
    'windup-low': [35, 824, 305, 1076, 155],
    'strike-low': [382, 832, 687, 1075, 505],
    'windup-overhead': [780, 727, 1038, 1076, 909],
    'strike-overhead': [1119, 798, 1419, 1076, 1240],
  },
  Simo: {
    ready: [44, 21, 324, 352, 182],
    step: [407, 24, 676, 351, 537],
    crouch: [756, 94, 1062, 354, 875],
    jump: [1128, 5, 1416, 266, 1235],
    guard: [33, 370, 326, 711, 179],
    hurt: [431, 378, 667, 710, 522],
    'windup-mid': [736, 384, 1061, 708, 889],
    'strike-mid': [1090, 387, 1436, 706, 1243],
    'windup-low': [35, 812, 308, 1077, 171],
    'strike-low': [363, 827, 696, 1073, 508],
    'windup-overhead': [737, 724, 1086, 1076, 911],
    'strike-overhead': [1086, 799, 1426, 1076, 1242],
  },
  Ines: {
    ready: [60, 19, 272, 356, 164],
    step: [434, 22, 640, 355, 542],
    crouch: [802, 89, 1018, 354, 896],
    jump: [1132, 16, 1432, 272, 1248],
    guard: [61, 377, 278, 707, 169],
    hurt: [395, 382, 637, 707, 528],
    'windup-mid': [777, 382, 1032, 704, 889],
    'strike-mid': [1121, 389, 1434, 707, 1252],
    'windup-low': [45, 810, 293, 1069, 154],
    'strike-low': [374, 828, 687, 1071, 497],
    'windup-overhead': [772, 730, 1045, 1075, 900],
    'strike-overhead': [1122, 788, 1424, 1074, 1245],
  },
}

function loadArt(url: string) {
  if (typeof Image === 'undefined') return null
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  return image
}

const sheets: Record<FighterName, HTMLImageElement | null> = {
  Lira: loadArt(liraUrl),
  Dangal: loadArt(dangalUrl),
  Sela: loadArt(selaUrl),
  Simo: loadArt(simoUrl),
  Ines: loadArt(inesUrl),
}

const showcase = {
  Lira: { image: loadArt(liraShowcaseUrl), frame: frames.Lira.guard, anchorX: .50, anchorY: .992 },
  Dangal: { image: loadArt(dangalShowcaseUrl), frame: frames.Dangal.ready, anchorX: .48, anchorY: .992 },
  Sela: { image: loadArt(selaShowcaseUrl), frame: frames.Sela.ready, anchorX: .46, anchorY: .997 },
  Simo: { image: loadArt(simoShowcaseUrl), frame: frames.Simo.ready, anchorX: .48, anchorY: .996 },
  Ines: { image: loadArt(inesShowcaseUrl), frame: frames.Ines.ready, anchorX: .50, anchorY: .997 },
}
const showcaseEcho = { image: loadArt(echoShowcaseUrl), frame: frames.Lira['strike-mid'], anchorX: .40, anchorY: .988 }
const echoes = new Map<Frame | HTMLImageElement, HTMLCanvasElement>()
const spritePadding = 3

/**
 * Registry for multi-frame drawn animation sheets (e.g. 6-frame idle loops & 6-frame walk cycles).
 * Drop in new sheets here once generated; fighters without a registered clip fall back cleanly
 * to their single-frame komiks keyframe with zero distortion.
 */
const multiFrameClips: Partial<Record<FighterName, Partial<Record<ClipSlot, MultiFrameClip>>>> = {}

export function registerMultiFrameClip(name: FighterName, slot: ClipSlot, clip: MultiFrameClip) {
  multiFrameClips[name] ??= {}
  multiFrameClips[name]![slot] = clip
}

export function clearMultiFrameClips(name?: FighterName) {
  if (name) delete multiFrameClips[name]
  else {
    for (const key of Object.keys(multiFrameClips) as FighterName[]) delete multiFrameClips[key]
  }
}

/** Selects the active frame index for a time-driven (idle) or stride-driven (walk) multi-frame clip. */
export function selectClipFrameIndex(
  frameCount: number,
  mode: 'time' | 'stride',
  rate: number,
  timeSeconds: number,
  strideDistance: number,
  phaseOffset = 0,
  reverse = false,
): number {
  if (frameCount <= 1 || rate <= 0) return 0
  const raw = mode === 'stride'
    ? (strideDistance / rate) * frameCount
    : (timeSeconds + phaseOffset) * rate
  const wrapped = ((Math.floor(raw) % frameCount) + frameCount) % frameCount
  return reverse ? (frameCount - 1 - wrapped) : wrapped
}

function activeClipFor(fighter: Fighter, pose: Pose, reduced: boolean): { clip: MultiFrameClip; slot: ClipSlot } | null {
  if (reduced) return null
  const registry = multiFrameClips[fighter.name]
  if (!registry) return null

  const walking = fighter.walking && fighter.footwork?.phase === 'gait' && (pose === 'ready' || pose === 'step')
  if (walking && registry.walk && registry.walk.frames.length > 1) {
    return { clip: registry.walk, slot: 'walk' }
  }
  const standingIdle = pose === 'ready' && !fighter.walking && !fighter.dash && !fighter.attack && fighter.lift === 0
  if (standingIdle && registry.idle && registry.idle.frames.length > 1) {
    return { clip: registry.idle, slot: 'idle' }
  }
  return null
}

function spriteFor(fighter: Fighter, pose: Pose): Sprite {
  if (fighter.attack && fighter.attack.age < 0) return fighter.attack.airborne ? 'jump' : 'ready'
  if (pose === 'strike' || pose === 'windup') {
    if (fighter.attack?.move.trajectory === 'antiAir') return 'windup-overhead'
    return `${pose}-${fighter.attack?.move.guard ?? 'mid'}`
  }
  return pose === 'recover' ? 'ready' : pose
}

function tintEcho(sheet: HTMLImageElement, key: Frame | HTMLImageElement, x: number, y: number, w: number, h: number) {
  const existing = echoes.get(key)
  if (existing) return existing
  const sprite = document.createElement('canvas')
  sprite.width = w
  sprite.height = h
  const ctx = sprite.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(sheet, x, y, w, h, 0, 0, w, h)
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = '#c6a1fcba'
  ctx.fillRect(0, 0, w, h)
  echoes.set(key, sprite)
  return sprite
}

export function drawKomiksShowcase(
  ctx: CanvasRenderingContext2D, fighter: Fighter, figureScale: number, ghost: boolean,
) {
  const { image, frame, anchorX, anchorY } = ghost ? showcaseEcho : showcase[fighter.name]
  if (!image || !image.complete || !image.naturalWidth) return false

  // Match the sprite's stage height and foot anchor when loading the larger illustration.
  const ready = frames[fighter.name].ready
  const height = fighters[fighter.name].height * (frame[3] - frame[1]) / (ready[3] - ready[1]) * figureScale
  const width = height * image.naturalWidth / image.naturalHeight
  const source = ghost ? tintEcho(image, image, 0, 0, image.naturalWidth, image.naturalHeight) ?? image : image
  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift)
  ctx.scale(fighter.facing, 1)
  ctx.drawImage(source, -width * anchorX, -height * anchorY, width, height)
  ctx.restore()
  return true
}

export function drawKomiksFighter(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  pose: Pose,
  ghost: boolean,
  figureScale: number,
  lean: number,
  heightScale: number,
  widthScale: number,
  offset: number,
  tilt = 0,
  liftOffset = 0,
  blendPose: Pose | null = null,
  blendAlpha = 0,
  timeSeconds = 0,
  phaseOffset = 0,
  reduced = false,
) {
  const baseSheet = sheets[fighter.name]
  if (!baseSheet || !baseSheet.complete || !baseSheet.naturalWidth) {
    return drawKomiksShowcase(ctx, fighter, figureScale, false)
  }

  const ready = frames[fighter.name].ready
  const baseScale = fighters[fighter.name].height / (ready[3] - ready[1]) * figureScale

  const drawSingleFrame = (
    sourceSheet: HTMLImageElement,
    frame: Frame,
    scale: number,
    alphaMultiplier = 1,
  ) => {
    const [x, y, endX, bottom, footCenter] = frame
    const sx = Math.max(0, x - spritePadding)
    const sy = Math.max(0, y - spritePadding)
    const w = Math.min(sourceSheet.naturalWidth - sx, endX - x + spritePadding * 2)
    const h = Math.min(sourceSheet.naturalHeight - sy, bottom - y + spritePadding * 2)
    const left = (sx - footCenter) * scale
    const top = (sy - bottom) * scale
    const tinted = ghost ? tintEcho(sourceSheet, frame, sx, sy, w, h) : null
    if (alphaMultiplier < 1) ctx.globalAlpha *= alphaMultiplier
    if (tinted) {
      ctx.drawImage(tinted, left, top, w * scale, h * scale)
    } else {
      ctx.drawImage(sourceSheet, sx, sy, w, h, left, top, w * scale, h * scale)
    }
  }

  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift - liftOffset)
  if (tilt) ctx.rotate(tilt)
  ctx.transform(widthScale, 0, lean, heightScale, offset, 0)
  ctx.scale(fighter.facing, 1)

  const clipMatch = !ghost ? activeClipFor(fighter, pose, reduced) : null
  if (clipMatch && clipMatch.clip.sheet.complete && clipMatch.clip.sheet.naturalWidth) {
    const { clip, slot } = clipMatch
    const walkDistance = fighter.footwork ? Math.max(0, fighter.stride - fighter.footwork.origin) : fighter.stride
    const walkingBackward = slot === 'walk' && Boolean(fighter.footwork && fighter.footwork.direction !== fighter.facing)
    const idx = selectClipFrameIndex(
      clip.frames.length, clip.mode, clip.rate, timeSeconds, walkDistance, phaseOffset, walkingBackward,
    )
    const clipRef = clip.frames[0]
    const clipScale = fighters[fighter.name].height / (clipRef[3] - clipRef[1]) * figureScale
    drawSingleFrame(clip.sheet, clip.frames[idx], clipScale)
  } else {
    const primaryFrame = frames[fighter.name][spriteFor(fighter, pose)]
    drawSingleFrame(baseSheet, primaryFrame, baseScale, blendPose && blendAlpha > .01 ? 1 - blendAlpha * .45 : 1)
    if (blendPose && blendAlpha > .01) {
      ctx.save()
      drawSingleFrame(baseSheet, frames[fighter.name][spriteFor(fighter, blendPose)], baseScale, blendAlpha)
      ctx.restore()
    }
  }

  ctx.restore()
  return true
}
