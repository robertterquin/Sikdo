import type { HomeId } from '../expansion/catalog'
import { arena, type Direction, type Fighter } from '../game/combat'
import type { Move, SkillVfx } from '../game/moves'
import type { StageId } from '../game/stages'
import { drawKomiksVfxSprite } from './vfx-sprites'

export type SkillVfxPalette = {
  primary: string
  highlight: string
  ink: string
  accent: string
}

const INK = '#152530'

/** Authentic Filipino komiks color palettes for all fighter skillVfx signatures. */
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
  salt: { primary: '#e2eff5', highlight: '#ffffff', ink: INK, accent: '#d4b882' },
  rope: { primary: '#d9b578', highlight: '#fff3d4', ink: INK, accent: '#b85046' },
  bell: { primary: '#e2bd68', highlight: '#fff5ce', ink: INK, accent: '#7c9cb8' },
  incense: { primary: '#b8d6b2', highlight: '#f4f7e4', ink: INK, accent: '#d8ad62' },
  bahi: { primary: '#e2a858', highlight: '#fff2cc', ink: INK, accent: '#945a36' },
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
 * Draws a razor-tapered calligraphic brushstroke crescent that pinches smoothly to 0px at both ends.
 * Eliminates rigid uniform-width polylines and harsh black borders so VFX blend into painted komiks art.
 */
