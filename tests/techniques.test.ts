import { expect, it } from 'vitest'
import { beatWindow, createRound, idleInput, liveShot, stepRound, type Input, type Round } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import { freePracticeInput } from '../src/game/practice'
import { cloneRound } from '../src/net/rollback'

const skill: Input = { ...idleInput, attack: 'ability' }
function advance(round: Round, ticks: number, defense = idleInput) {
  for (let i = 0; i < ticks; i++) stepRound(round, idleInput, defense)
}

it('freezes queued shots during hitstop and isolates their timers in rollback snapshots', () => {
  const round = createRound('Kiko')
  const move = fighters.Kiko.moves.ability
  const shot = { move, profile: move.projectile!, x: 490, facing: 1 as const, remaining: 180 }
  round.player.followShot = { ...shot, delay: 2, pass: 'repeat' }
  round.hitstop = 3
  const copy = cloneRound(round)
  advance(round, 4)
  expect(liveShot(round.player.followShot)).toBeNull()
  expect(round.player.followShot.delay).toBe(1)
  expect(copy.player.followShot?.delay).toBe(2)
  advance(round, 1)
  expect(liveShot(round.player.followShot)?.x).toBe(490)
  expect(liveShot({ ...shot, spent: true })).toBeNull()
})

it('only asks the practice dummy to guard low once a second wave is live', () => {
  const round = createRound('Dangal', true)
  const move = fighters.Dangal.moves.ability
  round.player.followShot = { move, profile: move.projectile!, x: 480, facing: 1, remaining: 90, delay: 1 }
  expect(freePracticeInput(round, 'guard', 'ability').crouch).toBe(false)
  advance(round, 1)
  expect(freePracticeInput(round, 'guard', 'ability').crouch).toBe(true)
})

it('resolves a single timing input on simulation ticks without mutating recorded moves', () => {
  const round = createRound('Ines')
  stepRound(round, skill)
  const attack = round.player.attack!
  attack.move = { ...attack.move, beat: { open: 9, close: 13, bonus: 2, radius: 162 } }
  const base = attack.move
  expect(beatWindow(attack)).toBe('early')
  advance(round, 9)
  const snapshot = cloneRound(round)
  expect(beatWindow(attack)).toBe('onBeat')
  stepRound(round, skill)
  stepRound(round, skill)
  expect(attack.move.damage).toBe(base.damage + 2)
  expect(attack.move.shockwave?.radius).toBe(162)
  expect(snapshot.player.attack?.move).toBe(base)
  expect(beatWindow(attack)).toBeNull()
  expect(round.player.bufferedAttack).toBeNull()
})

it.each([1, -1] as const)('lets Lira hit once per pass and guard the return facing %i', side => {
  for (const block of [false, true]) {
    const round = createRound('Lira')
    round.player.x = 500 - side * 100
    round.opponent.x = 500 + side * 100
    stepRound(round, skill)
    advance(round, 40)
    expect(round.opponent.health).toBe(91)
    expect(round.player.projectile?.spent).toBe(true)
    advance(round, 70, { ...idleInput, guard: block })
    expect(round.opponent.health).toBe(block ? 91 : 86)
    expect(round.player.projectile).toBeNull()
  }
})

it('sends two low crests with a real gap to recover and guard the second', () => {
  for (const block of [true, false]) {
    const round = createRound('Dangal')
    stepRound(round, skill)
    advance(round, 39)
    expect(round.player.projectile!.x - round.player.followShot!.x).toBe(16 * 9)
    advance(round, 16)
    expect(round.opponent.health).toBe(90)
    advance(round, 45, { ...idleInput, crouch: block, guard: block })
    expect(round.opponent.health).toBe(block ? 90 : 85)
    expect(round.player.followShot).toBeNull()
  }
})

it('branches Sela’s sweep into a rising mallet only after an unguarded hit', () => {
  for (const block of [true, false]) {
    const round = createRound('Sela', true)
    const guard = { ...idleInput, guard: block, crouch: block }
    stepRound(round, skill, guard)
    advance(round, 14, guard)
    stepRound(round, { ...idleInput, attack: 'heavy' }, guard)
    advance(round, 14, guard)
    expect(round.opponent.health).toBe(block ? 100 : 79)
    expect(round.player.attack?.move.rising ?? false).toBe(!block)
    if (!block) {
      expect(round.player.latestStrike?.move).toBe(fighters.Sela.moves.ability.finisher)
      expect(round.opponent.comboHits).toBe(2)
    }
  }
})
