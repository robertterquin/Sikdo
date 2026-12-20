import {
  cloudDark,
  cloudWarm,
  coolFlashGlow,
  drawCanopySway,
  drawFeatheredPatch,
  drawWaveRegion,
  makeRng,
  rainWind,
  mistLight,
  TAU,
  warmLampGlow,
  windGust,
  wrap,
} from './motion-helpers'
import { camera } from './resolution'

const { width, height } = camera
const WIND_STRENGTH = 1.15

const skyClip = new Path2D('M352 0 L1000 0 L1000 285 L285 285 L285 152 L352 138 Z')
const fullWaterClip = new Path2D('M286 338 L1000 338 L1000 370 L955 370 L918 355 L884 453 L286 453 Z')
const lowerWaterClip = new Path2D('M286 404 L594 406 L615 412 L904 412 L884 453 L286 453 Z')

const boats = [
  { x: 318, y: 348, w: 244, h: 58, phase: .4, heave: 1.75, roll: .013 },
  { x: 594, y: 354, w: 308, h: 58, phase: 2.2, heave: 1.5, roll: .011 },
]

const capizWindows = [
  [14, 115, 68, 76],
  [114, 126, 70, 74],
  [204, 138, 58, 70],
] as const

const stoneReflections = [89, 134, 235, 487, 795]

const rng = makeRng(461)

export const rainLayers = [
  { color: 'rgba(154,180,194,0.22)', speed: 155, slant: .16, count: 95, length: 6, width: .65 },
  { color: 'rgba(196,216,222,0.36)', speed: 275, slant: .21, count: 75, length: 11, width: .9 },
  { color: 'rgba(222,238,242,0.48)', speed: 410, slant: .26, count: 35, length: 18, width: 1.25 },
].map(layer => ({
  ...layer,
  drops: Array.from({ length: layer.count }, () => ({
    x: rng() * (width + 120),
    y: rng() * (height + 60),
    length: layer.length * (.65 + rng() * .7),
    speed: layer.speed * (.85 + rng() * .35),
  })),
}))

const stoneSplashes = Array.from({ length: 26 }, () => ({
  x: 15 + rng() * 965,
  y: 465 + rng() * 88,
  rate: .9 + rng() * .8,
  phase: rng(),
}))

const waterRipples = Array.from({ length: 18 }, () => ({
  x: 305 + rng() * 600,
  y: 365 + rng() * 84,
  rate: .55 + rng() * .45,
  phase: rng(),
}))

const eaveDrips = Array.from({ length: 14 }, (_, i) => {
  const u = (i + .3) / 14
  return {
    x: 12 + u * 326,
    y0: 46 + u * 96,
    y1: 462 + (i % 3) * 14,
    rate: .45 + rng() * .45,
    phase: rng(),
  }
})

