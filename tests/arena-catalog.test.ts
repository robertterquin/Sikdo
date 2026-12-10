import { describe, expect, it } from 'vitest'
import { arenaCatalog, fighterOrder } from '../src/ui/arena-catalog'
import { stageIds } from '../src/game/stages'

describe('frontend arena catalog', () => {
  it('gives all ten fighters a distinct home without expanding live stages', () => {
    expect(arenaCatalog).toHaveLength(10)
    expect(new Set(arenaCatalog.map(arena => arena.id)).size).toBe(10)
    expect(arenaCatalog.map(arena => arena.owner).sort()).toEqual([...fighterOrder].sort())
    expect(stageIds).toEqual(['harbor', 'market', 'terraces', 'mill', 'plaza'])
  })

  it('identifies all five new arena images as temporary references', () => {
    const studies = arenaCatalog.filter(arena => arena.referenceId)
    expect(studies.map(arena => arena.id)).toEqual(['courier', 'boatyard', 'forge', 'weavery', 'watchtower'])
    for (const arena of studies) {
      const original = arenaCatalog.find(source => source.id === arena.referenceId)
      expect(original?.referenceId).toBeNull()
      expect(arena.image).toBe(original?.image)
    }
  })
})
