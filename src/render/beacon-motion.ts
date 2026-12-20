import { makeRng, mistLight, TAU, warmLampGlow, wrap } from './motion-helpers'
import { camera } from './resolution'

// Anchors on the 1000 × 562.5 painting, before the duel camera crops it.
const lampX = 751
const lampY = 224
const random = makeRng(751224)
const spray = Array.from({ length: 46 }, () => ({
  delay: random() * .16, vx: random() * 72 - 24, vy: 38 + random() * 92,
  radius: .42 + random() * .92,
}))
const sparkles = Array.from({ length: 42 }, () => ({
  x: 243 + random() * 55, y: 312 + random() * 65, phase: random() * TAU,
}))
const drops = Array.from({ length: 84 }, () => ({
  x: random() * 1080, y: random() * 640, speed: 305 + random() * 125,
}))

// Integrate the wind speed. Multiplying an instantaneous gust by elapsed time
// makes rain change direction and jump progressively farther into a match.
export function beaconWind(time: number) {
  return {
    drift: .28 * time - .09 * Math.cos(time) - .014 * Math.cos(2.5 * time),
    slope: .28 + .09 * Math.sin(time) + .035 * Math.sin(2.5 * time),
  }
}

export function drawBeaconRain(ctx: CanvasRenderingContext2D, time: number, climax: boolean, near: boolean, compact = false) {
  const density = near ? (climax ? 16 : 10) : (climax ? 84 : 58)
  const count = compact ? Math.round(density * .6) : density
  const { drift, slope } = beaconWind(time)
  const { width, height } = camera
  ctx.strokeStyle = near ? 'rgba(222,235,246,.25)' : 'rgba(202,224,239,.16)'
  ctx.lineWidth = near ? .95 : .62
  ctx.beginPath()
  for (let i = 0; i < count; i++) {
    const drop = drops[i]
    const speed = drop.speed * (near ? 1.55 : 1)
    const x = wrap(drop.x - speed * drift, width + 80) - 40
    const y = wrap(drop.y + speed * time, height + 80) - 40
    const length = speed * (near ? .037 : .026)
    ctx.moveTo(x, y)
    ctx.lineTo(x - length * slope, y + length)
  }
  ctx.stroke()
}

function drawLantern(ctx: CanvasRenderingContext2D, time: number, strength: number, compact = false) {
  const angle = time * TAU / 10
  const side = -Math.cos(angle)
  const toward = Math.sin(angle)
  const front = (toward + 1) / 2
  const glow = warmLampGlow()
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  // Project the turning lens onto the sky. The far sweep dims behind the
  // glass, while the nearby sweep foreshortens into the glow of the lens.
  const reach = side * 760
  if (Math.abs(reach) > 1) {
    const endY = lampY + Math.abs(side) * (56 + 103 * toward)
    // Five-stop atmospheric falloff softens the lighthouse beam naturally as it enters storm clouds.
    const beam = ctx.createLinearGradient(lampX, lampY, lampX + reach, endY)
    beam.addColorStop(0, '#ffe8b8')
    beam.addColorStop(.18, 'rgba(255,228,176,.62)')
    beam.addColorStop(.46, 'rgba(255,220,162,.28)')
    beam.addColorStop(.74, 'rgba(232,212,174,.08)')
    beam.addColorStop(1, 'rgba(220,206,180,0)')
    ctx.fillStyle = beam
    const layers = compact ? 4 : 6
    const baseAlpha = strength * Math.abs(side) * (.012 + .044 * front) * (12 / layers)
    for (let i = 0; i < layers; i++) {
      const frac = i / (layers - 1)
      const spread = (18 + frac * frac * 78) * Math.abs(side)
      ctx.globalAlpha = baseAlpha * Math.exp(-frac * frac * 1.9)
      ctx.beginPath()
      ctx.moveTo(lampX, lampY - 2.5)
      ctx.lineTo(lampX + reach, endY - spread)
      ctx.lineTo(lampX + reach, endY + spread)
      ctx.lineTo(lampX, lampY + 2.5)
      ctx.closePath()
      ctx.fill()
    }
  }
  const flash = Math.max(0, toward) ** 8
  ctx.globalAlpha = strength * (.24 + flash * .48)
  ctx.drawImage(glow, lampX - 31, lampY - 31, 62, 62)
  ctx.globalAlpha = strength * (.12 + flash * .32)
  ctx.drawImage(glow, lampX - 84, lampY - 13, 168, 26)

  // Broken reflections across the wet terrace as the beam faces inland.
  if (flash < .001) {
    ctx.restore()
    return
  }
  const center = lampX + side * 370
  const reflections = compact ? 6 : 10
  const rowStep = 104 / reflections
  for (let i = 0; i < reflections; i++) {
    const x = center + Math.sin(i * 47) * 29
    const y = 459 + i * rowStep
    ctx.globalAlpha = strength * flash * (.11 + .05 * Math.cos(i * 4))
    ctx.drawImage(glow, x - 65, y, 130, 3.6 + i * .45)
  }
  ctx.restore()
}

