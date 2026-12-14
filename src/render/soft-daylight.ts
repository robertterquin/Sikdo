// Soft Daylight from the title mockup: interpolate the sRGB curves once per channel.
function curve(stops: number[]) {
  return Uint8Array.from({ length: 256 }, (_, value) => {
    const position = value * (stops.length - 1) / 255
    const i = Math.min(Math.floor(position), stops.length - 2)
    return 255 * (stops[i] + (stops[i + 1] - stops[i]) * (position - i))
  })
}

const red = curve([.055, .165, .293, .422, .542, .657, .770, .875, .962])
const green = curve([.082, .192, .307, .428, .550, .663, .778, .880, .963])
const blue = curve([.115, .217, .327, .448, .561, .675, .783, .882, .956])

export function softDaylight(pixels: Uint8ClampedArray) {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = red[pixels[i]]
    const g = green[pixels[i + 1]]
    const b = blue[pixels[i + 2]]
    // Match the preview's SVG saturate(1.1) matrix after lifting the shadows.
    const luma = .213 * r + .715 * g + .072 * b
    pixels[i] = r + .1 * (r - luma)
    pixels[i + 1] = g + .1 * (g - luma)
    pixels[i + 2] = b + .1 * (b - luma)
  }
}

export function daylightPainting(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return image
  ctx.drawImage(image, 0, 0)
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  softDaylight(frame.data)
  ctx.putImageData(frame, 0, 0)
  return canvas
}
