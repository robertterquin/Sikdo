import { arena, type Fighter } from '../game/combat'
import { fighters, type FighterName, type GuardType } from '../game/moves'
import type { Pose } from './art'
import { ZERO_ARTICULATION, type BodyArticulation } from './fighter-motion'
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
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  return image
}

const sheets = {
  Lira: loadArt(liraUrl), Dangal: loadArt(dangalUrl), Sela: loadArt(selaUrl), Simo: loadArt(simoUrl), Ines: loadArt(inesUrl),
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

const GRID_COLS = 6
const GRID_ROWS = 18
const gridDx = new Float32Array((GRID_COLS + 1) * (GRID_ROWS + 1))
const gridDy = new Float32Array((GRID_COLS + 1) * (GRID_ROWS + 1))

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function bell(x: number, center: number, radius: number) {
  const d = Math.abs(x - center) / radius
  if (d >= 1) return 0
  const inv = 1 - d
  return inv * inv * (3 - 2 * inv)
}

function hasArticulation(body: BodyArticulation) {
  return Math.abs(body.hipX) + Math.abs(body.hipDrop) + Math.abs(body.torsoX) + Math.abs(body.torsoBob)
    + Math.abs(body.headX) + Math.abs(body.leadHandX) + Math.abs(body.leadHandY) + Math.abs(body.hairWave)
    + Math.abs(body.clothWave) > .05
}

/**
 * Deforms a fighter sprite through a continuous 6x18 anatomical mesh so feet remain glued to
 * the arena floor while knees flex, hips weave, shoulders roll, head stabilizes, weapons pump,
 * and hair/headbands/cloth flutter with zero double-exposure or cut seams.
 */
function drawArticulatedSprite(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcX: number,
  srcY: number,
  srcW: number,
  srcH: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  body: BodyArticulation,
  scale: number,
) {
  if (!hasArticulation(body)) {
    ctx.drawImage(source, srcX, srcY, srcW, srcH, destX, destY, destW, destH)
    return
  }

  const stride = GRID_COLS + 1
  for (let r = 0; r <= GRID_ROWS; r++) {
    const v = r / GRID_ROWS // 0 = top of head, 1 = soles on floor
    // Feet at v >= 0.94 stay 100% locked to the ground; knees flex cleanly between 0.94 and 0.48.
    const aboveFeet = smoothstep(.96, .52, v)
    const hipW = bell(v, .55, .36) * aboveFeet
    const torsoW = smoothstep(.62, .28, v) * (1 - smoothstep(.18, .08, v) * .55)
    const headVertW = smoothstep(.25, .11, v)
    const leadVertW = bell(v, .35, .28)
    const rearVertW = bell(v, .52, .24)
    const hairVertW = smoothstep(.34, .06, v)
    const clothVertW = bell(v, .58, .20)

    for (let c = 0; c <= GRID_COLS; c++) {
      const u = c / GRID_COLS // 0 = rear/hair/back limb, 1 = front/lead hand/weapon
      const headHorizW = bell(u, .52, .28)
      const leadHorizW = smoothstep(.56, .92, u)
      const rearHorizW = smoothstep(.40, .06, u)
      const hairHorizW = smoothstep(.46, .08, u)
      const clothHorizW = bell(u, .44, .32)

      const headW = headVertW * headHorizW
      const leadW = leadVertW * leadHorizW
      const rearW = rearVertW * rearHorizW
      const hairW = hairVertW * hairHorizW
      const clothW = clothVertW * clothHorizW

      const dx = (
        body.hipX * hipW
        + body.torsoX * torsoW * (1 - headW * .65)
        + body.headX * headW
        + body.leadHandX * leadW
        + body.rearLimbX * rearW
        + body.hairWave * .75 * hairW
        + body.clothWave * clothW
      ) * scale

      const dy = (
        body.hipDrop * aboveFeet
        + body.torsoBob * torsoW
        + body.headY * headW
        + body.leadHandY * leadW
        + body.rearLimbY * rearW
        + (body.hairWave * .38 + Math.abs(body.hairWave) * .22) * hairW
        + Math.abs(body.clothWave) * .18 * clothW
      ) * scale

      const idx = r * stride + c
      gridDx[idx] = dx
      gridDy[idx] = dy
    }
  }

  const cellSrcW = srcW / GRID_COLS
  const cellSrcH = srcH / GRID_ROWS
  const cellDestW = destW / GRID_COLS
  const cellDestH = destH / GRID_ROWS
  const overlap = .65

  for (let r = 0; r < GRID_ROWS; r++) {
    const sy = srcY + r * cellSrcH
    const baseY0 = destY + r * cellDestH
    const baseY1 = baseY0 + cellDestH
    const row0 = r * stride
    const row1 = (r + 1) * stride

    for (let c = 0; c < GRID_COLS; c++) {
      const sx = srcX + c * cellSrcW
      const baseX0 = destX + c * cellDestW
      const baseX1 = baseX0 + cellDestW

      const x0 = baseX0 + (gridDx[row0 + c] + gridDx[row1 + c]) * .5
      const x1 = baseX1 + (gridDx[row0 + c + 1] + gridDx[row1 + c + 1]) * .5
      const y0 = baseY0 + (gridDy[row0 + c] + gridDy[row0 + c + 1]) * .5
      const y1 = baseY1 + (gridDy[row1 + c] + gridDy[row1 + c + 1]) * .5

      const padR = c < GRID_COLS - 1 ? overlap : 0
      const padB = r < GRID_ROWS - 1 ? overlap : 0
      const dw = Math.max(.5, x1 - x0 + padR)
      const dh = Math.max(.5, y1 - y0 + padB)
      ctx.drawImage(source, sx, sy, cellSrcW, cellSrcH, x0, y0, dw, dh)
    }
  }
}

export function drawKomiksShowcase(
  ctx: CanvasRenderingContext2D, fighter: Fighter, figureScale: number, ghost: boolean,
  body: BodyArticulation = ZERO_ARTICULATION,
) {
  const { image, frame, anchorX, anchorY } = ghost ? showcaseEcho : showcase[fighter.name]
  if (!image.complete || !image.naturalWidth) return false

  // Match the sprite's stage height and foot anchor when loading the larger illustration.
  const ready = frames[fighter.name].ready
  const height = fighters[fighter.name].height * (frame[3] - frame[1]) / (ready[3] - ready[1]) * figureScale
  const width = height * image.naturalWidth / image.naturalHeight
  const source = ghost ? tintEcho(image, image, 0, 0, image.naturalWidth, image.naturalHeight) ?? image : image
  const scale = height / 280
  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift)
  ctx.scale(fighter.facing, 1)
  drawArticulatedSprite(
    ctx, source, 0, 0, image.naturalWidth, image.naturalHeight,
    -width * anchorX, -height * anchorY, width, height,
    ghost ? ZERO_ARTICULATION : body, scale,
  )
  ctx.restore()
  return true
}

