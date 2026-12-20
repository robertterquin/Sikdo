import { camera } from './resolution'

export const TAU = Math.PI * 2
export type Region = readonly [x: number, y: number, width: number, height: number]
export type MotionViewport = readonly [left: number, top: number, right: number, bottom: number]

let activeViewport: MotionViewport | null = null

export function setMotionViewport(viewport: MotionViewport | null) {
  activeViewport = viewport
}

export function isRegionVisible(region: Region, margin = 16): boolean {
  if (!activeViewport) return true
  const [x, y, w, h] = region
  return x + w + margin >= activeViewport[0]
    && x - margin <= activeViewport[2]
    && y + h + margin >= activeViewport[1]
    && y - margin <= activeViewport[3]
}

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

// Distance is the integral of the breeze, so a new gust only changes the
// next step of a drop's path. The slope also sets the angle of its streak.
export function rainWind(time: number, base: number, response: number, strength = 1.15) {
  const travel = .55 * time
    + .28 / .63 * (1 - Math.cos(time * .63))
    + .17 / 1.47 * (Math.cos(1.2) - Math.cos(time * 1.47 + 1.2))
    + .12 / 2.31 * (Math.cos(2.7) - Math.cos(time * 2.31 + 2.7))
  return {
    drift: base * time + response * strength * travel,
    slope: base + response * windGust(time, strength),
  }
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

const featheredPatchCache = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()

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
  // Copy whole source pixels once. Keep fractional edges for the final draw
  // so the boat or lamp starts exactly on top of the painted outline.
  const rx = img.naturalWidth / camera.width
  const ry = img.naturalHeight / camera.height
  const left = Math.floor(sx0 * rx)
  const top = Math.floor(sy0 * ry)
  const key = `${sx0},${sy0},${sw},${sh},${feather}`
  let patches = featheredPatchCache.get(img)
  if (!patches) {
    patches = new Map()
    featheredPatchCache.set(img, patches)
  }
  let patch = patches.get(key)
  if (!patch) {
    const pw = Math.ceil((sx0 + sw) * rx) - left
    const ph = Math.ceil((sy0 + sh) * ry) - top
    patch = document.createElement('canvas')
    patch.width = pw
    patch.height = ph
    const sctx = patch.getContext('2d')!
    sctx.drawImage(img, left, top, pw, ph, 0, 0, pw, ph)

    sctx.globalCompositeOperation = 'destination-in'
    sctx.scale(pw, ph)
    const gr = sctx.createRadialGradient(.5, .5, .5 - feather, .5, .5, .5)
    gr.addColorStop(0, 'rgba(0,0,0,1)')
    gr.addColorStop(.78, 'rgba(0,0,0,0.92)')
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    sctx.fillStyle = gr
    sctx.fillRect(0, 0, 1, 1)
    patches.set(key, patch)
  }

  ctx.save()
  ctx.translate(dx + dw * pivotX, dy + dh * pivotY)
  if (angle) ctx.rotate(angle)
  ctx.drawImage(patch, sx0 * rx - left, sy0 * ry - top, sw * rx, sh * ry, -dw * pivotX, -dh * pivotY, dw, dh)
  ctx.restore()
}

// Sample the original art directly. Neighboring strips share both source
// coordinates at their seam, including during vertical motion.
function drawJoinedBands(
  ctx: CanvasRenderingContext2D, img: HTMLImageElement, region: Region,
  bands: number, margin: number, shift: (offset: number, progress: number) => [number, number],
) {
  if (!isRegionVisible(region, Math.abs(margin) + 8)) return
  const [x, y, w, h] = region
  const rx = img.naturalWidth / camera.width
  const ry = img.naturalHeight / camera.height
  const pad = Math.ceil(Math.abs(margin)) + 1
  const span = w + 2 * pad
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.translate(x, y)
  let [dx, dy] = shift(0, 0)
  for (let i = 0; i < bands; i++) {
    const start = h * i / bands
    const end = h * (i + 1) / bands
    const [nextX, nextY] = shift(end, (i + 1) / bands)
    const sourceHeight = end - start + dy - nextY
    const sample = sourceHeight + .75 // overlap the next row to cover subpixel raster gaps
    ctx.save()
    ctx.transform(1, 0, (nextX - dx) / sourceHeight, (end - start) / sourceHeight, dx, start)
    ctx.drawImage(img, (x - pad) * rx, (y + start - dy) * ry, span * rx, sample * ry,
      -pad, 0, span, sample)
    ctx.restore()
    dx = nextX
    dy = nextY
  }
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
  const bands = Math.min(12, Math.ceil(region[3] / 7))
  drawJoinedBands(ctx, img, region, bands, ampX, (offset, p) => {
    const env = pinTop && pinBottom
      ? Math.sin(Math.PI * p)
      : pinTop
        ? Math.sin(Math.PI * Math.min(1, p * 1.05)) * p
        : pinBottom
          ? Math.sin(Math.PI * (1 - p)) * (1 - p)
          : 1
    const dx = Math.sin(time * speed + offset * freqY) * ampX * env
    const dy = Math.cos(time * speed * .8 + offset * freqY) * ampY * env
    return [dx, dy]
  })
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
  const bands = Math.min(12, Math.ceil(region[3] / 9))
  drawJoinedBands(ctx, img, region, bands, amp, (offset, p) => {
    const factor = pinEdge === 'bottom' ? 1 - p : pinEdge === 'top' ? p : Math.sin(Math.PI * p)
    const edgeFade = Math.sin(Math.PI * p)
    const shift = Math.sin(time * 1.35 + phase + offset * .03) * amp * factor * edgeFade
    return [shift, 0]
  })
}

