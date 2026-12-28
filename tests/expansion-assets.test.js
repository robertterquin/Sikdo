import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { combatDrawing, poses } from '../src/expansion/art'
import { newcomers } from '../src/expansion/catalog'

const sheets = import.meta.glob('../src/expansion/art/*.ts', { eager: true, import: 'default' })

function checkCrops(sheet, { size: [width, height], frames, scaleHeight }) {
  expect(Object.keys(frames).sort()).toEqual([...poses[sheet]].sort())
  expect(scaleHeight).toBeGreaterThanOrEqual(sheet === 'showcase' ? 1200 : 450)
  expect(scaleHeight).toBeLessThanOrEqual(height)
  const previous = []
  for (const [pose, frame] of Object.entries(frames)) {
    const [x, y, r, b, pivot, floor = b] = frame
    expect(frame.every(Number.isInteger)).toBe(true)
    expect(x >= 0 && x < pivot && pivot < r && r <= width, pose).toBe(true)
    expect(y >= 0 && y < floor && floor <= b && b <= height, pose).toBe(true)
    if (pose === 'portrait') continue
    // The renderer samples three extra pixels on every side.
    for (const [left, top, right, bottom] of previous) {
      expect(x >= right + 6 || r + 6 <= left || y >= bottom + 6 || b + 6 <= top, pose).toBe(true)
    }
    previous.push(frame)
  }
}

it('rejects adjacent drawings that would bleed into the padded source crop', () => {
  const frames = Object.fromEntries(poses.walk.map((pose, i) => {
    const x = i * 101
    return [pose, [x, 0, x + 100, 480, x + 50]]
  }))
  expect(() => checkCrops('walk', { size: [640, 480], frames, scaleHeight: 480 })).toThrow()
})

for (const [path, art] of Object.entries(sheets)) {
  const name = path.split('/').pop().slice(0, -3)
  it('checks transparent native art and every registered crop for ' + name, () => {
    expect(newcomers).toContain(name)
    for (const [sheet, data] of Object.entries(art)) {
      const bytes = readFileSync(data.url.replace(/^\//, ''))
      expect(bytes.toString('ascii', 8, 16)).toBe('WEBPVP8L')
      expect(bytes[20]).toBe(0x2f)
      const bits = bytes.readUInt32LE(21)
      expect(bits & (1 << 28)).toBeTruthy()
      expect(data.size).toEqual([(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1])
      checkCrops(sheet, data)
    }
    if (art.combat) {
      for (const sheet of ['stance', 'combat']) {
        for (const pose of poses[sheet]) {
          const drawing = combatDrawing(art, pose)
          expect(drawing.sheet).toBe(sheet)
          expect(drawing.frame).toEqual(art[sheet].frames[pose])
        }
      }
    }
  })
}

it.each(['a', 'b', 'c', 'd'])('keeps portrait sheet %s transparent with three 192px poses per fighter', sheet => {
  const data = readFileSync('src/assets/cinematics/expressions-' + sheet + '.webp')
  expect(data.toString('ascii', 8, 16)).toBe('WEBPVP8X')
  // Alpha leaves the fighter's per-tile color visible through every pose.
  expect(data[20] & 0x10).toBe(0x10)
  expect(data.readUIntLE(24, 3) + 1).toBe(5 * 192)
  expect(data.readUIntLE(27, 3) + 1).toBe(3 * 192)
})
