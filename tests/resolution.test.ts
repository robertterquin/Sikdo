import { expect, it } from 'vitest'
import {
  arenaDetailFor, artDensity, backingSize, camera, createAdaptiveQuality, duelCamera, isCompactTouchViewport,
  isPrimaryTouchDevice, useRosterPortrait, MOBILE_MAX_SCALE, mobileMenuCrop, portraitCamera, portraitDuelHeight, realtimeBackingSize, stepAdaptiveQuality,
} from '../src/render/resolution'
import { DESKTOP_LIT_PIXEL_BUDGET, litSpriteBudget, MOBILE_LIT_PIXEL_BUDGET, setLitSpriteBudget } from '../src/render/komiks'

it('uses cover resolution for portrait menus while keeping battles fitted and capped', () => {
  expect(realtimeBackingSize(390, 844, 1, 1, true).height).toBe(844)
  expect(realtimeBackingSize(390, 844, 1).width).toBe(390)
  expect(realtimeBackingSize(390, 844, 3, 1, true).width).toBe(2560)
})

it('renders the full 16:9 arena at its actual physical pixel size', () => {
  expect(backingSize(800, 450, 2)).toEqual({ width: 1600, height: 900 })
})

it('fits the arena against the limiting fullscreen dimension on Retina displays', () => {
  expect(backingSize(1900, 1100, 2)).toEqual({ width: 3800, height: 2138 })
  expect(backingSize(2400, 700, 2)).toEqual({ width: 2489, height: 1400 })
})

it('limits huge drawing buffers while keeping the arena proportions', () => {
  expect(backingSize(5120, 2880, 3)).toEqual({ width: 5250, height: 2953 })
})

it('rasterizes art at or above the required density within the drawing limit', () => {
  expect(artDensity(0.8)).toBe(1)
  expect(artDensity(1.74)).toBe(2)
  expect(artDensity(3.8)).toBe(4)
  expect(artDensity(5.25)).toBe(5.25)
})

it('frames nearby fighters closely and keeps the floor in view', () => {
  const view = duelCamera(330, 670)
  expect(view.zoom).toBe(1.26)
  expect(view.left + camera.width / view.zoom / 2).toBeCloseTo(500)
  expect((camera.height - view.top) * view.zoom).toBeCloseTo(camera.height)
})

it('makes room above an airborne fighter while keeping the artwork in frame', () => {
  const ground = duelCamera(330, 670)
  const air = duelCamera(330, 670, 86)
  expect(air.zoom).toBe(ground.zoom)
  expect((86 - air.top) * air.zoom).toBeCloseTo(52)
  expect(air.top).toBeLessThan(ground.top)
  const highJump = duelCamera(330, 670, 20, 490)
  expect(highJump.top).toBe(0)
  expect(highJump.zoom).toBeLessThan(ground.zoom)
  expect((490 - highJump.top) * highJump.zoom).toBeLessThanOrEqual(camera.height - 18)
})

it('keeps the close view inside the artwork at either edge', () => {
  expect(duelCamera(90, 190).left).toBe(0)
  const right = duelCamera(810, 910)
  expect(right.left + camera.width / right.zoom).toBeCloseTo(camera.width)
})

it('widens the view as the fighters separate or switch sides', () => {
  const view = duelCamera(145, 805)
  expect(view.zoom).toBeGreaterThan(1)
  expect(view.zoom).toBeLessThan(1.26)
  expect(view.left).toBeLessThan(145)
  expect(view.left + camera.width / view.zoom).toBeGreaterThan(805)
  expect(duelCamera(805, 145)).toEqual(view)
  expect(duelCamera(90, 910)).toEqual({ zoom: 1, left: 0, top: 0 })
})

it('uses native desktop pixels up to UHD on Full without increasing mobile or Auto budgets', () => {
  const full = (w: number, h: number, dpr: number, mobile = false) =>
    realtimeBackingSize(w, h, dpr, 1, false, mobile, 'full')
  expect(full(1920, 1080, 1)).toEqual({ width: 1920, height: 1080 })
  expect(full(1920, 1080, 2)).toEqual({ width: 3840, height: 2160 })
  expect(full(5120, 2880, 1)).toEqual({ width: 3840, height: 2160 })
  expect(full(1280, 720, 3, true).width).toBe(camera.width * MOBILE_MAX_SCALE)
  expect(realtimeBackingSize(3840, 2160, 1, 1, false, false, 'performance').width).toBe(2560)
})

