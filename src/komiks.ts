import { arena, type Fighter } from './combat'
import { fighters, type FighterName, type GuardType } from './moves'
import type { Pose } from './art'
import { camera } from './resolution'
import harborUrl from './assets/lumang-pantalan-komiks.webp'
import liraUrl from './assets/lira-komiks.webp'
import dangalUrl from './assets/dangal-komiks.webp'
import liraShowcaseUrl from './assets/lira-showcase.webp'
import dangalShowcaseUrl from './assets/dangal-showcase.webp'
import echoShowcaseUrl from './assets/lira-echo-showcase.webp'

type Frame = [left: number, top: number, right: number, bottom: number, footCenter: number]
type Sprite = 'ready' | 'step' | 'crouch' | 'jump' | 'guard' | 'hurt' | `windup-${GuardType}` | `strike-${GuardType}`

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
}

function loadArt(url: string) {
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  return image
}

const harbor = loadArt(harborUrl)
const sheets = { Lira: loadArt(liraUrl), Dangal: loadArt(dangalUrl) }
const showcase = {
  Lira: { image: loadArt(liraShowcaseUrl), frame: frames.Lira.guard, anchorX: .50, anchorY: .992 },
  Dangal: { image: loadArt(dangalShowcaseUrl), frame: frames.Dangal.ready, anchorX: .48, anchorY: .992 },
}
const showcaseEcho = { image: loadArt(echoShowcaseUrl), frame: frames.Lira['strike-mid'], anchorX: .40, anchorY: .988 }
const echoes = new Map<Frame | HTMLImageElement, HTMLCanvasElement>()
const spritePadding = 3

export function drawKomiksHarbor(ctx: CanvasRenderingContext2D) {
  if (!harbor.complete || !harbor.naturalWidth) return false

  ctx.drawImage(harbor, 0, 0, camera.width, camera.height)
  return true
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

export function drawKomiksShowcase(ctx: CanvasRenderingContext2D, fighter: Fighter, figureScale: number, ghost: boolean) {
  const { image, frame, anchorX, anchorY } = ghost ? showcaseEcho : showcase[fighter.name]
  if (!image.complete || !image.naturalWidth) return false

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
  ctx: CanvasRenderingContext2D, fighter: Fighter, pose: Pose, ghost: boolean, figureScale: number,
  lean: number, heightScale: number,
) {
  const sheet = sheets[fighter.name]
  if (!sheet.complete || !sheet.naturalWidth) return false

  const frame = frames[fighter.name][spriteFor(fighter, pose)]
  const [x, y, endX, bottom, footCenter] = frame
  const w = endX - x + spritePadding * 2
  const h = bottom - y + spritePadding * 2
  const ready = frames[fighter.name].ready
  const scale = fighters[fighter.name].height / (ready[3] - ready[1]) * figureScale
  const left = (x - footCenter - spritePadding) * scale
  const top = (y - bottom - spritePadding) * scale
  const tinted = ghost ? tintEcho(sheet, frame, x - spritePadding, y - spritePadding, w, h) : null

  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift)
  ctx.transform(1, 0, lean, heightScale, 0, 0)
  ctx.scale(fighter.facing, 1)
  if (tinted) {
    ctx.drawImage(tinted, left, top, w * scale, h * scale)
  } else {
    ctx.drawImage(sheet, x - spritePadding, y - spritePadding, w, h, left, top, w * scale, h * scale)
  }
  ctx.restore()
  return true
}