export function drawKomiksFighter(
  ctx: CanvasRenderingContext2D, fighter: Fighter, pose: Pose, ghost: boolean, figureScale: number,
  lean: number, heightScale: number, widthScale: number, offset: number,
  tilt = 0, liftOffset = 0, blendPose: Pose | null = null, blendAlpha = 0,
  body: BodyArticulation = ZERO_ARTICULATION,
) {
  const sheet = sheets[fighter.name]
  if (!sheet.complete || !sheet.naturalWidth) return drawKomiksShowcase(ctx, fighter, figureScale, false, body)

  const ready = frames[fighter.name].ready
  const scale = fighters[fighter.name].height / (ready[3] - ready[1]) * figureScale

  const drawFrame = (targetPose: Pose, alphaMultiplier = 1) => {
    const frame = frames[fighter.name][spriteFor(fighter, targetPose)]
    const [x, y, endX, bottom, footCenter] = frame
    const w = endX - x + spritePadding * 2
    const h = bottom - y + spritePadding * 2
    const left = (x - footCenter - spritePadding) * scale
    const top = (y - bottom - spritePadding) * scale
    const tinted = ghost ? tintEcho(sheet, frame, x - spritePadding, y - spritePadding, w, h) : null
    if (alphaMultiplier < 1) ctx.globalAlpha *= alphaMultiplier
    if (tinted) {
      drawArticulatedSprite(ctx, tinted, 0, 0, w, h, left, top, w * scale, h * scale, body, scale)
    } else {
      drawArticulatedSprite(ctx, sheet, x - spritePadding, y - spritePadding, w, h, left, top, w * scale, h * scale, body, scale)
    }
  }

  ctx.save()
  ctx.translate(fighter.x, arena.floor - fighter.lift - liftOffset)
  if (tilt) ctx.rotate(tilt)
  ctx.transform(widthScale, 0, lean, heightScale, offset, 0)
  ctx.scale(fighter.facing, 1)
  drawFrame(pose, blendPose && blendAlpha > .01 ? 1 - blendAlpha * .45 : 1)
  if (blendPose && blendAlpha > .01) {
    ctx.save()
    drawFrame(blendPose, blendAlpha)
    ctx.restore()
  }
  ctx.restore()
  return true
}