it('caps Auto backing resolution at QHD (2560x1440) and steps adaptive quality smoothly under load', () => {
  expect(realtimeBackingSize(1920, 1080, 2, 1)).toEqual({ width: 2560, height: 1440 })
  expect(realtimeBackingSize(1280, 720, 1, 1)).toEqual({ width: 1280, height: 720 })
  expect(realtimeBackingSize(1920, 1080, 2, .85)).toEqual({ width: 2176, height: 1224 })

  const state = createAdaptiveQuality()
  let changed = false
  for (let i = 0; i < 24; i++) changed = stepAdaptiveQuality(state, 28) || changed
  expect(changed).toBe(true)
  expect(state.scale).toBe(.85)

  for (let i = 0; i < 24; i++) stepAdaptiveQuality(state, 28)
  expect(state.scale).toBe(.75)

  for (let i = 0; i < 120; i++) stepAdaptiveQuality(state, 14)
  expect(state.scale).toBe(.85)
  for (let i = 0; i < 120; i++) stepAdaptiveQuality(state, 14)
  expect(state.scale).toBe(1)
})

it('reserves portrait control space without changing wide or very short layouts', () => {
  expect(portraitDuelHeight(390, 844)).toBe(1280)
  expect(portraitDuelHeight(320, 568)).toBe(1025)
  expect(portraitDuelHeight(768, 1024)).toBeCloseTo(1020.83)
  expect(portraitDuelHeight(390, 400)).toBeUndefined()
  expect(portraitDuelHeight(844, 390)).toBeUndefined()
})

it('frames both sides, jumps and the floor inside the taller portrait buffer', () => {
  const height = 1280
  const near = portraitCamera([447, 553], height)
  expect(near.zoom * camera.height).toBeCloseTo(height)
  expect(near.zoom).toBeGreaterThan(duelCamera(447, 553).zoom)
  expect(portraitCamera([553, 447], height)).toEqual(near)
  expect(portraitCamera([90, 910], height, near, .016)).toEqual({ zoom: 1, left: 0 })
  expect(portraitCamera([90, 210], height).left).toBe(0)
  const right = portraitCamera([810, 910], height)
  expect(right.left + camera.width / right.zoom).toBeCloseTo(camera.width)
})

it('immediately includes distant projectiles and Echoes, then eases inward', () => {
  const close = portraitCamera([440, 560], 1280)
  const wide = portraitCamera([440, 560, 90, 890], 1280, close, .016)
  expect(wide).toEqual({ zoom: 1, left: 0 })
  const step = portraitCamera([440, 560], 1280, wide, .016)
  expect(step.zoom).toBeGreaterThan(wide.zoom)
  expect(step.zoom).toBeLessThan(close.zoom)
})

it('caps mobile touch backing density and lit-sprite pixel budget without shrinking desktop', () => {
  expect(isCompactTouchViewport(390, 844, true)).toBe(true)
  expect(isCompactTouchViewport(844, 390, true)).toBe(true)
  expect(isCompactTouchViewport(1440, 900, false)).toBe(false)
  expect(isCompactTouchViewport(1366, 1024, true)).toBe(false)

  // Touchscreen laptops (fine hover pointer + maxTouchPoints > 0) stay on desktop UI/budgets.
  expect(isPrimaryTouchDevice(false, true, 10)).toBe(false)
  expect(isPrimaryTouchDevice(false, true, 0)).toBe(false)
  expect(isPrimaryTouchDevice(true, false, 5)).toBe(true)
  expect(isPrimaryTouchDevice(true, true, 5)).toBe(true)
  expect(isPrimaryTouchDevice(false, false, 5)).toBe(true)

  const mobileCover = realtimeBackingSize(390, 844, 3, 1, true, true)
  expect(mobileCover.width).toBe(Math.round(camera.width * MOBILE_MAX_SCALE))
  const mobileLandscape = realtimeBackingSize(844, 390, 3, 1, false, true)
  const desktopLandscape = realtimeBackingSize(844, 390, 3, 1, false, false)
  expect(mobileLandscape.width).toBeLessThan(desktopLandscape.width)

  setLitSpriteBudget(true)
  expect(litSpriteBudget()).toBe(MOBILE_LIT_PIXEL_BUDGET)
  setLitSpriteBudget(false)
  expect(litSpriteBudget()).toBe(DESKTOP_LIT_PIXEL_BUDGET)

  // Wide full-bleed landscape (e.g. iPhone XS 812x310 -> visibleHeight ~382) reduces zoom to keep jumps below HUD
  const desktopJump = duelCamera(330, 670, 140, 510, camera.height)
  const wideJump = duelCamera(330, 670, 140, 510, 382)
  expect(wideJump.zoom).toBeLessThanOrEqual(desktopJump.zoom)
  expect(wideJump.zoom).toBeGreaterThanOrEqual(1)
})

