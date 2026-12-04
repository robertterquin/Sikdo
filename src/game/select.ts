import { randomStage, stageIds, type StageId } from './stages'

export type ArenaChoice = 'random' | StageId
export type GridDirection = 'left' | 'right' | 'up' | 'down'

export function isStageId(value: string): value is StageId {
  return (stageIds as readonly string[]).includes(value)
}

export function isArenaChoice(value: string): value is ArenaChoice {
  return value === 'random' || isStageId(value)
}

export function resolveArenaChoice(choice: ArenaChoice, random = Math.random): StageId {
  return choice === 'random' ? randomStage(random) : choice
}

export function moveGridFocus(
  count: number,
  currentIndex: number,
  columns: number,
  direction: GridDirection,
): number {
  if (count <= 0) return -1
  const cols = Math.max(1, columns)
  const index = Math.max(0, Math.min(count - 1, currentIndex))

  if (direction === 'left') return (index - 1 + count) % count
  if (direction === 'right') return (index + 1) % count
  if (direction === 'down') {
    const next = index + cols
    if (next < count) return next
    return index % cols
  }
  const prev = index - cols
  if (prev >= 0) return prev
  const col = index % cols
  const lastRowStart = Math.floor((count - 1) / cols) * cols
  const candidate = lastRowStart + col
  return candidate < count ? candidate : Math.max(0, candidate - cols)
}
