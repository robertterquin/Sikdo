import { expect, it } from 'vitest'
import { softDaylight } from '../src/render/soft-daylight'

it('softens the title extremes, preserves alpha and keeps the cool shadow tint', () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 120, 255, 255, 255, 255, 128, 128, 128, 0])
  softDaylight(pixels)
  expect([...pixels]).toEqual([13, 20, 30, 120, 245, 245, 243, 255, 138, 140, 143, 0])
})

it('keeps the warm and cool colors of the approved title treatment', () => {
  const pixels = new Uint8ClampedArray([210, 120, 60, 255, 40, 90, 145, 255])
  softDaylight(pixels)
  expect([...pixels]).toEqual([219, 131, 73, 255, 45, 104, 165, 255])
})
