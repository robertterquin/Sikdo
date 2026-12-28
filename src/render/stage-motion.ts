import { homeScenes } from '../expansion/arenas'
import { forgeHeat, lanternGlow } from './arena-light'
import { drawSaltpans } from './saltpans-motion'
import { drawCanefield } from './canefield-motion'
import { drawBanyan } from './banyan-motion'
import { drawCanyon } from './canyon-motion'
import { drawBeacon, drawBeaconRain } from './beacon-motion'
import { rainLayers } from './harbor-motion'
import {
  cloudDark,
  cloudWarm,
  coolFlashGlow,
  dawnSkyGlow,
  drawCanopySway,
  drawDistantBird,
  drawFeatheredPatch,
  drawMaterialSway,
  drawWaveRegion,
  makeRng,
  rainWind,
  millWheelShadow,
  mistDawn,
  mistLight,
  TAU,
  warmLampGlow,
  windGust,
  wrap,
  type Region,
} from './motion-helpers'
import { camera } from './resolution'
import { activeTwist, arena, type Round } from '../game/combat'
import type { StageId } from '../game/stages'
import { stageReactionStyles } from './stage-lighting'

const { width, height } = camera
const WIND_STRENGTH = 1.15

// ==================== PAMILIHAN SA GABI (NIGHT MARKET) ====================
// Tight shade-only crops pinned strictly below each fixed eave hook so plaster walls and beams never rock.
const marketLanterns = [
  { x: 103, y: 141, w: 58, h: 43, hookX: 132, hookY: 131, phase: .2, maxAng: .075, big: true },
  { x: 242, y: 256, w: 36, h: 25, hookX: 260, hookY: 250, phase: 1.4, maxAng: .062, big: false },
  { x: 399, y: 295, w: 24, h: 19, hookX: 411, hookY: 290, phase: 2.3, maxAng: .054, big: false },
  { x: 529, y: 297, w: 23, h: 18, hookX: 540, hookY: 292, phase: 3.1, maxAng: .054, big: false },
  { x: 891, y: 174, w: 56, h: 43, hookX: 918, hookY: 164, phase: .9, maxAng: .072, big: true },
  { x: 934, y: 254, w: 32, h: 24, hookX: 950, hookY: 248, phase: 2.0, maxAng: .058, big: false },
] as const

// Pair each wet cobblestone reflection column with its overhead lantern index so reflections track exact swing & flicker.
const marketReflectionColumns: ReadonlyArray<{ x: number; lamp: number; lever: number }> = [
  { x: 88, lamp: 0, lever: 52 },
  { x: 132, lamp: 0, lever: 86 },
  { x: 254, lamp: 1, lever: 62 },
  { x: 411, lamp: 2, lever: 46 },
  { x: 540, lamp: 3, lever: 46 },
  { x: 742, lamp: 3, lever: 34 },
  { x: 918, lamp: 4, lever: 84 },
]

const rngMarket = makeRng(902)
const marketMoths = Array.from({ length: 10 }, (_, i) => ({
  lamp: i < 5 ? 0 : 1,
  radiusX: 12 + rngMarket() * 24,
  radiusY: 7 + rngMarket() * 14,
  speed: (rngMarket() > .5 ? 1 : -1) * (1.8 + rngMarket() * 2.2),
  phase: rngMarket() * TAU,
  size: .8 + rngMarket() * .9,
}))

const marketSplashes = Array.from({ length: 22 }, () => ({
  x: 20 + rngMarket() * 960,
  y: 446 + rngMarket() * 105,
  rate: .85 + rngMarket() * .75,
  phase: rngMarket(),
}))

const marketFireflies = Array.from({ length: 8 }, () => ({
  x0: 80 + rngMarket() * 840,
  y0: 155 + rngMarket() * 195,
  ampX: 16 + rngMarket() * 24,
  ampY: 10 + rngMarket() * 16,
  speed: .55 + rngMarket() * .65,
  phase: rngMarket() * TAU,
}))

