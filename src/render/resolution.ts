import { arena } from '../game/combat'

// The canvas fits the 16:9 artwork. Combat stays in arena coordinates.
export const camera = { width: arena.width, height: arena.width * 9 / 16 }
export const MAX_RENDER_SCALE = 5.25
// Full can use a native UHD display. Auto and Performance retain their QHD budget.
export const REALTIME_MAX_SCALE = 2.56
const FULL_MAX_SCALE = 3.84
/** Mobile GPU fill-rate ceiling — crisp ~1080p-class density without 3x phone overdraw bloat. */
export const MOBILE_MAX_SCALE = 1.85
export const MOBILE_MAX_DPR = 1.75

/** The 552px roster and the painted stance need separate room. Short touch
 * layouts use the entire right column for controls instead. */
export function useRosterPortrait(width: number, height: number, coarse: boolean) {
  return width < 1100 || height >= width || height <= 540 || (coarse && height <= 800)
}

export function isCompactTouchViewport(cssWidth: number, cssHeight: number, coarsePointer: boolean) {
  return coarsePointer && Math.min(cssWidth, cssHeight) <= 920
}

/** True for phones and tablets whose primary input is coarse touch, without
 * misclassifying touchscreen laptops that pair a fine hover pointer with touch. */
export function isPrimaryTouchDevice(
  coarsePointer: boolean,
  fineHoverPointer: boolean,
  maxTouchPoints: number,
): boolean {
  if (coarsePointer) return true
  return maxTouchPoints > 0 && !fineHoverPointer
}

export function duelCamera(
  playerX: number, opponentX: number,
  highestPoint = camera.height, floor = camera.height - arena.height + arena.floor,
  visibleHeight = camera.height,
) {
  // Leave room for wide stances and weapons as the fighters spread apart.
  const requiredWidth = Math.abs(playerX - opponentX) + 240
  const hudMargin = 52
  const footMargin = 18
  const clampedVisible = Math.max(260, Math.min(camera.height, visibleHeight))
  const verticalFit = (clampedVisible - hudMargin - footMargin) / Math.max(1, floor - highestPoint)
  const zoom = Math.max(1, Math.min(1.26, camera.width / requiredWidth, verticalFit))
  const visibleWidth = camera.width / zoom
  const center = (playerX + opponentX) / 2
  const left = Math.max(0, Math.min(center - visibleWidth / 2, camera.width - visibleWidth))

  // Keep the grounded framing until a jumping fighter needs the space below the HUD.
  const cropTop = camera.height - clampedVisible
  const groundedTop = camera.height - camera.height / zoom
  const top = Math.max(0, Math.min(groundedTop, highestPoint - (cropTop + hudMargin) / zoom))
  return { zoom, left, top }
}

// Reserve the HUD and both thumb rows. Keep the logical arena and combat rules unchanged.
export function portraitDuelHeight(width: number, height: number) {
  if (width <= 0 || height <= width || width > 1024) return undefined
  const available = (height - 240) * camera.width / width
  return available > camera.height ? Math.min(1280, available) : undefined
}

export type PortraitView = { zoom: number; left: number }

export function portraitCamera(
  subjects: number[], height: number, previous?: PortraitView, dt = 0,
): PortraitView {
  const start = Math.max(0, Math.min(...subjects) - 120)
  const end = Math.min(camera.width, Math.max(...subjects) + 120)
  const target = Math.min(height / camera.height, camera.width / (end - start))
  // Widen immediately for new threats, ease back in when a projectile or Echo expires.
  const follow = 1 - Math.exp(-8 * dt)
  const zoom = previous ? Math.min(target, previous.zoom + (target - previous.zoom) * follow) : target
  const width = camera.width / zoom
  const center = (start + end) / 2
  const oldCenter = previous ? previous.left + camera.width / (2 * previous.zoom) : center
  const left = oldCenter + (center - oldCenter) * follow - width / 2
  return { zoom, left: Math.max(0, end - width, Math.min(start, camera.width - width, left)) }
}

export function backingSize(cssWidth: number, cssHeight: number, deviceScale: number) {
  const fit = Math.min(cssWidth / camera.width, cssHeight / camera.height)
  const density = Math.min(MAX_RENDER_SCALE, fit * deviceScale)
  return {
    width: Math.max(1, Math.round(camera.width * density)),
    height: Math.max(1, Math.round(camera.height * density)),
  }
}