it('restores both quality steps on a 60 Hz phone without reacting to a single hitch', () => {
  const state = createAdaptiveQuality()
  for (let i = 0; i < 48; i++) stepAdaptiveQuality(state, 33)
  expect(state.scale).toBe(.75)
  for (let i = 0; i < 119; i++) stepAdaptiveQuality(state, 1000 / 60)
  expect(state.scale).toBe(.75)
  expect(stepAdaptiveQuality(state, 1000 / 60)).toBe(true)
  expect(state.scale).toBe(.85)
  for (let i = 0; i < 150; i++) stepAdaptiveQuality(state, i === 94 ? 34 : 16.7)
  expect(state.scale).toBe(1)
})

it('holds resolution on unstable frame pacing and ignores background gaps', () => {
  const state = createAdaptiveQuality()
  for (let i = 0; i < 24; i++) stepAdaptiveQuality(state, 30)
  for (const gap of [0, NaN, 800]) expect(stepAdaptiveQuality(state, gap)).toBe(false)
  for (let i = 0; i < 1200; i++) stepAdaptiveQuality(state, i % 6 === 0 ? 33 : 16.6)
  expect(state.scale).toBe(.85)
})

it('steps down under alternating 60 Hz VSync stutter instead of staying locked at full resolution', () => {
  const state = createAdaptiveQuality()
  for (let i = 0; i < 96; i++) stepAdaptiveQuality(state, i % 2 === 0 ? 33.3 : 16.6)
  expect(state.scale).toBe(.85)
  for (let i = 0; i < 96; i++) stepAdaptiveQuality(state, i % 2 === 0 ? 33.3 : 16.6)
  expect(state.scale).toBe(.75)
})

it('spends the portrait menu buffer on visible pixels while keeping the painting centered', () => {
  const phone = mobileMenuCrop(390, 844, 3)
  const wide = realtimeBackingSize(390, 844, 3, 1, true, true)
  expect(phone.width * phone.height).toBeLessThan(wide.width * wide.height)
  expect(phone.height).toBeGreaterThan(wide.height)
  for (const view of [phone, mobileMenuCrop(820, 1180, 2), mobileMenuCrop(320, 568, 1)]) {
    expect(view.offset + camera.width * view.scale / 2).toBeCloseTo(view.width / 2)
    expect(view.scale * camera.height).toBeCloseTo(view.height)
    expect(view.width * view.height).toBeLessThanOrEqual((wide.width + 1) * (wide.height + 1))
  }
})

it('adapts arena effects after sustained load and respects manual choices', () => {
  const quality = createAdaptiveQuality()
  const step = (frames: number, ms: number) => {
    for (let i = 0; i < frames; i++) stepAdaptiveQuality(quality, ms)
    return arenaDetailFor('auto', false, quality.scale)
  }
  const full = { compact: false, stillBackdrop: false }
  const lighter = { compact: true, stillBackdrop: false }
  const performance = { compact: true, stillBackdrop: true }
  expect(arenaDetailFor('auto', true, 1)).toEqual(lighter)
  expect(step(23, 30)).toEqual(full)
  expect(step(1, 30)).toEqual(lighter)
  expect(step(24, 30)).toEqual(performance)
  expect(arenaDetailFor('full', true, quality.scale)).toEqual(full)
  expect(step(120, 16)).toEqual(lighter)
  expect(step(120, 16)).toEqual(full)
  expect(arenaDetailFor('performance', false, quality.scale)).toEqual(performance)
})

it('keeps the fighter illustration clear of the roster and landscape controls', () => {
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1024, 768], [1180, 780], [1200, 1600]]) {
    expect(useRosterPortrait(w, h, true)).toBe(true)
  }
  expect(useRosterPortrait(1180, 780, false)).toBe(false)
  expect(useRosterPortrait(1280, 720, false)).toBe(false)
  expect(useRosterPortrait(1366, 1024, true)).toBe(false)
})
