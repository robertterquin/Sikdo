import { expect, it } from 'vitest'
import { stageIds } from '../src/game/stages'
import { arenaLights } from '../src/render/arena-light'

it.each(stageIds)('keeps %s lighting subtle, repeatable and tied to the scenery', stage => {
  expect(arenaLights(stage, undefined, 12)).toEqual([])
  const samples = Array.from({ length: 180 }, (_, t) => arenaLights(stage, t / 6, 0)[0])
  expect(new Set(samples.map(light => light.intensity)).size).toBeGreaterThan(2)
  expect(samples.every(light => light.intensity > 0 && light.intensity <= .22)).toBe(true)
  expect(arenaLights(stage, 0, 12)[0]).toEqual({ ...samples[0], x: samples[0].x + 12 })
})
