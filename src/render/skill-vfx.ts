import { arena, type Direction, type Fighter } from '../game/combat'
import type { Move, SkillVfx } from '../game/moves'
import type { StageId } from '../game/stages'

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
  wave: { primary: '#cc884e', highlight: '#f9dca8', ink: INK, accent: '#8e6b4a' },
  water: { primary: '#7ec7be', highlight: '#e7fbf7', ink: INK, accent: '#f1dfba' },
  timber: { primary: '#cc9558', highlight: '#f8e2b8', ink: INK, accent: '#80ad9e' },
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

    case 'timber': {
      // Boatwright chisel keel-arc + flying cedar wood-shavings & mallet shock lines
      inkStroke(
        ctx,
        [[front - dir * 8, y + 18], [front + dir * 32, y - 24], [tipX + dir * 10, y - 6]],
        pal.primary,
        3.6,
      )
      inkStroke(
        ctx,
        [[front + dir * 8, y + 8], [front + dir * 34, y - 16], [tipX, y - 2]],
        pal.highlight,
        2.0,
        false,
      )
      for (const [sx, sy, rot] of [[8, -28, -.55], [24, -14, .42], [-6, -22, -.25]] as const) {
        ctx.save()
        ctx.translate(tipX + dir * (sx - 10), y + sy - p * 12)
        ctx.rotate((rot + p * .6) * dir)
        ctx.beginPath()
        ctx.moveTo(-7, -2.5)
        ctx.lineTo(8, 0)
        ctx.lineTo(-5, 3)
        ctx.closePath()
        ctx.fillStyle = pal.highlight
        ctx.strokeStyle = pal.ink
        ctx.lineWidth = 1.4
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
      break
    }

    case 'wave': {
      // Heavy ironwood-baston seismic ground tremor ridges & flying stone chips
      const floorY = arena.floor - 7
      inkStroke(
        ctx,
        [[fighter.x - dir * 18, floorY], [front + dir * 14, floorY - 22], [front + dir * 42, floorY - 10], [tipX - dir * 8, floorY - 24], [tipX + dir * 16, floorY]],
        pal.primary,
        4.2,
      )
      inkStroke(
        ctx,
        [[front, floorY - 5], [front + dir * 28, floorY - 14], [tipX + dir * 4, floorY - 9]],
        pal.highlight,
        2.2,
        false,
      )
      for (const [ox, oy, sz] of [[10, -28, 3.6], [34, -22, 3.0], [-12, -24, 2.8]] as const) {
        ctx.beginPath()
        ctx.moveTo(front + dir * ox, floorY + oy - p * 9)
        ctx.lineTo(front + dir * (ox + sz * 1.4), floorY + oy + sz - p * 9)
        ctx.lineTo(front + dir * (ox - sz), floorY + oy + sz * 1.1 - p * 9)
        ctx.closePath()
        ctx.fillStyle = pal.highlight
        ctx.strokeStyle = pal.ink
        ctx.lineWidth = 1.4
        ctx.fill()
        ctx.stroke()
      }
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

function drawStarburstPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  points: number,
  outerRadius: number,
  innerRadius: number,
  rotation: number,
  fill: string,
  strokeWidth = 2.4,
) {
  ctx.beginPath()
  const total = points * 2
  for (let i = 0; i < total; i++) {
    const a = rotation + (i / total) * Math.PI * 2
    const r = i % 2 === 0
      ? outerRadius * (i % 4 === 0 ? 1.12 : .92)
      : innerRadius
    const px = cx + Math.cos(a) * r
    const py = cy + Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  if (strokeWidth > 0) {
    ctx.strokeStyle = INK
    ctx.lineWidth = strokeWidth
    ctx.stroke()
  }
}

/** Hand-inked komiks starburst for SALAG! (Perfect Parry) and BALIK-SIKDO! (Counter Stance). */
export function drawKomiksParryBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: 1 | -1,
  progress: number,
  isCounterStance: boolean,
  reduced: boolean,
) {
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.max(0, 1 - p * .92)
  const outerColor = isCounterStance ? '#c8de8e' : '#f4ca6c'
  const innerColor = isCounterStance ? '#f7fae6' : '#fff8df'

  ctx.save()
  ctx.globalAlpha = alpha
  const size = reduced ? 16 : 26 + p * 18
  drawStarburstPolygon(ctx, x, y, 10, size, size * .44, -.18 * direction, outerColor, 2.4)
  drawStarburstPolygon(ctx, x, y, 8, size * .56, size * .24, .22 * direction, innerColor, 0)

  if (!reduced) {
    // Expanding brass / hablon shockwave ring + 4 directional deflection rays
    ctx.beginPath()
    ctx.arc(x, y, 16 + p * 46, 0, Math.PI * 2)
    ctx.strokeStyle = INK
    ctx.lineWidth = 4.6 * (1 - p * .45)
    ctx.stroke()
    ctx.strokeStyle = outerColor
    ctx.lineWidth = 2.6 * (1 - p * .45)
    ctx.stroke()

    for (const angle of [-.95, -.38, .38, .95]) {
      const r0 = 14 + p * 16
      const r1 = 30 + p * 36
      inkStroke(
        ctx,
        [
          [x + Math.cos(angle) * r0 * direction, y + Math.sin(angle) * r0],
          [x + Math.cos(angle) * r1 * direction, y + Math.sin(angle) * r1],
        ],
        innerColor,
        2.2,
      )
    }
  }
  ctx.restore()
}

/** Hand-inked twin comic starburst & kinetic speed rays for PINGKIAN! (Weapon Clash). */
export function drawKomiksClashBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  scale: number,
  reduced: boolean,
) {
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.max(0, 1 - p * 1.04)

  ctx.save()
  ctx.globalAlpha = alpha
  const ringRadius = (18 + p * 48) * scale
  ctx.beginPath()
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2)
  ctx.strokeStyle = INK
  ctx.lineWidth = Math.max(2, 6 * (1 - p))
  ctx.stroke()
  ctx.strokeStyle = '#fff1be'
  ctx.lineWidth = Math.max(1.2, 3.6 * (1 - p))
  ctx.stroke()

  const starR = (28 + p * 12) * (1 - p * .25) * scale
  drawStarburstPolygon(ctx, x, y, 12, starR, starR * .42, .16, '#f2b75c', 2.4)
  drawStarburstPolygon(ctx, x, y, 8, starR * .58, starR * .24, -.24, '#fff7dc', 0)

  if (!reduced) {
    for (let ray = 0; ray < 10; ray++) {
      const angle = (ray / 10) * Math.PI * 2 + .18
      const inner = (12 + p * 16) * scale
      const outer = (32 + p * 46) * scale
      inkStroke(
        ctx,
        [[x + Math.cos(angle) * inner, y + Math.sin(angle) * inner], [x + Math.cos(angle) * outer, y + Math.sin(angle) * outer]],
        ray % 2 === 0 ? '#fff6d1' : '#e69f52',
        ray % 2 === 0 ? 2.6 : 1.7,
        ray % 2 === 0,
      )
    }
  }
  ctx.restore()
}