// An incoming swell narrows against the rock, breaks, then spreads back
// across the water. Keep the wash above the terrace edge at y=435.
function drawBreaker(ctx: CanvasRenderingContext2D, time: number, x: number, y: number, strength: number, compact: boolean) {
  const cycle = wrap(time, 4.8)
  const impact = cycle - 1.85
  const approach = Math.min(1, cycle / 1.85)
  const retreat = Math.max(0, impact) / 2.95
  const amplitude = Math.sin(Math.PI * cycle / 4.8) ** 2
  const tip = x - 88 * (1 - approach) - 68 * retreat
  const base = y - 29 * (1 - approach) + 9 * retreat
  const lift = 3 + 9 * approach * Math.exp(-Math.abs(impact) * 3)
  ctx.strokeStyle = '#ecfaff'
  ctx.fillStyle = '#669da3'
  for (let row = 0; row < (compact ? 3 : 4); row++) {
    ctx.globalAlpha = strength * amplitude * (row ? .18 : .59)
    ctx.lineWidth = row ? .7 : 1.3
    ctx.beginPath()
    for (let j = 0; j <= 36; j += compact ? 2 : 1) {
      const t = j / 36
      const u = tip + (t - 1) * 85 - row * 4
      const ripple = Math.sin(u * .19 + time * 4) + .64 * Math.cos(u * .71 - time * 6 + row)
      const v = base + row * 2 - Math.sin(Math.PI * t) * (lift * t + ripple) + row * ripple
      if (j === 0) ctx.moveTo(u, v)
      else ctx.lineTo(u, v)
    }
    ctx.stroke()
    if (!row) {
      ctx.globalAlpha *= .46
      ctx.quadraticCurveTo(tip - 28, base + 9, tip - 85, base)
      ctx.fill()
    }
  }

  if (impact <= 0 || impact >= 2.2) return
  // Layered rock-collision foam puffs + lacy receding backwash clinging to the basalt shelf (kept above y=435).
  const mist = mistLight()
  if (impact < 1.8) {
    const foam = Math.min(1, impact * 6.5) * Math.exp(-impact * 2.15)
    const puffStep = compact ? 2 : 1
    for (let i = 0; i < 8; i += puffStep) {
      const age = Math.min(1, impact * (1.45 + (i % 3) * .18))
      const dx = (i - 3.5) * age * 11.5 - 15 * age
      const rise = (23 + Math.cos(i * 4.3) * 10) * (2 * age - age * age) - Math.abs(dx) * .28
      const pw = 24 + (i % 3) * 9 + age * 12
      const ph = 18 + (i % 2) * 7 + age * 8
      const top = Math.min(434 - ph, y - rise - ph * .55)
      ctx.globalAlpha = strength * foam * (.72 - (i % 3) * .12)
      ctx.drawImage(mist, x + dx - pw * .5, top, pw, ph)
    }
    const bloom = Math.sin(Math.PI * impact / 1.8) ** 2
    const bloomH = 36
    ctx.globalAlpha = strength * bloom * .58
    ctx.drawImage(mist, x - 44 - impact * 24, Math.min(434 - bloomH, y - 24 - impact * 15), 92, bloomH)
  }

  // Lacy foam backwash ribbons trailing down off the rocks as the wave withdraws.
  const washEnv = Math.min(1, impact * 3.2) * Math.exp(-impact * 1.15)
  ctx.strokeStyle = 'rgba(232, 248, 250, 0.72)'
  for (let r = 0; r < (compact ? 2 : 4); r++) {
    const drift = impact * (14 + r * 5)
    const ry = Math.min(431, y - 6 + r * 6 + impact * 4)
    const span = 22 + r * 11 + impact * 10
    ctx.globalAlpha = strength * washEnv * (.44 - r * .07)
    ctx.lineWidth = 1.25 - r * .18
    ctx.beginPath()
    ctx.moveTo(x - drift - span, ry)
    ctx.quadraticCurveTo(x - drift - span * .45, ry - 2.4 + Math.sin(time * 3 + r) * 1.6, x - drift + 6, ry + 1.5)
    ctx.stroke()
  }

  if (impact >= 1.8) return
  ctx.fillStyle = '#e1f2f4'
  for (let i = 0; i < spray.length; i += compact ? 2 : 1) {
    const drop = spray[i]
    const age = impact - drop.delay
    const flight = age * 96 / drop.vy
    if (flight <= 0 || flight >= 1) continue
    const px = x + drop.vx * age - 43 * age * age
    const py = Math.min(432, y - (drop.vy - 96 * age) * age)
    ctx.globalAlpha = strength * Math.sin(Math.PI * flight) * .68
    ctx.beginPath()
    ctx.ellipse(px, py, drop.radius, drop.radius * 1.55, .3, 0, TAU)
    ctx.fill()
  }
}

