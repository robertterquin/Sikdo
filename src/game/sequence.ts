import type { GuardType, Move, SkillVfx } from './moves'

// Only a confirmed hit starts the next beat. Each beat still uses a real
// strike zone, so a launch, interruption or change of spacing can end it.
type Beat = [guard: GuardType, startup: number, reach: number, damage: number,
  extras?: Pick<Move, 'travel' | 'pushback' | 'pullDistance' | 'signaturePose' | 'shockwave' |
    'rising' | 'vault' | 'throwDistance' | 'skillVfx' | 'decoy'>]

export function sequence(name: string, skillVfx: SkillVfx | undefined, zoom: number, ...beats: Beat[]) {
  const strikes = beats.map(([guard, startup, reach, damage, extras], index): Move => {
    const next = beats[index + 1]
    const active = next ? 3 : 5
    return {
      name, skillVfx, guard, startup, reach, damage, active, sukdulan: index,
      recovery: index === 0 ? 30 : 24,
      hitStun: next ? active + next[1] + 3 : 17,
      ...extras,
    }
  })
  return { name, zoom, strikes }
}
