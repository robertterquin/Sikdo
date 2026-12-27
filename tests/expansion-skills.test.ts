import { expect, it } from 'vitest'
import { skillIntent } from '../src/expansion/skills'

it('distinguishes a sipa setup, early volley and airborne finish', () => {
  expect(skillIntent({ name: 'Pio', sipa: 'held' }, 'ability')).toBe('toss')
  expect(skillIntent({ name: 'Pio', sipa: 'rising' }, 'ability')).toBe('volley')
  expect(skillIntent({ name: 'Pio', sipa: 'falling' }, 'ability')).toBeNull()
  expect(skillIntent({ name: 'Pio', sipa: 'falling' }, 'special')).toBe('spike')
})

it('requires a held lid for both pottery techniques', () => {
  for (const lid of ['broken', 'rolling'] as const) {
    expect(skillIntent({ name: 'Badong', lid }, 'ability')).toBeNull()
    expect(skillIntent({ name: 'Badong', lid }, 'special')).toBeNull()
  }
})

it('branches counters and cancels only from their intended states', () => {
  expect(skillIntent({ name: 'Maya', deflected: false }, 'special')).toBe('thrust')
  expect(skillIntent({ name: 'Maya', deflected: true }, 'special')).toBe('extendedThrust')
  expect(skillIntent({ name: 'Nena' }, 'special')).toBe('catchMid')
  expect(skillIntent({ name: 'Isko', rushing: false }, 'special')).toBe('lanternSwing')
  expect(skillIntent({ name: 'Isko', rushing: true }, 'special')).toBe('brake')
  expect(skillIntent({ name: 'Isko', rushing: true }, 'ability')).toBeNull()
})
