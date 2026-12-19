import { expect, it } from 'vitest'
import { beatWindow, createRound, idleInput, liveShot, stepRound, type Input, type Round } from '../src/game/combat'
import { spriteFor } from '../src/render/komiks'
import { fighters } from '../src/game/moves'
import { freePracticeInput } from '../src/game/practice'
import { cloneRound, packInput, RollbackSession } from '../src/net/rollback'
import { createReplayPlayback, createRoundReplay, recordReplayTick, stepReplayPlayback } from '../src/game/replay'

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

it.each([1, -1] as const)('buffers a back throw from side %i and lands clear of the porter', side => {
  const round = createRound('Simo')
  round.player.x = 500
  round.opponent.x = 500 + side * 74
  stepRound(round, { ...skill, move: side === 1 ? -1 : 1 })
  advance(round, 14)
  expect(round.opponent.health).toBe(82)
  advance(round, 14)
  expect(round.player.facing).toBe(-side)
  expect(round.opponent.lift).toBeGreaterThan(120)
  const copy = cloneRound(round)
  advance(round, 12)
  advance(copy, 12)
  expect(copy).toEqual(round)
  expect(round.opponent.lift).toBe(0)
  expect((round.player.x - round.opponent.x) * side).toBeGreaterThan(90)
  expect(round.opponent.health).toBe(82)
})

it('falls back to a forward throw when a market wall blocks the landing', () => {
  const round = createRound('Simo', false, 'Lira', 'market')
  round.player.x = 139
  round.opponent.x = 210
  stepRound(round, { ...skill, move: -1 })
  advance(round, 45)
  expect(round.opponent.x).toBeGreaterThan(210)
  expect(round.opponent.lift).toBe(0)
})

it.each([11, 12, 23, 24])('scores Ines’s second tap at tick %i without powering up her Echo', tick => {
  const round = createRound('Ines', true)
  stepRound(round, skill)
  advance(round, tick)
  stepRound(round, skill)
  advance(round, 26 - tick)
  const success = tick === 12 || tick === 23
  expect(round.opponent.health).toBe(success ? 79 : 82)
  expect(round.player.latestStrike?.move.damage).toBe(18)
  expect(round.player.attack?.move.shockwave?.radius).toBe(success ? 168 : 144)
})

it('does not reward mashing Skill through Ines’s windup', () => {
  const round = createRound('Ines', true)
  for (let t = 0; t < 28; t++) stepRound(round, skill)
  expect(round.player.attack?.timing).toBe('early')
  expect(round.opponent.health).toBe(82)
})

it.each([
  ['Belen', 64, 61], ['Kiko', 0, 87], ['Mina', 26, 93], ['Aris', 55, 82], ['Tala', 32, 86],
  ['Tomas', 0, 89], ['Dalisay', 40, 88], ['Nardo', 56, 82], ['Pilar', 49, 90], ['Ramon', 38, 81],
  ['Lira', 0, 86], ['Dangal', 0, 85], ['Sela', 40, 79], ['Simo', 80, 82], ['Ines', 58, 79],
] as const)('replays %s exactly after late skill inputs during a duel', (name, approach, health) => {
  const round = createRound(name)
  const replay = createRoundReplay(round, 'harbor')
  const peer = new RollbackSession(round, 1, { inputDelay: 0 })
  const commands: Input[] = []
  for (let frame = 0; frame < approach + 110; frame++) {
    const age = frame - approach
    const input: Input = age < 0 ? { ...idleInput, move: 1 }
      : name === 'Belen' ? (age === 0 ? { ...idleInput, attack: 'heavy' } : age === 51 ? skill : idleInput)
      : name === 'Tala' ? (age === 0 || age === 27 ? { ...idleInput, jump: true } : age === 35 ? skill : idleInput)
      : age === 0 ? { ...skill, move: name === 'Simo' || name === 'Pilar' ? -1 : name === 'Mina' || name === 'Dalisay' ? 1 : 0 }
      : (name === 'Kiko' && age === 42) || (name === 'Pilar' && age === 37) ? skill
      : name === 'Ramon' && age === 17 ? { ...idleInput, attack: 'light' }
      : age === 15 && name === 'Sela' ? { ...idleInput, attack: 'heavy' }
      : age === 16 && name === 'Ines' ? skill
      : idleInput
    commands.push(input)
    const rival: Input = name === 'Aris' && age === -5 ? { ...idleInput, attack: 'light' }
      : name === 'Mina' && age >= 30 && age < 60 ? { ...idleInput, move: -1 }
      : name === 'Tomas' && age === 68 ? { ...idleInput, dash: -1 }
      : idleInput
    stepRound(round, input, rival)
    recordReplayTick(replay, input, rival)
    peer.submitLocalInput(rival)
    if (frame >= 4) {
      peer.receiveRemoteBundle({ frame: frame - 4, ack: frame - 4, bits: [packInput(commands[frame - 4])] })
    }
    expect(peer.step().advanced).toBe(true)
  }
  expect(round.opponent.health).toBe(health)
  if (name === 'Kiko') expect(round.opponent.x).toBeCloseTo(451)
  if (name === 'Dalisay') expect(round.player.x).toBeGreaterThan(580)
  expect(peer.totalRollbacks).toBeGreaterThan(0)
  expect(peer.round).toEqual(round)
  const playback = createReplayPlayback(replay, 'roundResult')
  for (let i = 0; i < commands.length; i++) stepReplayPlayback(playback)
  expect(playback.round).toEqual(round)
})