type MaterialLayer = {
  patch: HTMLCanvasElement
  patchCtx: CanvasRenderingContext2D
  mask: HTMLCanvasElement
  stagger: number
  bucket: number
  compact: boolean
}
const materialPatches = new WeakMap<Region, MaterialLayer>()

/** Deform a small patch of the painting with joined bands. The edge mask blends it into the original plate. */
export function drawMaterialSway(
  ctx: CanvasRenderingContext2D,
  art: HTMLImageElement,
  region: Region,
  time: number,
  amplitude: number,
  speed: number,
  phase: number,
  anchor: 'top' | 'bottom' | 'both',
  compact = false,
) {
  if (!isRegionVisible(region, Math.abs(amplitude) + 8)) return
  const [x, y, width, height] = region
  // Match source artwork density without wasting 6.5x offscreen pixels on UHD/Retina displays.
  const canvasDensity = ctx.canvas.width / camera.width
  const density = compact
    ? Math.max(1.0, Math.min(1.35, canvasDensity))
    : Math.max(1.35, Math.min(1.9, canvasDensity))
  const pixels = Math.ceil(width * density)
  let layer = materialPatches.get(region)
  if (!layer || layer.patch.width !== pixels) {
    const patch = document.createElement('canvas')
    const mask = document.createElement('canvas')
    patch.width = mask.width = pixels
    patch.height = mask.height = Math.ceil(height * density)
    const patchCtx = patch.getContext('2d')!
    patchCtx.imageSmoothingEnabled = true
    patchCtx.imageSmoothingQuality = 'low'
    const maskCtx = mask.getContext('2d')!
    const horizontal = maskCtx.createLinearGradient(0, 0, mask.width, 0)
    const vertical = maskCtx.createLinearGradient(0, 0, 0, mask.height)
    for (const ramp of [horizontal, vertical]) {
      ramp.addColorStop(0, 'transparent')
      ramp.addColorStop(.18, 'black')
      ramp.addColorStop(.82, 'black')
      ramp.addColorStop(1, 'transparent')
      maskCtx.fillStyle = ramp
      maskCtx.fillRect(0, 0, mask.width, mask.height)
      maskCtx.globalCompositeOperation = 'destination-in'
    }
    // Stagger offscreen updates across patches so Metal/Skia render-target flushes stay flat frame to frame.
    const stagger = (((Math.round(x) * 31 + Math.round(y) * 17) >>> 0) % 4) / 4
    layer = { patch, patchCtx, mask, stagger, bucket: NaN, compact }
    materialPatches.set(region, layer)
  }

  const { patch, patchCtx, mask } = layer
  const hz = compact ? 20 : 30
  const bucket = Math.floor(time * hz + layer.stagger)
  if (layer.bucket === bucket && layer.compact === compact) {
    ctx.drawImage(patch, x, y, width, height)
    return
  }
  layer.bucket = bucket
  layer.compact = compact
  const scaleX = patch.width / width
  const scaleY = patch.height / height
  const sourceX = art.naturalWidth / camera.width
  const sourceY = art.naturalHeight / camera.height
  const padding = Math.ceil(Math.abs(amplitude)) + 2
  const left = Math.min(x, padding)
  const right = Math.min(camera.width - x - width, padding)
  const span = width + left + right
  // Keep the source pixels and time step intact on phones, with fewer joins per bend.
  const bands = Math.ceil(height / (compact ? 20 : 12))
  const displacement = (progress: number) => {
    const flex = anchor === 'top' ? progress : anchor === 'bottom' ? 1 - progress : Math.sin(Math.PI * progress)
    const bend = time * speed + phase - progress * 1.8
    return amplitude * flex ** 1.25 * (.76 * Math.sin(bend) + .24 * Math.sin(bend * 1.63 + .7))
  }

  patchCtx.clearRect(0, 0, patch.width, patch.height)
  let startShift = displacement(0)
  for (let band = 0; band < bands; band++) {
    const start = band * height / bands
    const end = (band + 1) * height / bands
    const endShift = displacement((band + 1) / bands)
    const shear = (endShift - startShift) / (end - start)
    // The same offset meets on both sides of each seam. A subpixel overlap covers raster gaps.
    const bandHeight = Math.min(end + .65, height) - start
    patchCtx.setTransform(scaleX, 0, shear * scaleX, scaleY, (startShift - shear * start) * scaleX, 0)
    patchCtx.drawImage(art, (x - left) * sourceX, (y + start) * sourceY, span * sourceX, bandHeight * sourceY,
      -left, start, span, bandHeight)
    startShift = endShift
  }
  patchCtx.resetTransform()
  patchCtx.globalCompositeOperation = 'destination-in'
  patchCtx.drawImage(mask, 0, 0)
  patchCtx.globalCompositeOperation = 'source-over'
  ctx.drawImage(patch, x, y, width, height)
}

export function drawDistantBird(ctx: CanvasRenderingContext2D, x: number, y: number, span: number, flap: number) {
  ctx.beginPath()
  ctx.moveTo(x - span, y - flap)
  ctx.quadraticCurveTo(x - span * .42, y - 2.2, x, y)
  ctx.quadraticCurveTo(x + span * .42, y - 2.2, x + span, y - flap)
  ctx.stroke()
}
