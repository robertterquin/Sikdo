import vfxSheetAUrl from '../assets/vfx/komiks-vfx-a.webp'
import vfxSheetBUrl from '../assets/vfx/komiks-vfx-b.webp'

export type VfxSpriteId =
  | 'baton'
  | 'tremor'
  | 'net'
  | 'forge'
  | 'timber'
  | 'lantern'
  | 'slash'
  | 'wind'
  | 'wave'
  | 'loom'
  | 'hit'
  | 'clash'

type VfxSheetKey = 'a' | 'b'

export type VfxSpriteSpec = {
  sheet: VfxSheetKey
  rect: readonly [x: number, y: number, w: number, h: number]
}

export const vfxSpriteSpecs: Record<VfxSpriteId, VfxSpriteSpec> = {
  // Sheet A (src/assets/vfx/komiks-vfx-a.webp — 1147x643)
  baton: { sheet: 'a', rect: [12, 12, 364, 208] },
  tremor: { sheet: 'a', rect: [388, 12, 372, 257] },
  net: { sheet: 'a', rect: [772, 12, 363, 287] },
  forge: { sheet: 'a', rect: [12, 311, 330, 284] },
  timber: { sheet: 'a', rect: [354, 311, 344, 282] },
  lantern: { sheet: 'a', rect: [710, 311, 331, 320] },
  // Sheet B (src/assets/vfx/komiks-vfx-b.webp — 1128x628)
  slash: { sheet: 'b', rect: [12, 12, 350, 281] },
  wind: { sheet: 'b', rect: [374, 12, 380, 242] },
  wave: { sheet: 'b', rect: [766, 12, 350, 295] },
  loom: { sheet: 'b', rect: [12, 319, 324, 272] },
  hit: { sheet: 'b', rect: [348, 319, 314, 288] },
  clash: { sheet: 'b', rect: [674, 319, 321, 297] },
}

const sheetUrls: Record<VfxSheetKey, string> = {
  a: vfxSheetAUrl,
  b: vfxSheetBUrl,
}

const loadedSheets: Partial<Record<VfxSheetKey, HTMLImageElement>> = {}
const decodingSheets = new WeakSet<HTMLImageElement>()
const failedSheets: Partial<Record<VfxSheetKey, number>> = {}

function loadSheet(key: VfxSheetKey): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null
  const retryAfter = failedSheets[key]
  if (retryAfter !== undefined && Date.now() >= retryAfter) {
    delete failedSheets[key]
    delete loadedSheets[key]
  }
  const existing = loadedSheets[key]
  if (existing) return existing
  const img = new Image()
  img.decoding = 'async'
  img.src = sheetUrls[key]
  loadedSheets[key] = img
  if (img.decode) {
    decodingSheets.add(img)
    void img.decode().then(() => {
      decodingSheets.delete(img)
      delete failedSheets[key]
    }, () => {
      decodingSheets.delete(img)
      if (!img.naturalWidth && loadedSheets[key] === img) {
        failedSheets[key] = Date.now() + 4000
      }
    })
  }
  return img
}

/** Preloads both hand-painted Filipino komiks VFX sprite sheets before combat starts. */
export function preloadKomiksVfx(): void {
  loadSheet('a')
  loadSheet('b')
}

export type DrawVfxOptions = {
  facing?: 1 | -1
  rotation?: number
  alpha?: number
  anchorX?: number
  anchorY?: number
  flipY?: boolean
}

/**
 * Draws a hand-painted Filipino komiks VFX sprite from the cached WebP atlases.
 * Returns true if the painted WebP sprite was ready and rendered, or false to fall back cleanly.
 */
export function drawKomiksVfxSprite(
  ctx: CanvasRenderingContext2D,
  id: VfxSpriteId,
  x: number,
  y: number,
  width: number,
  height: number,
  options: DrawVfxOptions = {},
): boolean {
  const spec = vfxSpriteSpecs[id]
  const img = loadSheet(spec.sheet)
  if (!img || !img.complete || decodingSheets.has(img) || !img.naturalWidth) return false

  const [sx, sy, sw, sh] = spec.rect
  const facing = options.facing ?? 1
  const rotation = options.rotation ?? 0
  const alpha = options.alpha ?? 1
  const anchorX = options.anchorX ?? .5
  const anchorY = options.anchorY ?? .5
  const flipY = options.flipY ? -1 : 1

  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.translate(x, y)
  ctx.scale(facing, flipY)
  if (rotation) ctx.rotate(rotation)
  ctx.drawImage(img, sx, sy, sw, sh, -width * anchorX, -height * anchorY, width, height)
  ctx.restore()
  return true
}
