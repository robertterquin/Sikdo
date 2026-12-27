import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { stageIds } from '../src/game/stages'
import { expansion } from '../src/expansion/catalog'

it.each([...new Set([...stageIds, ...Object.values(expansion).map(home => home.stage)])])('provides a small WebP picker image for %s', id => {
  const bytes = readFileSync('public/arena-thumbs/' + id + '.webp')
  expect(bytes.toString('ascii', 8, 12)).toBe('WEBP')
  expect(bytes.length).toBeLessThan(24 * 1024)
})