// Follow the physical display size up to the selected pixel budget.
export function realtimeBackingSize(
  cssWidth: number, cssHeight: number, deviceScale: number, qualityScale = 1, cover = false, mobile = false, preset = 'auto',
) {
  // The menu crops the longer axis. Size from the same dimension CSS uses to avoid upscaling.
  const fit = (cover ? Math.max : Math.min)(cssWidth / camera.width, cssHeight / camera.height)
  const clampedScale = Math.max(.75, Math.min(1, qualityScale))
  const maxScale = mobile ? MOBILE_MAX_SCALE
    : preset === 'full' && cssWidth >= cssHeight ? FULL_MAX_SCALE : REALTIME_MAX_SCALE
  const maxDpr = mobile ? MOBILE_MAX_DPR : 2
  const density = Math.min(maxScale, fit * Math.min(deviceScale, maxDpr)) * clampedScale
  return {
    width: Math.max(1, Math.round(camera.width * density)),
    height: Math.max(1, Math.round(camera.height * density)),
  }
}

// Draw only the visible center of a portrait menu. Preserve the 16:9 artwork
// coordinates and keep the buffer within the same mobile pixel budget.
export function mobileMenuCrop(cssWidth: number, cssHeight: number, deviceScale: number) {
  const budget = camera.width * camera.height * MOBILE_MAX_SCALE ** 2
  const density = Math.min(deviceScale, MOBILE_MAX_DPR, Math.sqrt(budget / (cssWidth * cssHeight)))
  const width = Math.max(1, Math.round(cssWidth * density))
  const height = Math.max(1, Math.round(cssHeight * density))
  const scale = height / camera.height
  return { width, height, scale, offset: (width - camera.width * scale) / 2 }
}

export type AdaptiveQualityState = {
  scale: number
  slowFrames: number
  fastFrames: number
}

export function createAdaptiveQuality(): AdaptiveQualityState {
  return { scale: 1, slowFrames: 0, fastFrames: 0 }
}

// Only vary ambient work. The backing buffer also carries the fighters and must stay sharp.
export function arenaDetailFor(preset: string, mobile: boolean, scale: number) {
  if (preset === 'full') return { compact: false, stillBackdrop: false }
  if (preset === 'performance') return { compact: true, stillBackdrop: true }
  return { compact: mobile || scale < 1, stillBackdrop: scale <= .75 }
}

// Allow isolated slow frames without changing the arena mid-strike, while
// still catching recurring 60 Hz VSync stutter (e.g. alternating 33 ms / 16.6 ms frames).
export function stepAdaptiveQuality(state: AdaptiveQualityState, frameMs: number): boolean {
  // Ignore tab-switch spikes or paused frames
  if (!Number.isFinite(frameMs) || frameMs <= 0 || frameMs > 120) return false
  if (frameMs > 21) {
    state.slowFrames += 2
    state.fastFrames = Math.max(0, state.fastFrames - 12)
    if (state.slowFrames >= 48 && state.scale > .75) {
      state.scale = state.scale > .88 ? .85 : .75
      state.slowFrames = 0
      state.fastFrames = 0
      return true
    }
  } else if (frameMs <= 18) {
    // A 60 Hz display delivers 16.67 ms frames. Allow normal scheduling jitter,
    // decay prior slow debt gradually, and require sustained headroom before restoring motion.
    state.fastFrames = state.scale < 1 ? state.fastFrames + 1 : 0
    state.slowFrames = Math.max(0, state.slowFrames - 1)
    if (state.fastFrames >= 120 && state.scale < 1) {
      state.scale = state.scale < .82 ? .85 : 1
      state.fastFrames = 0
      return true
    }
  } else {
    state.slowFrames = Math.max(0, state.slowFrames - 1)
    state.fastFrames = Math.max(0, state.fastFrames - 2)
  }
  return false
}

// Cache artwork at the next half-step so resizing does not rerender it for every pixel.
export function artDensity(minimum: number) {
  return Math.min(MAX_RENDER_SCALE, Math.max(1, Math.ceil(minimum * 2) / 2))
}

// Magnify around the contact while keeping a safety margin for both
// silhouettes. A wide shot has no spare pixels for shake at its edges.
export function impactView(
  base: ReturnType<typeof duelCamera>, boost: number, focusX: number, focusY: number,
  shake: { x: number; y: number }, backdropOffset = 0,
) {
  const zoom = base.zoom * (1 + boost)
  const axis = (start: number, extent: number, point: number, kick: number) => {
    const span = extent / base.zoom
    const anchor = Math.max(.28, Math.min(.72, (point - start) / span))
    const origin = start + (span - extent / zoom) * anchor - kick
    return Math.max(0, Math.min(extent - extent / zoom, origin))
  }
  return {
    zoom,
    left: Math.max(backdropOffset, Math.min(camera.width - camera.width / zoom + backdropOffset,
      axis(base.left, camera.width, focusX, shake.x))),
    top: axis(base.top, camera.height, focusY, shake.y),
  }
}
