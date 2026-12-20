import { arena, type Direction, type Fighter } from '../game/combat'
import { fighters, roster, type FighterName, type Move } from '../game/moves'
import { sukdulan } from '../game/sukdulan'

const contactMoves = Object.fromEntries(roster.map(name => {
  const index = new Map<string, Move>()
  for (const m of Object.values(fighters[name].moves)) {
    for (const part of [m, m.finisher, m.towardSkill, m.awaySkill, m.aftershock, m.branches?.light, m.branches?.heavy]) {
      if (part) index.set(part.name, part)
    }
  }
  for (const beat of sukdulan[name].strikes) index.set(beat.name, beat)
  return [name, index]
})) as Record<FighterName, Map<string, Move>>

// Resolve from recorded hit data. A projectile or Echo can land while
// its owner is already performing an entirely different move.
export function contactPoint(target: Fighter, source: Fighter, scale: number) {
  const feedback = target.feedback
  const strike = feedback?.echo ? source.echo : source.attack
  const sukdulanMove = feedback?.sukdulanBeat !== undefined
    ? sukdulan[source.name].strikes[feedback.sukdulanBeat]
    : undefined
  const activeMatch = feedback?.moveName && strike?.move.name === feedback.moveName ? strike.move : undefined
  const move = sukdulanMove ?? activeMatch ?? (feedback?.moveName ? contactMoves[source.name].get(feedback.moveName) : undefined) ?? strike?.move
  const direction: Direction = feedback?.incoming ?? (feedback?.echo && source.echo ? source.echo.facing
    : source.x === target.x ? target.facing === 1 ? -1 : 1 : source.x < target.x ? 1 : -1)
  const { height, width } = fighters[target.name]
  const body = height * (target.crouching ? .68 : 1)
  const high = move?.guard === 'overhead' || move?.trajectory === 'air'
  const low = move?.guard === 'low'
  const level = move?.projectile ? (move.projectile.altitude - target.lift) / scale
    : body * (low ? .24 : high ? .78 : .59)
  const rise = move?.rising || move?.trajectory === 'antiAir' ? -.85 : high ? .46 : low ? .16 : -.1
  return {
    x: target.x - direction * width * scale * (feedback?.kind === 'hit' ? .27 : .68),
    y: arena.floor - target.lift - Math.max(5, Math.min(body * .84, level) * scale),
    direction, rise,
  }
}
