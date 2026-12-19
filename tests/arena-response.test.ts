import { expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { groundBeat, drawGroundBeat } from '../src/render/arena-response'

it('kicks up the floor only during the planted part of the hammer arc', () => {
  const round = createRound('Belen')
  const f = round.player
  stepRound(round, { ...idleInput, attack: 'ability' })
  expect(groundBeat(f)).toBeUndefined()
  for (let i = 0; i < 19; i++) stepRound(round, idleInput)
  expect(groundBeat(f)?.age).toBe(0)
  expect(groundBeat({ ...f, lift: 10 })).toBeUndefined()
  for (let i = 0; i < 15; i++) stepRound(round, idleInput)
  expect(groundBeat(f)).toBeUndefined()
})

it('throws spray behind a retreat only on wet floors', () => {
  const { player } = createRound('Lira')
  player.dash = { age: 4, duration: 11, back: true, direction: -1 }
  const xs: number[] = []
  const ctx = { save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, stroke() {},
    ellipse(x: number) { xs.push(x) }, fill() {} } as unknown as CanvasRenderingContext2D
  drawGroundBeat(ctx, player, 'canyon', 1)
  expect(xs).toHaveLength(0)
  drawGroundBeat(ctx, player, 'harbor', 1)
  expect(xs.length).toBeGreaterThan(2)
  expect(Math.min(...xs)).toBe(0)
})
