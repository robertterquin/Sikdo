import { arena } from './combat'

// The display camera keeps the whole painted backdrop in view. Combat stays in arena coordinates.
export const camera = { width: arena.width, height: arena.width * 9 / 16 }
export const MAX_RENDER_SCALE = 5.25

export function backingSize(cssWidth: number, cssHeight: number, deviceScale: number) {
  const fit = Math.min(cssWidth / camera.width, cssHeight / camera.height)
  const density = Math.min(MAX_RENDER_SCALE, fit * deviceScale)
  return {
    width: Math.max(1, Math.round(camera.width * density)),
    height: Math.max(1, Math.round(camera.height * density)),
  }
}

// Cache artwork at the next half-step so resizing does not rerender it for every pixel.
export function artDensity(minimum: number) {
  return Math.min(MAX_RENDER_SCALE, Math.max(1, Math.ceil(minimum * 2) / 2))
}
