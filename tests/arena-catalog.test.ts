import { describe, expect, it } from 'vitest'
import { roster } from '../src/game/moves'
import { homeStageFor, stageIds, stageNames, stageOwners } from '../src/game/stages'

describe('live arena catalog', () => {
  it('gives every fighter a distinct English-named home', () => {
    expect(Object.values(stageNames)).toEqual([
      'Last Landing', 'River Lights', 'Cloud Terraces', 'Harvest’s Weight', 'Festival Rhythm',
      'First Light', 'Waves and Wood', 'Iron Aflame', 'Threads of Light', 'The Quiet Watch',
    ])
    expect(new Set(roster.map(homeStageFor))).toEqual(new Set(stageIds))
    for (const stage of stageIds) {
      expect(homeStageFor(stageOwners[stage])).toBe(stage)
    }
  })
})