it('banks only clean hammer blows and spends at most two on the live slam', () => {
  const round = createRound('Belen', true)
  for (const guard of [true, false, false, false]) {
    const defense = { ...idleInput, guard }
    stepRound(round, { ...idleInput, attack: 'heavy' }, defense)
    advance(round, 48, defense)
    if (guard) expect(round.player.heat).toBeFalsy()
  }
  expect(round.player.heat).toBe(2)
  stepRound(round, skill)
  expect(round.player.attack?.move.damage).toBe(25)
  expect(round.player.latestStrike?.move.damage).toBe(19)
  expect(round.player.heat).toBe(0)
  advance(round, 50)
  expect(round.opponent.health).toBe(24)
})

it('tightens Kiko’s net once on a fresh tap, including during hitstop', () => {
  const round = createRound('Kiko')
  stepRound(round, skill)
  advance(round, 40)
  expect(round.opponent.feedback?.net).toBe('caught')
  const base = cloneRound(round)
  stepRound(round, skill)
  advance(round, 6)
  expect(round.opponent.feedback?.net).toBe('tight')
  stepRound(round, skill)
  advance(round, 8)
  advance(base, 16)
  expect(base.opponent.x - round.opponent.x).toBeCloseTo(94)
  expect(round.opponent.health).toBe(87)
  expect(round.player.projectile).toBeNull()
})

it('sets one delayed thread that catches advances, never standing or jumping rivals', () => {
  const round = createRound('Mina', true)
  round.opponent.x += 47
  stepRound(round, { ...skill, move: 1 })
  advance(round, 31)
  expect(round.player.latestStrike).toBeNull()
  expect(round.opponent.health).toBe(100)
  const jump = cloneRound(round)
  stepRound(jump, idleInput, { ...idleInput, jump: true, move: -1 })
  advance(jump, 150)
  expect(jump.opponent.health).toBe(100)
  expect(jump.player.field).toBeUndefined()
  stepRound(round, idleInput, { ...idleInput, move: -1 })
  expect(round.opponent.health).toBe(93)
  expect(round.player.field?.spent).toBe(true)
  advance(round, 15)
  expect(round.player.field).toBeUndefined()
})

it.each([4, 5])('checks the edge of Aris’s melee counter on frame %i', frame => {
  const round = createRound('Aris', true, 'Lira')
  stepRound(round, idleInput, { ...idleInput, attack: 'light' })
  advance(round, 5 - frame)
  stepRound(round, skill)
  advance(round, frame)
  expect(round.player.x).toBeLessThan(447)
  expect(round.player.health).toBe(frame === 4 ? 100 : 93)
  expect(round.opponent.health).toBe(frame === 4 ? 82 : 100)
  expect(round.player.charge).toBe(frame === 4)
})

it('lets Tala turn once per jump, caps height and preserves her aerial dive', () => {
  const round = createRound('Tala', false, 'Lira', 'terraces')
  stepRound(round, { ...idleInput, jump: true })
  advance(round, 25)
  stepRound(round, { ...idleInput, jump: true, move: -1 })
  const speed = round.player.velocity
  expect(speed).toBeGreaterThan(0)
  expect(round.player.lateralSpeed).toBeLessThan(0)
  stepRound(round, { ...idleInput, jump: true })
  expect(round.player.velocity).toBeLessThan(speed)
  advance(round, 4)
  expect(round.player.lift).toBeLessThanOrEqual(250)
  stepRound(round, skill)
  expect(round.player.attack?.airborne).toBeDefined()
  advance(round, 26)
  expect(round.player.airStep).toBeUndefined()
  stepRound(round, { ...idleInput, jump: true })
  expect(round.player.airStep).toBe('ready')
})

it('slows only grounded rival movement where the salt wave lands, then clears', () => {
  const round = createRound('Tomas')
  stepRound(round, skill)
  advance(round, 68)
  expect(round.player.field?.kind).toBe('salt')
  for (const input of [{ move: -1 }, { dash: -1 }, { jump: true, move: -1 }] as const) {
    const salted = cloneRound(round)
    const plain = cloneRound(round)
    plain.player.field = undefined
    for (const duel of [salted, plain]) stepRound(duel, idleInput, { ...idleInput, ...input })
    const distance = round.opponent.x - plain.opponent.x
    expect(distance).toBeGreaterThan(0)
    expect(round.opponent.x - salted.opponent.x).toBeCloseTo(distance * ('jump' in input ? 1 : .6))
  }
  advance(round, 120)
  expect(round.player.field).toBeUndefined()
})

