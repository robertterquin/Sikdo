import { fighters, roster, type FighterName } from './moves'
import { randomStage, stageIds, type StageId } from './stages'

export type ArenaChoice = 'random' | StageId
export type GridDirection = 'left' | 'right' | 'up' | 'down'

export function isStageId(value: string): value is StageId {
  return (stageIds as readonly string[]).includes(value)
}

export function isArenaChoice(value: string): value is ArenaChoice {
  return value === 'random' || isStageId(value)
}

/** On touch pointers, the first tap on an unpreviewed fighter opens their preview
 * (stats, passive, home arena, Move list) instead of launching straight into the bout. */
export function shouldPreviewOnFighterTap(pointerType: string, isAlreadyPreviewed: boolean): boolean {
  return pointerType === 'touch' && !isAlreadyPreviewed
}

export function resolveArenaChoice(choice: ArenaChoice, random = Math.random): StageId {
  return choice === 'random' ? randomStage(random) : choice
}

export function moveGridFocus(
  count: number,
  currentIndex: number,
  columns: number,
  direction: GridDirection,
  canFocus?: (index: number) => boolean,
): number {
  if (count <= 0) return -1
  const cols = Math.max(1, columns)
  const index = Math.max(0, Math.min(count - 1, currentIndex))

  function neighbor(from: number): number {
    if (direction === 'left') return (from - 1 + count) % count
    if (direction === 'right') return (from + 1) % count
    if (direction === 'down') {
      const next = from + cols
      return next < count ? next : from % cols
    }
    const prev = from - cols
    if (prev >= 0) return prev
    const col = from % cols
    const lastRowStart = Math.floor((count - 1) / cols) * cols
    const candidate = lastRowStart + col
    return candidate < count ? candidate : Math.max(0, candidate - cols)
  }

  let next = neighbor(index)
  while (next !== index && canFocus && !canFocus(next)) next = neighbor(next)
  return next
}

export type FighterStatRatings = {
  speed: number
  power: number
  reach: number
}

function rawStats(name: FighterName) {
  const f = fighters[name]
  const m = f.moves
  const meleeReach = (move: { reach: number; projectile?: unknown }) => (move.projectile ? 0 : move.reach)
  return {
    speed: f.speed + f.dashSpeed * .35 - m.light.startup * .25,
    power: m.heavy.damage + m.ability.damage * .6 + m.special.damage * .4,
    reach: Math.max(meleeReach(m.heavy), meleeReach(m.forward), meleeReach(m.ability)) + meleeReach(m.light) * .45,
  }
}

const statBounds = (() => {
  const all = roster.map(rawStats)
  const bounds = (key: keyof FighterStatRatings) => ({
    min: Math.min(...all.map(s => s[key])),
    max: Math.max(...all.map(s => s[key])),
  })
  return { speed: bounds('speed'), power: bounds('power'), reach: bounds('reach') }
})()

function toPip(value: number, { min, max }: { min: number; max: number }): number {
  if (max <= min) return 3
  const ratio = (value - min) / (max - min)
  return Math.max(1, Math.min(5, Math.round(1 + ratio * 4)))
}

/** Derives normalized 1..5 Speed, Power, and Reach ratings directly from fighter combat data. */
export function fighterStatRatings(name: FighterName): FighterStatRatings {
  const raw = rawStats(name)
  return {
    speed: toPip(raw.speed, statBounds.speed),
    power: toPip(raw.power, statBounds.power),
    reach: toPip(raw.reach, statBounds.reach),
  }
}
