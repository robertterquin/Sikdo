import { expect, it } from 'vitest'
import { createDuel, idleInput, stepRound } from '../src/game/combat'
import { attackDrawing, groundedDrawing, type Style } from '../src/expansion/motion'
import Pio from '../src/expansion/art/Pio'
import { kits } from '../src/expansion/combatants'
import type { NewFighter } from '../src/expansion/catalog'

it('keeps the same stride drawing when simulation time is frozen and prioritizes hit reactions', () => {
  const r = createDuel('Pio', 'Maya', true)
  stepRound(r, { ...idleInput, move: 1 })
  const frame = groundedDrawing(r.player, Pio, 0, false)
  expect(frame.sheet).toBe('walk')
  expect(groundedDrawing(r.player, Pio, .99, false)).toEqual(frame)
  r.player.stun = 4
  expect(groundedDrawing(r.player, Pio, 0, false).frame).toEqual(Pio.stance.frames.hurt)
})

const styles = import.meta.glob<Style>('../src/expansion/styles/*.ts', { eager: true, import: 'default' })
for (const [filename, style] of Object.entries(styles)) {
  const name = filename.split('/').pop()!.slice(0, -3) as NewFighter
  it(name + ' maps every ultimate beat to anticipation, contact and recovery', () => {
    const beats = kits[name].ultimate.strikes
    expect(style.beats).toHaveLength(beats.length)
    for (const move of beats) {
      const attack = { move, x: 0, facing: 1, age: 0, comboQueued: false, contact: null } as const
      const start = attackDrawing(Pio, style, attack, 0)
      const hit = attackDrawing(Pio, style, { ...attack, age: move.startup }, 0)
      expect(hit.drawing.frame).not.toBe(start.drawing.frame)
      expect(hit.alpha).toBe(1)
      expect(attackDrawing(Pio, style, { ...attack, age: move.startup + move.active + move.recovery - 1 }, 0).alpha).toBe(0)
    }
  })
}

it('shows the fan during the reflection window and reserves the throw drawing for confirmed catches', () => {
  const maya = styles['../src/expansion/styles/Maya.ts']
  const nena = styles['../src/expansion/styles/Nena.ts']
  const r = createDuel('Maya', 'Nena', true)
  const skill = { ...idleInput, attack: 'ability' } as const
  stepRound(r, skill, { ...skill, crouch: true })
  stepRound(r, idleInput)
  const fan = r.player.attack!
  expect(attackDrawing(Pio, maya, fan, 0).drawing.frame).toBe(Pio.signature.frames.abilityContact)
  const miss = { ...r.opponent.attack!, age: kits.Nena.moves.special.startup }
  expect(attackDrawing(Pio, nena, miss, 0).alpha).toBe(0)
  expect(attackDrawing(Pio, nena, miss, 0).drawing.frame).toBe(Pio.signature.frames.specialWindup)
  expect(attackDrawing(Pio, nena, { ...miss, contact: 'hit' }, 0).drawing.frame).toBe(Pio.signature.frames.specialContact)
})
