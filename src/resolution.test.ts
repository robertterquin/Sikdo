import { expect, it } from 'vitest'
import { artDensity, backingSize } from './resolution'

it('renders the full 16:9 arena at its actual physical pixel size', () => {
  expect(backingSize(800, 450, 2)).toEqual({ width: 1600, height: 900 })
})

it('fits the arena against the limiting fullscreen dimension on Retina displays', () => {
  expect(backingSize(1900, 1100, 2)).toEqual({ width: 3800, height: 2138 })
  expect(backingSize(2400, 700, 2)).toEqual({ width: 2489, height: 1400 })
})

it('limits huge drawing buffers while keeping the arena proportions', () => {
  expect(backingSize(5120, 2880, 3)).toEqual({ width: 5250, height: 2953 })
})

it('rasterizes art at or above the required density within the drawing limit', () => {
  expect(artDensity(0.8)).toBe(1)
  expect(artDensity(1.74)).toBe(2)
  expect(artDensity(3.8)).toBe(4)
  expect(artDensity(5.25)).toBe(5.25)
})
