import type { FighterName } from '../game/moves'
import type { StageId } from '../game/stages'
import type { StanceRig } from './fighter-motion'
import { windGust } from './motion-helpers'

// Coordinates in the original, unmirrored showcase, normalized to 280 high.
// Trace free silhouettes counterclockwise. The last edge crosses the attachment point.
type Point = [number, number]
type Joint = {
  kind: 'hair' | 'cloth' | 'wrist' | 'cord'
  pivot: Point
  outline: Point[]
}
const joints: Partial<Record<FighterName, Joint>> = {
  Lira: { kind: 'hair', pivot: [78, 52], outline: [[80, 29], [42, 24], [42, 82], [74, 82], [80, 68]] },
  Dangal: { kind: 'cloth', pivot: [106, 19], outline: [[106, 11], [91, 1], [66, 1], [66, 35], [106, 34]] },
  Sela: { kind: 'cloth', pivot: [84, 28], outline: [[84, 18], [48, 12], [48, 60], [68, 54], [85, 40], [86, 35]] },
  Kiko: { kind: 'cloth', pivot: [90, 27], outline: [[89, 17], [57, 18], [57, 47], [78, 46], [89, 39], [90, 32]] },
  Tala: { kind: 'hair', pivot: [69, 37], outline: [[69, 26], [49, 26], [49, 54], [63, 53], [68, 45]] },
  Ines: { kind: 'wrist', pivot: [127, 66], outline: [[132, 71], [146, 74], [146, 21], [107, 21], [120, 61]] },
  Mina: { kind: 'wrist', pivot: [158, 125], outline: [[150, 133], [149, 143], [200, 143], [199, 100], [162, 117]] },
  Dalisay: { kind: 'cord', pivot: [148, 121], outline: [[141, 121], [134, 136], [134, 155], [158, 155], [158, 121]] },
}

export function stanceDetail(name: FighterName, seconds: number | undefined, rig: StanceRig, stage?: StageId) {
  const joint = joints[name]
  if (!joint || seconds === undefined) return
  const phase = seconds * 3.6 + joint.pivot[0] * .17
  const counter = Math.max(-1, Math.min(1, rig.upperPitch * 12 + rig.hipShiftX / 18))
  let angle: number
  if (joint.kind === 'wrist') {
    // Turn the hand and the entire implement together, never the shaft alone.
    angle = .024 * Math.sin(phase - .5) - .023 * counter
  } else if (joint.kind === 'cord') {
    angle = .05 * Math.sin(phase * .8) - .055 * counter
  } else {
    const exposure = stage === 'weavery' || stage === 'forge' ? .45 : stage === 'beacon' ? 1.2 : 1
    const breeze = exposure * windGust(seconds - .14) * (.68 + .32 * Math.sin(phase * 1.4))
    angle = (joint.kind === 'cloth' ? .08 : .05) * breeze + .016 * Math.sin(phase) - .018 * counter
  }
  return { joint, angle }
}

export function paintStanceDetail(
  ctx: CanvasRenderingContext2D, detail: NonNullable<ReturnType<typeof stanceDetail>>,
  x: number, y: number, width: number, height: number, paint: () => void,
) {
  const { joint: { pivot, outline }, angle } = detail
  if (Math.abs(angle) < .004 || typeof Path2D === 'undefined' || typeof ctx.clip !== 'function') {
    paint()
    return
  }
  const unit = height / 280
  const px = x + pivot[0] * unit
  const py = y + pivot[1] * unit
  const mask = new Path2D()
  for (const [u, v] of outline) mask.lineTo(x + u * unit, y + v * unit)
  mask.closePath()
  // Leave a sliver of ink under the hinge to cover the antialiased join.
  const body = new Path2D()
  body.rect(x - unit * 10, y - unit * 10, width + unit * 20, height + unit * 20)
  const [a, b] = outline[0]
  const [c, d] = outline[outline.length - 1]
  const seam = Math.hypot(c - a, d - b)
  const overlap = unit * (1 / seam + Math.abs(angle) * .6)
  body.addPath(mask, { e: (b - d) * overlap, f: (c - a) * overlap })
  ctx.save()
  ctx.clip(body, 'evenodd')
  paint()
  ctx.restore()
  ctx.save()
  const c0 = Math.cos(angle)
  const s0 = Math.sin(angle)
  ctx.transform(c0, s0, -s0, c0, px * (1 - c0) + py * s0, py * (1 - c0) - px * s0)
  ctx.clip(mask)
  paint()
  ctx.restore()
}
