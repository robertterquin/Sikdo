import { expect, it } from 'vitest'
import { poses } from '../src/expansion/art'

it('keeps six walk drawings and separate anticipation and impact art for every attack class', () => {
  expect(new Set(poses.walk).size).toBe(6)
  for (const guard of ['low', 'mid', 'overhead']) {
    expect(poses.combat).toContain('windup-' + guard)
    expect(poses.combat).toContain('strike-' + guard)
  }
  for (const move of ['ability', 'special']) {
    expect(poses.signature).toContain(move + 'Windup')
    expect(poses.signature).toContain(move + 'Contact')
  }
})
