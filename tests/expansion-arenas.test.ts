import { trainPosition } from '../src/expansion/arenas/station'
import { expansion, newcomers } from '../src/expansion/catalog'
import { cord } from '../src/expansion/arenas/schoolyard'
import { expect, it } from 'vitest'
import { framing, homeScenes, homes } from '../src/expansion/arenas'
import { camera } from '../src/render/resolution'

it('covers the complete canvas through pans and keeps the fighting lane underfoot', () => {
  for (const [w, h] of [[390, 620], [1600, 900], [2300, 1000], [3840, 2160]]) {
    for (const mid of [0, 100, 500, 900, 1000]) {
      const { scale, x, y } = framing(w, h, mid)
      expect(x).toBeLessThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(0)
      expect(x + scale * camera.width).toBeGreaterThanOrEqual(w - .001)
      expect(y + scale * camera.height).toBeGreaterThanOrEqual(h - .001)
      expect(y + scale * 410).toBeLessThan(h * .86)
    }
  }
})

it('uses a dedicated painting for every home in the catalog', () => {
  for (const name of newcomers) {
    expect(homeScenes[expansion[name].stage]).toBe(homes[name])
    expect(homes[name].art).toContain(expansion[name].stage + '-komiks.webp')
  }
})

it('pins the flag line to both ends through a gust', () => {
  for (const seconds of [0, .25, 8, 90]) {
    expect([cord(0, seconds), cord(1, seconds)]).toEqual([196, 152])
    expect(cord(.5, seconds)).toBeGreaterThan(260)
  }
})

it('rolls the train by distance and loops with both ends out of view', () => {
  const start = trainPosition(0)
  const next = trainPosition(1 / 60)
  expect(next.x - start.x).toBeCloseTo(142 / 60)
  expect((next.angle - start.angle) * 75 * .42).toBeCloseTo(next.x - start.x)
  const loop = (2770 - 1010) / 142
  expect(trainPosition(loop - .001).x).toBeGreaterThan(1000)
  expect(trainPosition(loop + .001).x + 2172 * .42 + 260).toBeLessThan(0)
})
