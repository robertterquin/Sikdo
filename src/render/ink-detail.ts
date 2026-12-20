// Increase local ink definition before enlargement. Leave transparent edges, flat
// color and the original alpha alone. A single luminance delta preserves hue.
export function resolveInk(pixels: Uint8ClampedArray, width: number, height: number, gain = .55, maxDelta = 14) {
  const stride = width * 4
  const luma = new Uint8Array(width * height)
  for (let p = 0; p < luma.length; p++) {
    const i = p * 4
    luma[p] = (pixels[i] * 54 + pixels[i + 1] * 183 + pixels[i + 2] * 19) >> 8
  }
  for (let y = 1; y < height - 1; y++) {
    for (let p = y * width + 1, end = (y + 1) * width - 1; p < end; p++) {
      const i = p * 4
      if (pixels[i + 3] !== 255 || pixels[i - 1] !== 255 || pixels[i + 7] !== 255 ||
          pixels[i - stride + 3] !== 255 || pixels[i + stride + 3] !== 255) continue
      const detail = luma[p] - .25 * (luma[p - 1] + luma[p + 1] + luma[p - width] + luma[p + width])
      if (Math.abs(detail) < 4) continue
      const delta = Math.max(-maxDelta, Math.min(maxDelta, Math.round(detail * gain)))
      pixels[i] += delta
      pixels[i + 1] += delta
      pixels[i + 2] += delta
    }
  }
}

let inkScratch: HTMLCanvasElement | undefined

/** CPU-backed, one small read per uncached combat/walk pose. Never read the arena canvas. */
export function inkSource(
  sheet: HTMLImageElement, x: number, y: number, width: number, height: number, gain = .55, maxDelta = 14,
) {
  const canvas = inkScratch ??= document.createElement('canvas')
  if (canvas.width < width) canvas.width = width
  if (canvas.height < height) canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx?.getImageData) return null
  ctx.clearRect(0, 0, width, height)
  ctx.drawImage(sheet, x, y, width, height, 0, 0, width, height)
  const crop = ctx.getImageData(0, 0, width, height)
  resolveInk(crop.data, width, height, gain, maxDelta)
  ctx.putImageData(crop, 0, 0)
  return canvas
}

// A single mip level for fine portrait hatching. Keep the full lit canvas as
// the cache key so zooming in always uses the original, never a resized copy.
const halfSize = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>()

export function sampleStance(source: HTMLCanvasElement, outputHeight: number) {
  if (outputHeight <= 0 || source.height < outputHeight * 3.5) return source
  const cached = halfSize.get(source)
  if (cached) return cached
  const mip = document.createElement('canvas')
  mip.width = Math.ceil(source.width / 2)
  mip.height = Math.ceil(source.height / 2)
  const ctx = mip.getContext('2d')
  if (!ctx) return source
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'medium'
  ctx.drawImage(source, 0, 0, mip.width, mip.height)
  halfSize.set(source, mip)
  return mip
}
