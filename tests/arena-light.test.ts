import { computeFighterShadow } from '../src/render/stage-lighting'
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

it('bends the cast away from local light while keeping both contacts planted', () => {
  const shadow = (x: number) => computeFighterShadow('harbor', 500, 50, 0, false, 0, 1.5, 1,
    [{ x, radius: 200, intensity: .2 }])
  const left = shadow(400)
  const right = shadow(600)
  const distant = shadow(800)
  expect(left.castX).toBeGreaterThan(right.castX)
  expect(left.castAlpha).toBeGreaterThan(distant.castAlpha)
  expect(left.contactX).toBe(right.contactX)
  expect(left.footSpan).toBe(right.footSpan)
  expect(left.wetReflectionAlpha).toBeGreaterThan(distant.wetReflectionAlpha)
  expect(distant).toEqual(computeFighterShadow('harbor', 500, 50, 0, false, 0, 1.5))
})
