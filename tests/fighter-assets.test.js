import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { getMultiFrameClip, preloadFighter, signatureFrameFor } from '../src/render/komiks'

// Read the shipped sheets. Synthetic Image sizes can hide a cropped or downscaled replacement.
function dimensions(url) {
  const data = readFileSync(url.replace(/^\//, ''))
  expect(data.toString('ascii', 8, 12)).toBe('WEBP')
  const format = data.toString('ascii', 12, 16)
  if (format === 'VP8L') {
    const bits = data.readUInt32LE(21)
    expect(bits & (1 << 28), url).toBeTruthy()
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1]
  }
  expect(format).toBe('VP8X')
  expect(data[20] & 0x10, url).toBeTruthy()
  return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1]
}

afterEach(() => vi.unstubAllGlobals())

it.each(roster)('keeps %s transparent art at full size and movement crops inside real sheets', async name => {
  const sheets = new Map()
  vi.stubGlobal('Image', class {
    complete = true
    set src(url) {
      const size = dimensions(url)
      sheets.set(url, size)
      this.naturalWidth = size[0]
      this.naturalHeight = size[1]
    }
  })
  expect(await preloadFighter(name)).toBe(true)
  const height = pattern => [...sheets].find(([url]) => pattern.test(url))?.[1][1]
  expect(height(/-showcase/)).toBeGreaterThanOrEqual(1200)
  expect(height(/-combat[-.]|-komiks/)).toBeGreaterThanOrEqual(1000)

  const check = (url, [left, top, right, bottom]) => {
    const [width, height] = sheets.get(url)
    expect(left >= 0 && right > left && right <= width, url).toBe(true)
    expect(top >= 0 && bottom > top && bottom <= height, url).toBe(true)
  }
  const walk = getMultiFrameClip(name, 'walk')
  for (const frame of walk.frames) check(walk.url, frame)
  const { player } = createRound(name)
  for (const move of [fighters[name].moves.ability, fighters[name].moves.special]) {
    if (!move.signaturePose) continue
    player.attack = { move, age: move.startup }
    const { clip } = signatureFrameFor(player, 'strike')
    check(clip.url, clip.windup)
    check(clip.url, clip.contact)
  }
})