/** Hand-inked shattering shield burst & fracture bolts for BASAG-DEPENSA! (Guard Break). */
export function drawKomiksGuardBreakBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  direction: 1 | -1,
  progress: number,
  reduced: boolean,
) {
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.max(0, 1 - p * .9)

  ctx.save()
  ctx.globalAlpha = alpha
  const core = reduced ? 16 : 24 + p * 14
  drawStarburstPolygon(ctx, x, y, 8, core, core * .46, .35 * direction, '#f28c4e', 2.4)
  drawStarburstPolygon(ctx, x, y, 6, core * .52, core * .22, -.2 * direction, '#ffe9b8', 0)

  if (!reduced) {
    // 4 outward-flying inked guard shards
    const shards: ReadonlyArray<readonly [number, number, number]> = [
      [-.8, -1.1, -.45],
      [.95, -.75, .5],
      [.85, .85, -.35],
      [-.7, 1.05, .42],
    ]
    const dist = 16 + p * 34
    for (const [vx, vy, rot] of shards) {
      const sx = x + vx * dist * direction
      const sy = y + vy * dist
      ctx.save()
      ctx.translate(sx, sy)
      ctx.rotate(rot + p * .8 * direction)
      ctx.beginPath()
      ctx.moveTo(-7, -4)
      ctx.lineTo(8, -1)
      ctx.lineTo(2, 6)
      ctx.lineTo(-6, 4)
      ctx.closePath()
      ctx.fillStyle = '#ffe0ab'
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.8
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    // Jagged komiks fracture bolts
    inkStroke(
      ctx,
      [[x - 6, y - 28], [x + 14 * direction, y - 8], [x + 4 * direction, y + 10], [x + 22 * direction, y + 28]],
      '#ffd7a6',
      3.0,
    )
    inkStroke(
      ctx,
      [[x + 10 * direction, y - 22], [x - 12 * direction, y + 18]],
      '#e57b4a',
      2.4,
    )
  }
  ctx.restore()
}

/**
 * Draws the Alingawngaw (Echo) ground resonance sigil and subtle ink-violet tether:
 * - While `active` is false (charge ready with a stored strike), renders a quiet pulsing floor
 *   sigil at the anchor spot so both players immediately read where the Echo will appear.
 * - While `active` is true (Echo replaying), intensifies the sigil with cardinal komiks diamonds,
 *   an arcing violet ink tether linking fighter to Echo, and rising cue sparks.
 */
export function drawAlingawngawAnchor(
  ctx: CanvasRenderingContext2D,
  fighterX: number,
  fighterLift: number,
  anchorX: number,
  anchorLift: number,
  width: number,
  scale: number,
  timeSeconds: number,
  active: boolean,
  cuePhase: boolean,
  reduced: boolean,
) {
  const pulse = reduced ? 1 : 1 + Math.sin(timeSeconds * (active ? 9 : 4.2)) * (active ? .09 : .06)
  const rx = width * (active ? .92 : .72) * scale * pulse
  const ry = (active ? 9 : 6.5) * scale * pulse
  const floorY = arena.floor + 3

  ctx.save()

  // 1. Subtle curved ink-violet tether linking live fighter to the Echo anchor
  if (!reduced && Math.abs(fighterX - anchorX) > 28) {
    const startY = arena.floor - fighterLift - 48 * scale
    const endY = arena.floor - anchorLift - 48 * scale
    const midX = (fighterX + anchorX) * .5
    const midY = Math.min(startY, endY) - (active ? 26 : 14)
    ctx.save()
    ctx.globalAlpha = active ? .56 : .22
    ctx.setLineDash(active ? [8, 6] : [5, 7])
    ctx.beginPath()
    ctx.moveTo(fighterX, startY)
    ctx.quadraticCurveTo(midX, midY, anchorX, endY)
    ctx.strokeStyle = active ? '#efd1ff' : '#c6a1fc'
    ctx.lineWidth = active ? 2.4 : 1.5
    ctx.stroke()
    ctx.restore()
  }

  // 2. Ground resonance sigil (dark ink contour + luminous Alingawngaw violet ring)
  ctx.globalAlpha = active ? .92 : .54
  ctx.beginPath()
  ctx.ellipse(anchorX, floorY, rx, ry, 0, 0, Math.PI * 2)
  ctx.strokeStyle = INK
  ctx.lineWidth = active ? 5.2 : 3.6
  ctx.stroke()
  ctx.strokeStyle = active ? '#efd8ff' : '#c7a4fa'
  ctx.lineWidth = active ? 2.8 : 1.8
  ctx.stroke()

  // Inner concentric golden-violet ring
  ctx.beginPath()
  ctx.ellipse(anchorX, floorY, rx * .62, ry * .58, 0, 0, Math.PI * 2)
  ctx.strokeStyle = active ? '#f6dfb3' : '#efd8ff'
  ctx.lineWidth = active ? 1.6 : 1.1
  ctx.stroke()

  // 4 cardinal komiks diamonds anchored around the sigil perimeter
  const d = active ? 4.2 : 3.0
  for (const [dx, dy] of [[-rx, 0], [rx, 0], [0, -ry], [0, ry]] as const) {
    ctx.beginPath()
    ctx.moveTo(anchorX + dx, floorY + dy - d)
    ctx.lineTo(anchorX + dx + d, floorY + dy)
    ctx.lineTo(anchorX + dx, floorY + dy + d)
    ctx.lineTo(anchorX + dx - d, floorY + dy)
    ctx.closePath()
    ctx.fillStyle = active ? '#fff2d2' : '#efd8ff'
    ctx.strokeStyle = INK
    ctx.lineWidth = 1.2
    ctx.fill()
    ctx.stroke()
  }

  // Rising harmonic chime ticks while manifesting (cue phase)
  if (active && cuePhase && !reduced) {
    for (let i = -1; i <= 1; i++) {
      const tx = anchorX + i * (rx * .45)
      const lift = ((timeSeconds * 70 + (i + 1) * 14) % 44)
      inkStroke(ctx, [[tx, floorY - lift - 8], [tx, floorY - lift - 22]], '#f2dcff', 2.0, false)
    }
  }

  ctx.restore()
}

type WallSlamPalette = {
  arc: string
  primary: string
  secondary: string
  accent: string
  shape: 'splinter' | 'lantern' | 'leaf' | 'ember' | 'confetti'
}

export const arenaWallSlamPalettes: Record<StageId, WallSlamPalette> = {
  harbor: { arc: '#d4ecf2', primary: '#9ec5d1', secondary: '#8b6647', accent: '#f3f7f4', shape: 'splinter' },
  market: { arc: '#ffd27f', primary: '#f6a84a', secondary: '#c84b36', accent: '#fff0bd', shape: 'lantern' },
  terraces: { arc: '#d7e6a8', primary: '#8fb268', secondary: '#e4d59a', accent: '#edf4e0', shape: 'leaf' },
  mill: { arc: '#ffa259', primary: '#e65f30', secondary: '#ffda7a', accent: '#5a4338', shape: 'ember' },
  plaza: { arc: '#f8e09e', primary: '#d94f3d', secondary: '#f1c453', accent: '#5aa0b3', shape: 'confetti' },
}

const WALL_SLAM_SHARDS: ReadonlyArray<readonly [number, number, number, number]> = [
  [-32, .95, -.55, 1.0],
  [-14, 1.25, .42, .85],
  [4, 1.10, -.28, 1.1],
  [22, 1.32, .65, .9],
  [36, .88, -.48, .8],
]

/**
 * Hand-inked arena-matched WALL SLAM! corner impact burst:
 * draws a vertical shockwave arc plus stage-themed debris (sea spray & pier splinters,
 * night-market lantern sparks, highland rice leaves, furnace cinders, or fiesta confetti).
 */
export function drawArenaWallSlamBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: 1 | -1,
  progress: number,
  stage: StageId,
  reduced: boolean,
) {
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.max(0, 1 - p * 1.05)
  const inward = -side
  const pal = arenaWallSlamPalettes[stage]

  ctx.save()
  ctx.globalAlpha = alpha

  // 1. Vertical komiks shockwave bow against the arena boundary (ink outer + arena-tinted core)
  const spreadY = 36 + p * 36
  const bowX = inward * (14 + p * 26)
  ctx.lineCap = 'round'
  ctx.strokeStyle = INK
  ctx.lineWidth = Math.max(2.5, 6.2 * (1 - p * .65))
  ctx.beginPath()
  ctx.moveTo(x, y - spreadY)
  ctx.quadraticCurveTo(x + bowX, y, x, y + spreadY)
  ctx.stroke()

  ctx.strokeStyle = pal.arc
  ctx.lineWidth = Math.max(1.4, 3.6 * (1 - p * .7))
  ctx.beginPath()
  ctx.moveTo(x, y - spreadY)
  ctx.quadraticCurveTo(x + bowX, y, x, y + spreadY)
  ctx.stroke()

  if (!reduced) {
    // 2. Arena-specific hand-inked flying debris shards
    for (let i = 0; i < WALL_SLAM_SHARDS.length; i++) {
      const [offsetY, speed, rot, scale] = WALL_SLAM_SHARDS[i]
      const px = x + inward * (10 + p * 44 * speed)
      const py = y + offsetY * (1 + p * .55) + p * p * 14
      const fill = i % 3 === 0 ? pal.primary : i % 3 === 1 ? pal.secondary : pal.accent

      ctx.save()
      ctx.translate(px, py)
      ctx.rotate(rot + p * 1.4 * inward)
      ctx.fillStyle = fill
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.4

      if (pal.shape === 'splinter') {
        if (i % 2 === 0) {
          ctx.beginPath()
          ctx.moveTo(-7 * scale, -2.5 * scale)
          ctx.lineTo(8 * scale, 0)
          ctx.lineTo(-5 * scale, 3 * scale)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        } else {
          ctx.beginPath()
          ctx.ellipse(0, 0, 5.5 * scale, 3.2 * scale, 0, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
      } else if (pal.shape === 'leaf') {
        ctx.beginPath()
        ctx.ellipse(0, 0, 7.5 * scale, 2.6 * scale, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      } else if (pal.shape === 'confetti') {
        ctx.beginPath()
        ctx.moveTo(-6 * scale, -3.5 * scale)
        ctx.lineTo(6 * scale, -3.5 * scale)
        ctx.lineTo(6 * scale, 3.5 * scale)
        ctx.lineTo(-6 * scale, 3.5 * scale)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      } else if (pal.shape === 'ember') {
        ctx.beginPath()
        ctx.moveTo(0, -5.5 * scale)
        ctx.lineTo(6.5 * scale, 0)
        ctx.lineTo(0, 5.5 * scale)
        ctx.lineTo(-4.5 * scale, 0)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, Math.max(2, 4.8 * scale * (1 - p * .35)), 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
    }
  }
  ctx.restore()
}

export type AttackTelegraphKind = 'unblockable' | 'guardBreak' | 'overhead' | 'low'

/**
 * Classifies whether a move's windup warrants a readable visual combat telegraph.
 * Standard mid attacks return null so neutral stays clean and uncluttered.
 */
export function resolveAttackTelegraph(move: Move): AttackTelegraphKind | null {
  if (move.throwDistance) return 'unblockable'
  if (move.guardBreak) return 'guardBreak'
  if (move.guard === 'overhead') return 'overhead'
  if (move.guard === 'low') return 'low'
  return null
}

/**
 * Draws a crisp hand-inked Filipino komiks windup glint so defenders can read
 * Unblockables (crimson ring), Guard Breaks (amber crackle), Overheads (high gold arc),
 * and Lows (ankle-level sweep chevron) purely on sight.
 */
export function drawAttackTelegraph(
  ctx: CanvasRenderingContext2D,
  kind: AttackTelegraphKind,
  fighterX: number,
  frontX: number,
  floorY: number,
  facing: Direction,
  progress: number,
  reduced: boolean,
) {
  const p = Math.max(0, Math.min(1, progress))
  const alpha = Math.sin(p * Math.PI) * (reduced ? .65 : .92)
  if (alpha <= .04) return

  ctx.save()
  ctx.globalAlpha = alpha
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  if (kind === 'unblockable') {
    const cx = frontX + facing * 8
    const cy = floorY - 88
    const r = (reduced ? 14 : 20) * (1.28 - p * .45)
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.strokeStyle = INK
    ctx.lineWidth = 4.6
    ctx.stroke()
    ctx.strokeStyle = '#ec5b4e'
    ctx.lineWidth = 2.4
    ctx.stroke()
    if (!reduced) {
      drawStarburstPolygon(ctx, cx, cy, 4, r * .62, r * .22, p * .4, '#ffe8d4', 1.4)
    }
  } else if (kind === 'guardBreak') {
    const cx = frontX + facing * 12
    const cy = floorY - 96
    const spread = 10 + p * 8
    inkStroke(
      ctx,
      [[cx - facing * 8, cy - spread], [cx + facing * 5, cy - 3], [cx - facing * 4, cy + 3], [cx + facing * 10, cy + spread]],
      '#f6ab46',
      3.0,
    )
    if (!reduced) {
      drawStarburstPolygon(ctx, cx + facing * 2, cy, 6, 13 + p * 4, 5, p * .5, '#fff1c4', 1.5)
    }
  } else if (kind === 'overhead') {
    const cx = fighterX + facing * 14
    const cy = floorY - 166 - (1 - p) * 8
    const r = reduced ? 13 : 18
    ctx.beginPath()
    ctx.arc(cx, cy, r, Math.PI * 1.12, Math.PI * 1.88)
    ctx.strokeStyle = INK
    ctx.lineWidth = 5.0
    ctx.stroke()
    ctx.strokeStyle = '#f4cc66'
    ctx.lineWidth = 2.6
    ctx.stroke()
    if (!reduced) {
      inkStroke(
        ctx,
        [[cx - 6, cy - 4], [cx, cy + 5], [cx + 6, cy - 4]],
        '#fff7d9',
        2.0,
      )
    }
  } else {
    // Low strike: ground-level sweep chevron + quick ankle streak
    const cx = frontX + facing * (6 + p * 12)
    const cy = floorY - 14
    inkStroke(
      ctx,
      [[cx - facing * 18, cy + 2], [cx + facing * 14, cy + 2]],
      '#e9d18e',
      2.6,
    )
    if (!reduced) {
      inkStroke(
        ctx,
        [[cx - facing * 4, cy - 8], [cx + facing * 10, cy + 2], [cx - facing * 4, cy + 10]],
        '#fff6d6',
        2.2,
      )
    }
  }

  ctx.restore()
}
