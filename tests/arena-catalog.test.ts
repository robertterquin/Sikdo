import { describe, expect, it } from 'vitest'
import { roster } from '../src/game/moves'
import { homeStageFor, stageIds, stageNames, stageOwners, stageRivals } from '../src/game/stages'

describe('live arena catalog', () => {
  it('gives every fighter a distinct English-named home', () => {
    expect(Object.values(stageNames)).toEqual([
      'Last Landing', 'River Lights', 'Cloud Terraces', 'Harvest’s Weight', 'Festival Rhythm',
      'First Light', 'Waves and Wood', 'Iron Aflame', 'Threads of Light', 'The Quiet Watch',
      'Salt Mirrors', 'Canyon Crossing', 'Storm Beacon', 'Banyan Courtyard', 'Cane Clearing',
      'Recess at Mayon', 'The Last Zarzuela', 'Burnay Yard', 'The Washing Stones', 'The Night Express',
    ])
    expect(new Set(roster.map(homeStageFor))).toEqual(new Set(stageIds))
    for (const stage of stageIds) {
      expect(homeStageFor(stageOwners[stage])).toBe(stage)
    }
  })

  it('pairs each arena home fighter with a distinct title rival covering the full roster', () => {
    const rightFighters = new Set<string>()
    for (const stage of stageIds) {
      const [left, right] = stageRivals[stage]
      expect(left).toBe(stageOwners[stage])
      expect(right).not.toBe(left)
      expect(roster).toContain(right)
      rightFighters.add(right)
    }
    expect(rightFighters).toEqual(new Set(roster))
  })
})