export function drawBeacon(ctx: CanvasRenderingContext2D, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  const strength = alpha * (climax ? 1.18 : 1)
  drawLantern(ctx, time, strength, compact)
  // Signature headland moment: periodic offshore sheet-lightning double pulse glowing behind distant storm clouds.
  if (!compact) {
    const cycle = wrap(time, 13.5)
    const pulse = Math.exp(-(((cycle - 5.6) / .14) ** 2)) + .65 * Math.exp(-(((cycle - 5.95) / .22) ** 2))
    if (pulse > .02) {
      const flash = Math.min(1, pulse)
      const cloudGlow = mistLight()
      ctx.save()
      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = alpha * flash * (climax ? .34 : .24)
      ctx.drawImage(cloudGlow, 76, 28, 280, 110)
      ctx.globalAlpha = alpha * flash * (climax ? .22 : .15)
      ctx.drawImage(cloudGlow, 210, 52, 180, 76)
      ctx.restore()
    }
  }
  // Shorter, slower highlights near the horizon, confined to the sunset path.
  ctx.fillStyle = '#ffd097'
  for (let i = 0; i < sparkles.length; i += compact ? 2 : 1) {
    const glint = sparkles[i]
    const depth = (glint.y - 310) / 68
    const phase = glint.phase + time * (2 + depth * 2.5)
    ctx.globalAlpha = strength * .46 * (.5 + .5 * Math.sin(phase)) ** 3
    ctx.fillRect(glint.x + Math.sin(phase * .5) * 4, glint.y + Math.cos(phase) * depth, 3 + 8 * depth, .45 + depth)
  }
  drawBreaker(ctx, time, 419, 401, strength, compact)
  drawBreaker(ctx, time + 2.1, 478, 416, strength * .76, compact)
  ctx.globalAlpha = alpha
  drawBeaconRain(ctx, time, climax, false, compact)
}
