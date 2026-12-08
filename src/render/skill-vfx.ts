import { arena, type Fighter } from '../game/combat'
import type { SkillVfx } from '../game/moves'

export type SkillVfxPalette = {
  primary: string
  highlight: string
  ink: string
  accent: string
}

const INK = '#152530'

/** Authentic Filipino komiks color palettes for all 10 fighter skillVfx signatures. */
export const skillVfxPalettes: Record<SkillVfx, SkillVfxPalette> = {
  wind: { primary: '#8fdbe0', highlight: '#ecfcfd', ink: INK, accent: '#f1dfba' },
  wave: { primary: '#d99359', highlight: '#ffdfad', ink: INK, accent: '#9ed8d0' },
  water: { primary: '#7ec7be', highlight: '#e7fbf7', ink: INK, accent: '#f1dfba' },
  forge: { primary: '#e87f42', highlight: '#ffe8a8', ink: INK, accent: '#ffba66' },
  net: { primary: '#5e9f8e', highlight: '#ece0be', ink: INK, accent: '#c9a66b' },
  loom: { primary: '#b2cc7c', highlight: '#f6f0cf', ink: INK, accent: '#e7c873' },
  lantern: { primary: '#f0c46c', highlight: '#fff6d1', ink: INK, accent: '#d97856' },
  drum: { primary: '#d8a6e8', highlight: '#f8e6ff', ink: INK, accent: '#f1dfba' },
  iron: { primary: '#d8b474', highlight: '#fff0cc', ink: INK, accent: '#998977' },
  terrace: { primary: '#deb968', highlight: '#fff3ce', ink: INK, accent: '#93b679' },
}

