import { arena } from '../game/combat'

// The canvas fits the 16:9 artwork. Combat stays in arena coordinates.
export const camera = { width: arena.width, height: arena.width * 9 / 16 }
export const MAX_RENDER_SCALE = 5.25

export function duelCamera(playerX: number, opponentX: number) {
  // Leave room for wide stances and weapons as the fighters spread apart.
  const requiredWidth = Math.abs(playerX - opponentX) + 240
  const zoom = Math.max(1, Math.min(1.26, camera.width / requiredWidth))
  const visibleWidth = camera.width / zoom
  const center = (playerX + opponentX) / 2
  const left = Math.max(0, Math.min(center - visibleWidth / 2, camera.width - visibleWidth))

  // Anchor the bottom edge so the closer view uses less of the sky.
  return { zoom, left, top: camera.height - camera.height / zoom }
}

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
