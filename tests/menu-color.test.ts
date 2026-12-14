import { expect, it } from 'vitest'
import { applyNaturalSkin } from '../src/render/menu-color'

it('softens the menu extremes, preserves alpha and keeps the cool shadow tint', () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 120, 255, 255, 255, 255, 128, 128, 128, 0])
  applyNaturalSkin(pixels)
  expect([...pixels]).toEqual([26, 29, 32, 120, 234, 240, 238, 255, 135, 140, 145, 0])
})

it('keeps the warm and cool colors of the Natural Skin mockup', () => {
  const pixels = new Uint8ClampedArray([210, 120, 60, 255, 40, 90, 145, 255])
  applyNaturalSkin(pixels)
  expect([...pixels]).toEqual([193, 134, 92, 255, 63, 105, 152, 255])
})
