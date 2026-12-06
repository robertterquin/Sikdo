import { camera } from './resolution'

export const TAU = Math.PI * 2
export type Region = readonly [x: number, y: number, width: number, height: number]

export function wrap(value: number, size: number) {
  return ((value % size) + size) % size
}

export function makeRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

/** Shared multi-harmonic wind gust curve so clouds, foliage, rain, and cloth respond together. */
export function windGust(seconds: number, strength = 1.15) {
  return strength * (
    .55
    + .28 * Math.sin(seconds * .63)
    + .17 * Math.sin(seconds * 1.47 + 1.2)
    + .12 * Math.sin(seconds * 2.31 + 2.7)
  )
}

function makeSoftPuff(r: number, g: number, b: number, w = 256, h = 96) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.scale(1, h / w)
  const grad = ctx.createRadialGradient(w / 2, w / 2, w * .06, w / 2, w / 2, w * .5)
  grad.addColorStop(0, `rgba(${r},${g},${b},0.42)`)
  grad.addColorStop(.45, `rgba(${r},${g},${b},0.20)`)
  grad.addColorStop(.75, `rgba(${r},${g},${b},0.06)`)
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, w)
  ctx.restore()
  return canvas
}

let cachedMistLight: HTMLCanvasElement | undefined
let cachedMistDawn: HTMLCanvasElement | undefined
let cachedCloudDark: HTMLCanvasElement | undefined
let cachedCloudWarm: HTMLCanvasElement | undefined
let cachedWarmGlow: HTMLCanvasElement | undefined
let cachedDawnGlow: HTMLCanvasElement | undefined
let cachedCoolGlow: HTMLCanvasElement | undefined
let cachedWheelShadow: HTMLCanvasElement | undefined

function makeRadialGlow(stops: readonly [number, string][], size = 128) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, size * .04, half, half, half)
  for (const [offset, color] of stops) grad.addColorStop(offset, color)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  return canvas
}

export const mistLight = () => (cachedMistLight ??= makeSoftPuff(186, 210, 212))
export const mistDawn = () => (cachedMistDawn ??= makeSoftPuff(204, 218, 228))
export const cloudDark = () => (cachedCloudDark ??= makeSoftPuff(42, 54, 66))
export const cloudWarm = () => (cachedCloudWarm ??= makeSoftPuff(218, 152, 114))
export const warmLampGlow = () => (cachedWarmGlow ??= makeRadialGlow([
  [0, 'rgba(255,212,128,1)'],
  [.45, 'rgba(255,176,84,0.45)'],
  [1, 'rgba(255,155,65,0)'],
]))
export const dawnSkyGlow = () => (cachedDawnGlow ??= makeRadialGlow([
  [0, 'rgba(255,214,174,1)'],
  [.58, 'rgba(195,212,228,0.38)'],
  [1, 'rgba(195,212,228,0)'],
]))
export const coolFlashGlow = () => (cachedCoolGlow ??= makeRadialGlow([
  [0, 'rgba(225,238,255,1)'],
  [.55, 'rgba(170,196,225,0.45)'],
  [1, 'rgba(170,196,225,0)'],
]))
export const millWheelShadow = () => (cachedWheelShadow ??= makeRadialGlow([
  [0, 'rgba(42,30,22,0.78)'],
  [.75, 'rgba(34,24,18,0.62)'],
  [1, 'rgba(28,18,12,0)'],
]))

const featheredPatchCache = new Map<string, HTMLCanvasElement>()

/**
 * Draws a transformed slice of stage art with a cached soft elliptical edge feather so moving elements
 * (rocking boats, pendulum lanterns) blend invisibly into the painting with zero per-frame compositing cost.
 */
