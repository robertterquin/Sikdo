import { expect, it } from 'vitest'
import { framing, homes } from '../src/expansion/arenas'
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

it('uses the schoolyard painting for Pio', () => {
  expect(homes.Pio?.art).toContain('schoolyard-komiks.webp')
})

import { cord } from '../src/expansion/arenas/schoolyard'

it('pins the flag line to both ends through a gust', () => {
  for (const seconds of [0, .25, 8, 90]) {
    expect([cord(0, seconds), cord(1, seconds)]).toEqual([196, 152])
    expect(cord(.5, seconds)).toBeGreaterThan(260)
  }
})