function drawBrushArc(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  peakWidth: number,
  color: string,
  alpha = 1,
) {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const nx = -dy / len
  const ny = dx / len
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.quadraticCurveTo(cx + nx * peakWidth, cy + ny * peakWidth, x1, y1)
  ctx.quadraticCurveTo(cx - nx * peakWidth * .24, cy - ny * peakWidth * .24, x0, y0)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Draws a razor-sharp tapered kinetic needle streak (e.g. glint ray, ember tail, wind cut). */
function drawTaperedNeedle(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  halfWidth: number,
  color: string,
  alpha = 1,
) {
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy)
  if (len < 1) return
  const nx = (-dy / len) * halfWidth
  const ny = (dx / len) * halfWidth
  const mx = x0 + dx * .38
  const my = y0 + dy * .38
  ctx.save()
  ctx.globalAlpha *= alpha
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(mx + nx, my + ny)
  ctx.lineTo(x1, y1)
  ctx.lineTo(mx - nx, my - ny)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Soft radial atmospheric glow that blends organically into painted arenas without hard edges. */
function drawSoftGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  innerColor: string,
  alpha = .55,
) {
  ctx.save()
  ctx.globalAlpha *= alpha
  if (typeof ctx.createRadialGradient === 'function') {
    const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
    gr.addColorStop(0, innerColor)
    gr.addColorStop(.52, innerColor)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = gr
  } else {
    ctx.fillStyle = innerColor
  }
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/**
 * Draws a painterly, tapered brushstroke signature visual effect tailored to each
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
  // Keep a visible release even for two-frame attacks and the last active tick.
  const alpha = Math.sin((.08 + .8 * p) * Math.PI) * .82
  if (alpha <= .04) return

  ctx.save()
  ctx.globalAlpha *= alpha

  // Render hand-painted Filipino komiks VFX sprites when loaded (falls back smoothly to brush strokes if decoding)
  const grow = .82 + p * .34
  const spriteDrawn = (() => {
    switch (vfx) {
      case 'forge':
        return drawKomiksVfxSprite(ctx, 'forge', tipX - dir * 10, y - 14, 152 * grow, 132 * grow, { facing: dir, anchorX: .46, anchorY: .62 })
      case 'timber':
        return drawKomiksVfxSprite(ctx, 'timber', tipX - dir * 16, y - 6, 156 * grow, 128 * grow, { facing: dir, anchorX: .54, anchorY: .52 })
      case 'lantern':
        return drawKomiksVfxSprite(ctx, 'lantern', tipX, y, 148 * grow, 142 * grow, { facing: dir })
      case 'loom':
        return drawKomiksVfxSprite(ctx, 'loom', tipX - dir * 6, y - 4, 134 * grow, 114 * grow, { facing: dir })
      case 'net':
        return drawKomiksVfxSprite(ctx, 'net', front + dir * 48, y - 8, 138 * grow, 110 * grow, { facing: dir })
      case 'wave':
        return drawKomiksVfxSprite(ctx, 'tremor', front + dir * 44, arena.floor - 36, 178 * grow, 122 * grow, { facing: dir, anchorY: .85 })
      case 'water':
        return drawKomiksVfxSprite(ctx, 'wave', front + dir * 46, arena.floor - 48, 162 * grow, 136 * grow, { facing: dir, anchorY: .78 })
      case 'wind':
        return drawKomiksVfxSprite(ctx, 'wind', fighter.x + dir * 32, y - 6, 176 * grow, 112 * grow, { facing: dir, alpha: .86 })
      case 'terrace':
        return drawKomiksVfxSprite(ctx, 'wind', fighter.x + dir * 24, y - 8, 186 * grow, 118 * grow, { facing: dir, rotation: -.14, alpha: .92 })
    }
  })()
  if (spriteDrawn) {
    ctx.restore()
    return
  }

  switch (vfx) {
    case 'forge': {
      // Warm molten forge glow + curved ember sweep + tapered spark needles
      drawSoftGlow(ctx, tipX, y - 8, 28 + p * 18, pal.primary, .42)
      drawBrushArc(ctx, front, y - 34, tipX + dir * 16, y - 10, tipX - dir * 6, y + 26, 9, pal.primary, .78)
      drawBrushArc(ctx, front + dir * 8, y - 28, tipX + dir * 14, y - 10, tipX - dir * 2, y + 18, 4.2, pal.highlight, .9)
      const angles = [-2.1, -1.25, -.4, .45, 1.25]
      for (let i = 0; i < angles.length; i++) {
        const a = angles[i] * dir
        const r0 = 7 + p * 10
        const r1 = 22 + p * 28 + (i % 2) * 10
        drawTaperedNeedle(
          ctx,
          tipX + Math.cos(a) * r0 * dir, y - 8 + Math.sin(a) * r0,
          tipX + Math.cos(a) * r1 * dir, y - 8 + Math.sin(a) * r1,
          i % 2 === 0 ? 2.1 : 1.4,
          i % 2 === 0 ? pal.highlight : pal.accent,
          .88,
        )
      }
      break
    }

    case 'loom': {
      // Silky criss-cross hablon thread slashes tapering to razor tips
      const span = 26 + p * 16
      drawBrushArc(ctx, tipX - dir * span, y - 24, tipX, y - 4, tipX + dir * span * .85, y + 20, 5.2, pal.primary, .72)
      drawBrushArc(ctx, tipX - dir * span, y + 20, tipX, y - 2, tipX + dir * span * .85, y - 24, 4.2, pal.highlight, .82)
      drawTaperedNeedle(ctx, tipX - dir * span * .7, y - 28, tipX + dir * span * .95, y + 10, 1.5, pal.accent, .72)
      drawTaperedNeedle(ctx, tipX - dir * span * .7, y + 24, tipX + dir * span * .95, y - 14, 1.3, pal.highlight, .78)
      break
    }

    case 'drum': {
      // Soft atmospheric acoustic ripples radiating cleanly from Ines's fiesta drum
      const cx = tipX - dir * 18
      const cy = y + 4
      const rx = 26 + p * 36
      const ry = 13 + p * 17
      drawSoftGlow(ctx, cx, cy, rx * .75, pal.primary, .26)
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.strokeStyle = pal.primary
      ctx.lineWidth = Math.max(1.2, 3.6 * (1 - p * .55))
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx * .68, ry * .68, 0, 0, Math.PI * 2)
      ctx.strokeStyle = pal.highlight
      ctx.lineWidth = Math.max(1, 2.0 * (1 - p * .5))
      ctx.stroke()
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + p * .35
        drawTaperedNeedle(
          ctx,
          cx + Math.cos(a) * (rx + 2), cy + Math.sin(a) * (ry + 2),
          cx + Math.cos(a) * (rx + 14), cy + Math.sin(a) * (ry + 8),
          1.4, pal.accent, .72,
        )
      }
      break
    }

    case 'lantern': {
      // Warm brass nightwatch lantern flare + tapered golden light rays
      const cx = tipX
      const cy = y
      const r = 22 + p * 20
      drawSoftGlow(ctx, cx, cy, r * 1.45, pal.highlight, .52)
      drawSoftGlow(ctx, cx, cy, r * .75, '#fff9e6', .65)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + .2
        const len = r + (i % 2 === 0 ? 22 : 11)
        drawTaperedNeedle(
          ctx,
          cx + Math.cos(a) * 5, cy + Math.sin(a) * 5,
          cx + Math.cos(a) * len, cy + Math.sin(a) * len,
          i % 2 === 0 ? 2.6 : 1.5,
          i % 2 === 0 ? pal.highlight : pal.primary,
          .82,
        )
      }
      break
    }

    case 'net': {
      // Sweeping braided river-net drape with subtle woven twine cross-lines
      const base = front + dir * 12
      const reach = Math.max(40, Math.abs(tipX - base))
      drawBrushArc(ctx, base, y - 14, base + dir * reach * .52, y - 28, tipX, y - 4, 4.2, pal.primary, .78)
      drawBrushArc(ctx, base, y + 12, base + dir * reach * .52, y + 24, tipX, y + 4, 3.6, pal.accent, .72)
      for (let i = 1; i <= 3; i++) {
        const mx = base + dir * reach * (i / 4)
        drawTaperedNeedle(ctx, mx - dir * 6, y - 16, mx + dir * 6, y + 16, 1.1, pal.highlight, .58)
      }
      break
    }

    case 'water': {
      // Painterly foaming river crest sweeping smoothly along Kiko's paddle
      const floorY = arena.floor - 10
      drawBrushArc(ctx, front, floorY, front + dir * 42, floorY - 38, tipX + dir * 18, floorY - 12, 10, pal.primary, .68)
      drawBrushArc(ctx, front + dir * 12, floorY - 4, front + dir * 44, floorY - 30, tipX + dir * 12, floorY - 14, 4.5, pal.highlight, .82)
      for (const [ox, oy, len] of [[8, -36, 12], [22, -26, 10], [-6, -34, 9]] as const) {
        drawTaperedNeedle(
          ctx,
          tipX + dir * ox, floorY + oy - p * 8,
          tipX + dir * (ox + len), floorY + oy - 6 - p * 12,
          1.7, pal.highlight, .76,
        )
      }
      break
    }

    case 'timber': {
      // Boatwright chisel keel-arc + slender flying wood-shavings
      drawBrushArc(ctx, front - dir * 6, y + 20, front + dir * 34, y - 26, tipX + dir * 10, y - 4, 8.5, pal.primary, .72)
      drawBrushArc(ctx, front + dir * 6, y + 12, front + dir * 36, y - 18, tipX + dir * 2, y - 2, 3.6, pal.highlight, .85)
      for (const [sx, sy, ang] of [[6, -24, -.45], [22, -12, .35], [-8, -18, -.2]] as const) {
        const bx = tipX + dir * (sx - 10)
        const by = y + sy - p * 12
        drawTaperedNeedle(ctx, bx, by, bx + dir * Math.cos(ang) * 14, by + Math.sin(ang) * 14, 1.9, pal.highlight, .8)
      }
      break
    }

    case 'wave': {
      // Grounded ironwood-baston seismic dust plume & stone-splinter bursts along the floor
      const floorY = arena.floor - 6
      drawSoftGlow(ctx, front + dir * 28, floorY - 8, 34 + p * 18, pal.primary, .36)
      drawBrushArc(ctx, fighter.x - dir * 10, floorY, front + dir * 26, floorY - 26, tipX + dir * 14, floorY - 2, 9.5, pal.primary, .74)
      drawBrushArc(ctx, front, floorY - 2, front + dir * 28, floorY - 17, tipX + dir * 6, floorY - 4, 4.0, pal.highlight, .84)
      for (const [ox, oy, dx2, dy2] of [[8, -12, 10, -16], [28, -10, 14, -12], [-8, -10, -8, -14]] as const) {
        drawTaperedNeedle(
          ctx,
          front + dir * ox, floorY + oy - p * 6,
          front + dir * (ox + dx2), floorY + oy + dy2 - p * 12,
          2.0, pal.highlight, .78,
        )
      }
      break
    }

    case 'wind': {
      // Silky translucent courier slipstream ribbons curving gracefully past Lira
      drawBrushArc(ctx, fighter.x - dir * 48, y + 10, fighter.x, y - 20, tipX + dir * 12, y - 4, 7.5, pal.primary, .58)
      drawBrushArc(ctx, fighter.x - dir * 36, y + 22, fighter.x + dir * 12, y + 4, tipX - dir * 2, y + 8, 4.2, pal.highlight, .68)
      drawBrushArc(ctx, fighter.x - dir * 20, y - 22, fighter.x + dir * 18, y - 28, tipX, y - 16, 3.0, pal.accent, .52)
      break
    }

    case 'terrace': {
      // Airy highland updraft ribbons sweeping gently around Tala's acrobatics
      drawBrushArc(ctx, fighter.x - dir * 44, y + 16, fighter.x + dir * 4, y - 22, tipX + dir * 8, y - 8, 7.5, pal.primary, .62)
      drawBrushArc(ctx, fighter.x - dir * 30, y + 26, fighter.x + dir * 14, y + 4, tipX, y + 6, 3.8, pal.highlight, .72)
      for (const [lx, ly, dx2, dy2] of [[-24, -18, 12, -5], [8, -28, 10, -6], [22, 8, 9, -4]] as const) {
        drawTaperedNeedle(
          ctx,
          fighter.x + dir * lx, y + ly - p * 8,
          fighter.x + dir * (lx + dx2), y + ly + dy2 - p * 11,
          1.7, pal.accent, .68,
        )
      }
      break
    }

    case 'iron': {
      // Heavy dock-porter kinetic shock arcs & grounded heel-skid mist
      for (let i = 0; i < 2; i++) {
        const cx = front + dir * (8 + i * 24 + p * 14)
        const h = 24 - i * 5
        drawBrushArc(ctx, cx - dir * 10, y - h, cx + dir * 10, y, cx - dir * 10, y + h, 6.5 - i * 2, i === 0 ? pal.highlight : pal.primary, .74 - i * .16)
      }
      drawBrushArc(ctx, fighter.x - dir * 32, arena.floor - 6, fighter.x, arena.floor - 11, front + dir * 18, arena.floor - 5, 4.5, pal.accent, .56)
      break
    }

    case 'salt': {
      // Crystalline white coastal salt-crust sweep + glittering kicked-up grains along the ground
      const floorY = arena.floor - 8
      drawSoftGlow(ctx, front + dir * 24, floorY - 10, 32 + p * 18, pal.highlight, .40)
      drawBrushArc(ctx, front - dir * 8, floorY + 2, front + dir * 32, floorY - 30, tipX + dir * 16, floorY - 6, 9.5, pal.primary, .78)
      drawBrushArc(ctx, front + dir * 6, floorY - 2, front + dir * 34, floorY - 20, tipX + dir * 8, floorY - 8, 4.2, pal.highlight, .88)
      for (const [ox, oy, dx2, dy2] of [[4, -14, 12, -16], [26, -12, 14, -10], [-6, -12, 8, -14]] as const) {
        drawTaperedNeedle(
          ctx,
          front + dir * ox, floorY + oy - p * 6,
          front + dir * (ox + dx2), floorY + oy + dy2 - p * 12,
          1.9, pal.highlight, .82,
        )
      }
      break
    }

    case 'rope': {
      // Snapping canyon-bridge hemp whip arc + crimson tether crackle at the weighted tip
      drawSoftGlow(ctx, tipX, y - 4, 24 + p * 16, pal.highlight, .42)
      drawBrushArc(ctx, fighter.x - dir * 18, y + 8, front + dir * 22, y - 22, tipX + dir * 10, y - 4, 7.5, pal.primary, .82)
      drawBrushArc(ctx, fighter.x - dir * 6, y + 4, front + dir * 24, y - 14, tipX + dir * 4, y - 4, 3.4, pal.highlight, .90)
      drawBrushArc(ctx, front + dir * 4, y + 10, front + dir * 28, y + 2, tipX + dir * 8, y - 2, 3.0, pal.accent, .68)
      for (const [ox, oy, dx2, dy2] of [[-4, -12, 16, -6], [6, 4, 14, 4], [2, -4, 18, -1]] as const) {
        drawTaperedNeedle(
          ctx,
          tipX + dir * ox, y + oy,
          tipX + dir * (ox + dx2), y + oy + dy2,
          1.8, pal.highlight, .86,
        )
      }
      break
    }

    case 'bell': {
      // Resonant cast-brass storm-bell acoustic shockwave rings radiating outward from the striker head
      const cx = front + dir * 24
      const cy = y - 8
      drawSoftGlow(ctx, cx, cy, 28 + p * 34, pal.highlight, .48 * (1 - p * .45))
      for (const [scaleR, w, col, alpha] of [
        [24 + p * 74, 6.5 * (1 - p * .4), pal.primary, .84 * (1 - p * .55)],
        [14 + p * 54, 3.2 * (1 - p * .35), pal.highlight, .92 * (1 - p * .5)],
        [36 + p * 92, 2.4 * (1 - p * .45), pal.accent, .62 * (1 - p * .6)],
      ] as const) {
        ctx.save()
        ctx.globalAlpha *= Math.max(0, alpha)
        ctx.strokeStyle = col
        ctx.lineWidth = Math.max(1, w)
        ctx.beginPath()
        ctx.ellipse(cx, cy, scaleR, scaleR * .72, 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
      break
    }

    case 'incense': {
      // Swirling kamangyan incense smoke ribbons + brass pestle glint needles
      drawSoftGlow(ctx, fighter.x - dir * 10, y - 4, 34 + p * 22, pal.primary, .36 * (1 - p * .35))
      drawBrushArc(ctx, fighter.x - dir * 48, y + 12, fighter.x - dir * 6, y - 28, tipX + dir * 8, y - 10, 9.0, pal.primary, .66)
      drawBrushArc(ctx, fighter.x - dir * 32, y + 22, fighter.x + dir * 10, y + 4, tipX + dir * 12, y - 2, 5.2, pal.highlight, .78)
      drawBrushArc(ctx, front - dir * 12, y - 4, front + dir * 14, y - 16, tipX + dir * 10, y - 4, 3.4, pal.accent, .82)
      for (const [ox, oy, dx2, dy2] of [[-12, -16, 16, -6], [4, 2, 14, -4], [14, -8, 12, 5]] as const) {
        drawTaperedNeedle(
          ctx,
          front + dir * ox, y + oy,
          front + dir * (ox + dx2), y + oy + dy2,
          1.7, pal.highlight, .84,
        )
      }
      break
    }

    case 'bahi': {
      // Twin-crossed sinawali doble-baston X-slash arcs + sharp hardwood impact needles
      const cx = front + dir * 20
      drawSoftGlow(ctx, cx, y - 6, 26 + p * 18, pal.highlight, .42 * (1 - p * .4))
      drawBrushArc(ctx, fighter.x - dir * 8, y - 28, cx + dir * 4, y - 10, tipX + dir * 12, y + 18, 7.2, pal.primary, .84)
      drawBrushArc(ctx, fighter.x - dir * 8, y + 18, cx + dir * 4, y - 2, tipX + dir * 12, y - 26, 7.2, pal.accent, .80)
      drawBrushArc(ctx, front - dir * 6, y - 20, cx + dir * 6, y - 8, tipX + dir * 8, y + 10, 3.0, pal.highlight, .92)
      drawBrushArc(ctx, front - dir * 6, y + 12, cx + dir * 6, y, tipX + dir * 8, y - 18, 3.0, pal.highlight, .90)
      for (const [ox, oy, dx2, dy2] of [[-4, -14, 16, 12], [-4, 10, 16, -12]] as const) {
        drawTaperedNeedle(
          ctx,
          cx + dir * ox, y + oy,
          cx + dir * (ox + dx2), y + oy + dy2,
          1.9, pal.highlight, .88,
        )
      }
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
  ctx.globalAlpha *= alpha
  const burstSize = reduced ? 66 : 114 + p * 44
  if (drawKomiksVfxSprite(ctx, 'clash', x, y, burstSize, burstSize * .92, { facing: direction, rotation: -.12 * direction })) {
    ctx.restore()
    return
  }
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

/** Short ballistic flecks around the painted core. No random state to rewind in replays. */
export function drawImpactFlecks(
  ctx: CanvasRenderingContext2D, x: number, y: number, p: number, scale: number,
  travel?: { direction: Direction; rise: number },
  material?: { bodyColor: string; highlightColor: string; weight: number },
) {
  if (p < 0 || p >= 1) return
  ctx.save()
  ctx.globalAlpha *= 1 - p * p
  // A clash radiates outward. A landed strike carries ink in a forward fan.
  const count = travel ? (scale > .6 ? 11 : 5) : 17
  for (let i = 0; i < count; i++) {
    const angle = travel ? travel.rise + .92 * Math.sin(i * 2.4) : i * 2.4 + .3
    const speed = (45 + (i * 37) % 89) * scale * (material?.weight ?? 1)
    const vx = Math.cos(angle) * speed * (travel?.direction ?? 1)
    const vy = Math.sin(angle) * speed - (travel ? 12 : 28) * scale
    const px = x + vx * (p + .1)
    const py = y + vy * (p + .1) + 67 * p * p * scale
    const tail = .13 * (1 - p) + .02
    ctx.fillStyle = i % 3 === 0 ? material?.highlightColor ?? '#fff3cd' : material?.bodyColor ?? '#ffbd62'
    ctx.beginPath()
    if (material && i % 2) {
      // Broad chips tumble while thin fibers and sparks follow the tangent.
      const size = scale * (1.6 + material.weight)
      const spin = angle + p * (i % 3 ? 6 : -8)
      ctx.ellipse(px, py, size * 1.9, size * .55, spin, 0, Math.PI * 2)
      ctx.fill()
      continue
    }
    ctx.moveTo(px, py)
    ctx.lineTo(px - vx * tail, py - (vy + 134 * p * scale) * tail)
    ctx.lineTo(px - (vx * .03 + vy * .022), py + vx * .022)
    ctx.fill()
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
  ctx.globalAlpha *= alpha
  const clashSize = (reduced ? 94 : 148 + p * 54) * scale
  if (!reduced) drawImpactFlecks(ctx, x, y, p, scale)
  if (drawKomiksVfxSprite(ctx, 'clash', x, y, clashSize, clashSize * .92, { rotation: p * .16 })) {
    ctx.restore()
    return
  }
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
  ctx.globalAlpha *= alpha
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
  craft?: SkillVfx,
) {
  const palette = craft && skillVfxPalettes[craft]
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
  ctx.strokeStyle = palette?.primary ?? (active ? '#f6dfb3' : '#efd8ff')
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
    ctx.fillStyle = palette?.highlight ?? (active ? '#fff2d2' : '#efd8ff')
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
      const y = floorY - lift - 14
      const color = palette?.highlight ?? '#f2dcff'
      ctx.globalAlpha = .86 * Math.sin(lift / 44 * Math.PI)
      if (craft === 'bell' || craft === 'drum' || craft === 'lantern') {
        ctx.beginPath()
        ctx.ellipse(tx, y, 4 + lift * .1, 2.5, 0, 0, Math.PI * 2)
        ctx.strokeStyle = color
        ctx.stroke()
      } else if (craft === 'bahi' || craft === 'net' || craft === 'loom') {
        inkStroke(ctx, [[tx - 4, y + 5], [tx + 4, y - 5]], color, 1.7, false)
        inkStroke(ctx, [[tx + 4, y + 5], [tx - 4, y - 5]], color, 1.7, false)
      } else if (craft === 'rope' || craft === 'wave' || craft === 'wind' || craft === 'incense') {
        const sway = Math.sin(lift * .16 + i) * 5
        inkStroke(ctx, [[tx - sway, y + 6], [tx + sway, y], [tx, y - 7]], color, 1.8, false)
      } else {
        inkStroke(ctx, [[tx, y + 6], [tx + i * 4, y - 8]], color, 2, false)
      }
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

export const arenaWallSlamPalettes: Record<StageId | HomeId, WallSlamPalette> = {
  schoolyard: { arc: '#f3dba2', primary: '#d38157', secondary: '#7f9859', accent: '#fff3e2', shape: 'leaf' },
  theater: { arc: '#ffdc91', primary: '#cf7854', secondary: '#b04042', accent: '#ffdfae', shape: 'confetti' },
  kiln: { arc: '#ffb474', primary: '#e57843', secondary: '#923d23', accent: '#ffe2ae', shape: 'ember' },
  spring: { arc: '#bee6da', primary: '#7ac9bb', secondary: '#4e8060', accent: '#effeff', shape: 'leaf' },
  station: { arc: '#efc383', primary: '#8ca9bf', secondary: '#536885', accent: '#ffead3', shape: 'lantern' },
  harbor: { arc: '#d4ecf2', primary: '#9ec5d1', secondary: '#8b6647', accent: '#f3f7f4', shape: 'splinter' },
  market: { arc: '#ffd27f', primary: '#f6a84a', secondary: '#c84b36', accent: '#fff0bd', shape: 'lantern' },
  terraces: { arc: '#d7e6a8', primary: '#8fb268', secondary: '#e4d59a', accent: '#edf4e0', shape: 'leaf' },
  mill: { arc: '#ffa259', primary: '#e65f30', secondary: '#ffda7a', accent: '#5a4338', shape: 'ember' },
  plaza: { arc: '#f8e09e', primary: '#d94f3d', secondary: '#f1c453', accent: '#5aa0b3', shape: 'confetti' },
  courier: { arc: '#ffe1bd', primary: '#d5ad8e', secondary: '#986a51', accent: '#f6dec7', shape: 'leaf' },
  boatyard: { arc: '#e1ede0', primary: '#b8dbcf', secondary: '#9d7854', accent: '#f4e3be', shape: 'splinter' },
  forge: { arc: '#ffab70', primary: '#ff7c3f', secondary: '#ca5137', accent: '#ffe3a8', shape: 'ember' },
  weavery: { arc: '#efe5d0', primary: '#b98473', secondary: '#798b9f', accent: '#ecce94', shape: 'confetti' },
  watchtower: { arc: '#dbe7ee', primary: '#adb9c2', secondary: '#737c85', accent: '#f5d09c', shape: 'splinter' },
  saltpans: { arc: '#f2f8fc', primary: '#ffffff', secondary: '#c5e0ee', accent: '#e0c58e', shape: 'splinter' },
  canyon: { arc: '#f2dfb8', primary: '#d9b578', secondary: '#9a6842', accent: '#c95c4e', shape: 'splinter' },
  beacon: { arc: '#ffe0a0', primary: '#e2bd68', secondary: '#7692ab', accent: '#fff4d4', shape: 'splinter' },
  banyan: { arc: '#d7e6b8', primary: '#95b878', secondary: '#c9a66b', accent: '#f4edd2', shape: 'leaf' },
  canefield: { arc: '#ffe0a6', primary: '#e6a04e', secondary: '#9a7846', accent: '#fff0c8', shape: 'leaf' },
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
  ctx.globalAlpha *= alpha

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
 * Draws an organic, diegetic weapon/body glint during high-stakes windups—no floating UI icons
 * or hard outlines—so defenders can read Throws (crimson glint), Guard Breaks (amber heat flare),
 * Overheads (subtle high weapon glint), and Lows (ground dust-gold whisper) naturally inside the art.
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
  const alpha = Math.sin(p * Math.PI) * (reduced ? .52 : .85)
  if (alpha <= .04) return

  ctx.save()
  ctx.globalAlpha *= alpha

  if (kind === 'unblockable') {
    const cx = frontX + facing * 4
    const cy = floorY - 82
    const r = (reduced ? 14 : 22) * (1.15 - p * .25)
    drawSoftGlow(ctx, cx, cy, r * 1.35, '#e85245', .55)
    drawTaperedNeedle(ctx, cx - r, cy, cx + r, cy, 2.2, '#ffe8d6', .92)
    drawTaperedNeedle(ctx, cx, cy - r * .85, cx, cy + r * .85, 2.0, '#ffe8d6', .88)
  } else if (kind === 'guardBreak') {
    const cx = frontX + facing * 8
    const cy = floorY - 94
    const r = reduced ? 14 : 22
    drawSoftGlow(ctx, cx, cy, r * 1.4, '#f59f3d', .55)
    drawTaperedNeedle(ctx, cx - r * .9, cy - r * .55, cx + r * .9, cy + r * .55, 2.2, '#fff4cf', .9)
    drawTaperedNeedle(ctx, cx - r * .75, cy + r * .65, cx + r * .75, cy - r * .65, 1.8, '#ffcf7d', .85)
  } else if (kind === 'overhead') {
    // Tight golden lens-glint right near the raised weapon tip (never a floating UI icon)
    const cx = fighterX + facing * 12
    const cy = floorY - 134
    const r = reduced ? 10 : 17
    drawSoftGlow(ctx, cx, cy, r * 1.3, '#f4cb66', .45)
    drawTaperedNeedle(ctx, cx - r, cy, cx + r, cy, 1.7, '#fff7dc', .88)
    drawTaperedNeedle(ctx, cx, cy - r * .75, cx, cy + r * .75, 1.5, '#fff7dc', .82)
  } else {
    // Subtle dust-gold ground whisper at ankle height
    const cx = frontX + facing * (2 + p * 12)
    const cy = floorY - 8
    drawBrushArc(ctx, cx - facing * 18, cy + 2, cx, cy - 3, cx + facing * 18, cy + 1, 3.2, '#f2dfa8', .68)
  }

  ctx.restore()
}
