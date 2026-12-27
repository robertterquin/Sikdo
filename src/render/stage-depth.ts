import type { HomeId } from '../expansion/catalog'
import type { StageId } from '../game/stages'
import { camera } from './resolution'

// The narrow transition sits below the last scenery prop, above standing
// feet. Coordinates refer to the full painting, before any camera crop.
type Depth = { travel: number; ground: number; feather: number }
export const stageDepth: Record<StageId | HomeId, Depth> = {
  schoolyard: { travel: .14, ground: 415, feather: 14 },
  theater: { travel: .045, ground: 411, feather: 10 },
  kiln: { travel: .08, ground: 419, feather: 14 },
  spring: { travel: .12, ground: 411, feather: 12 },
  station: { travel: .075, ground: 400, feather: 14 },
  harbor:     { travel: .12, ground: 464, feather: 9 },
  market:     { travel: .08, ground: 436, feather: 14 },
  terraces:   { travel: .19, ground: 435, feather: 16 },
  mill:       { travel: .08, ground: 441, feather: 14 },
  plaza:      { travel: .10, ground: 450, feather: 10 },
  courier:    { travel: .14, ground: 418, feather: 14 },
  boatyard:   { travel: .11, ground: 429, feather: 14 },
  forge:      { travel: .06, ground: 437, feather: 12 },
  weavery:    { travel: .07, ground: 433, feather: 12 },
  watchtower: { travel: .10, ground: 434, feather: 12 },
  saltpans:   { travel: .14, ground: 429, feather: 10 },
  canyon:     { travel: .16, ground: 440, feather: 5 },
  beacon:     { travel: .13, ground: 446, feather: 10 },
  banyan:     { travel: .08, ground: 436, feather: 12 },
  canefield:  { travel: .12, ground: 445, feather: 12 },
}

export function cameraPan(left: number, zoom: number) {
  return left + camera.width / (2 * zoom) - camera.width / 2
}

export function backdropShift(stage: StageId, pan: number) {
  // The sign always points into the cropped margin. Ease out at phone zoom.
  return 24 * Math.tanh(pan * stageDepth[stage].travel / 24)
}

// Keep each stage's active floor strip at native resolution so crossfades
// never rebuild both strips per frame. A feathered edge avoids a sliding horizontal cut.
const stripCache = new WeakMap<HTMLImageElement, { strip: HTMLCanvasElement; top: number }>()
function groundStrip(image: HTMLImageElement, depth: Depth) {
  const existing = stripCache.get(image)
  if (existing) return existing
  const scale = image.naturalHeight / camera.height
  const row = Math.floor(depth.ground * scale)
  const strip = document.createElement('canvas')
  strip.width = image.naturalWidth
  strip.height = image.naturalHeight - row
  const ctx = strip.getContext('2d')
  if (!ctx) return
  ctx.drawImage(image, 0, -row)
  const mask = ctx.createLinearGradient(0, 0, 0, depth.feather * scale)
  mask.addColorStop(0, 'transparent')
  mask.addColorStop(1, '#000')
  ctx.globalCompositeOperation = 'destination-in'
  ctx.fillStyle = mask
  ctx.fillRect(0, 0, strip.width, strip.height)
  const entry = { strip, top: row / scale }
  stripCache.set(image, entry)
  return entry
}

export function paintBackdrop(
  ctx: CanvasRenderingContext2D, stage: StageId, image: HTMLImageElement, pan: number,
) {
  const shift = backdropShift(stage, pan)
  const groundLayer = Math.abs(shift) > .01 ? groundStrip(image, stageDepth[stage]) : undefined
  ctx.drawImage(image, groundLayer ? shift : 0, 0, camera.width, camera.height)
  if (!groundLayer) return 0
  const { strip, top } = groundLayer
  ctx.drawImage(strip, 0, top, camera.width, camera.height - top)
  return shift
}
