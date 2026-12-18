import { expect, it } from 'vitest'
import { camera, duelCamera, impactView } from '../src/render/resolution'

it('keeps the camera inside the painting at both walls even on uncropped displays', () => {
  for (const [a, b] of [[62, 260], [62, 938], [270, 500], [740, 938]]) {
    const base = duelCamera(a, b)
    for (const boost of [0, .036, .065]) {
      for (const kick of [-5, 5]) {
        const { zoom, left, top } = impactView(base, boost, a, 367, { x: kick, y: kick })
        expect(left).toBeGreaterThanOrEqual(0)
        expect(top).toBeGreaterThanOrEqual(0)
        expect(left + camera.width / zoom).toBeLessThanOrEqual(camera.width)
        expect(top + camera.height / zoom).toBeLessThanOrEqual(camera.height)
        expect(a - left).toBeGreaterThan(0)
        expect(b - left).toBeLessThan(camera.width / zoom)
      }
    }
  }
})

it('holds the contact on screen as the lens pushes in', () => {
  const base = duelCamera(370, 630)
  const view = impactView(base, .065, 620, 355, { x: 0, y: 0 })
  expect((620 - view.left) * view.zoom).toBeCloseTo((620 - base.left) * base.zoom)
  expect((355 - view.top) * view.zoom).toBeCloseTo((355 - base.top) * base.zoom)
})

it('also protects the moving rear layer when shake exceeds the available zoom margin', () => {
  const zoom = 1.004
  for (const offset of [-.3, .3]) {
    const base = { zoom, left: offset > 0 ? camera.width - camera.width / zoom : 0, top: 0 }
    const view = impactView(base, 0, 500, 360, { x: Math.sign(offset) * 5, y: 0 }, offset)
    expect(view.left).toBeGreaterThanOrEqual(Math.max(0, offset))
    expect(view.left + camera.width / zoom).toBeLessThanOrEqual(camera.width + Math.min(0, offset))
  }
})
