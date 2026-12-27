import { expect, it } from 'vitest'
import { newcomers } from '../src/expansion/catalog'
import { techniques } from '../src/expansion/skills'
import type { Kit } from '../src/expansion/kit'
import { fighters } from '../src/game/moves'

const kits = import.meta.glob<Kit>('../src/expansion/kits/*.ts', { eager: true, import: 'default' })

it('reserves a distinct pair of techniques per fighter', () => {
  expect(new Set(newcomers.flatMap(n => [techniques[n].ability, techniques[n].special])).size).toBe(10)
})
for (const name of newcomers) {
  const kit = kits['../src/expansion/kits/' + name + '.ts']
  if (!kit) continue
  it(name + ' has nine timed actions, a recordable Echo, and a confirmed Sukdulan chain', () => {
    expect(Object.keys(kit.moves).sort()).toEqual(Object.keys(fighters.Lira.moves).sort())
    expect(kit.moves.ability.name).toBe(techniques[name].ability)
    expect(kit.moves.special.name).toBe(techniques[name].special)
    expect(kit.moves[kit.echo].damage).toBeGreaterThan(0)
    expect(kit.moves[kit.echo].projectile).toBeUndefined()
    expect(kit.ultimate.name).toBe(techniques[name].sukdulan)
    expect(kit.ultimate.strikes.length).toBeGreaterThanOrEqual(3)
    for (const m of [...Object.values(kit.moves), ...kit.ultimate.strikes]) {
      for (const timing of [m.startup, m.active, m.recovery]) expect(timing).toBeGreaterThan(0)
    }
  })
}
