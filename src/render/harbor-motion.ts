import { camera } from './resolution'

const { width, height } = camera
const TAU = Math.PI * 2
// These crops use the original harbor's camera coordinates and include water around each hull.
const boats = [
  { x: 312, y: 345, width: 257, height: 65, phase: .4 },
  { x: 589, y: 350, width: 322, height: 64, phase: 2.1 },
]

// Keep distortion on the open water and leave the rope, stone, and boats sharp.
const waterClip = new Path2D('M303 407 L592 408 L612 415 L914 415 L899 453 L303 453 Z')
const stoneReflections = [89, 235, 487, 795]

let seed = 461
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}

const rippleCenters = [[340, 429], [546, 436], [706, 421], [815, 442], [643, 449], [394, 418]]

const rainLayers = [
  { color: '#93adba24', speed: 122, slant: .19, count: 60, length: 4.5 },
  { color: '#bed2d440', speed: 255, slant: .24, count: 35, length: 8 },
].map(layer => ({
  ...layer,
  drops: Array.from({ length: layer.count }, () => ({
    x: random() * (width + 50),
    y: random() * (height + 32),
    length: layer.length * (.65 + random() * .7),
    speed: layer.speed * (.82 + random() * .36),
  })),
}))

let mist: HTMLCanvasElement | undefined

export function mistTexture() {
  if (mist) return mist
  mist = document.createElement('canvas')
  mist.width = 192
  mist.height = 48
  const ctx = mist.getContext('2d')!
  ctx.scale(1, .25)
  const cloud = ctx.createRadialGradient(96, 96, 15, 96, 96, 96)
  cloud.addColorStop(0, '#b0c9c460')
  cloud.addColorStop(.45, '#b0c9c436')
  cloud.addColorStop(1, '#b0c9c400')
  ctx.fillStyle = cloud
  ctx.fillRect(0, 0, 192, 192)
  return mist
}

function wrap(value: number, size: number) {
  return ((value % size) + size) % size
}

export function drawHarborMotion(ctx: CanvasRenderingContext2D, harbor: HTMLImageElement, seconds: number) {
  const sx = harbor.naturalWidth / width
  const sy = harbor.naturalHeight / height
  ctx.save()
  for (const boat of boats) {
    const drift = Math.sin(seconds * .84 + boat.phase) * .8
    const bob = Math.sin(seconds * 1.24 + boat.phase) * 1.2
    ctx.drawImage(harbor, (boat.x - drift) * sx, (boat.y - bob) * sy, boat.width * sx, boat.height * sy,
      boat.x, boat.y, boat.width, boat.height)
  }

  ctx.save()
  ctx.clip(waterClip)
  for (let y = 407; y < 453; y += 4) {
    const depth = (y - 407) / 46
    const shift = Math.sin(y * .39 - seconds * 2.5) * (1 + depth * 1.7)
    ctx.globalAlpha = .42 + depth * .23
    ctx.drawImage(harbor, (298 - shift) * sx, y * sy, 625 * sx, 4 * sy, 298, y, 625, 4)
  }
  ctx.restore()

  ctx.lineWidth = .7
  for (const [index, x] of stoneReflections.entries()) {
    const offset = index * 1.7
    ctx.beginPath()
    for (let stripe = 0; stripe < 5; stripe++) {
      const y = 473 + stripe * 13 + Math.sin(seconds * 1.65 + stripe + offset) * 2
      const shift = Math.sin(seconds * 1.15 - stripe * .9 + offset) * 4
      const line = 3 + (1 + Math.cos(seconds * 2.1 + stripe + offset)) * (3 + stripe * .7)
      ctx.moveTo(x + shift - line, y)
      ctx.lineTo(x + shift + line, y)
    }
    ctx.strokeStyle = '#f6c68e'
    ctx.globalAlpha = .095 + Math.sin(seconds * 1.4 + offset) * .045
    ctx.stroke()
  }

  const haze = mistTexture()
  ctx.globalAlpha = .37
  ctx.drawImage(haze, 298 + Math.sin(seconds * .32) * 65, 294, 477, 71)
  ctx.globalAlpha = .23
  ctx.drawImage(haze, 638 + Math.sin(seconds * .23 + 1.8) * 70, 300, 405, 63)

  ctx.globalAlpha = 1
  for (const layer of rainLayers) {
    ctx.beginPath()
    ctx.lineWidth = layer.speed > 200 ? .85 : .6
    ctx.strokeStyle = layer.color
    for (const drop of layer.drops) {
      const x = wrap(drop.x - seconds * drop.speed * layer.slant, width + 50) - 25
      const y = wrap(drop.y + seconds * drop.speed, height + 32) - 16
      ctx.moveTo(x, y)
      ctx.lineTo(x - drop.length * layer.slant, y + drop.length)
    }
    ctx.stroke()
  }

  for (const [index, [x, y]] of rippleCenters.entries()) {
    const phase = (seconds * (.57 + index * .06) + index * .39) % 1
    const radius = 1.5 + phase * 8
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * .23, 0, TAU * .08, TAU * .76)
    ctx.lineWidth = .65
    ctx.strokeStyle = '#cadece'
    ctx.globalAlpha = (1 - phase) * .23
    ctx.stroke()
  }
  ctx.restore()
}
