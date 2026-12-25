import type { Round } from '../game/combat'
import { fighters } from '../game/moves'
import { sukdulan } from '../game/sukdulan'
import { camera } from './resolution'

function fighterFocus(fighter: Round['player']) {
  const cast = fighter.attack
  if (cast?.move.sukdulan === undefined) return null
  const profile = sukdulan[fighter.name]
  const rise = cast.move.sukdulan === 0 ? Math.min(1, (cast.age + 1) / 9) : 1
  const continues = cast.contact === 'hit' && cast.move.sukdulan + 1 < profile.strikes.length
  const tail = continues ? 0 : Math.max(0, cast.age - cast.move.startup - cast.move.active)
  const strength = rise * (1 - Math.min(1, tail / 11))
  if (strength <= 0) return null
  return { fighter, strength, zoom: profile.zoom * strength }
}

// Sample the simulation rather than a wall clock. Hitstop, pausing, replays
// and a corrected online frame all show the same panel and camera envelope.
export function sukdulanFocus(round: Round) {
  const p1 = fighterFocus(round.player)
  const p2 = fighterFocus(round.opponent)
  if (!p1 && !p2) return null
  const primary = p1 && p2 ? (p2.strength > p1.strength ? p2 : p1) : (p1 ?? p2!)
  return {
    ...primary,
    rival: p1 && p2 ? (primary === p1 ? round.opponent : round.player) : null,
  }
}

type Focus = NonNullable<ReturnType<typeof sukdulanFocus>>

export function drawSukdulan(ctx: CanvasRenderingContext2D, focus: Focus, height: number,
  visible: number, reduced: boolean, compact: boolean, mobile = false, labCaption = false) {
  const { fighter, rival, strength } = focus
  const center = camera.width / 2
  // Landscape touch anchors the canvas to the bottom of the viewport.
  const top = (height - visible) * (mobile ? 1 : .78)
  const color = fighters[fighter.name].color
  ctx.save()
  if (!reduced) {
    // Narrow ink wedges leave the central guard silhouettes unobstructed.
    const count = compact ? 9 : 23
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(center - side * center, top)
      ctx.scale(side, 1)
      ctx.globalAlpha = strength * .64
      for (let i = 0; i < count; i++) {
        const y = visible * ((i + .5) / count)
        const length = (46 + (i * 71 % 137)) * strength
        ctx.beginPath()
        ctx.moveTo(0, y - 1)
        ctx.lineTo(length, y + (visible * .55 - y) * length / center)
        ctx.lineTo(0, y + 1 + i % 5)
        ctx.fillStyle = i % 5 ? '#09181d' : color
        ctx.fill()
      }
      ctx.restore()
    }
  }
  if (labCaption) {
    // Practice already displays the move name and frame data below the clock.
    ctx.restore()
    return
  }
  ctx.globalAlpha = reduced ? 1 : Math.min(1, strength * 2)
  const portrait = height > camera.height
  const scale = portrait ? 1.85 : mobile ? 1.12 : 1
  // A double activation shares a single caption lane.
  const y = top + visible * (portrait ? .19 : mobile ? .235 : .183)
  // Leave the airborne fighter's central arc clear in short viewports.
  const airborne = fighter.name === 'Tala' && mobile && !portrait && !rival
  ctx.translate(airborne ? (fighter.facing === 1 ? 760 : 240) : center, y)
  ctx.scale(scale, scale)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const label = rival ? 'SUKDULAN' : sukdulan[fighter.name].name.toUpperCase()
  const guard = sukdulan[fighter.name].strikes[0].guard
  const tag = rival ? fighter.name + ' × ' + rival.name
    : fighter.name + '  /  ' + (guard === 'low' ? 'Low' : guard === 'mid' ? 'Mid' : 'High')
  ctx.font = '900 19px Impact, "Arial Narrow", sans-serif'
  const w = Math.min(168, ctx.measureText(label).width / 2 + 19)
  ctx.save()
  ctx.transform(1, 0, -.18, 1, 0, 0)
  ctx.fillStyle = '#06171ef5'
  ctx.fillRect(-w, -11, 2 * w, 28)
  ctx.fillStyle = color
  ctx.fillRect(-w, 15, 2 * w, 3)
  ctx.fillStyle = '#ffc464'
  ctx.fillRect(-54, -24, 108, 14)
  ctx.restore()
  ctx.fillStyle = '#fff3d6'
  ctx.fillText(label, 0, 3, 2 * w - 16)
  ctx.fillStyle = '#07181e'
  ctx.font = '900 11px Impact, sans-serif'
  ctx.fillText(tag.toUpperCase(), 3, -16, 97)
  ctx.restore()
}
