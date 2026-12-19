import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound, type Input } from '../src/game/combat'
import { roster, fighters } from '../src/game/moves'
import { sukdulan, sukdulanReady } from '../src/game/sukdulan'

const chord = { ...idleInput, sukdulan: true }
const tick = (round: ReturnType<typeof createRound>, rival = idleInput) => {
  for (let n = 0; n < 130; n++) stepRound(round, idleInput, rival)
}

describe.each(roster)('%s Sukdulan', name => {
  const { strikes } = sukdulan[name]
  it('lands every beat at training distance, then releases both fighters', () => {
    const r = createRound(name, true)
    const hits: number[] = []
    stepRound(r, chord)
    for (let n = 0; n < 130; n++) {
      const hp = r.opponent.health
      stepRound(r, idleInput)
      if (hp !== r.opponent.health) hits.push(r.player.attack!.move.sukdulan!)
    }
    expect(hits).toEqual(strikes.map((_, i) => i))
    expect(100 - r.opponent.health).toBeGreaterThanOrEqual(25)
    expect(100 - r.opponent.health).toBeLessThanOrEqual(31)
    expect(r.player.attack).toBeNull()
    expect(r.player.latestStrike).toBeNull()
    expect(r.opponent.stun).toBe(0)
    expect(r.opponent.lift).toBe(0)
    expect(sukdulanReady(r.player, true)).toBe(true)
    if (name === 'Simo') expect(r.opponent.x).toBeLessThan(r.player.x)
  })

  it('stops on a correct guard or timed parry', () => {
    for (const parry of [false, true]) {
      const r = createRound(name, true)
      const guard = { ...idleInput, guard: true, crouch: strikes[0].guard === 'low' }
      stepRound(r, chord, guard)
      for (let n = 1; n <= strikes[0].startup; n++) {
        stepRound(r, idleInput, { ...guard, guardPressed: parry && n === strikes[0].startup })
      }
      expect(r.opponent.feedback?.kind).toBe(parry ? 'parry' : 'block')
      tick(r)
      expect(r.opponent.health).toBe(100)
    }
  })

  it('spends one attempt even on a miss and never overwrites Echo', () => {
    const r = createRound(name)
    r.player.latestStrike = { x: 280, facing: 1, move: fighters[name].moves.light }
    r.player.health = 41
    stepRound(r, chord)
    expect(r.player.attack).toBeNull()
    r.player.health = 40
    stepRound(r, chord)
    expect(r.player.attack?.move).toBe(strikes[0])
    tick(r)
    expect(r.opponent.health).toBe(100)
    expect(r.player.latestStrike?.move).toBe(fighters[name].moves.light)
    stepRound(r, chord)
    expect(r.player.attack).toBeNull()
  })
})

it('accepts staggered buttons without consuming heat or replacing an Echo', () => {
  for (const attack of ['heavy', 'ability'] as const) {
    const r = createRound('Belen', true)
    r.player.heat = 2
    stepRound(r, { ...idleInput, attack })
    stepRound(r, idleInput)
    stepRound(r, chord)
    expect(r.player.attack?.move.sukdulan).toBe(0)
    expect(r.player.heat).toBe(2)
    expect(r.player.latestStrike).toBeNull()
  }
})

it('cannot escape stun, jump, guard, dash or recovery and cannot interrupt another Sukdulan', () => {
  const blocked: Partial<Input>[] = [{ guard: true }, { jump: true }]
  for (const extra of blocked) {
    const r = createRound('Mina', true)
    stepRound(r, { ...chord, ...extra })
    expect(r.player.attack).toBeNull()
  }
  const r = createRound('Mina', true)
  r.player.stun = 3
  stepRound(r, chord)
  expect(r.player.attack).toBeNull()
  tick(r)
  stepRound(r, { ...idleInput, dash: 1 })
  stepRound(r, chord)
  expect(r.player.attack).toBeNull()
  tick(r)
  stepRound(r, chord)
  for (let t = 0; t < 130; t++) stepRound(r, chord)
  expect(r.opponent.health).toBeLessThan(100)
})

it.each(roster)('%s accepts either grounded button order across the full four-frame window', name => {
  for (const first of ['ability', 'heavy'] as const) {
    for (let gap = 1; gap <= 5; gap++) {
      const r = createRound(name)
      r.player.health = 40
      stepRound(r, { ...idleInput, attack: first })
      for (let t = 1; t < gap; t++) stepRound(r, idleInput)
      stepRound(r, { ...chord, attack: first === 'heavy' ? 'ability' : 'heavy' })
      expect(r.player.attack?.move.sukdulan === 0).toBe(gap <= 4)
      if (gap <= 4) {
        expect(r.player.lift).toBe(0)
        expect(r.player.sukdulanSpent).toBe(true)
      }
    }
  }
})

it('does not convert a jumping Tala skill into a grounded Sukdulan', () => {
  const r = createRound('Tala', true)
  stepRound(r, { ...idleInput, jump: true })
  stepRound(r, { ...idleInput, attack: 'ability' })
  expect(r.player.lift).toBeGreaterThan(0)
  stepRound(r, chord)
  expect(r.player.attack?.move.sukdulan).toBeUndefined()
})
