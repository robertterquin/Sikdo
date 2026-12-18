import { expect, it } from 'vitest'
import { stageIds } from '../src/game/stages'
import { arena } from '../src/game/combat'
import { camera, duelCamera, portraitCamera } from '../src/render/resolution'
import { backdropShift, cameraPan, stageDepth } from '../src/render/stage-depth'
import { stageLightingProfiles } from '../src/render/stage-lighting'

it.each(stageIds)('keeps the %s ground underfoot and the rear painting inside both camera crops', stage => {
  const { ground, feather } = stageDepth[stage]
  const floor = camera.height - arena.height + arena.floor + (stageLightingProfiles[stage].floorOffset ?? 0)
  expect(ground + feather).toBeLessThan(floor)
  expect(backdropShift(stage, cameraPan(0, 1))).toBe(0)
  for (const x of [62, 170, 350, 480, 620, 738]) {
    for (const { left, zoom } of [duelCamera(x, x + 200), portraitCamera([x, x + 200], 1280)]) {
      const pan = cameraPan(left, zoom)
      const shift = backdropShift(stage, pan)
      expect(shift).toBeLessThanOrEqual(left + 1e-6)
      expect(camera.width + shift).toBeGreaterThanOrEqual(left + camera.width / zoom - 1e-6)
      expect(shift * pan).toBeGreaterThan(0)
      expect(Math.abs(shift)).toBeLessThan(24)
    }
  }
})

it('gives open vistas more depth than enclosed workshops', () => {
  expect(backdropShift('terraces', 100)).toBeGreaterThan(2 * backdropShift('forge', 100))
})