export function drawFeatheredPatch(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  sx0: number,
  sy0: number,
  sw: number,
  sh: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  angle = 0,
  pivotX = .5,
  pivotY = .5,
  feather = .16,
) {
  const key = `${img.src}:${sx0},${sy0},${sw},${sh},${feather}`
  let patch = featheredPatchCache.get(key)
  if (!patch) {
    const rx = img.naturalWidth / camera.width
    const ry = img.naturalHeight / camera.height
    const pw = Math.max(2, Math.ceil(sw * 1.4))
    const ph = Math.max(2, Math.ceil(sh * 1.4))
    patch = document.createElement('canvas')
    patch.width = pw
    patch.height = ph
    const sctx = patch.getContext('2d')!
    sctx.globalCompositeOperation = 'source-over'
    sctx.drawImage(img, sx0 * rx, sy0 * ry, sw * rx, sh * ry, 0, 0, pw, ph)

    sctx.globalCompositeOperation = 'destination-in'
    const gr = sctx.createRadialGradient(
      pw / 2, ph / 2, Math.min(pw, ph) * (.5 - feather),
      pw / 2, ph / 2, Math.max(pw, ph) * .52,
    )
    gr.addColorStop(0, 'rgba(0,0,0,1)')
    gr.addColorStop(.78, 'rgba(0,0,0,0.92)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    sctx.fillStyle = gr
    sctx.fillRect(0, 0, pw, ph)

    if (featheredPatchCache.size >= 40) featheredPatchCache.clear()
    featheredPatchCache.set(key, patch)
  }

  ctx.save()
  ctx.translate(dx + dw * pivotX, dy + dh * pivotY)
  if (angle) ctx.rotate(angle)
  ctx.drawImage(patch, 0, 0, patch.width, patch.height, -dw * pivotX, -dh * pivotY, dw, dh)
  ctx.restore()
}

/** Smooth traveling horizontal/vertical wave distortion for cloth awnings, banderitas, ropes, and rice paddies. */
export function drawWaveRegion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  region: Region,
  time: number,
  ampX: number,
  ampY: number,
  freqY: number,
  speed: number,
  pinTop = true,
  pinBottom = false,
) {
  const [x, y, w, h] = region
  const rx = img.naturalWidth / camera.width
  const ry = img.naturalHeight / camera.height
  const step = Math.max(7, Math.ceil(h / 10))
  for (let offset = 0; offset < h; offset += step) {
    const p = offset / h
    const env = pinTop && pinBottom
      ? Math.sin(Math.PI * p)
      : pinTop
        ? Math.sin(Math.PI * Math.min(1, p * 1.05)) * p
        : pinBottom
          ? Math.sin(Math.PI * (1 - p)) * (1 - p)
          : 1
    const dx = Math.sin(time * speed + offset * freqY) * ampX * env
    const dy = Math.cos(time * speed * .8 + offset * freqY) * ampY * env
    const sh = Math.min(step, h - offset)
    ctx.drawImage(img, (x - dx) * rx, (y + offset - dy) * ry, w * rx, sh * ry, x, y + offset, w, sh)
  }
}

/** Organic wind sway for tree canopies, palm crowns, banana fronds, and shrubs. */
export function drawCanopySway(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  region: Region,
  time: number,
  amp: number,
  phase: number,
  pinEdge: 'top' | 'bottom' | 'both' = 'bottom',
) {
  const [x, y, w, h] = region
  const rx = img.naturalWidth / camera.width
  const ry = img.naturalHeight / camera.height
  const step = Math.max(9, Math.ceil(h / 11))
  for (let offset = 0; offset < h; offset += step) {
    const p = offset / h
    const factor = pinEdge === 'bottom' ? 1 - p : pinEdge === 'top' ? p : Math.sin(Math.PI * p)
    const edgeFade = Math.sin(Math.PI * p)
    const shift = Math.sin(time * 1.35 + phase + offset * .03) * amp * factor * edgeFade
    const sh = Math.min(step, h - offset)
    ctx.drawImage(img, (x - shift) * rx, (y + offset) * ry, w * rx, sh * ry, x, y + offset, w, sh)
  }
}

export function drawDistantBird(ctx: CanvasRenderingContext2D, x: number, y: number, span: number, flap: number) {
  ctx.beginPath()
  ctx.moveTo(x - span, y - flap)
  ctx.quadraticCurveTo(x - span * .42, y - 2.2, x, y)
  ctx.quadraticCurveTo(x + span * .42, y - 2.2, x + span, y - flap)
  ctx.stroke()
}
