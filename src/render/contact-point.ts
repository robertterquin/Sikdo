import { arena, type Direction, type Fighter } from '../game/combat'
import { fighters } from '../game/moves'

// Resolve from recorded hit data. A projectile or Echo can land while
// its owner is already performing an entirely different move.
export function contactPoint(target: Fighter, source: Fighter, scale: number) {
  const feedback = target.feedback
  const strike = feedback?.echo ? source.echo : source.attack
  const move = feedback?.moveName
    ? Object.values(fighters[source.name].moves).find(candidate => candidate.name === feedback?.moveName)
    : strike?.move
  const direction: Direction = feedback?.echo && source.echo ? source.echo.facing
    : source.x === target.x ? target.facing === 1 ? -1 : 1 : source.x < target.x ? 1 : -1
  const { height, width } = fighters[target.name]
  const body = height * (target.crouching ? .68 : 1)
  const high = move?.guard === 'overhead' || move?.trajectory === 'air'
  const low = move?.guard === 'low'
  const level = move?.projectile ? (move.projectile.altitude - target.lift) / scale
    : body * (low ? .24 : high ? .78 : .59)
  const rise = move?.trajectory === 'antiAir' ? -.85 : high ? .46 : low ? .16 : -.1
  return {
    x: target.x - direction * width * scale * (feedback?.kind === 'hit' ? .27 : .68),
    y: arena.floor - target.lift - Math.max(5, Math.min(body * .84, level) * scale),
    direction, rise,
  }
}
