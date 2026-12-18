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

function drawLantern(ctx: CanvasRenderingContext2D, time: number, strength: number) {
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
    const beam = ctx.createLinearGradient(lampX, lampY, lampX + reach, lampY)
    beam.addColorStop(0, '#ffe6b3')
    beam.addColorStop(.45, 'rgba(255,223,165,.56)')
    beam.addColorStop(1, 'rgba(254,212,155,0)')
    ctx.fillStyle = beam
    ctx.globalAlpha = strength * Math.abs(side) * (.009 + .034 * front)
    const endY = lampY + Math.abs(side) * (56 + 103 * toward)
    for (let i = 0; i < 10; i++) {
      const spread = (24 + i * 6) * Math.abs(side)
      ctx.beginPath()
      ctx.moveTo(lampX, lampY - 3)
      ctx.lineTo(lampX + reach, endY - spread)
      ctx.lineTo(lampX + reach, endY + spread)
      ctx.lineTo(lampX, lampY + 3)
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
  for (let i = 0; i < 18; i++) {
    const x = center + Math.sin(i * 47) * 29
    const y = 459 + i * 5.8
    ctx.globalAlpha = strength * flash * (.09 + .045 * Math.cos(i * 4))
    ctx.drawImage(glow, x - 65, y, 130, 3 + i * .28)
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

  if (impact <= 0 || impact >= 1.8) return
  // The foam fans out before the finer spray is swept back out to sea.
  const foam = Math.min(1, impact * 6) * Math.exp(-impact * 2.4)
  for (let i = 0; i < 7; i++) {
    const age = Math.min(1, impact * 1.6)
    const dx = (i - 3) * age * 12
    const rise = (27 + Math.cos(i * 5) * 9) * (2 * age - age * age) - Math.abs(dx) * .4
    ctx.globalAlpha = strength * foam * .88
    ctx.drawImage(mistLight(), x + dx - 18 - 17 * age, y - rise - 15, 34, 28)
  }
  const bloom = Math.sin(Math.PI * impact / 1.8) ** 2
  const mist = mistLight()
  ctx.globalAlpha = strength * bloom * .68
  ctx.drawImage(mist, x - 40 - impact * 26, y - 25 - impact * 17, 88, 40)
  ctx.fillStyle = '#e1f2f4'
  for (let i = 0; i < spray.length; i += compact ? 2 : 1) {
    const drop = spray[i]
    const age = impact - drop.delay
    const flight = age * 96 / drop.vy
    if (flight <= 0 || flight >= 1) continue
    const px = x + drop.vx * age - 43 * age * age
    const py = y - (drop.vy - 96 * age) * age
    ctx.globalAlpha = strength * Math.sin(Math.PI * flight) * .72
    ctx.beginPath()
    ctx.ellipse(px, py, drop.radius, drop.radius * 1.55, .3, 0, TAU)
    ctx.fill()
  }
}

export function drawBeacon(ctx: CanvasRenderingContext2D, time: number, climax: boolean, compact = false) {
  const alpha = ctx.globalAlpha
  const strength = alpha * (climax ? 1.18 : 1)
  drawLantern(ctx, time, strength)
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