export function drawHarborMotion(
  ctx: CanvasRenderingContext2D,
  harbor: HTMLImageElement,
  seconds: number,
  climax = false,
  compact = false,
) {
  const sx = harbor.naturalWidth / width
  const sy = harbor.naturalHeight / height
  const windBoost = climax ? 1.45 : 1
  const gust = windGust(seconds, WIND_STRENGTH * windBoost)
  const step = compact ? 2 : 1

  ctx.save()

  // Drifting monsoon clouds + occasional soft distant sheet lightning (intensified on HULING LABAN)
  ctx.save()
  ctx.clip(skyClip)
  const darkPuff = cloudDark()
  const warmPuff = cloudWarm()
  for (let i = 0; i < 5; i++) {
    const speed = (6 + i * 3.5) * WIND_STRENGTH * windBoost
    const cx = wrap(i * 230 - seconds * speed, 1180) - 180
    const cy = -18 + i * 34 + Math.sin(seconds * .25 + i) * 6
    ctx.globalAlpha = (climax ? .32 : .24) + .08 * Math.sin(seconds * .4 + i)
    ctx.drawImage(i % 2 === 0 ? darkPuff : warmPuff, cx, cy, 420 + i * 35, 118)
  }
  const boltRate = climax ? .21 : .095
  const boltCycle = (seconds * boltRate) % 1
  const boltThresh = climax ? .89 : .94
  const flash = boltCycle > boltThresh
    ? Math.max(0, Math.sin(((boltCycle - boltThresh) / (1 - boltThresh)) * Math.PI * 3)) * (climax ? .36 : .22)
    : 0
  if (flash > .01) {
    ctx.globalAlpha = flash
    ctx.drawImage(coolFlashGlow(), 730 - 390, 140 - 390, 780, 780)
  }
  ctx.restore()

  if (climax) {
    // Driving storm wind streaks & darker monsoon mood on decisive rounds
    ctx.save()
    ctx.fillStyle = 'rgba(10, 24, 34, 0.14)'
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = 'rgba(210, 232, 240, 0.28)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    for (let i = 0; i < 18; i += step) {
      const gx = wrap(i * 68 - seconds * (380 + (i % 4) * 55), width + 180) - 90
      const gy = wrap(i * 41 + seconds * (510 + (i % 3) * 60), height + 80) - 40
      ctx.moveTo(gx, gy)
      ctx.lineTo(gx - 22 * gust, gy + 34)
    }
    ctx.stroke()
    ctx.restore()
  }

  // Subtle warm candle/lamp breathing in the three capiz windows (pre-baked glow sprite)
  const glow = .06 + .045 * Math.sin(seconds * 2.7) + .025 * Math.sin(seconds * 6.1)
  const lampGlow = warmLampGlow()
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = glow * 1.4
  for (const [wx, wy, ww, wh] of capizWindows) {
    const r = ww * .95
    ctx.drawImage(lampGlow, wx + ww * .5 - r, wy + wh * .5 - r, r * 2, r * 2)
  }
  ctx.restore()

  // Distant palm crown and foreground mooring ropes responding to gusts
  drawCanopySway(ctx, harbor, [542, 244, 52, 46], seconds * 1.2, 4.2 * gust, .5, 'bottom')
  drawWaveRegion(ctx, harbor, [880, 405, 36, 56], seconds, 2.5 * gust, .6, .08, 2.2, true, false)
  drawWaveRegion(ctx, harbor, [956, 385, 44, 34], seconds, 1.8 * gust, 1.8 * gust, .09, 2.1, false, false)

  // Upper river surface wave refraction (kept clear behind the hulls so outriggers stay sharp)
  ctx.save()
  ctx.clip(fullWaterClip)
  ctx.globalAlpha = .46
  const upperBand = compact ? 10 : 5
  for (let y = 340; y < 405; y += upperBand) {
    const p = (y - 340) / 65
    const shift = Math.sin(y * .45 - seconds * 2.4) * (.55 + p * 1.05) + Math.sin(y * .19 + seconds * 1.35) * .42
    ctx.drawImage(harbor, (286 - shift) * sx, y * sy, 714 * sx, upperBand * sy, 286, y, 714, upperBand)
  }
  ctx.restore()

  // Buoyant rocking bangka boats with tighter edge feathering and restrained wakes
  // so outriggers stay crisp and near-boat highlights never compete with fighters' weapons.
  for (const boat of boats) {
    const heave = (Math.sin(seconds * 1.38 + boat.phase) + .3 * Math.sin(seconds * 2.55 + boat.phase)) * boat.heave
    const swayX = Math.sin(seconds * .82 + boat.phase) * 1.45 * WIND_STRENGTH
    const pitch = Math.cos(seconds * 1.38 + boat.phase - .45) * boat.roll

    // Soft darkened waterline trough + subtle warm hull reflection beneath each bangka
    ctx.save()
    const wakeY = boat.y + boat.h - 2 + heave * .45
    ctx.strokeStyle = 'rgba(18, 38, 44, 0.24)'
    ctx.lineWidth = 2.0
    ctx.beginPath()
    ctx.moveTo(boat.x + boat.w * .14 + swayX, wakeY)
    ctx.quadraticCurveTo(boat.x + boat.w * .5 + swayX, wakeY + 3.2, boat.x + boat.w * .86 + swayX, wakeY)
    ctx.stroke()

    ctx.strokeStyle = 'rgba(188, 210, 206, 0.14)'
    ctx.lineWidth = .85
    for (let k = 0; k < (compact ? 2 : 3); k++) {
      const p = (seconds * .46 + boat.phase + k * .33) % 1
      const ry = wakeY + 1 + p * 10
      const rw = boat.w * (.24 + p * .15)
      ctx.globalAlpha = (1 - p) * .18
      ctx.beginPath()
      ctx.moveTo(boat.x + boat.w * .5 + swayX - rw, ry)
      ctx.quadraticCurveTo(boat.x + boat.w * .5 + swayX, ry + 1.8, boat.x + boat.w * .5 + swayX + rw, ry)
      ctx.stroke()
    }
    ctx.restore()

    drawFeatheredPatch(
      ctx, harbor, boat.x, boat.y, boat.w, boat.h,
      boat.x + swayX, boat.y + heave, boat.w, boat.h,
      pitch, .5, .74, .09,
    )
  }

  // Lower river cross-swell (below the outriggers so moving water stays cleanly separated from the hulls)
  ctx.save()
  ctx.clip(lowerWaterClip)
  const lowerBand = compact ? 10 : 5
  for (let y = 408; y < 454; y += lowerBand) {
    const depth = (y - 408) / 46
    const shift = Math.sin(y * .36 - seconds * 2.9) * (1.2 + depth * 2.3) + Math.cos(y * .21 + seconds * 1.8) * (.6 + depth * .9)
    ctx.globalAlpha = .58 + depth * .24
    ctx.drawImage(harbor, (286 - shift) * sx, y * sy, 620 * sx, lowerBand * sy, 286, y, 620, lowerBand)
  }
  ctx.restore()

  // Expanding raindrop rings across the river surface
  for (let ri = 0; ri < waterRipples.length; ri += step) {
    const ripple = waterRipples[ri]
    const p = (seconds * ripple.rate + ripple.phase) % 1
    const rad = 1.5 + p * 11
    ctx.beginPath()
    ctx.ellipse(ripple.x, ripple.y, rad, rad * .25, 0, 0, TAU)
    ctx.lineWidth = .8
    ctx.strokeStyle = `rgba(214,228,232,${(1 - p) * .34})`
    ctx.stroke()
  }

  // Shimmering wet cobblestone reflections on the quay
  ctx.lineWidth = 1.1
  for (const [index, x] of stoneReflections.entries()) {
    const offset = index * 1.6
    ctx.beginPath()
    for (let stripe = 0; stripe < 7; stripe++) {
      const y = 468 + stripe * 12 + Math.sin(seconds * 2.1 + stripe + offset) * 1.8
      const shift = Math.sin(seconds * 1.5 - stripe * .85 + offset) * 6
      const half = 4 + (1 + Math.cos(seconds * 2.6 + stripe + offset)) * (4 + stripe * .8)
      ctx.moveTo(x + shift - half, y)
      ctx.lineTo(x + shift + half, y)
    }
    ctx.strokeStyle = 'rgba(255,204,132,0.19)'
    ctx.stroke()
  }

  // Drifting river mist
  ctx.save()
  const haze = mistLight()
  for (let i = 0; i < (compact ? 2 : 3); i++) {
    const mx = wrap(i * 360 - seconds * (14 + i * 7) * WIND_STRENGTH, 1250) - 240
    ctx.globalAlpha = .28 + .08 * Math.sin(seconds * .4 + i)
    ctx.drawImage(haze, mx, 282 + i * 16, 480, 76)
  }
  ctx.restore()

  // Water droplets dripping from the corrugated roof overhang and splashing on the quay
  for (let di = 0; di < eaveDrips.length; di += step) {
    const drip = eaveDrips[di]
    const p = (seconds * drip.rate + drip.phase) % 1
    if (p < .78) {
      const f = p / .78
      const y = drip.y0 + f * f * (drip.y1 - drip.y0)
      const x = drip.x - f * 12 * gust
      ctx.strokeStyle = 'rgba(218,236,240,0.52)'
      ctx.lineWidth = 1.1
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 1.2, y - (4 + f * 9))
      ctx.stroke()
    } else {
      const sp = (p - .78) / .22
      const x = drip.x - 12 * gust
      ctx.strokeStyle = `rgba(220,236,240,${(1 - sp) * .42})`
      ctx.lineWidth = .8
      ctx.beginPath()
      ctx.ellipse(x, drip.y1, 2 + sp * 7, 1 + sp * 2, 0, 0, TAU)
      ctx.stroke()
    }
  }

  // Three depth planes of wind-gusting rain
  const rain = rainWind(seconds, .75, .55, WIND_STRENGTH * windBoost)
  for (const layer of rainLayers) {
    const slant = layer.slant * rain.slope
    const drift = layer.slant * rain.drift
    ctx.beginPath()
    ctx.lineWidth = layer.width
    ctx.strokeStyle = layer.color
    for (let i = 0; i < layer.drops.length; i += step) {
      const drop = layer.drops[i]
      const x = wrap(drop.x - drop.speed * drift, width + 120) - 60
      const y = wrap(drop.y + seconds * drop.speed, height + 60) - 30
      ctx.moveTo(x, y)
      ctx.lineTo(x - drop.length * slant, y + drop.length)
    }
    ctx.stroke()
  }

  // Cobblestone rain crown splashes
  for (let si = 0; si < stoneSplashes.length; si += step) {
    const sp = stoneSplashes[si]
    const p = (seconds * sp.rate + sp.phase) % 1
    const r = 1 + p * 5.5
    ctx.strokeStyle = `rgba(222,238,242,${(1 - p) * .45})`
    ctx.lineWidth = .75
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y, r, r * .28, 0, 0, TAU)
    ctx.stroke()
    if (p < .35) {
      const lift = Math.sin((p / .35) * Math.PI) * 3.5
      ctx.fillStyle = `rgba(235,246,248,${(1 - p / .35) * .55})`
      ctx.fillRect(sp.x - r * .5, sp.y - lift, 1.1, 1.1)
      ctx.fillRect(sp.x + r * .4, sp.y - lift * .8, 1.1, 1.1)
    }
  }

  // Soft sea-spray mist wisps drifting across the wet pier wall (pre-baked sprite)
  const pierMist = mistLight()
  for (let i = 0; i < 2; i++) {
    const mx = wrap(i * 480 - seconds * (14 + i * 5) * WIND_STRENGTH, 1240) - 220
    ctx.globalAlpha = .13 + .04 * Math.sin(seconds * .7 + i * 2.1)
    ctx.drawImage(pierMist, mx, 418 + i * 16, 380, 56)
  }

  ctx.restore()
}
