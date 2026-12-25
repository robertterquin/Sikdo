import { describe, expect, it } from 'vitest'
import { fighterStatRatings, isArenaChoice, isStageId, moveGridFocus, resolveArenaChoice, shouldPreviewOnFighterTap } from '../src/game/select'
import { roster } from '../src/game/moves'
import { stageIds } from '../src/game/stages'

describe('fighter & arena selection helpers', () => {
  it('validates stage ids and arena choices', () => {
    expect(isArenaChoice('random')).toBe(true)
    for (const id of stageIds) {
      expect(isStageId(id)).toBe(true)
      expect(isArenaChoice(id)).toBe(true)
    }
    expect(isStageId('random')).toBe(false)
    expect(isArenaChoice('unknown')).toBe(false)
  })

  it('resolves explicit arena choices directly and random choices via RNG', () => {
    expect(resolveArenaChoice('terraces')).toBe('terraces')
    expect(resolveArenaChoice('plaza')).toBe('plaza')
    expect(resolveArenaChoice('random', () => 0)).toBe(stageIds[0])
    expect(resolveArenaChoice('random', () => 0.999)).toBe(stageIds[stageIds.length - 1])
  })

  it('wraps horizontal focus across single-row and multi-row portrait grids', () => {
    expect(moveGridFocus(5, 0, 5, 'left')).toBe(4)
    expect(moveGridFocus(5, 4, 5, 'right')).toBe(0)
    expect(moveGridFocus(10, 4, 5, 'right')).toBe(5)
    expect(moveGridFocus(10, 5, 5, 'left')).toBe(4)
  })

  it('navigates vertically across 10-fighter and uneven portrait grids', () => {
    // 10 fighters in 2 rows of 5
    expect(moveGridFocus(10, 1, 5, 'down')).toBe(6)
    expect(moveGridFocus(10, 6, 5, 'down')).toBe(1)
    expect(moveGridFocus(10, 1, 5, 'up')).toBe(6)
    expect(moveGridFocus(10, 6, 5, 'up')).toBe(1)

    // 7 fighters in rows of 5 (row 0: 0..4, row 1: 5..6)
    expect(moveGridFocus(7, 3, 5, 'down')).toBe(3)
    expect(moveGridFocus(7, 3, 5, 'up')).toBe(3)
    expect(moveGridFocus(7, 1, 5, 'up')).toBe(6)
    expect(moveGridFocus(7, 6, 5, 'down')).toBe(1)
  })

  it('handles empty grids safely', () => {
    expect(moveGridFocus(0, 0, 5, 'right')).toBe(-1)
  })

  it('preserves fighter columns while skipping an unavailable tile', () => {
    const canFocus = (index: number) => index !== 1
    expect(moveGridFocus(10, 0, 5, 'down', canFocus)).toBe(5)
    expect(moveGridFocus(10, 0, 5, 'right', canFocus)).toBe(2)
    expect(moveGridFocus(10, 6, 5, 'up', canFocus)).toBe(6)
    expect(moveGridFocus(10, 6, 3, 'up', index => index !== 3)).toBe(0)
  })

  it('derives authentic 1..5 Speed, Power, and Reach stat ratings from combat data', () => {
    for (const name of roster) {
      const s = fighterStatRatings(name)
      expect(s.speed).toBeGreaterThanOrEqual(1)
      expect(s.speed).toBeLessThanOrEqual(5)
      expect(s.power).toBeGreaterThanOrEqual(1)
      expect(s.power).toBeLessThanOrEqual(5)
      expect(s.reach).toBeGreaterThanOrEqual(1)
      expect(s.reach).toBeLessThanOrEqual(5)
    }
    expect(fighterStatRatings('Mina').speed).toBeGreaterThan(fighterStatRatings('Simo').speed)
    expect(fighterStatRatings('Dangal').reach).toBeGreaterThan(fighterStatRatings('Simo').reach)
    expect(fighterStatRatings('Simo').power).toBeGreaterThan(fighterStatRatings('Lira').power)
  })

  it('previews unpreviewed fighters on first touch tap while confirming second tap and mouse/keyboard immediately', () => {
    expect(shouldPreviewOnFighterTap('touch', false)).toBe(true)
    expect(shouldPreviewOnFighterTap('touch', true)).toBe(false)
    expect(shouldPreviewOnFighterTap('mouse', false)).toBe(false)
    expect(shouldPreviewOnFighterTap('pen', false)).toBe(false)
    expect(shouldPreviewOnFighterTap('', false)).toBe(false)
  })
})
