import { expect, it } from 'vitest'
import { expansion, newcomers } from '../src/expansion/catalog'
import { roster } from '../src/game/moves'
import { stageIds, stageNames, homeStageFor, stageOwners } from '../src/game/stages'
import { isArenaChoice } from '../src/game/select'

it('adds five distinct fighters and homes to public selection', () => {
  expect(newcomers).toHaveLength(5)
  expect(roster).toHaveLength(20)
  expect(new Set(roster).size).toBe(roster.length)
  expect(stageIds).toHaveLength(20)
  expect(new Set(Object.values(stageNames)).size).toBe(stageIds.length)
  for (const name of newcomers) {
    const home = expansion[name]
    expect(roster).toContain(name)
    expect(homeStageFor(name)).toBe(home.stage)
    expect(stageOwners[home.stage]).toBe(name)
    expect(stageNames[home.stage]).toBe(home.arena)
    expect(isArenaChoice(home.stage)).toBe(true)
  }
})
