// Taper both ends like a brush stroke. Coordinates are relative to the front-facing fighter.
export function arc(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, radius: number,
  from: number, to: number, weight: number) {
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i <= 32; i++) {
    const u = i / 32
    const a = from + (to - from) * u
    ctx.lineTo(x + radius * Math.cos(a), y + radius * Math.sin(a))
  }
  for (let i = 32; i >= 0; i--) {
    const u = i / 32
    const a = from + (to - from) * u
    const r = radius - weight * Math.sin(Math.PI * u)
    ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a))
  }
  ctx.fill()
}

export function flecks(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, phase: number, count: number, weight: number) {
  ctx.fillStyle = color
  for (let i = 0; i < count; i++) {
    const a = i * 2.4
    const d = (10 + i % 4 * 9) * phase
    ctx.beginPath()
    ctx.ellipse(x + Math.cos(a) * d + phase * 13, y + Math.sin(a) * d + phase ** 2 * 14,
      weight * (1 + i % 3), weight * .55, a, 0, Math.PI * 2)
    ctx.fill()
  }
}