function inkStroke(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>,
  color: string,
  width: number,
  outline = true,
) {
  if (pts.length < 2) return
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  if (outline) {
    ctx.beginPath()
    ctx.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    ctx.strokeStyle = INK
    ctx.lineWidth = width + 2.4
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

/**
 * Draws a zero-allocation, hand-inked komiks signature visual effect tailored to each
 * fighter's `skillVfx` craft identity during active frames.
 */
export function drawSignatureSkillVfx(
  ctx: CanvasRenderingContext2D,
  fighter: Fighter,
  vfx: SkillVfx,
  front: number,
  tipX: number,
  y: number,
  progress: number,
) {
  const dir = fighter.facing
  const pal = skillVfxPalettes[vfx]
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.max(.18, 1 - p * .45)

  ctx.save()
  ctx.globalAlpha = alpha

  switch (vfx) {
    case 'forge': {
      // Molten anvil shock arc + 5 flying iron-forge ember sparks
      ctx.beginPath()
      ctx.arc(tipX, y - 8, 13 + p * 18, -Math.PI * .65, Math.PI * .45)
      ctx.strokeStyle = pal.ink
      ctx.lineWidth = 5.4
      ctx.stroke()
      ctx.strokeStyle = pal.highlight
      ctx.lineWidth = 2.8
      ctx.stroke()
      const angles = [-2.2, -1.4, -.55, .3, 1.1]
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i] * dir
        const r0 = 8 + p * 10
        const r1 = 22 + p * 24 + (i % 2) * 8
        const x0 = tipX + Math.cos(a) * r0 * dir
        const y0 = y - 10 + Math.sin(a) * r0
        const x1 = tipX + Math.cos(a) * r1 * dir
        const y1 = y - 10 + Math.sin(a) * r1
        inkStroke(ctx, [[x0, y0], [x1, y1]], i % 2 === 0 ? pal.highlight : pal.primary, 2.5)
      }
      break
    }

    case 'loom': {
      // Interlaced hablon weave cross-slashes with bright shuttle tips
      const span = 26 + p * 14
      inkStroke(ctx, [[tipX - dir * span, y - 24], [tipX + dir * (span * .75), y + 18]], pal.primary, 2.8)
      inkStroke(ctx, [[tipX - dir * span, y + 18], [tipX + dir * (span * .75), y - 24]], pal.highlight, 2.4)
      inkStroke(ctx, [[tipX - dir * (span * .6), y - 30], [tipX + dir * span, y + 8]], pal.accent, 2.0, false)
      inkStroke(ctx, [[tipX - dir * (span * .6), y + 26], [tipX + dir * span, y - 12]], pal.highlight, 1.8, false)
      break
    }

    case 'drum': {
      // Concentric tambol sound-wave ripples with comic rhythm notches
      const rx = 28 + p * 34
      const ry = 14 + p * 16
      for (const [scale, color, width] of [[1, pal.primary, 3.2], [.68, pal.highlight, 2.0]] as const) {
        ctx.beginPath()
        ctx.ellipse(tipX - dir * 18, y + 4, rx * scale, ry * scale, 0, 0, Math.PI * 2)
        ctx.strokeStyle = pal.ink
        ctx.lineWidth = width + 2
        ctx.stroke()
        ctx.strokeStyle = color
        ctx.lineWidth = width
        ctx.stroke()
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + p * .4
        const x0 = tipX - dir * 18 + Math.cos(a) * (rx + 4)
        const y0 = y + 4 + Math.sin(a) * (ry + 3)
        const x1 = tipX - dir * 18 + Math.cos(a) * (rx + 12)
        const y1 = y + 4 + Math.sin(a) * (ry + 8)
        inkStroke(ctx, [[x0, y0], [x1, y1]], pal.accent, 2.0, false)
      }
      break
    }

    case 'lantern': {
      // Blinding brass watchman-lantern 8-point sunburst + double halo
      const cx = tipX
      const cy = y - 20
      const r = 18 + p * 18
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.strokeStyle = pal.ink
      ctx.lineWidth = 4.6
      ctx.stroke()
      ctx.strokeStyle = pal.primary
      ctx.lineWidth = 2.4
      ctx.stroke()
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + .2
        const inner = r * .45
        const outer = r + (i % 2 === 0 ? 18 : 10)
        inkStroke(
          ctx,
          [[cx + Math.cos(a) * inner, cy + Math.sin(a) * inner], [cx + Math.cos(a) * outer, cy + Math.sin(a) * outer]],
          i % 2 === 0 ? pal.highlight : pal.primary,
          i % 2 === 0 ? 2.6 : 1.7,
          i % 2 === 0,
        )
      }
      break
    }

    case 'net': {
      // Cast river-net rope arcs + crisp woven mesh lattice
      const base = front + dir * 14
      const reach = Math.max(40, Math.abs(tipX - base))
      inkStroke(ctx, [[base, y - 14], [base + dir * reach * .55, y - 26], [tipX, y - 4]], pal.primary, 3.0)
      inkStroke(ctx, [[base, y + 12], [base + dir * reach * .55, y + 22], [tipX, y + 4]], pal.accent, 2.6)
      for (let i = 1; i <= 3; i++) {
        const t = i / 4
        const mx = base + dir * reach * t
        inkStroke(ctx, [[mx - dir * 8, y - 16], [mx + dir * 8, y + 16]], pal.highlight, 1.5, false)
      }
      break
    }

    case 'water': {
      // Hand-inked foaming river crest & droplets
      const floorY = arena.floor - 12
      inkStroke(
        ctx,
        [[front, floorY], [front + dir * 38, floorY - 34], [tipX - dir * 10, floorY - 40], [tipX + dir * 16, floorY - 14]],
        pal.primary,
        3.6,
      )
      inkStroke(
        ctx,
        [[front + dir * 14, floorY - 8], [tipX - dir * 12, floorY - 30], [tipX + dir * 10, floorY - 18]],
        pal.highlight,
        2.0,
        false,
      )
      for (const [ox, oy, rad] of [[12, -46, 3.2], [26, -34, 2.6], [-4, -44, 2.4]] as const) {
        ctx.beginPath()
        ctx.arc(tipX + dir * ox, floorY + oy - p * 8, rad, 0, Math.PI * 2)
        ctx.fillStyle = pal.highlight
        ctx.strokeStyle = pal.ink
        ctx.lineWidth = 1.4
        ctx.fill()
        ctx.stroke()
      }
      break
    }

    case 'wave': {
      // Heavy rolling harbor swell ridges along the pier floor
      const floorY = arena.floor - 8
      inkStroke(
        ctx,
        [[fighter.x - dir * 20, floorY], [front + dir * 24, floorY - 22], [tipX, floorY - 16], [tipX + dir * 18, floorY]],
        pal.primary,
        4.0,
      )
      inkStroke(
        ctx,
        [[front, floorY - 6], [front + dir * 32, floorY - 16], [tipX + dir * 6, floorY - 10]],
        pal.highlight,
        2.2,
        false,
      )
      break
    }

    case 'wind': {
      // Triple sleek hangin courier wind-blades curving past the fighter
      inkStroke(
        ctx,
        [[fighter.x - dir * 52, y + 12], [fighter.x - dir * 8, y - 16], [tipX + dir * 10, y - 6]],
        pal.primary,
        3.2,
      )
      inkStroke(
        ctx,
        [[fighter.x - dir * 40, y + 26], [fighter.x + dir * 10, y + 4], [tipX - dir * 4, y + 8]],
        pal.highlight,
        2.2,
        false,
      )
      inkStroke(
        ctx,
        [[fighter.x - dir * 24, y - 24], [fighter.x + dir * 24, y - 26], [tipX, y - 18]],
        pal.accent,
        1.8,
        false,
      )
      break
    }

    case 'terrace': {
      // Highland gust ribbons + 3 fluttering rice-terrace leaves
      inkStroke(
        ctx,
        [[fighter.x - dir * 48, y + 16], [fighter.x, y - 18], [tipX + dir * 8, y - 10]],
        pal.primary,
        3.2,
      )
      inkStroke(
        ctx,
        [[fighter.x - dir * 34, y + 30], [fighter.x + dir * 18, y + 6]],
        pal.highlight,
        2.0,
        false,
      )
      for (const [lx, ly, tilt] of [[-28, -22, -.4], [6, -34, .3], [24, 10, -.6]] as const) {
        ctx.save()
        ctx.translate(fighter.x + dir * lx, y + ly - p * 10)
        ctx.rotate(tilt * dir)
        ctx.beginPath()
        ctx.ellipse(0, 0, 7, 2.8, 0, 0, Math.PI * 2)
        ctx.fillStyle = pal.accent
        ctx.strokeStyle = pal.ink
        ctx.lineWidth = 1.3
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
      break
    }

    case 'iron': {
      // Heavy dock-porter shock chevrons & grounded impact streaks
      for (let i = 0; i < 3; i++) {
        const cx = front + dir * (10 + i * 22 + p * 14)
        const h = 24 - i * 4
        inkStroke(
          ctx,
          [[cx - dir * 10, y - h], [cx + dir * 8, y], [cx - dir * 10, y + h]],
          i === 0 ? pal.highlight : pal.primary,
          3.4 - i * .5,
        )
      }
      inkStroke(ctx, [[fighter.x - dir * 34, arena.floor - 6], [front + dir * 20, arena.floor - 6]], pal.accent, 2.2, false)
      break
    }
  }

  ctx.restore()
}
