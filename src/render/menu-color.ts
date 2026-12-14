// Natural Skin menu treatment. Interpolate the approved sRGB curves once per channel.
function curve(stops: number[]) {
  return Uint8Array.from({ length: 256 }, (_, value) => {
    const position = value * (stops.length - 1) / 255
    const i = Math.min(Math.floor(position), stops.length - 2)
    return 255 * (stops[i] + (stops[i + 1] - stops[i]) * (position - i))
  })
}

const red = curve([.103, .198, .306, .416, .524, .625, .730, .824, .916])
const green = curve([.114, .213, .322, .436, .549, .654, .758, .856, .942])
const blue = curve([.132, .231, .345, .461, .573, .675, .768, .860, .935])
const saturation = .87

export function applyNaturalSkin(pixels: Uint8ClampedArray) {
  for (let i = 0; i < pixels.length; i += 4) {
    const r = red[pixels[i]]
    const g = green[pixels[i + 1]]
    const b = blue[pixels[i + 2]]
    // Match the preview's SVG saturate(0.87) matrix after lifting the shadows.
    const luma = .213 * r + .715 * g + .072 * b
    pixels[i] = luma + saturation * (r - luma)
    pixels[i + 1] = luma + saturation * (g - luma)
    pixels[i + 2] = luma + saturation * (b - luma)
  }
}

export function gradeMenuPainting(image: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return image
  ctx.drawImage(image, 0, 0)
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height)
  applyNaturalSkin(frame.data)
  ctx.putImageData(frame, 0, 0)
  return canvas
}