it.each([1, -1] as const)('lets Dalisay choose which end moves when facing %i', side => {
  for (const guard of [true, false]) {
    const round = createRound('Dalisay')
    round.player.x = 500
    round.opponent.x = 500 + side * 180
    const defense = { ...idleInput, guard }
    stepRound(round, { ...skill, move: side }, defense)
    advance(round, 30, defense)
    expect(round.player.x).toBe(500 + side * (guard ? 0 : 96))
    expect(round.opponent.x).toBe(500 + side * 180)
    expect(round.player.latestStrike).not.toHaveProperty('selfPull')
  }
})

it.each(['hit', 'block', 'jump', 'parry'])('resolves Nardo’s delayed low ring once against %s', defense => {
  const round = createRound('Nardo', true)
  stepRound(round, skill)
  advance(round, 13)
  stepRound(round, idleInput, { ...idleInput, guardPressed: defense === 'parry' })
  advance(round, 21)
  expect(round.opponent.health).toBe(defense === 'parry' ? 100 : 87)
  const guard = { ...idleInput, guard: defense === 'block', crouch: true }
  stepRound(round, idleInput, defense === 'jump' ? { ...idleInput, jump: true } : guard)
  advance(round, 27, guard)
  expect(round.opponent.health).toBe(defense === 'parry' ? 100 : defense === 'hit' ? 82 : 87)
  expect(round.player.field).toBeUndefined()
})

it('leaves Pilar’s harmless decoy behind on a retreat with no free Echo', () => {
  const round = createRound('Pilar', true)
  const origin = round.player.x
  stepRound(round, { ...skill, move: -1 })
  advance(round, 10)
  expect(spriteFor(round.player, 'windup')).toBe('jump')
  advance(round, 8)
  expect(spriteFor(round.player, 'recover')).toBe('crouch')
  expect(round.player.field).toMatchObject({ kind: 'smoke', x: origin })
  expect(round.player.x).toBeCloseTo(origin - 94)
  expect(round.player.charge).toBe(false)
  expect(round.player.latestStrike).toBeNull()
  expect(round.opponent.health).toBe(100)
  advance(round, 22)
  expect(round.player.field).toBeUndefined()
})

it.each(['light', 'heavy'] as const)('branches Ramon’s twin sticks on contact with %s', attack => {
  const guard = { ...idleInput, guard: true }
  for (const block of [false, true]) {
    const round = createRound('Ramon', true)
    const defense = block ? guard : idleInput
    stepRound(round, skill, defense)
    advance(round, 15, defense)
    stepRound(round, { ...idleInput, attack }, defense)
    advance(round, 20, { ...guard, crouch: attack === 'light' })
    expect(round.player.attack?.move.guard).toBe(attack === 'light' ? 'low' : 'overhead')
    expect(round.opponent.health).toBe(block ? 100 : attack === 'light' ? 81 : 79)
  }
  const whiff = createRound('Ramon')
  stepRound(whiff, skill)
  advance(whiff, 15)
  stepRound(whiff, { ...idleInput, attack })
  advance(whiff, 12)
  expect(whiff.player.attack?.move).toBe(fighters.Ramon.moves.ability)
})

it('teaches the guarding dummy to switch to low guard for the second toll', () => {
  const round = createRound('Nardo', true)
  let guardedLow = false
  for (let frame = 0; frame < 65; frame++) {
    const defense = freePracticeInput(round, 'guard', 'ability')
    guardedLow ||= defense.crouch
    stepRound(round, frame === 0 ? skill : idleInput, defense)
  }
  expect(guardedLow).toBe(true)
  expect(round.opponent.health).toBe(100)
  expect(round.opponent.feedback).toBeNull()
})

it('rolls back a late Echo tap during bell recovery and replays the same release', () => {
  const round = createRound('Nardo')
  const peer = new RollbackSession(round, 1, { inputDelay: 0 })
  const replay = createRoundReplay(round, 'beacon')
  const inputs: Input[] = []
  let queued = false
  let live = false
  for (let tick = 0; tick < 160; tick++) {
    const { attack, charge } = round.player
    const request = attack && charge && attack.age === 43 && !round.hitstop
    const input: Input = tick < 56 ? { ...idleInput, move: 1 } : tick === 56 ? skill
      : request ? { ...idleInput, echo: true } : idleInput
    inputs.push(input)
    recordReplayTick(replay, input, idleInput)
    stepRound(round, input)
    queued ||= round.player.echoQueuedUntil !== undefined
    live ||= !!round.player.echo
    peer.submitLocalInput(idleInput)
    if (tick >= 4) peer.receiveRemoteBundle({ frame: tick - 4, ack: tick - 4, bits: [packInput(inputs[tick - 4])] })
    expect(peer.step().advanced).toBe(true)
  }
  expect(queued && live).toBe(true)
  expect(peer.totalRollbacks).toBeGreaterThan(0)
  expect(peer.round).toEqual(round)
  const playback = createReplayPlayback(replay, 'roundResult')
  for (const _ of inputs) stepReplayPlayback(playback)
  expect(playback.round).toEqual(round)
})
