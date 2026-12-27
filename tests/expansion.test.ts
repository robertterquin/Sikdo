import { expect, it } from 'vitest'
import { expansion, newcomers } from '../src/expansion/catalog'
import { roster } from '../src/game/moves'
import { stageIds, stageNames } from '../src/game/stages'
import { isArenaChoice } from '../src/game/select'

it('reserves a distinct fighter and home per draft without enabling unfinished selections', () => {
  const homes = Object.values(expansion)
  expect(newcomers).toHaveLength(5)
  expect(new Set([...roster, ...newcomers]).size).toBe(roster.length + homes.length)
  expect(new Set([...stageIds, ...homes.map(h => h.stage)]).size).toBe(stageIds.length + homes.length)
  expect(new Set([...Object.values(stageNames), ...homes.map(h => h.arena)]).size).toBe(stageIds.length + homes.length)
  for (const home of homes) expect(isArenaChoice(home.stage)).toBe(false)
})
