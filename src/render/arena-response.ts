import { arena, type Fighter } from '../game/combat'
import { footworkProfiles } from '../game/footwork'
import { stageSurface, type StageId } from '../game/stages'
import { stageFloorPaletteFor } from './fighter-motion'

// Rebuild the same short ballistic arc from simulation time, including hitstop.
export function groundBeat(f: Fighter) {
  if (f.lift) return
  if (f.landing) {
    const span = footworkProfiles[f.name].landing.ticks
    return { age: span - f.landing, span, offset: 0, power: f.stun ? 1 : .55 }
  }
  const a = f.attack
  if (!a || a.contact === 'parry') return
  const { move } = a
  const age = a.age - move.startup
  if (age < 0 || age >= 15) return
  if (move.signaturePose === 'forge-slam') return { age, span: 15, offset: 62, power: 1.2 }
  if (move.skillVfx === 'wave') return { age, span: 15, offset: 34, power: 1 }
  if (move.skillVfx === 'salt' || move.finisher?.rising) return { age, span: 15, offset: 61, power: .72 }
  if (move.shockwave) return { age, span: 15, offset: 0, power: .68 }
}

export function drawGroundBeat(ctx: CanvasRenderingContext2D, f: Fighter, stage: StageId, scale: number) {
  const surface = stageSurface[stage]
  const wet = surface === 'wetStone'
  const dash = wet && !f.lift && f.dash
  const beat = dash
    ? { age: dash.age - 1, span: dash.duration, offset: -dash.direction * f.facing * 18, power: .52 }
    : groundBeat(f)
  if (!beat) return
  if (!wet && f.landing && !f.stun) return // Ordinary dry landings already kick up foot dust.
  const palette = stageFloorPaletteFor(stage)
  const t = (beat.age + .5) / beat.span
  ctx.save()
  ctx.translate(f.x + f.facing * beat.offset * scale, arena.floor + 2)
  ctx.scale((dash ? -dash.direction : f.facing) * beat.power, beat.power)
  ctx.globalAlpha *= (1 - t * t) * .8
  if (wet) {
    ctx.strokeStyle = '#cae5e5'
    ctx.lineWidth = 1.35
    for (const r of [12 + 72 * t, 6 + 43 * t]) {
      ctx.beginPath()
      ctx.ellipse(0, 0, r, r * .11, 0, .3, 5.6)
      ctx.stroke()
    }
  }
  const chips = surface === 'timber'
  const powder = surface === 'earth'
  for (let i = 0; i < (wet ? 14 : 9); i++) {
    const p = t * (1 + i % 4 * .16)
    if (p >= 1) continue
    const dx = (!dash && i % 2 ? -1 : 1) * (26 + i * 23 % 70)
    const dy = (wet ? 38 : 18) + (i * 31 % 55)
    const x = dx * (p + .08)
    const y = -dy * p * (1 - p)
    ctx.fillStyle = wet ? (i % 2 ? '#b4d8df' : '#f2f9ee')
      : 'rgb(' + (i % 2 ? palette.dustPrimary : palette.dustSecondary) + ')'
    ctx.beginPath()
    ctx.ellipse(x, y, chips ? 5 : powder ? 3 + p * 5 : 2.6, powder ? 2.7 : 1,
      wet ? Math.atan2(dy * (2 * p - 1), dx) : powder ? 0 : i + p * 5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
