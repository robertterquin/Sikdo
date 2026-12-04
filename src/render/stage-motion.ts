import { mistTexture } from './harbor-motion'
import { camera } from './resolution'
import type { StageId } from '../game/stages'

type HangingDetail = [left: number, top: number, width: number, height: number]
const TAU = Math.PI * 2
const marketLanterns: HangingDetail[] = [[102, 138, 61, 49], [888, 170, 65, 48], [239, 257, 41, 26], [933, 258, 33, 23]]
const plazaFlags: HangingDetail[] = [
  [478, 96, 43, 45], [523, 106, 45, 47], [574, 115, 47, 47], [625, 123, 40, 43],
  [662, 122, 42, 43], [700, 121, 36, 35], [734, 116, 36, 42], [807, 103, 44, 47],
  [854, 92, 52, 49], [902, 77, 47, 51], [950, 62, 46, 53],
]

function sway(ctx: CanvasRenderingContext2D, art: HTMLImageElement, pieces: HangingDetail[], time: number, strength: number) {
  const sx = art.naturalWidth / camera.width
  const sy = art.naturalHeight / camera.height
  const strip = 6
  for (const [index, [x, y, width, height]] of pieces.entries()) {
    const wind = strength * Math.sin(time * 1.42 - index * .72)
    for (let offset = strip; offset < height; offset += strip) {
      // Pin the top and taper the displacement back into the surrounding painting.
      const progress = offset / height
      const shift = wind * progress * Math.sin(Math.PI * progress)
      const h = Math.min(strip, height - offset)
      ctx.drawImage(art, (x - shift) * sx, (y + offset) * sy, width * sx, h * sy, x, y + offset, width, h)
    }
  }
}

function drawMarket(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number) {
  sway(ctx, art, marketLanterns, time, 4.6)
  const width = camera.width + 38
  ctx.lineWidth = .65
  ctx.strokeStyle = '#c6d2ca37'
  ctx.beginPath()
  for (let i = 0; i < 78; i++) {
    const speed = 130 + (i * 43) % 110
    const x = width - ((width + (i * 181) % width + time * speed * .24) % width) - 19
    const y = ((i * 113) % 590 + time * speed) % 590 - 15
    const length = 4 + i % 7
    ctx.moveTo(x, y)
    ctx.lineTo(x - length * .24, y + length)
  }
  ctx.stroke()

  ctx.strokeStyle = '#ffd7a4'
  for (const [index, x] of [91, 244, 478, 720, 919].entries()) {
    ctx.beginPath()
    for (let i = 0; i < 6; i++) {
      const phase = time * 2 + i * 1.7 + index
      const y = 449 + i * 10 + Math.sin(phase) * 3
      const shift = Math.sin(phase * .65) * 7
      const half = 4 + (1 + Math.sin(phase)) * (4 + i)
      ctx.moveTo(x + shift - half, y)
      ctx.lineTo(x + shift + half, y)
    }
    ctx.globalAlpha = .13 + Math.sin(time * 1.3 - index * .72) * .06
    ctx.stroke()
  }
}

function drawTerraces(ctx: CanvasRenderingContext2D, time: number) {
  const haze = mistTexture()
  for (const [i, [x, y, width, height]] of [[80, 198, 350, 49], [274, 243, 396, 53], [430, 277, 295, 54], [631, 211, 253, 43]].entries()) {
    ctx.globalAlpha = .38 + .12 * Math.sin(time * .34 + i * 2.3)
    ctx.drawImage(haze, x + Math.sin(time * .22 + i * 1.67) * 57, y + Math.cos(time * .3 + i) * 5, width, height)
  }

  ctx.strokeStyle = '#c4d7d3'
  ctx.lineWidth = .55
  for (const [i, [x, y]] of [[147, 274], [200, 299], [232, 340], [307, 363], [413, 389], [486, 419], [681, 398], [748, 379], [872, 408]].entries()) {
    const age = (time * (.31 + i * .035) + i * .43) % 1
    const radius = 1 + age * 9
    ctx.globalAlpha = (1 - age) * .32
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * .23, 0, .2, TAU * .8)
    ctx.stroke()
  }
}

// Limit the textured motion to the drive wheel's visible face, clear of the axle and belt.
const millSpokes = new Path2D('M929 278 Q949 270 971 299 L976 309 L950 310 L939 320 L949 336 L976 336 L975 364 L919 365 Q911 312 929 278 Z')

function drawMill(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number) {
  const sx = art.naturalWidth / camera.width
  const sy = art.naturalHeight / camera.height
  ctx.save()
  ctx.clip(millSpokes)
  ctx.translate(945, 322)
  ctx.scale(.62, 1)
  ctx.rotate(Math.sin(time * .9) * .13)
  ctx.scale(1 / .62, 1)
  ctx.drawImage(art, 895 * sx, 251 * sy, 95 * sx, 126 * sy, -50, -71, 95, 126)
  ctx.restore()

  ctx.fillStyle = '#ffe3a5'
  for (let i = 0; i < 38; i++) {
    const age = (time * (.075 + (i % 4) * .012) + i * .618) % 1
    const depth = (i * .235) % 1
    const y = 203 + age * 141
    const x = 675 - age * 82 + (depth - .5) * (43 + age * 47) + 7 * Math.sin(time * .9 + i)
    ctx.globalAlpha = Math.sin(age * Math.PI) * (.09 + depth * .31)
    ctx.beginPath()
    ctx.arc(x, y, .35 + depth * .75, 0, TAU)
    ctx.fill()
  }
}

function drawPlaza(ctx: CanvasRenderingContext2D, art: HTMLImageElement, time: number) {
  sway(ctx, art, plazaFlags, time * .73, 5.7)
  ctx.fillStyle = '#262e28'
  for (let i = 0; i < 22; i++) {
    const x = 62 + i * 12 + Math.sin(i * 11 + time * .62) * 9
    const y = 437 + (i * 17) % 63 + Math.sin(i * 2 + time * .85) * 5
    ctx.globalAlpha = .047 + Math.sin(time * 1.1 + i) * .024
    ctx.beginPath()
    ctx.ellipse(x, y, 7 + i % 9, 1.5 + i % 3, -.08, 0, TAU)
    ctx.fill()
  }
}

export function drawStageMotion(ctx: CanvasRenderingContext2D, stage: Exclude<StageId, 'harbor'>, art: HTMLImageElement, time: number) {
  ctx.save()
  switch (stage) {
    case 'market': drawMarket(ctx, art, time); break
    case 'terraces': drawTerraces(ctx, time); break
    case 'mill': drawMill(ctx, art, time); break
    case 'plaza': drawPlaza(ctx, art, time); break
  }
  ctx.restore()
}