function drawMarket(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const sx = art.naturalWidth / width
  const sy = art.naturalHeight / height
  const gust = windGust(time, WIND_STRENGTH)
  const step = compact ? 2 : 1

  // Drifting night storm clouds
  ctx.save()
  ctx.beginPath()
  ctx.rect(240, 0, 760, 250)
  ctx.clip()
  const darkPuff = cloudDark()
  const warmPuff = cloudWarm()
  for (let i = 0; i < 4; i++) {
    const cx = wrap(i * 270 - time * (5 + i * 3) * WIND_STRENGTH, 1200) - 200
    ctx.globalAlpha = .22
    ctx.drawImage(i % 2 ? warmPuff : darkPuff, cx, 10 + i * 38, 430, 105)
  }
  ctx.restore()

  // Overhanging branches, distant palm, billowing canvas awnings, and hanging bananas
  drawCanopySway(ctx, art, [165, 0, 240, 185], time * 1.15, 6.2 * gust, .2, 'top')
  drawCanopySway(ctx, art, [0, 0, 180, 95], time * 1.1, 4.5 * gust, 1.3, 'top')
  drawCanopySway(ctx, art, [470, 200, 48, 46], time * 1.3, 3.8 * gust, 2.0, 'bottom')
  drawWaveRegion(ctx, art, [175, 195, 168, 72], time, 4.2 * gust, 1.8 * gust, .06, 2.5, true, false)
  drawWaveRegion(ctx, art, [345, 258, 245, 52], time, 3.2 * gust, 1.4 * gust, .07, 2.2, true, false)
  drawWaveRegion(ctx, art, [770, 185, 195, 100], time, 4.8 * gust, 2.0 * gust, .055, 2.35, true, false)
  drawWaveRegion(ctx, art, [168, 258, 74, 43], time, 2.4 * gust, .4, .08, 1.9, true, false)

  // Background night river shimmer and gentle boat bobbing
  ctx.save()
  ctx.beginPath()
  ctx.rect(592, 294, 242, 82)
  ctx.clip()
  ctx.globalAlpha = .65
  const riverBand = compact ? 12 : 6
  for (let y = 296; y < 375; y += riverBand) {
    const shift = Math.sin(y * .42 - time * 2.8) * 1.8
    ctx.drawImage(art, (592 - shift) * sx, y * sy, 242 * sx, riverBand * sy, 592, y, 242, riverBand)
  }
  ctx.restore()
  const boatBob = Math.sin(time * 1.5) * 1.5
  drawFeatheredPatch(ctx, art, 600, 314, 196, 46, 600, 314 + boatBob, 196, 46, Math.cos(time * 1.5) * .012, .5, .7, .16)

  // Independent pendulum-swinging lantern shades below fixed eave hooks + synchronized warm halos
  const lampState: { angle: number; glow: number; cx: number; cy: number }[] = []
  const lampGlow = warmLampGlow()
  for (const l of marketLanterns) {
    const ang = (Math.sin(time * 1.65 + l.phase) + .35 * Math.sin(time * 2.9 + l.phase)) * l.maxAng * Math.min(1.45, .65 + gust * .62)
    // Fixed iron hook anchored to the wooden eave so the attachment stays 100% still while the shade swings below.
    ctx.strokeStyle = 'rgba(26, 20, 18, 0.84)'
    ctx.lineWidth = l.big ? 1.8 : 1.2
    ctx.beginPath()
    ctx.moveTo(l.hookX, l.hookY)
    ctx.lineTo(l.x + l.w * .5, l.y + 2)
    ctx.stroke()

    drawFeatheredPatch(ctx, art, l.x, l.y, l.w, l.h, l.x, l.y, l.w, l.h, ang, .5, .04, .10)

    const cx = l.x + l.w * .5 - Math.sin(ang) * l.h * .72
    const cy = l.y + l.h * .64
    const flicker = lanternGlow(time, l.phase)
    lampState.push({ angle: ang, glow: flicker, cx, cy })
    const r = l.big ? 88 : 44
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = flicker * 1.35
    ctx.drawImage(lampGlow, cx - r, cy - r, r * 2, r * 2)
    ctx.restore()
  }

  // Orbiting moths around the two foreground hanging lanterns (tracking the true swung shade centers)
  const lampCenters: readonly [number, number][] = [
    [lampState[0].cx, lampState[0].cy + 4],
    [lampState[4].cx, lampState[4].cy + 4],
  ]
  ctx.fillStyle = 'rgba(255,232,175,0.78)'
  for (const m of marketMoths) {
    const [bx, by] = lampCenters[m.lamp]
    const mx = bx + Math.cos(time * m.speed + m.phase) * m.radiusX + Math.sin(time * 4.1 + m.phase) * 4
    const my = by + Math.sin(time * m.speed * 1.3 + m.phase) * m.radiusY
    ctx.beginPath()
    ctx.arc(mx, my, m.size, 0, TAU)
    ctx.fill()
  }

  // Swinging golden lantern reflections across the wet market stones locked directly to each lantern's angle & flicker
  ctx.lineWidth = 1.25
  for (const [idx, col] of marketReflectionColumns.entries()) {
    const source = lampState[col.lamp]
    const swing = -Math.sin(source.angle) * col.lever
    const glowScale = .68 + source.glow * 2.1
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const ph = time * 2.3 + i * 1.5 + idx
      const depth = (i + 1) / 8
      const y = 445 + i * 13 + Math.sin(ph) * 2.1
      const sh = swing * (.55 + depth * .75) + Math.sin(ph * .7) * (5 + depth * 3.5)
      const half = 5 + (1 + Math.sin(ph)) * (4.5 + i * 1.05)
      ctx.moveTo(col.x + sh - half, y)
      ctx.lineTo(col.x + sh + half, y)
    }
    ctx.strokeStyle = `rgba(255,205,130,${Math.min(.26, .12 * glowScale)})`
    ctx.stroke()
  }

  // Two-layer wind-swept night rain and cobblestone crown splashes
  const rain = rainWind(time, .75, .5)
  for (let li = 0; li < 2; li++) {
    const layer = rainLayers[li]
    const slant = layer.slant * rain.slope
    const drift = layer.slant * rain.drift
    ctx.beginPath()
    ctx.lineWidth = layer.width
    ctx.strokeStyle = li ? 'rgba(202,216,214,0.34)' : 'rgba(164,182,188,0.20)'
    for (let i = 0; i < layer.drops.length; i += step) {
      const drop = layer.drops[i]
      const x = wrap(drop.x - drop.speed * drift, width + 120) - 60
      const y = wrap(drop.y + time * drop.speed, height + 60) - 30
      ctx.moveTo(x, y)
      ctx.lineTo(x - drop.length * slant, y + drop.length)
    }
    ctx.stroke()
  }
  for (let si = 0; si < marketSplashes.length; si += step) {
    const sp = marketSplashes[si]
    const p = (time * sp.rate + sp.phase) % 1
    const r = 1.2 + p * 5.2
    ctx.strokeStyle = `rgba(236,220,196,${(1 - p) * .36})`
    ctx.lineWidth = .75
    ctx.beginPath()
    ctx.ellipse(sp.x, sp.y, r, r * .26, 0, 0, TAU)
    ctx.stroke()
  }

  // Soft pulsing night-market alitaptap (fireflies) drifting past stalls & foliage
  ctx.save()
  ctx.fillStyle = '#ffe89c'
  for (const ff of marketFireflies) {
    const pulse = .5 + .5 * Math.sin(time * 2.6 + ff.phase)
    if (pulse < .18) continue
    const fx = ff.x0 + Math.sin(time * ff.speed + ff.phase) * ff.ampX
    const fy = ff.y0 + Math.cos(time * ff.speed * .85 + ff.phase) * ff.ampY
    ctx.globalAlpha = pulse * .68
    ctx.beginPath()
    ctx.arc(fx, fy, 1.1 + pulse * 1.1, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// ==================== HAGDAN NG PALAYAN (RICE TERRACES) ====================
const valleyFogBands = [
  { y: 178, h: 58, w: 420, speed: 7, alpha: .34, off: 0 },
  { y: 215, h: 68, w: 470, speed: 12, alpha: .42, off: 260 },
  { y: 248, h: 64, w: 440, speed: 17, alpha: .38, off: 540 },
  { y: 282, h: 58, w: 390, speed: 22, alpha: .30, off: 120 },
  { y: 205, h: 54, w: 360, speed: 9.5, alpha: .32, off: 760 },
]

const paddyRipples: readonly [number, number][] = [
  [147, 294], [202, 326], [238, 362], [312, 385], [412, 405], [486, 419], [681, 398], [748, 382], [872, 408],
]

// Narrow interior paddy rice-shoot bands clear of the curved stone banks and earthen dikes.
const terraceRicePockets: readonly Region[] = [
  [112, 312, 118, 22],
  [156, 344, 134, 24],
  [218, 376, 152, 24],
  [308, 400, 146, 20],
  [656, 386, 128, 22],
  [738, 364, 156, 22],
]

const terraceShootRows = [
  { x0: 118, x1: 238, y: 325, step: 11 },
  { x0: 158, x1: 298, y: 356, step: 11 },
  { x0: 214, x1: 382, y: 389, step: 12 },
  { x0: 304, x1: 454, y: 410, step: 12 },
  { x0: 662, x1: 806, y: 398, step: 12 },
  { x0: 742, x1: 912, y: 376, step: 12 },
] as const

const rngTerraces = makeRng(613)
const terraceDew = Array.from({ length: 14 }, () => ({
  x0: 70 + rngTerraces() * 860,
  y0: 270 + rngTerraces() * 145,
  rise: 12 + rngTerraces() * 16,
  drift: 8 + rngTerraces() * 14,
  speed: .22 + rngTerraces() * .2,
  phase: rngTerraces() * TAU,
}))

function drawTerraces(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const gust = windGust(time, WIND_STRENGTH)
  const dawnPuff = mistDawn()
  const warmPuff = cloudWarm()
  const step = compact ? 2 : 1

  // Drifting highland dawn clouds
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, 200)
  ctx.clip()
  for (let i = 0; i < 4; i++) {
    const cx = wrap(i * 300 + time * (4 + i * 2.5) * WIND_STRENGTH, 1280) - 240
    ctx.globalAlpha = .22
    ctx.drawImage(i % 2 ? warmPuff : dawnPuff, cx, 8 + i * 32, 460, 92)
  }
  ctx.restore()

  // Breathing dawn light warming the central valley notch (pre-baked radial sprite)
  const baseAlpha = ctx.globalAlpha
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = baseAlpha * (.08 + .045 * Math.sin(time * .45)) * 1.4
  ctx.drawImage(dawnSkyGlow(), 575 - 260, 210 - 260, 520, 520)
  // Signature highland moment: a slow mountain-ridge sunbeam break sweeping sequentially down the flooded terrace tiers.
  if (!compact) {
    const sunSweep = wrap(time / 15, 1)
    const tiers: readonly [number, number, number, number, number][] = [
      [190, 262, 230, 48, .12],
      [365, 304, 260, 52, .34],
      [545, 342, 245, 54, .56],
    ]
    const sun = dawnSkyGlow()
    for (const [tx, ty, tw, th, start] of tiers) {
      const local = (sunSweep - start) / .38
      if (local <= 0 || local >= 1) continue
      const bloom = Math.sin(local * Math.PI) ** 2
      ctx.globalAlpha = baseAlpha * .15 * bloom
      ctx.drawImage(sun, tx + local * 26, ty, tw, th)
    }
  }
  ctx.restore()

  // Multi-layer parallax valley fog rolling between mountain ridges
  ctx.save()
  for (const [i, fb] of valleyFogBands.entries()) {
    const fx = wrap(fb.off + time * fb.speed * WIND_STRENGTH, 1380) - 340
    const fy = fb.y + Math.sin(time * .35 + i) * 6
    ctx.globalAlpha = fb.alpha * (.82 + .18 * Math.sin(time * .4 + i * 1.7))
    ctx.drawImage(dawnPuff, fx, fy, fb.w, fb.h)
  }
  ctx.restore()

  // Keep earthen paddy walls and stone banks strictly rigid; sway only interior rice tips with a traveling breeze.
  for (let i = 0; i < terraceRicePockets.length; i += step) {
    const pocket = terraceRicePockets[i]
    const localTime = time - pocket[0] / 210
    drawMaterialSway(ctx, art, pocket, localTime, 1.85 * windGust(localTime, WIND_STRENGTH), 2.1, i * .9, 'bottom', compact)
  }
  drawCanopySway(ctx, art, [120, 415, 860, 22], time * 1.45, 2.6 * gust, .9, 'bottom')
  drawCanopySway(ctx, art, [0, 152, 72, 120], time * 1.1, 6.2 * gust, .1, 'bottom')
  drawCanopySway(ctx, art, [0, 232, 112, 132], time * 1.0, 4.6 * gust, 1.4, 'bottom')

  // Traveling breeze wave bending sunlit rice tips across the flooded tiers without shifting the banks.
  const waveFront = wrap(time * 115 * WIND_STRENGTH, 1250) - 125
  ctx.save()
  ctx.strokeStyle = 'rgba(206, 224, 184, 0.34)'
  ctx.lineWidth = 1.0
  ctx.beginPath()
  for (const row of terraceShootRows) {
    for (let x = row.x0; x <= row.x1; x += row.step) {
      const dist = Math.abs(x - waveFront)
      if (dist > 135) continue
      const push = (1 - dist / 135) ** 2
      const lean = (2.6 + 4.4 * push) * gust
      const tipY = row.y - 6.5 + push * 1.8
      ctx.moveTo(x, row.y)
      ctx.quadraticCurveTo(x + lean * .45, row.y - 3.5, x + lean, tipY)
    }
  }
  ctx.stroke()
  const waveLeft = Math.max(95, waveFront - 85)
  const waveRight = Math.min(940, waveFront + 85)
  if (waveRight > waveLeft) {
    ctx.globalCompositeOperation = 'screen'
    const wg = ctx.createLinearGradient(waveFront - 85, 0, waveFront + 85, 0)
    wg.addColorStop(0, 'rgba(205,228,236,0)')
    wg.addColorStop(.5, 'rgba(205,228,236,0.095)')
    wg.addColorStop(1, 'rgba(205,228,236,0)')
    ctx.fillStyle = wg
    ctx.fillRect(waveLeft, 305, waveRight - waveLeft, 118)
  }
  ctx.restore()

  // Concentric flooded paddy water ripples
  ctx.lineWidth = .7
  for (const [i, [x, y]] of paddyRipples.entries()) {
    const age = (time * (.36 + i * .04) + i * .43) % 1
    const r = 1.5 + age * 11
    ctx.strokeStyle = `rgba(210,232,235,${(1 - age) * .36})`
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * .24, 0, 0, TAU)
    ctx.stroke()
  }

  // Gliding highland swifts crossing the misty valley
  ctx.strokeStyle = 'rgba(46,60,74,0.65)'
  ctx.lineWidth = 1.25
  for (let b = 0; b < 4; b++) {
    const bx = wrap(b * 240 + time * (28 + b * 6), 1140) - 70
    const by = 148 + b * 24 + Math.sin(time * 1.1 + b * 2) * 14
    const flap = Math.sin(time * 6.5 + b * 1.9) * 3.2
    drawDistantBird(ctx, bx, by, 4.5 + (b % 2) * 1.8, flap)
  }

  // Rising sunrise morning-dew motes above the flooded terraces
  ctx.save()
  ctx.fillStyle = '#f6ebd0'
  for (let di = 0; di < terraceDew.length; di += step) {
    const dew = terraceDew[di]
    const cycle = (time * dew.speed + dew.phase / TAU) % 1
    const dx = dew.x0 + Math.sin(time * .8 + dew.phase) * dew.drift
    const dy = dew.y0 - cycle * dew.rise * 2.4
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * .45
    ctx.beginPath()
    ctx.arc(dx, dy, 1.15, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// ==================== BAKURAN NG GILINGAN (SUGAR MILL) ====================
const MILL_WHEEL_X = 953
const MILL_WHEEL_Y = 317
const MILL_WHEEL_RADIUS = 53
const MILL_WHEEL_SQUASH = .65
const MILL_WHEEL_OMEGA = 1.05
const MILL_PULLEY_X = 834
const MILL_PULLEY_Y = 211
const MILL_PULLEY_RADIUS = 17
const MILL_PULLEY_SQUASH = .64

// Inner spoke cavity inside the thick 3D cast-iron rim, keeping the outer rim, timber post, and base plinth stationary.
const millWheelClip = new Path2D()
millWheelClip.ellipse(MILL_WHEEL_X, MILL_WHEEL_Y, 35, 53, 0, 0, TAU)

// Foreground cast-iron axle bearing collar and A-frame support pedestal restored over the spinning spokes from art.
const millBearingMask = new Path2D('M947 308 L985 305 L985 372 L949 372 L959 327 L947 325 Z')

const millPulleyClip = new Path2D()
millPulleyClip.ellipse(MILL_PULLEY_X, MILL_PULLEY_Y, 17, 17, 0, 0, TAU)

// Upper taut leather belt + lower return belt polygons strictly matching the painted belt edges.
const millBeltClip = new Path2D('M848 196 L972 260 L967 270 L844 203 Z M851 212 L903 304 L898 316 L843 214 Z')

const millDrums = [
  { x: 690, y: 263, w: 146, h: 42, dir: 1 },
  { x: 690, y: 312, w: 146, h: 44, dir: -1 },
]

const rngMill = makeRng(314)
const millDust = Array.from({ length: 78 }, () => ({
  u: rngMill(),
  depth: rngMill(),
  speed: .055 + rngMill() * .06,
  swirl: .6 + rngMill() * 1.1,
  phase: rngMill() * TAU,
}))

const millEmbers = Array.from({ length: 10 }, () => ({
  x0: 25 + rngMill() * 165,
  y0: 295 + rngMill() * 115,
  speed: .14 + rngMill() * .16,
  swirl: 1.2 + rngMill() * 1.2,
  phase: rngMill() * TAU,
  size: .9 + rngMill() * 1.1,
}))

function drawMill(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const gust = windGust(time, WIND_STRENGTH)

  // Drifting twilight clouds
  ctx.save()
  ctx.beginPath()
  ctx.rect(140, 0, 860, 225)
  ctx.clip()
  const darkPuff = cloudDark()
  const warmPuff = cloudWarm()
  for (let i = 0; i < 4; i++) {
    const cx = wrap(i * 260 + time * (5 + i * 2.5) * WIND_STRENGTH, 1220) - 210
    ctx.globalAlpha = .2
    ctx.drawImage(i % 2 ? warmPuff : darkPuff, cx, 8 + i * 38, 430, 96)
  }
  ctx.restore()

  // Warm interior lamp glow in the left brick building's capiz window + matching warm cobblestone spill
  const millWindowGlow = .1 + .045 * Math.sin(time * 2.6) + .025 * Math.sin(time * 5.9)
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = millWindowGlow * 1.5
  ctx.drawImage(warmLampGlow(), 88 - 74, 240 - 74, 148, 148)
  ctx.globalAlpha = millWindowGlow * .95
  ctx.drawImage(warmLampGlow(), 48, 448, 186, 62)
  ctx.restore()

  // Swaying skyline palm crowns
  drawCanopySway(ctx, art, [240, 206, 52, 54], time * 1.15, 4.4 * gust, .3, 'bottom')
  drawCanopySway(ctx, art, [284, 210, 52, 54], time * 1.1, 4.2 * gust, 1.5, 'bottom')
  drawCanopySway(ctx, art, [328, 230, 44, 46], time * 1.25, 3.6 * gust, 2.7, 'bottom')

  // Continuously rotating foreshortened cast-iron flywheel spokes inside the stationary outer rim,
  // with the foreground bearing collar & A-frame support overpainted back on top from art.
  const theta = time * MILL_WHEEL_OMEGA
  ctx.save()
  ctx.beginPath()
  ctx.rect(916, 260, 68, 108)
  ctx.clip()
  ctx.clip(millWheelClip)
  ctx.translate(MILL_WHEEL_X, MILL_WHEEL_Y)
  ctx.scale(MILL_WHEEL_SQUASH, 1)
  ctx.drawImage(millWheelShadow(), -56, -56, 112, 112)
  ctx.rotate(theta)
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * TAU
    const c = Math.cos(a)
    const sn = Math.sin(a)
    ctx.strokeStyle = 'rgba(34, 22, 16, 0.82)'
    ctx.lineWidth = 6.2
    ctx.beginPath()
    ctx.moveTo(c * 9, sn * 9)
    ctx.lineTo(c * 51, sn * 51)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(104, 68, 44, 0.78)'
    ctx.lineWidth = 3.8
    ctx.beginPath()
    ctx.moveTo(c * 10, sn * 10)
    ctx.lineTo(c * 50, sn * 50)
    ctx.stroke()
    ctx.strokeStyle = 'rgba(198, 146, 94, 0.36)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(c * 11 - sn * 1.4, sn * 11 + c * 1.4)
    ctx.lineTo(c * 49 - sn * 1.4, sn * 49 + c * 1.4)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(168, 116, 72, 0.34)'
  ctx.lineWidth = 3.2
  ctx.beginPath()
  ctx.arc(0, 0, 50, 0, TAU)
  ctx.stroke()
  ctx.restore()

  // Restore the static foreground iron bearing collar and A-frame pedestal cleanly in front of the spinning spokes.
  const sx = art.naturalWidth / width
  const sy = art.naturalHeight / height
  ctx.save()
  ctx.clip(millBearingMask)
  ctx.drawImage(art, 946 * sx, 304 * sy, 40 * sx, 70 * sy, 946, 304, 40, 70)
  ctx.restore()

  // Spinning upper pulley wheel strictly synchronized by radius ratio (R_wheel / R_pulley) inside its painted rim.
  const pulleyTheta = theta * (MILL_WHEEL_RADIUS / MILL_PULLEY_RADIUS)
  ctx.save()
  ctx.clip(millPulleyClip)
  ctx.translate(MILL_PULLEY_X, MILL_PULLEY_Y)
  ctx.scale(MILL_PULLEY_SQUASH, 1)
  ctx.rotate(pulleyTheta)
  ctx.strokeStyle = 'rgba(176,126,80,0.44)'
  ctx.lineWidth = 2.0
  for (let s = 0; s < 4; s++) {
    const a = (s / 4) * TAU
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(Math.cos(a) * MILL_PULLEY_RADIUS, Math.sin(a) * MILL_PULLEY_RADIUS)
    ctx.stroke()
  }
  ctx.strokeStyle = 'rgba(42,26,18,0.38)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(0, 0, MILL_PULLEY_RADIUS - 2, 0, TAU)
  ctx.stroke()
  ctx.restore()

  // Drive belt grain clipped strictly to the painted leather belt edges and synced to flywheel rim linear speed.
  const beltSpeed = MILL_WHEEL_OMEGA * MILL_WHEEL_RADIUS
  ctx.save()
  ctx.clip(millBeltClip)
  ctx.lineWidth = 6.5
  ctx.strokeStyle = 'rgba(196,144,92,0.28)'
  ctx.setLineDash([6, 14])
  ctx.lineDashOffset = -time * beltSpeed
  ctx.beginPath()
  ctx.moveTo(846, 200)
  ctx.lineTo(970, 265)
  ctx.stroke()
  ctx.lineDashOffset = time * beltSpeed
  ctx.beginPath()
  ctx.moveTo(847, 213)
  ctx.lineTo(901, 310)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  // Rotating highlight bands rolling across the twin cane crushing drums synced to the same mechanical drive.
  const drumCyclesPerSec = MILL_WHEEL_OMEGA / (TAU * .42)
  for (const d of millDrums) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(d.x, d.y, d.w, d.h)
    ctx.clip()
    for (let band = 0; band < 4; band++) {
      const p = wrap(time * drumCyclesPerSec * d.dir + band * .25, 1)
      const y = d.y + p * d.h
      const alpha = Math.sin(p * Math.PI) * .16
      ctx.fillStyle = band % 2 === 0 ? `rgba(240,192,126,${alpha})` : `rgba(28,18,12,${alpha * 1.1})`
      ctx.fillRect(d.x, y, d.w, 3.2)
    }
    ctx.restore()
  }

  // Shimmering volumetric sunbeams pouring through the roof slats
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let r = 0; r < 3; r++) {
    const pulse = .055 + .03 * Math.sin(time * .75 + r * 1.6)
    const x0 = 642 + r * 34 + Math.sin(time * .3 + r) * 6
    const grad = ctx.createLinearGradient(x0, 188, x0 - 110, 390)
    grad.addColorStop(0, `rgba(255,214,138,${pulse * 1.6})`)
    grad.addColorStop(.6, `rgba(255,196,112,${pulse})`)
    grad.addColorStop(1, 'rgba(255,186,98,0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(x0, 188)
    ctx.lineTo(x0 + 36, 188)
    ctx.lineTo(x0 - 68, 395)
    ctx.lineTo(x0 - 122, 395)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Swirling golden bagasse dust motes + soft backlit roller haze visible even before the camera pans to the flywheel
  ctx.save()
  const millHaze = mistLight()
  for (let hi = 0; hi < (compact ? 1 : 2); hi++) {
    const drift = wrap(time * (.052 + hi * .014) + hi * .48, 1)
    ctx.globalAlpha = .16 * driftOpacity(drift)
    ctx.drawImage(millHaze, 665 - drift * 155, 292 + hi * 42, 165, 52)
  }
  ctx.fillStyle = '#ffe6aa'
  for (let pi = 0; pi < millDust.length; pi += compact ? 2 : 1) {
    const p = millDust[pi]
    const age = (time * p.speed + p.u) % 1
    const x = 695 - age * 125 + (p.depth - .5) * (58 + age * 65) + Math.sin(time * p.swirl + p.phase) * 11 * WIND_STRENGTH
    const y = 192 + age * 185 + Math.cos(time * p.swirl * .8 + p.phase) * 6
    ctx.globalAlpha = Math.sin(age * Math.PI) * (.14 + p.depth * .42)
    ctx.beginPath()
    ctx.arc(x, y, .5 + p.depth * 1.15, 0, TAU)
    ctx.fill()
  }
  ctx.restore()

  // Distant dusk birds crossing the horizon
  ctx.strokeStyle = 'rgba(54,48,52,0.58)'
  ctx.lineWidth = 1.2
  for (let b = 0; b < 3; b++) {
    const bx = wrap(b * 290 - time * (22 + b * 5), 1120) - 60
    const by = 128 + b * 18 + Math.sin(time * 1.2 + b) * 8
    const flap = Math.sin(time * 6.2 + b * 1.7) * 2.8
    drawDistantBird(ctx, bx, by, 4.5, flap)
  }

  // Warm furnace embers drifting lazily up beside the left brick mill house
  ctx.save()
  ctx.fillStyle = '#ffbe6e'
  for (const em of millEmbers) {
    const age = (time * em.speed + em.phase / TAU) % 1
    const ex = em.x0 + Math.sin(time * em.swirl + em.phase) * 18 + age * 26 * WIND_STRENGTH
    const ey = em.y0 - age * 140
    ctx.globalAlpha = Math.sin(age * Math.PI) * .68
    ctx.beginPath()
    ctx.arc(ex, ey, em.size, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// ==================== PLASA NG BAYAN (FIESTA TOWN SQUARE) ====================
// Paired pennant spans tucked below each taut rope so cords stay pinned with half the offscreen surfaces.
const plazaStrings: readonly (readonly Region[])[] = [
  // Foreground top banderita string (culled automatically when above duel camera crop)
  [
    [436, 86, 84, 55], [525, 109, 95, 53], [626, 124, 76, 41],
    [702, 119, 70, 40], [807, 94, 95, 55], [903, 64, 92, 63],
  ],
  // Midground lower row across the open square (clearly visible in the fight camera)
  [
    [174, 162, 68, 48], [246, 196, 70, 48], [316, 228, 70, 44], [394, 254, 70, 36],
    [470, 272, 72, 32], [550, 286, 72, 26], [630, 290, 74, 24],
  ],
  // Right kiosk-to-house banderita string
  [
    [786, 244, 64, 40], [854, 210, 70, 50], [926, 170, 72, 56],
  ],
]

const plazaWindows: readonly [number, number, number][] = [
  [104, 255, 58], [182, 272, 48], [294, 312, 38], [344, 320, 34], [805, 312, 66],
]

const rngPlaza = makeRng(771)
const plazaFireflies = Array.from({ length: 6 }, () => ({
  x0: 45 + rngPlaza() * 210,
  y0: 335 + rngPlaza() * 95,
  ampX: 12 + rngPlaza() * 18,
  ampY: 8 + rngPlaza() * 12,
  speed: .6 + rngPlaza() * .55,
  phase: rngPlaza() * TAU,
}))
const fallingLeaves = Array.from({ length: 12 }, () => ({
  x0: 40 + rngPlaza() * 640,
  y0: 40 + rngPlaza() * 165,
  fallSpeed: 16 + rngPlaza() * 16,
  drift: 18 + rngPlaza() * 26,
  wobble: 1.5 + rngPlaza() * 1.8,
  phase: rngPlaza() * TAU,
  size: 2.2 + rngPlaza() * 2.4,
  color: rngPlaza() > .45 ? '#7c8b47' : '#b28e48',
}))

function drawPlaza(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const gust = windGust(time, WIND_STRENGTH)

  // Soft golden-hour cloud drift
  ctx.save()
  ctx.beginPath()
  ctx.rect(320, 145, 680, 170)
  ctx.clip()
  const warmPuff = cloudWarm()
  for (let i = 0; i < 3; i++) {
    const cx = wrap(i * 310 + time * (5 + i * 2) * WIND_STRENGTH, 1200) - 200
    ctx.globalAlpha = .16
    ctx.drawImage(warmPuff, cx, 155 + i * 26, 420, 82)
  }
  ctx.restore()

  // Warm breathing glow in the bahay-na-bato capiz windows (pre-baked glow sprite)
  const lampGlow = warmLampGlow()
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = (.08 + .04 * Math.sin(time * 2.2)) * 1.3
  for (const [wx, wy, r] of plazaWindows) {
    ctx.drawImage(lampGlow, wx - r, wy - r, r * 2, r * 2)
  }
  ctx.restore()

  // Rustling acacia canopy (kept strictly above the pinned banderita ropes and clay house roof), distant palms, and shrubs
  drawCanopySway(ctx, art, [240, 0, 520, 82], time * 1.05, 4.2 * gust, .2, 'top')
  drawCanopySway(ctx, art, [225, 116, 175, 58], time * 1.15, 3.2 * gust, 1.4, 'top')
  drawCanopySway(ctx, art, [656, 212, 50, 58], time * 1.15, 4.0 * gust, .7, 'bottom')
  drawCanopySway(ctx, art, [702, 202, 54, 62], time * 1.1, 4.4 * gust, 1.9, 'bottom')
  drawCanopySway(ctx, art, [668, 355, 84, 58], time * 1.4, 2.4 * gust, .5, 'bottom')
  drawCanopySway(ctx, art, [902, 354, 78, 58], time * 1.35, 2.4 * gust, 1.7, 'bottom')

  // Continuous traveling breeze along all three banderita strings with pinned ropes & feathered edges
  // so loose hems bend smoothly from flag to flag without distorting background foliage.
  const stringAmps = [4.4, 3.8, 3.4] as const
  for (const [sIdx, string] of plazaStrings.entries()) {
    const baseAmp = stringAmps[sIdx]
    for (const [fIdx, region] of string.entries()) {
      const localTime = time - fIdx * .22 - sIdx * .38
      const localGust = windGust(localTime, WIND_STRENGTH)
      drawMaterialSway(ctx, art, region, localTime, baseAmp * localGust, 2.45, -fIdx * .52, 'top', compact)
    }
  }

  // Living dappled sunlight and moving acacia leaf shadows coupled directly to the overhead canopy gust phase
  for (let i = 0; i < 18; i += compact ? 2 : 1) {
    const baseX = 35 + i * 24
    const canopySway = Math.sin(time * 1.05 - baseX / 210 + (i % 3) * .25)
    const sx0 = baseX + canopySway * 13 * gust
    const sy0 = 424 + (i * 23) % 108 + Math.cos(time * 1.05 - baseX / 210) * 4 * gust
    ctx.fillStyle = `rgba(28,36,34,${.075 + .028 * canopySway})`
    ctx.beginPath()
    ctx.ellipse(sx0, sy0, 22 + (i % 4) * 11, 4.5 + (i % 3) * 2, -.06, 0, TAU)
    ctx.fill()
  }
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  for (let i = 0; i < 12; i += compact ? 2 : 1) {
    const baseX = 85 + i * 38
    const canopySway = Math.sin(time * 1.05 - baseX / 210 + (i % 2) * .2)
    const lx = baseX + canopySway * 13 * gust
    const ly = 432 + (i * 31) % 98 + Math.cos(time * 1.05 - baseX / 210) * 3.5 * gust
    const rx = 28 + (i % 3) * 9
    const ry = 8 + (i % 2) * 3
    ctx.globalAlpha = .11 + .045 * canopySway
    ctx.drawImage(lampGlow, lx - rx, ly - ry, rx * 2, ry * 2)
  }
  ctx.restore()

  // Detached acacia leaves drifting and tumbling slowly down in the breeze
  for (let li = 0; li < fallingLeaves.length; li += compact ? 2 : 1) {
    const lf = fallingLeaves[li]
    const cycle = (time * (lf.fallSpeed / 360) + lf.phase / TAU) % 1
    const lx = lf.x0 + cycle * lf.drift * 5.2 * WIND_STRENGTH + Math.sin(time * lf.wobble + lf.phase) * 24
    const ly = lf.y0 + cycle * 420
    const rot = Math.sin(time * lf.wobble * 1.3 + lf.phase) * 1.4
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.fillStyle = lf.color
    ctx.globalAlpha = Math.sin(cycle * Math.PI) * .82
    ctx.beginPath()
    ctx.ellipse(0, 0, lf.size, lf.size * .48, 0, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  // Gliding evening swifts above the town square
  ctx.strokeStyle = 'rgba(48,54,60,0.62)'
  ctx.lineWidth = 1.2
  for (let b = 0; b < 3; b++) {
    const bx = wrap(b * 260 + time * (34 + b * 7), 1140) - 70
    const by = 186 + b * 18 + Math.sin(time * 1.4 + b * 2.1) * 10
    const flap = Math.sin(time * 7.2 + b * 1.6) * 2.6
    drawDistantBird(ctx, bx, by, 4.5, flap)
  }

  // Dusk fireflies hovering gently near the ancient acacia roots
  ctx.save()
  ctx.fillStyle = '#ffe89c'
  for (const ff of plazaFireflies) {
    const pulse = .5 + .5 * Math.sin(time * 2.4 + ff.phase)
    if (pulse < .2) continue
    const fx = ff.x0 + Math.sin(time * ff.speed + ff.phase) * ff.ampX
    const fy = ff.y0 + Math.cos(time * ff.speed * .9 + ff.phase) * ff.ampY
    ctx.globalAlpha = pulse * .62
    ctx.beginPath()
    ctx.arc(fx, fy, 1.0 + pulse * .9, 0, TAU)
    ctx.fill()
  }
  ctx.restore()
}

// Ambient loops fade to zero with zero slope at the point where their position wraps.
function driftOpacity(progress: number) {
  return Math.sin(progress * Math.PI) ** 2
}

const bananaCrown: Region = [690, 70, 185, 74]
const roadsideTrees: Region = [344, 252, 110, 65]
// Roadside grasses and far-left shrub visible inside the fight crop (stone walls, road edges, and house stay fixed).
const courierLeftShrub: Region = [2, 238, 72, 106]
const courierLeftGrass: Region = [22, 326, 168, 30]
const courierMidGrass: Region = [272, 314, 158, 28]

function drawCourier(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  drawMaterialSway(ctx, art, bananaCrown, time, 6.2 * gust, 1.18, .35, 'bottom', compact)
  drawMaterialSway(ctx, art, roadsideTrees, time - .2, 4.2 * gust, .92, 1.7, 'bottom', compact)
  drawMaterialSway(ctx, art, courierLeftShrub, time - .45, 3.6 * gust, 1.08, .8, 'bottom', compact)
  // Staggered roadside grass wave traveling left-to-right across the fields beside the dirt track.
  const leftTime = time - .32
  drawMaterialSway(ctx, art, courierLeftGrass, leftTime, 3.1 * windGust(leftTime), 1.95, .4, 'bottom', compact)
  const midTime = time - .78
  drawMaterialSway(ctx, art, courierMidGrass, midTime, 2.7 * windGust(midTime), 1.85, 1.6, 'bottom', compact)

  // Soft cloud shadows gliding slowly over the distant mountain slopes.
  const shade = cloudDark()
  for (let i = 0; i < (compact ? 2 : 3); i++) {
    const travel = wrap(time * (.022 + i * .005) + i * .34, 1)
    const sw = 210 - i * 24
    const sh = 46 - i * 5
    const sx = 24 + i * 32 + travel * (310 - i * 30)
    const sy = 192 + i * 32
    ctx.globalAlpha = alpha * (.22 - i * .03) * driftOpacity(travel)
    ctx.drawImage(shade, sx, sy, sw, sh)
  }

  // Signature dawn moment: warm sunrise bloom breathing gently over the glowing peach eastern sky on the left.
  const dawnBloom = .5 + .5 * Math.sin(time * .36 - .4)
  if (!compact) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = alpha * (.06 + dawnBloom * .14)
    ctx.drawImage(warmLampGlow(), 18, 108, 290, 128)
    ctx.restore()
  }

  const mist = mistDawn()
  for (let i = 0; i < 3; i++) {
    const drift = wrap(time * (.033 + i * .009) + i * .36, 1)
    ctx.globalAlpha = alpha * (.39 - i * .055) * driftOpacity(drift)
    ctx.drawImage(mist, 10 + i * 63 + drift * (193 + i * 35), 216 + i * 30, 295 - i * 35, 40 - i * 6)
  }

  const flight = wrap(time * .052, 1)
  ctx.globalAlpha = alpha * .69 * driftOpacity(flight)
  ctx.strokeStyle = '#323d44'
  ctx.lineWidth = 1
  for (let i = 0; i < 4; i++) {
    const x = 67 + flight * 630 - i * 17
    const y = 194 + i * 7 - flight * 51 + Math.sin(time * .77 + i) * 2.2
    const glide = (.5 + .5 * Math.sin(time * 1.23 - i * .83)) ** 2
    const flap = 2.3 * Math.sin(time * 11.8 - i * 1.55) * glide
    drawDistantBird(ctx, x, y, 3.7 - i * .27, flap)
  }
}

const boatyardChannel: Region = [538, 305, 248, 30]
const boatyardMidWater: Region = [552, 330, 174, 28]
const boatyardShoreWater: Region = [588, 353, 126, 25]
const boatyardSail: Region = [715, 273, 57, 37]
const boatyardLooseRope: Region = [905, 354, 30, 56]
const boatyardPostRope: Region = [176, 260, 28, 56]

function drawBoatyard(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  // Staggered horizontal current strips keep the bay moving continuously while the wooden hull and slipway timbers stay fixed.
  drawMaterialSway(ctx, art, boatyardChannel, time, 3.2, 1.35, 0.2, 'both', compact)
  drawMaterialSway(ctx, art, boatyardMidWater, time, 4.4, 1.75, 1.4, 'both', compact)
  if (!compact) drawMaterialSway(ctx, art, boatyardShoreWater, time, 3.8, 2.05, 2.6, 'both', compact)
  // Restrained distant sail gust (pinned at hull) and gentle breeze in the loose coiled ropes.
  drawMaterialSway(ctx, art, boatyardSail, time, 3.1 * gust, 1.85, 0, 'bottom', compact)
  drawMaterialSway(ctx, art, boatyardLooseRope, time, 2.2 * gust, 1.7, 1.1, 'top', compact)
  if (!compact) drawMaterialSway(ctx, art, boatyardPostRope, time, 1.6 * gust, 1.45, 2.3, 'top', compact)

  // Continuous tide-current ribbons and drifting water glints across the open bay channel.
  const glint = mistLight()
  for (let i = 0; i < 20; i += compact ? 2 : 1) {
    const depth = (i + .5) / 20
    const cycle = wrap(time * (.095 + .115 * depth) + i * .382, 1)
    const span = 12 + depth * 36 + (i % 3) * 4
    const left = 540 + 52 * depth
    const right = 788 - 76 * depth
    const y = 307 + depth ** 1.38 * 68 + Math.sin(time * 1.45 + i * .85) * (.35 + depth * .9)
    const x = left + cycle * (right - left - span)
    ctx.globalAlpha = alpha * (.22 + depth * .26) * driftOpacity(cycle)
    ctx.fillStyle = '#335d67'
    ctx.fillRect(x, y - .9, span, .9 + depth * .7)
    ctx.globalAlpha = alpha * (.32 + depth * .4) * driftOpacity(cycle)
    ctx.drawImage(glint, x, y, span, 1.3 + depth * 2.5)
  }
  // Signature bay moment: periodic sunlit tide crest sweeping cleanly across the visible channel.
  const swell = wrap(time * .16, 1)
  if (!compact) {
    const sx = 548 + swell * 165
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = alpha * .22 * driftOpacity(swell)
    ctx.drawImage(warmLampGlow(), sx, 326 + Math.sin(time * 1.4) * 3, 72, 16)
    ctx.restore()
  }
}

function drawStageGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  radiusY = radius,
) {
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha *= alpha
  ctx.drawImage(warmLampGlow(), x - radius, y - radiusY, radius * 2, radiusY * 2)
  ctx.restore()
}

const forgePlume: Region = [747, 5, 182, 76]
const forgeArchClip = new Path2D('M701 356 L701 322 Q704 292 742 290 Q780 292 783 322 L783 356 Z')
const forgeTongues = [
  { x0: 716, rate: 1.55, phase: .12, h: 32, w: 9.5, lean: -.18 },
  { x0: 726, rate: 1.92, phase: .58, h: 44, w: 11.5, lean: -.08 },
  { x0: 735, rate: 1.74, phase: .31, h: 52, w: 12.5, lean: .04 },
  { x0: 743, rate: 2.15, phase: .83, h: 56, w: 13.0, lean: .02 },
  { x0: 751, rate: 1.82, phase: .45, h: 49, w: 12.0, lean: .11 },
  { x0: 760, rate: 2.08, phase: .94, h: 40, w: 10.5, lean: .16 },
  { x0: 769, rate: 1.64, phase: .67, h: 31, w: 9.0, lean: .22 },
  { x0: 739, rate: 2.48, phase: .21, h: 46, w: 9.5, lean: -.04 },
] as const

function drawForge(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  const breath = forgeHeat(time)
  drawMaterialSway(ctx, art, forgePlume, time, 9 * gust, 1.45, 2, 'bottom', compact)

  // Independent rising/decaying flame tongues + breathing coal bed strictly inside the brick hearth arch.
  ctx.save()
  ctx.clip(forgeArchClip)
  ctx.globalCompositeOperation = 'screen'
  const heatBoost = (.82 + breath * .42) * (climax ? 1.15 : 1)
  ctx.globalAlpha = alpha * (.22 + breath * .16)
  ctx.drawImage(warmLampGlow(), 704, 326, 76, 36)
  const tongueCount = compact ? 5 : forgeTongues.length
  for (let i = 0; i < tongueCount; i++) {
    const t = forgeTongues[i]
    const cycle = wrap(time * t.rate + t.phase, 1)
    const rise = Math.sin(cycle * Math.PI)
    const tipHeight = t.h * heatBoost * (.45 + .75 * rise)
    const baseY = 353 - cycle * 11
    const tipY = baseY - tipHeight
    const curl = Math.sin(time * 5.2 + t.phase * TAU + cycle * 3.4) * (4.2 + gust * 1.8) + t.lean * tipHeight * .32
    const halfW = t.w * (.62 + .42 * (1 - cycle * .55))
    // Outer warm orange-amber tongue
    ctx.fillStyle = i % 2 === 0 ? '#ff8b34' : '#ffa244'
    ctx.globalAlpha = alpha * Math.min(.52, (.28 + breath * .24) * rise)
    ctx.beginPath()
    ctx.moveTo(t.x0 - halfW, baseY)
    ctx.quadraticCurveTo(t.x0 - halfW * .55 + curl * .45, baseY - tipHeight * .55, t.x0 + curl, tipY)
    ctx.quadraticCurveTo(t.x0 + halfW * .55 + curl * .55, baseY - tipHeight * .52, t.x0 + halfW, baseY)
    ctx.closePath()
    ctx.fill()
    // Inner hot gold-white filament core
    ctx.fillStyle = '#ffe59c'
    ctx.globalAlpha = alpha * Math.min(.55, (.24 + breath * .26) * rise * (1 - cycle * .35))
    ctx.beginPath()
    ctx.moveTo(t.x0 - halfW * .44, baseY)
    ctx.quadraticCurveTo(t.x0 + curl * .38, baseY - tipHeight * .45, t.x0 + curl * .72, baseY - tipHeight * .72)
    ctx.quadraticCurveTo(t.x0 + halfW * .35 + curl * .35, baseY - tipHeight * .42, t.x0 + halfW * .44, baseY)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  const smoke = cloudDark()
  for (let i = 0; i < 5; i += compact ? 2 : 1) {
    const rise = wrap(time * .182 + i / 5, 1)
    const spread = 28 + rise * 96
    const x = 769 + 106 * rise ** 1.35 + Math.sin(time * 1.1 + i) * rise * 9
    ctx.globalAlpha = alpha * .63 * driftOpacity(rise)
    ctx.drawImage(smoke, x - spread / 2, 68 - rise * 65, spread, 19 + rise * 25)
  }
  ctx.globalAlpha = alpha

  // Carry the exact furnace breath warmth onto the hearth mouth, anvil metal, hanging tongs, and stone floor.
  const warmth = (.14 + breath * .22) * (climax ? 1.2 : 1)
  drawStageGlow(ctx, 744, 336, 48, warmth, 40)
  drawStageGlow(ctx, 646, 366, 26, warmth * .78, 16)
  if (!compact) drawStageGlow(ctx, 626, 314, 48, warmth * .42, 22)
  drawStageGlow(ctx, 738, 424, 104, warmth * .82, 24)
  if (!compact) drawStageGlow(ctx, 648, 426, 52, warmth * .44, 14)

  for (let i = 0; i < (climax ? 14 : 10); i += compact ? 2 : 1) {
    const rise = wrap(time * (.52 + i * .041) + i * .37, 1)
    const x = 746 + ((i * 7) % 19 - 9) + rise * (9 + i * 1.5) * Math.sin(time * 1.3 + i * 2)
    const y = 348 - rise * (83 + (i % 4) * 11)
    const radius = (.7 + (i % 3) * .22) * (1 - rise * .55)
    ctx.fillStyle = i % 3 === 0 ? '#ffc174' : '#ffe3b1'
    ctx.globalAlpha = alpha * .86 * driftOpacity(rise) * (1 - rise * .48)
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * 1.8, .24 + i * .08, 0, TAU)
    ctx.fill()
  }
}

const weaveryCanopy: Region = [703, 3, 215, 77]
// Three distinct cloths on the right rack separated by weave weight and gust lag (pinned below the wooden rail).
const weaveryCloths: ReadonlyArray<{ region: Region; amp: number; speed: number; phase: number; lag: number }> = [
  { region: [852, 158, 45, 144], amp: 2.5, speed: 1.55, phase: 1.0, lag: .28 }, // Medium cream weave
  { region: [899, 145, 44, 147], amp: 1.9, speed: 1.32, phase: 2.1, lag: .56 }, // Heavy indigo pattern
  { region: [945, 134, 50, 136], amp: 3.1, speed: 1.78, phase: .2, lag: 0 },     // Light crimson fringe
]
const loomFringe: Region = [208, 320, 108, 30]
// Hanging skeins of spun yarn on the left shelf rail (visible inside the fight camera while the wooden loom stays rigid).
const loomYarnSkeins: Region = [412, 206, 50, 54]

function drawWeavery(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  drawMaterialSway(ctx, art, weaveryCanopy, time, 5.6 * gust, 1.18, 1.3, 'top', compact)
  for (const cloth of weaveryCloths) {
    const localTime = time - cloth.lag
    const localGust = windGust(localTime)
    drawMaterialSway(ctx, art, cloth.region, localTime, cloth.amp * (.65 + .55 * localGust), cloth.speed, cloth.phase, 'top', compact)
  }
  drawMaterialSway(ctx, art, loomFringe, time, 2.4 * gust, 1.9, .2, 'top', compact)
  drawMaterialSway(ctx, art, loomYarnSkeins, time - .18, 2.1 * gust, 1.65, 1.4, 'top', compact)

  // Signature weavery moment: breathing golden sunlight wash across the sunlit courtyard opening.
  const skylight = .5 + .5 * Math.sin(time * .48 + .3)
  if (!compact) {
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = alpha * (.08 + skylight * .13)
    ctx.drawImage(warmLampGlow(), 585, 226, 210, 178)
    ctx.restore()
  }

  ctx.fillStyle = '#f5deb4'
  for (let i = 0; i < 13; i += compact ? 2 : 1) {
    const drift = wrap(time * (.084 + i * .006) + i * .31, 1)
    const x = 597 + (i * 41) % 161 + drift * 74
    const y = 278 + (i * 23) % 92 - drift * 38 + Math.sin(time * .85 + i) * 4
    const radius = .62 + (i % 4) * .21
    const sun = Math.max(0, 1 - Math.abs(x - (684 + (y - 279) * .72)) / 102)
    ctx.globalAlpha = alpha * .72 * driftOpacity(drift) * sun
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, TAU)
    ctx.fill()
  }
}

const watchtowerPalm: Region = [504, 213, 83, 70]
const watchtowerCobbleGlints = [
  { x: 518, y: 462, w: 22, phase: .3 },
  { x: 586, y: 478, w: 28, phase: 1.4 },
  { x: 648, y: 466, w: 24, phase: 2.2 },
  { x: 716, y: 486, w: 30, phase: .9 },
  { x: 782, y: 470, w: 26, phase: 3.1 },
  { x: 848, y: 492, w: 32, phase: 1.8 },
  { x: 554, y: 506, w: 34, phase: 2.7 },
  { x: 678, y: 514, w: 36, phase: .5 },
  { x: 756, y: 522, w: 32, phase: 2.1 },
  { x: 826, y: 454, w: 20, phase: 1.1 },
] as const

function drawWatchtower(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number, compact = false) {
  const alpha = ctx.globalAlpha
  const gust = windGust(time)
  // Quiet, slow (~26s) break in the night cloud cover that softly brightens the moon, stone path, and wet cobbles.
  const moonBreak = .5 + .5 * Math.sin(time * .24 - .55)
  const cloud = cloudDark()
  const moonMist = mistDawn()

  // Slow drifting night cloud deck across the upper sky without breaking the calm mood.
  for (let i = 0; i < (compact ? 2 : 3); i++) {
    const travel = wrap(time * (.016 + i * .004) + i * .34, 1)
    const cw = 250 - i * 18
    const ch = 58 - i * 4
    const cx = 420 + travel * (565 - cw)
    const cy = 12 + i * 32 + Math.sin(time * .2 + i) * 3
    ctx.globalAlpha = alpha * (.24 - moonBreak * .08) * driftOpacity(travel)
    ctx.drawImage(cloud, cx, cy, cw, ch)
  }

  // Cool silver-blue moonlight opening in the upper-right sky + matching light on the hillside path & wet flagstones.
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.globalAlpha = alpha * (.14 + moonBreak * .28)
  ctx.drawImage(moonMist, 796, 8, 192, 96)
  ctx.globalAlpha = alpha * (.06 + moonBreak * .16)
  ctx.drawImage(moonMist, 766, 334, 196, 74)
  ctx.globalAlpha = alpha * (.05 + moonBreak * .14)
  ctx.drawImage(moonMist, 490, 444, 390, 78)
  ctx.restore()

  // Subtle cool moonlight sheen rippling softly across the wet courtyard cobblestones as the clouds clear.
  ctx.save()
  ctx.strokeStyle = 'rgba(184, 212, 232, 0.85)'
  ctx.lineWidth = 1.05
  for (let i = 0; i < watchtowerCobbleGlints.length; i += compact ? 2 : 1) {
    const g = watchtowerCobbleGlints[i]
    const shimmer = .55 + .45 * Math.sin(time * 1.15 + g.phase)
    const shift = Math.sin(time * .65 + g.phase) * 3.5
    ctx.globalAlpha = alpha * (.05 + moonBreak * .22) * shimmer
    ctx.beginPath()
    ctx.moveTo(g.x + shift - g.w * .5, g.y)
    ctx.lineTo(g.x + shift + g.w * .5, g.y)
    ctx.stroke()
  }
  ctx.restore()
  ctx.globalAlpha = alpha

  drawMaterialSway(ctx, art, watchtowerPalm, time, 7.8 * gust, .96, .6, 'bottom', compact)
  const mist = mistLight()
  for (let i = 0; i < 3; i += compact ? 2 : 1) {
    const drift = wrap(time * (.033 + i * .009) + i * .38, 1)
    ctx.globalAlpha = alpha * (.36 - i * .037) * driftOpacity(drift)
    ctx.drawImage(mist, 422 + i * 30 + drift * 218, 178 + i * 27, 284 - i * 21, 55 - i * 6)
  }
  ctx.globalAlpha = alpha

  const near = .24 + Math.sin(time * 3.6) * .064 + Math.sin(time * 7.3 + .6) * .038
  const far = .19 + Math.sin(time * 3.1 + 1.9) * .053 + Math.sin(time * 6.4) * .026
  drawStageGlow(ctx, 382, 308, 42, near, 53)
  drawStageGlow(ctx, 846, 297, 25, far, 37)
  drawStageGlow(ctx, 363, 454, 38, near * .9, 38)
  drawStageGlow(ctx, 872, 459, 31, far * .88, 36)

  ctx.fillStyle = '#e5c8a0'
  for (let i = 0; i < 4; i++) {
    const t = time * (1.12 + i * .19) + i * 2.4
    const x = 383 + Math.cos(t) * (15 + i * 7) + Math.sin(t * 2.6) * 6
    const y = 301 + Math.sin(t * 1.39) * (10 + i * 6) + Math.cos(t * 3.2) * 2.2
    const wing = .5 + .5 * Math.sin(t * 13.2)
    const lit = Math.max(.2, 1 - Math.hypot(x - 382, y - 308) / 45)
    ctx.globalAlpha = alpha * (0.27 + wing * .46) * lit
    ctx.beginPath()
    ctx.ellipse(x, y, 1.1, .36 + wing * .64, t, 0, TAU)
    ctx.fill()
  }
}

const rngClimax = makeRng(2026)
const climaxParticles = Array.from({ length: 24 }, (_, i) => ({
  x0: rngClimax() * width,
  y0: rngClimax() * height,
  speed: 38 + rngClimax() * 64,
  drift: (rngClimax() - .5) * 44,
  size: 2.2 + rngClimax() * 3.4,
  phase: rngClimax() * TAU,
  wobble: 1.8 + rngClimax() * 2.8,
  colorIdx: i % 4,
}))
const fiestaColors = ['#d94f3d', '#f1c453', '#5ba0b4', '#f6e7c8'] as const

function drawStageClimax(ctx: CanvasRenderingContext2D, stage: Exclude<StageId, 'harbor'>, time: number, compact = false) {
  const step = compact ? 2 : 1
  const baseAlpha = ctx.globalAlpha
  ctx.save()
  if (Object.hasOwn(homeScenes, stage)) {
    const colors = stageReactionStyles[stage].colors
    const wet = stage === 'station' || stage === 'spring'
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.115 + .025 * Math.sin(time * 1.7))
    ctx.drawImage(wet ? coolFlashGlow() : warmLampGlow(), 174, 108, 650, 285)
    for (let i = 0; i < climaxParticles.length; i += step) {
      const p = climaxParticles[i]
      const cycle = wrap(time * p.speed / 280 + p.phase / TAU, 1)
      const x = 14 + wrap(p.x0 + cycle * p.drift, width - 28)
      const y = 414 - cycle * 264
      ctx.globalAlpha = baseAlpha * Math.sin(cycle * Math.PI) * .56
      ctx.fillStyle = colors[i % 3]
      ctx.beginPath()
      ctx.ellipse(x, y, p.size, p.size * .5, time + p.phase, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'market') {
    // Blazing festival lantern warmth & rising street-grill embers
    ctx.fillStyle = 'rgba(255, 152, 62, 0.08)'
    ctx.fillRect(0, 0, width, height)
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const cycle = (time * (p.speed / 320) + p.phase / TAU) % 1
      const px = wrap(p.x0 + Math.sin(time * p.wobble + p.phase) * 20, width)
      const py = height - cycle * 380
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * .85
      ctx.fillStyle = p.colorIdx % 2 === 0 ? '#ffd078' : '#ff8c42'
      ctx.beginPath()
      ctx.arc(px, py, p.size * .55, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'terraces') {
    // Golden highland sunrise sunbeams & wind-swept rice leaves
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 4; i += step) {
      const x = 140 + i * 220 + Math.sin(time * .35 + i) * 18
      ctx.globalAlpha = .07 + .025 * Math.sin(time * .9 + i)
      ctx.fillStyle = '#ffe59c'
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 95, 0)
      ctx.lineTo(x - 135, height)
      ctx.lineTo(x - 230, height)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const px = wrap(p.x0 + time * (p.speed * 1.8), width + 60) - 30
      const py = wrap(p.y0 + Math.sin(time * p.wobble + p.phase) * 28 + time * 18, height)
      ctx.globalAlpha = .72
      ctx.fillStyle = p.colorIdx % 2 === 0 ? '#d8c26e' : '#8cb369'
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(Math.sin(time * 2.6 + p.phase) * .8 - .3)
      ctx.beginPath()
      ctx.ellipse(0, 0, p.size * 1.4, p.size * .45, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  } else if (stage === 'mill') {
    // Roaring furnace crimson horizon glow & dense rising cinders
    const pulse = .09 + .04 * Math.sin(time * 3.8)
    ctx.fillStyle = `rgba(214, 78, 36, ${pulse})`
    ctx.fillRect(0, 0, width, height)
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const cycle = (time * (p.speed / 240) + p.phase / TAU) % 1
      const px = wrap(p.x0 + Math.sin(time * p.wobble + p.phase) * 30 + cycle * p.drift, width)
      const py = height - cycle * 470
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * .92
      ctx.fillStyle = p.colorIdx === 0 ? '#fff0a8' : p.colorIdx === 1 ? '#ff9f43' : '#e05632'
      ctx.beginPath()
      ctx.arc(px, py, p.size * .62, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'plaza') {
    // Celebratory fiesta confetti fluttering down across the sunlit square
    ctx.fillStyle = 'rgba(255, 206, 118, 0.06)'
    ctx.fillRect(0, 0, width, height)
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const cycle = (time * (p.speed / 340) + p.phase / TAU) % 1
      const px = wrap(p.x0 + Math.sin(time * p.wobble + p.phase) * 26 + cycle * p.drift, width)
      const py = -12 + cycle * (height + 24)
      ctx.globalAlpha = Math.sin(cycle * Math.PI) * .88
      ctx.fillStyle = fiestaColors[p.colorIdx]
      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(time * p.wobble + p.phase)
      ctx.fillRect(-p.size * .9, -p.size * .45, p.size * 1.8, p.size * .9)
      ctx.restore()
    }
  } else if (stage === 'courier') {
    // Blazing eastern sunrise rays & wind-swept golden hillside blades/dust
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 3; i += step) {
      const x = 60 + i * 210 + Math.sin(time * .4 + i) * 16
      ctx.globalAlpha = baseAlpha * (.08 + .025 * Math.sin(time * 1.1 + i))
      ctx.fillStyle = '#ffd59a'
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x + 110, 0)
      ctx.lineTo(x + 260, height)
      ctx.lineTo(x + 150, height)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const r = p.size * 1.1
      const px = r + wrap(p.x0 + time * (p.speed * 1.7), width - r * 2)
      const py = 26 + wrap(p.y0 + Math.sin(time * p.wobble + p.phase) * 18, height - 52)
      ctx.globalAlpha = baseAlpha * .68
      ctx.fillStyle = p.colorIdx % 2 === 0 ? '#f4d398' : '#a8c27a'
      ctx.beginPath()
      ctx.ellipse(px, py, r, p.size * .4, -.25, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'boatyard') {
    // Brisk coastal squall mist & wind-driven sea spray across the bay slipway
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.14 + .04 * Math.sin(time * 1.6))
    ctx.drawImage(coolFlashGlow(), 460, 140, 420, 220)
    ctx.restore()
    ctx.strokeStyle = '#d8f1f6'
    ctx.lineWidth = 1.4
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const px = 28 + wrap(p.x0 - time * (p.speed * 2.4), width - 56)
      const py = 18 + wrap(p.y0 + time * (p.speed * .75), height - 36)
      ctx.globalAlpha = baseAlpha * .48
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px - 12 - p.size * 1.6, py + 4)
      ctx.stroke()
    }
  } else if (stage === 'weavery') {
    // Intensified golden courtyard skylight & drifting sunlit cotton motes
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.11 + .035 * Math.sin(time * 1.4))
    ctx.fillStyle = '#ffe2a6'
    ctx.beginPath()
    ctx.moveTo(560, 0)
    ctx.lineTo(790, 0)
    ctx.lineTo(920, height)
    ctx.lineTo(630, height)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const r = p.size * .48
      const cycle = (time * (p.speed / 360) + p.phase / TAU) % 1
      const px = r + wrap(p.x0 + Math.sin(time * p.wobble + p.phase) * 24 + cycle * 48, width - r * 2)
      const py = Math.max(r, Math.min(height - r, height - 16 - cycle * 400))
      ctx.globalAlpha = baseAlpha * Math.sin(cycle * Math.PI) * .72
      ctx.fillStyle = p.colorIdx % 2 === 0 ? '#fff0c8' : '#e6b87c'
      ctx.beginPath()
      ctx.arc(px, py, r, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'watchtower') {
    // Dramatic silver moonlight flare & brisk night-breeze embers/motes
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.16 + .05 * Math.sin(time * 2.1))
    ctx.drawImage(coolFlashGlow(), 560, 12, 360, 210)
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const r = p.size * .46
      const px = r + wrap(p.x0 + time * (p.speed * 1.3), width - r * 2)
      const py = 24 + wrap(p.y0 - time * (p.speed * .35) + Math.sin(time * p.wobble + p.phase) * 14, height - 48)
      ctx.globalAlpha = baseAlpha * .62
      ctx.fillStyle = p.colorIdx === 0 ? '#ffd894' : '#c8e2f6'
      ctx.beginPath()
      ctx.arc(px, py, r, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'saltpans') {
    // Blazing midday salt-flat shimmer & wind-swept white crystal dust
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.16 + .045 * Math.sin(time * 2.4))
    ctx.drawImage(warmLampGlow(), 140, 210, 680, 190)
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const r = p.size * .44
      const px = r + wrap(p.x0 + time * (p.speed * 2.1), width - r * 2)
      const py = Math.max(r, Math.min(height - r, height - 180 + (p.y0 % 150) + Math.sin(time * p.wobble + p.phase) * 10))
      ctx.globalAlpha = baseAlpha * .74
      ctx.fillStyle = p.colorIdx % 2 === 0 ? '#fffaf0' : '#f2dfc0'
      ctx.beginPath()
      ctx.arc(px, py, r, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'canyon') {
    // Golden gorge updraft haze & rising wind-tossed spray/leaves
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.globalAlpha = baseAlpha * (.15 + .04 * Math.sin(time * 1.9))
    ctx.drawImage(warmLampGlow(), 220, 120, 560, 240)
    ctx.restore()
    for (let pi = 0; pi < climaxParticles.length; pi += step) {
      const p = climaxParticles[pi]
      const r = p.size * .95
      const cycle = (time * (p.speed / 280) + p.phase / TAU) % 1
      const px = r + wrap(p.x0 + Math.sin(time * p.wobble + p.phase) * 28 + cycle * p.drift, width - r * 2)
      const py = Math.max(r, Math.min(height - r, height - 16 - cycle * 420))
      ctx.globalAlpha = baseAlpha * Math.sin(cycle * Math.PI) * .76
      ctx.fillStyle = p.colorIdx === 0 ? '#e6f4f2' : p.colorIdx === 1 ? '#f2cc8c' : '#8cb369'
      ctx.beginPath()
      ctx.ellipse(px, py, r, p.size * .42, time * .8 + p.phase, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}

export function drawStageMotion(
  ctx: CanvasRenderingContext2D,
  stage: Exclude<StageId, 'harbor'>,
  art: HTMLImageElement,
  time: number,
  climax = false,
  compact = false,
  prop?: HTMLImageElement,
) {
  ctx.save()
  switch (stage) {
    case 'schoolyard': case 'theater': case 'kiln': case 'spring': case 'station':
      homeScenes[stage].motion(ctx, art, time, compact, prop)
      break
    case 'market': drawMarket(ctx, art, time, compact); break
    case 'terraces': drawTerraces(ctx, art, time, compact); break
    case 'mill': drawMill(ctx, art, time, compact); break
    case 'plaza': drawPlaza(ctx, art, time, compact); break
    case 'courier': drawCourier(ctx, art, time, compact); break
    case 'boatyard': drawBoatyard(ctx, art, time, compact); break
    case 'forge': drawForge(ctx, art, time, climax, compact); break
    case 'weavery': drawWeavery(ctx, art, time, compact); break
    case 'watchtower': drawWatchtower(ctx, art, time, compact); break
    case 'saltpans': drawSaltpans(ctx, art, time, compact); break
    case 'canyon': drawCanyon(ctx, art, time, compact); break
    case 'beacon': drawBeacon(ctx, time, climax, compact); break
    case 'banyan': drawBanyan(ctx, art, time, climax, compact); break
    case 'canefield': drawCanefield(ctx, art, time, climax, compact); break
  }
  if (climax) drawStageClimax(ctx, stage, time, compact)
  ctx.restore()
}

const rngFg = makeRng(3104)
const fgRain = Array.from({ length: 16 }, () => ({
  x0: rngFg() * (width + 140),
  y0: rngFg() * (height + 80),
  speed: 440 + rngFg() * 140,
  len: 16 + rngFg() * 14,
}))
const fgMotes = Array.from({ length: 10 }, (_, i) => ({
  x0: rngFg() * width,
  y0: 140 + rngFg() * 390,
  speed: 24 + rngFg() * 38,
  phase: rngFg() * TAU,
  size: 1.4 + rngFg() * 1.8,
  colorIdx: i % 4,
}))

/**
 * Ultra-lightweight foreground atmosphere pass drawn IN FRONT of fighters during duels
 * (foreground rain streaks, drifting ankle-level pier/terrace mist, warm forge embers,
 * and plaza leaves) so fighters sit physically inside the arena air instead of on top of it.
 */
export function drawStageForeground(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  time: number,
  climax = false,
  compact = false,
  pan = 0,
) {
  const opacity = ctx.globalAlpha
  const scaleCount = (base: number) => compact ? Math.max(2, Math.round(base * .6)) : base
  ctx.save()
  // Near particles cross the screen faster than the feet. Only move this
  // pass, leaving impact debris, shadows and splashes at their world anchors.
  if (pan) ctx.translate(-20 * Math.tanh(pan / 140), 0)
  if (stage === 'harbor' || stage === 'market') {
    const count = scaleCount(stage === 'harbor' ? (climax ? 16 : 12) : (climax ? 12 : 8))
    const rain = rainWind(time, .85, .4, WIND_STRENGTH * (climax ? 1.35 : 1))
    const lean = stage === 'harbor' ? .27 : .21
    const slant = lean * rain.slope
    ctx.strokeStyle = stage === 'harbor' ? 'rgba(218, 236, 242, 0.34)' : 'rgba(222, 212, 200, 0.24)'
    ctx.lineWidth = stage === 'harbor' ? 1.15 : .95
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
      const d = fgRain[i]
      const x = wrap(d.x0 - d.speed * lean * rain.drift, width + 140) - 70
      const y = wrap(d.y0 + time * d.speed, height + 80) - 40
      ctx.moveTo(x, y)
      ctx.lineTo(x - d.len * slant, y + d.len)
    }
    ctx.stroke()

    if (stage === 'harbor') {
      const mist = mistLight()
      const mistCount = compact ? 1 : 2
      for (let i = 0; i < mistCount; i++) {
        const mx = wrap(i * 540 - time * (16 + i * 7), width + 420) - 260
        ctx.globalAlpha = opacity * (climax ? .12 : .08)
        ctx.drawImage(mist, mx, height - 150 + i * 24, 480, 96)
      }
    } else {
      const motes = scaleCount(6)
      for (let i = 0; i < motes; i++) {
        const m = fgMotes[i]
        const cycle = (time * (m.speed / 280) + m.phase / TAU) % 1
        const px = wrap(m.x0 + Math.sin(time * 1.9 + m.phase) * 18, width)
        const py = height - 40 - cycle * 320
        ctx.globalAlpha = opacity * Math.sin(cycle * Math.PI) * .68
        ctx.fillStyle = i % 2 === 0 ? '#ffd884' : '#ff9f4d'
        ctx.beginPath()
        ctx.arc(px, py, m.size * .65, 0, TAU)
        ctx.fill()
      }
    }
  } else if (stage === 'terraces') {
    const mist = mistDawn()
    const mistCount = compact ? 1 : 2
    for (let i = 0; i < mistCount; i++) {
      const mx = wrap(i * 560 + time * (12 + i * 6), width + 440) - 260
      ctx.globalAlpha = opacity * (climax ? .14 : .10)
      ctx.drawImage(mist, mx, height - 165 + i * 28, 520, 108)
    }
    const motes = scaleCount(6)
    for (let i = 0; i < motes; i++) {
      const m = fgMotes[i]
      const px = wrap(m.x0 + time * (m.speed * 1.4), width + 40) - 20
      const py = wrap(m.y0 + Math.sin(time * 2.2 + m.phase) * 18, height - 40)
      ctx.globalAlpha = opacity * .58
      ctx.fillStyle = i % 2 === 0 ? '#dbe8c4' : '#96b86e'
      ctx.beginPath()
      ctx.ellipse(px, py, m.size * 1.4, m.size * .5, -.3, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'mill') {
    const count = scaleCount(climax ? 10 : 7)
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const cycle = (time * (m.speed / 230) + m.phase / TAU) % 1
      const px = wrap(m.x0 + Math.sin(time * 2.4 + m.phase) * 22, width)
      const py = height - 20 - cycle * 420
      ctx.globalAlpha = opacity * Math.sin(cycle * Math.PI) * .8
      ctx.fillStyle = i % 2 === 0 ? '#ffd77a' : '#f0723a'
      ctx.beginPath()
      ctx.arc(px, py, m.size * .65, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'plaza') {
    const count = scaleCount(climax ? 10 : 5)
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const cycle = (time * (m.speed / 310) + m.phase / TAU) % 1
      const px = wrap(m.x0 + Math.sin(time * 1.8 + m.phase) * 24, width)
      const py = 20 + cycle * (height - 40)
      ctx.globalAlpha = opacity * Math.sin(cycle * Math.PI) * .68
      ctx.fillStyle = climax ? fiestaColors[m.colorIdx] : '#f2d085'
      ctx.beginPath()
      ctx.ellipse(px, py, m.size * 1.25, m.size * .55, time + m.phase, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'courier' || stage === 'boatyard' || stage === 'forge' ||
    stage === 'weavery' || stage === 'watchtower') {
    const alpha = ctx.globalAlpha
    const count = scaleCount(climax ? 8 : 5)
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const phase = time * 1.6 + m.phase
      const drift = Math.sin(phase)
      const age = wrap(time * m.speed / (stage === 'forge' ? 165 : 365) + m.phase / TAU, 1)
      const fade = Math.sin(age * Math.PI)
      const x = 62 + m.x0 * .87 + drift * 12
      ctx.beginPath()
      if (stage === 'watchtower') {
        // Fireflies hover in the lee of the watchhouse wall.
        ctx.fillStyle = '#ffdf88'
        ctx.globalAlpha = alpha * fade * (.32 + .25 * Math.sin(phase * 1.3))
        ctx.arc(x, 408 + Math.sin(m.phase) * 46 + Math.cos(phase * .72) * 10, m.size * .55, 0, TAU)
      } else if (stage === 'forge') {
        ctx.fillStyle = i % 2 ? '#ffae59' : '#ffe59a'
        ctx.globalAlpha = alpha * fade * .62
        ctx.ellipse(440 + x * .48 - 75 * age, 494 - age * 254, m.size * .4, m.size, -.25 + drift * .4, 0, TAU)
      } else if (stage === 'courier') {
        ctx.fillStyle = i % 2 ? '#d4ba7f' : '#a4ac72'
        ctx.globalAlpha = alpha * fade * .52
        ctx.ellipse(x - 39 * age, 158 + age * 316 + drift * 8, m.size * 1.5,
          m.size * (.37 + .21 * Math.sin(phase * 2)), phase, 0, TAU)
      } else {
        // Shavings skip along the slipway. Lighter fibers hang in the sun.
        const wood = stage === 'boatyard'
        ctx.fillStyle = wood ? '#e9bf86' : '#ffe8bc'
        ctx.globalAlpha = alpha * fade * (wood ? .55 : .42)
        const y = wood ? 472 - fade * (22 + m.speed) : 295 + 116 * age
        ctx.ellipse(x + age * 42, y + drift * 7, m.size * (wood ? 1.18 : .95), .62, phase * .78, 0, TAU)
      }
      ctx.fill()
    }
    if (stage === 'boatyard' && !compact) {
      const mist = mistLight()
      const drift = wrap(time * .045, 1)
      ctx.globalAlpha = opacity * .07 * driftOpacity(drift)
      ctx.drawImage(mist, 40 + drift * 580, height - 132, 340, 68)
    }
  } else if (stage === 'saltpans') {
    const count = scaleCount(climax ? 9 : 5)
    const alpha = ctx.globalAlpha
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const age = wrap(time * m.speed / 260 + m.phase / TAU, 1)
      const x = wrap(m.x0 + time * 42 - 9 * Math.cos(time + m.phase), width)
      if (x < 5 || x > width - 5) continue
      const y = 476 - age * 61 + Math.sin(time * 2.2 + m.phase) * 7
      ctx.globalAlpha = alpha * .36 * Math.sin(Math.PI * age) * Math.min(1, (x - 5) / 30, (width - 5 - x) / 30)
      ctx.fillStyle = '#fff1ce'
      ctx.beginPath()
      ctx.arc(x, y, m.size * .6, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'canyon') {
    const count = scaleCount(climax ? 8 : 5)
    const drift = time * 1.35 - .28 * Math.cos(time * .9)
    const alpha = ctx.globalAlpha
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const x = wrap(m.x0 + m.speed * drift, width + 40) - 20
      if (x < 5 || x > width - 5) continue
      const age = wrap((m.y0 - time * 10) / (height - 40), 1)
      const y = 14 + age * (height - 40) + Math.sin(time * 2.1 + m.phase) * 8
      ctx.globalAlpha = alpha * .56 * Math.sin(Math.PI * age) * Math.min(1, (x - 5) / 30, (width - 5 - x) / 30)
      ctx.fillStyle = i % 2 === 0 ? '#e6d3ad' : '#c69a68'
      ctx.beginPath()
      ctx.ellipse(x, y, m.size * 1.35, m.size * .48, time + m.phase, 0, TAU)
      ctx.fill()
    }
    if (!compact) {
      const mist = mistLight()
      const wisp = wrap(time * .055 + .22, 1)
      ctx.globalAlpha = opacity * .09 * driftOpacity(wisp)
      ctx.drawImage(mist, 40 + wisp * 580, height - 122, 340, 64)
    }
  } else if (stage === 'beacon') {
    drawBeaconRain(ctx, time, climax, true, compact)
    if (!compact) {
      const mist = mistLight()
      const wisp = wrap(1 - time * .068, 1)
      ctx.globalAlpha = opacity * (climax ? .13 : .08) * driftOpacity(wisp)
      ctx.drawImage(mist, 30 + wisp * 590, height - 118, 340, 66)
    }
  } else if (stage === 'banyan') {
    const count = scaleCount(climax ? 10 : 6)
    const alpha = ctx.globalAlpha
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const age = wrap(time * m.speed / 320 + m.phase / TAU, 1)
      const x = wrap(m.x0 + time * 12 + Math.sin(time * 1.5 + m.phase) * 24, width)
      if (x < 5 || x > width - 5) continue
      const y = 26 + age * (height - 96) + Math.sin(time * 2.1 + m.phase) * 13
      ctx.globalAlpha = alpha * .64 * Math.sin(age * Math.PI) * Math.min(1, (x - 5) / 30, (width - 5 - x) / 30)
      ctx.fillStyle = i % 2 === 0 ? '#c4d894' : '#8cab64'
      ctx.beginPath()
      ctx.ellipse(x, y, m.size * 1.55, m.size * (.55 + .32 * Math.sin(time * 4 + m.phase)), time * .9 + m.phase, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'schoolyard' || stage === 'theater' || stage === 'kiln' || stage === 'spring' || stage === 'station') {
    const count = scaleCount(climax ? 10 : 6)
    const colors = stageReactionStyles[stage].colors
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const p = wrap(time * m.speed / 310 + m.phase / TAU, 1)
      const x = 48 + m.x0 * .86 + Math.sin(m.phase + time * .8) * 21
      const ember = stage === 'kiln'
      ctx.globalAlpha = opacity * Math.sin(p * Math.PI) * (ember ? .6 : .34)
      ctx.fillStyle = colors[i % 3]
      ctx.beginPath()
      ctx.ellipse(ember ? 85 + x * .24 : x, ember ? 394 - p * 133 : 131 + p * 308,
        m.size * .72, m.size * .42, m.phase + time, 0, TAU)
      ctx.fill()
    }
  } else if (stage === 'canefield') {
    const count = scaleCount(climax ? 10 : 6)
    const alpha = ctx.globalAlpha
    for (let i = 0; i < count; i++) {
      const m = fgMotes[i]
      const age = wrap(time * m.speed / 250 + m.phase / TAU, 1)
      const x = wrap(m.x0 + time * 31 + 11 * Math.sin(time * .8 + m.phase), width)
      if (x < 5 || x > width - 5) continue
      const y = 448 - 122 * Math.sin(age * Math.PI) + Math.sin(time * 2.1 + m.phase) * 12
      ctx.globalAlpha = alpha * .68 * Math.sin(age * Math.PI) * Math.min(1, (x - 5) / 30, (width - 5 - x) / 30)
      ctx.fillStyle = i % 2 === 0 ? '#f2ce86' : '#dba05c'
      ctx.beginPath()
      ctx.ellipse(x, y, m.size * 1.6, m.size * .48, time * 2 + m.phase, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}

// ==================== REACTIVE STAGE PROPS (HEAVY IMPACTS & WALL SLAMS) ====================
type ReactiveMote = {
  kind: 'ripple' | typeof stageReactionStyles[StageId]['kind']
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vrot: number
  age: number
  life: number
  color: string
}

type ReactiveStamp = { key: string; ticks: number } | null
const reactiveMotes: ReactiveMote[] = []
const MAX_REACTIVE_MOTES = 36
let reactiveMatchup = ''
let reactiveStage: StageId | undefined
let lastReactiveElapsed = -1
let playerLift = 0
let opponentLift = 0
let lastReactiveWallKey = ''
let lastReactiveWallTicks = 0
let lastReactiveP1Fb: ReactiveStamp = null
let lastReactiveP2Fb: ReactiveStamp = null

function reactiveFbStamp(fb: Round['player']['feedback']): ReactiveStamp {
  if (!fb) return null
  return {
    key: `${fb.kind}:${fb.trait ?? ''}:${fb.heavy ? 1 : 0}:${fb.moveName ?? ''}:${fb.echo ? 1 : 0}`,
    ticks: fb.ticks,
  }
}

function isNewReactiveFb(next: ReactiveStamp, prev: ReactiveStamp): boolean {
  if (!next) return false
  return !prev || next.key !== prev.key || next.ticks > prev.ticks
}

function spawnReactiveBurst(stage: StageId, x: number, y: number, inward: number, strong: boolean) {
  const style = stageReactionStyles[stage]
  const count = style.groundOnly ? (strong ? 10 : 6) : (strong ? 14 : 8)
  const floorY = arena.floor + 2
  if (style.ripple) {
    reactiveMotes.push({
      kind: 'ripple',
      x,
      y: floorY,
      vx: 0,
      vy: 0,
      size: style.groundOnly ? 12 : strong ? 26 : 18,
      rot: 0,
      vrot: 0,
      age: 0,
      life: strong ? .58 : .44,
      color: style.colors[0],
    })
  }
  for (let i = 0; i < count; i++) {
    const spread = ((i + .5) / count - .5) * (strong ? 2.4 : 1.8)
    const speed = (strong ? 128 : 82) + (i % 3) * 30
    const vx = inward !== 0
      ? inward * (52 + (i % 4) * 36) + spread * 28
      : spread * speed
    const vy = style.groundOnly ? -(42 + (i % 4) * 13) * (strong ? 1.35 : 1) : style.gravity < 0
      ? -(52 + (i % 4) * 28)
      : -(74 + (i % 4) * 34)
    reactiveMotes.push({
      kind: style.kind,
      x: x + spread * 16,
      y: style.groundOnly ? floorY - 3 : Math.min(floorY - 4, y + (i % 3 - 1) * 14),
      vx,
      vy,
      size: style.groundOnly ? 1.1 + (i % 3) * .55 : (strong ? 3.8 : 2.9) + (i % 3) * .8,
      rot: i * 1.1,
      vrot: (i % 2 === 0 ? 1 : -1) * (2.5 + (i % 3)),
      age: 0,
      life: (strong ? .68 : .48) + (i % 3) * .12,
      color: style.colors[i % style.colors.length],
    })
  }
  if (reactiveMotes.length > MAX_REACTIVE_MOTES) {
    reactiveMotes.splice(0, reactiveMotes.length - MAX_REACTIVE_MOTES)
  }
}

/**
 * Updates and renders stage-native physical reactions (puddle splashes, lantern embers,
 * highland chaff, forge sparks, fiesta petals) triggered by WALL SLAM! and heavy impacts.
 */
export function updateAndDrawReactiveStageProps(
  ctx: CanvasRenderingContext2D,
  round: Round,
  stage: StageId,
  dtSeconds: number,
  reduced: boolean,
) {
  const matchup = `${round.player.name}:${round.opponent.name}:${round.practice}`
  const reset = matchup !== reactiveMatchup || stage !== reactiveStage || round.elapsed < lastReactiveElapsed || (round.elapsed === 0 && lastReactiveElapsed > 0)
  const wallKey = round.wallBounce ? `${round.wallBounce.side}:${Math.round(round.wallBounce.x)}:${Math.round(round.wallBounce.y)}` : ''
  const wallTicks = round.wallBounce?.ticks ?? 0
  const p1Stamp = reactiveFbStamp(round.player.feedback)
  const p2Stamp = reactiveFbStamp(round.opponent.feedback)
  if (reduced || reset) {
    reactiveMotes.length = 0
    reactiveMatchup = matchup
    reactiveStage = stage
    playerLift = round.player.lift
    opponentLift = round.opponent.lift
    lastReactiveWallKey = reduced ? wallKey : ''
    lastReactiveWallTicks = reduced ? wallTicks : 0
    lastReactiveP1Fb = reduced ? p1Stamp : null
    lastReactiveP2Fb = reduced ? p2Stamp : null
  }
  lastReactiveElapsed = round.elapsed
  if (reduced) return

  const style = stageReactionStyles[stage]
  const twist = activeTwist(round)
  const wall = round.wallBounce
  // The wall burst already marks airborne contact. Ground material waits for touchdown.
  if (wall && (wallKey !== lastReactiveWallKey || wallTicks > lastReactiveWallTicks) && !style.groundOnly) {
    spawnReactiveBurst(stage, wall.x, wall.y, -wall.side, true)
  }
  lastReactiveWallKey = wallKey
  lastReactiveWallTicks = wallTicks
  const react = (fighter: Round['player'], nextStamp: ReactiveStamp, previous: ReactiveStamp, lift: number) => {
    if (style.groundOnly) {
      if (fighter.lift > 0) return
      if (lift > 0) {
        spawnReactiveBurst(stage, fighter.x, arena.floor, 0, true)
        return
      }
    }
    const fb = fighter.feedback
    if (!fb || !isNewReactiveFb(nextStamp, previous)) return
    if (fb.kind === 'hit' && fb.heavy) {
      spawnReactiveBurst(stage, fighter.x, arena.floor - fighter.lift - 48, 0, false)
    } else if (fb.kind === 'parry' && !fb.echo && twist.parryHeal > 0) {
      spawnReactiveBurst(stage, fighter.x, arena.floor - fighter.lift - 68, 0, true)
    } else if (fb.kind === 'block' && fb.heavy && fb.trait !== 'armor' && twist.heavyBlockChip > 0) {
      spawnReactiveBurst(stage, fighter.x + fighter.facing * 24, arena.floor - fighter.lift - 60, -fighter.facing, false)
    }
  }
  react(round.player, p1Stamp, lastReactiveP1Fb, playerLift)
  react(round.opponent, p2Stamp, lastReactiveP2Fb, opponentLift)
  playerLift = round.player.lift
  opponentLift = round.opponent.lift
  lastReactiveP1Fb = p1Stamp
  lastReactiveP2Fb = p2Stamp

  if (reactiveMotes.length === 0) return
  const dt = Math.min(.05, Math.max(0, dtSeconds))
  ctx.save()
  for (let i = reactiveMotes.length - 1; i >= 0; i--) {
    const m = reactiveMotes[i]
    m.age += dt
    if (m.age >= m.life) {
      reactiveMotes.splice(i, 1)
      continue
    }
    const p = m.age / m.life
    const alpha = Math.sin((1 - p) * Math.PI * .5)
    if (m.kind === 'ripple') {
      const rx = m.size + p * (style.groundOnly ? 43 : 64)
      const ry = rx * (style.groundOnly ? .15 : .24)
      ctx.globalAlpha = alpha * .78
      ctx.strokeStyle = m.color
      ctx.lineWidth = Math.max(1.0, 2.6 * (1 - p))
      ctx.beginPath()
      ctx.ellipse(m.x, m.y, rx, ry, 0, 0, TAU)
      ctx.stroke()
      continue
    }
    m.x += m.vx * dt
    m.y += m.vy * dt + (style.groundOnly ? .5 * style.gravity * dt * dt : 0)
    if (style.groundOnly && m.y >= arena.floor + 2) {
      reactiveMotes.splice(i, 1)
      continue
    }
    m.vy += style.gravity * dt
    m.vx *= 1 - Math.min(.2, dt * 2.2)
    m.rot += m.vrot * dt

    ctx.globalAlpha = alpha * .82
    ctx.fillStyle = m.color
    if (m.kind === 'ember' || m.kind === 'droplet' || m.kind === 'grain') {
      ctx.beginPath()
      ctx.arc(m.x, m.y, Math.max(1, m.size * (1 - p * .35)), 0, TAU)
      ctx.fill()
    } else {
      ctx.save()
      ctx.translate(m.x, m.y)
      ctx.rotate(m.rot)
      ctx.beginPath()
      ctx.ellipse(0, 0, m.size * 1.45, m.size * .55, 0, 0, TAU)
      ctx.fill()
      ctx.restore()
    }
  }
  ctx.restore()
}
