import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import {
  createDummyRecorder,
  formatInputToken,
  freePracticeInput,
  MAX_DUMMY_RECORD_TICKS,
  pushInputTape,
  recordDummyTick,
  sampleDummyPlayback,
  samplePracticeFrameData,
  startDummyRecord,
  stepDummyTape,
  stopDummyRecord,
  toggleDummyPlayback,
  type FrameDataReadout,
  type InputTapeEntry,
} from '../src/game/practice'

describe('Practice mode training lab — frame data & input tape', () => {
  it('computes startup/active/recovery phases and +/- frame advantage on hit and block', () => {
    const round = createRound('Lira', true, 'Dangal')
    let readout: FrameDataReadout | null = null

    // Land Lira's light strike cleanly
    stepRound(round, { ...idleInput, attack: 'light' }, idleInput)
    readout = samplePracticeFrameData(round, readout)
    expect(readout?.moveName).toBe(fighters.Lira.moves.light.name)
    expect(readout?.phase).toBe('windup')
    expect(readout?.advantage).toBeNull()

    for (let t = 0; t < fighters.Lira.moves.light.startup; t++) {
      stepRound(round, idleInput, idleInput)
      readout = samplePracticeFrameData(round, readout)
    }
    expect(readout?.contact).toBe('Hit')
    expect(typeof readout?.advantage).toBe('number')
    expect(readout!.advantage!).toBeGreaterThan(0) // Light hit is plus on hit!

    // Blocked heavy is minus on block
    const blockRound = createRound('Dangal', true, 'Lira')
    let blockReadout: FrameDataReadout | null = null
    stepRound(blockRound, { ...idleInput, attack: 'heavy' }, { ...idleInput, guard: true })
    for (let t = 0; t < fighters.Dangal.moves.heavy.startup; t++) {
      stepRound(blockRound, idleInput, { ...idleInput, guard: true })
      blockReadout = samplePracticeFrameData(blockRound, blockReadout)
    }
    expect(blockReadout?.contact).toBe('Block')
    expect(blockReadout!.advantage!).toBeLessThan(0)
  })

  it('clears the last hit and advantage when the same move misses', () => {
    const round = createRound('Lira', true, 'Dangal')
    let readout: FrameDataReadout | null = null
    for (let t = 0; t <= 110; t++) {
      stepRound(round, {
        ...idleInput,
        attack: t === 0 || t === 80 ? 'light' : null,
        move: t > 30 && t < 70 ? -1 : 0,
      }, idleInput)
      readout = samplePracticeFrameData(round, readout)
      if (t === 25) expect(readout?.contact).toBe('Hit')
      if (t === 80) expect(readout?.phase).toBe('windup')
      if (t >= 80) {
        expect(readout?.contact).toBeNull()
        expect(readout?.advantage).toBeNull()
      }
    }
  })

  it('records rolling input history with hold duration and clamps to 8 entries', () => {
    const tape: InputTapeEntry[] = []
    expect(formatInputToken(idleInput, 1)).toBeNull()

    pushInputTape(tape, { ...idleInput, move: 1 }, 1)
    pushInputTape(tape, { ...idleInput, move: 1 }, 1)
    pushInputTape(tape, { ...idleInput, move: 1 }, 1)
    expect(tape).toHaveLength(1)
    expect(tape[0]).toMatchObject({ direction: '→', action: '', frames: 3 })

    pushInputTape(tape, { ...idleInput, crouch: true, attack: 'ability' }, 1)
    expect(tape).toHaveLength(2)
    expect(tape[1]).toMatchObject({ direction: '↓', action: 'Skl', frames: 1 })

    for (let i = 0; i < 12; i++) {
      pushInputTape(tape, { ...idleInput, move: i % 2 === 0 ? -1 : 1, attack: i % 2 === 0 ? 'light' : 'heavy' }, 1)
    }
    expect(tape).toHaveLength(8)
  })

  it('drives Crouch, Jump, Guard-After-First-Hit, and Auto-Reversal dummy behaviors accurately', () => {
    const round = createRound('Lira', true, 'Dangal')
    expect(freePracticeInput(round, 'crouch', 'heavy').crouch).toBe(true)

    round.elapsed = 10
    expect(freePracticeInput(round, 'jump', 'heavy').jump).toBe(true)
    round.elapsed = 11
    expect(freePracticeInput(round, 'jump', 'heavy').jump).toBe(false)

    // Guard-after-first-hit stays open in neutral, then guards once struck
    expect(freePracticeInput(round, 'guardAfterHit', 'heavy').guard).toBe(false)
    round.opponent.stun = 8
    expect(freePracticeInput(round, 'guardAfterHit', 'heavy').guard).toBe(true)

    // Auto-reversal guards incoming threat and throws a light jab on frame-1 recovery
    round.opponent.stun = 1
    expect(freePracticeInput(round, 'reversal', 'heavy').attack).toBe('light')
    round.opponent.stun = 5
    expect(freePracticeInput(round, 'reversal', 'heavy').guard).toBe(true)
  })

  it('records and loops custom dummy input sequences with max-length cap', () => {
    let rec = createDummyRecorder()
    expect(sampleDummyPlayback(rec)).toEqual(idleInput)
    expect(toggleDummyPlayback(rec).mode).toBe('idle')

    rec = startDummyRecord()
    const seq = [
      { ...idleInput, move: -1 as const },
      { ...idleInput, crouch: true, attack: 'light' as const },
      { ...idleInput, attack: 'heavy' as const },
    ]
    for (const inp of seq) {
      const step = recordDummyTick(rec, inp)
      rec = step.state
      expect(step.finished).toBe(false)
    }
    rec = stopDummyRecord(rec)
    expect(rec.mode).toBe('idle')
    expect(rec.frames).toHaveLength(3)

    rec = toggleDummyPlayback(rec)
    expect(rec.mode).toBe('playing')
    // Loop twice to confirm exact wrapping
    expect(sampleDummyPlayback(rec)).toEqual(seq[0])
    expect(sampleDummyPlayback(rec)).toEqual(seq[1])
    expect(sampleDummyPlayback(rec)).toEqual(seq[2])
    expect(sampleDummyPlayback(rec)).toEqual(seq[0])

    // Stops cleanly when toggled again
    rec = toggleDummyPlayback(rec)
    expect(rec.mode).toBe('idle')

    // Enforces MAX_DUMMY_RECORD_TICKS cap cleanly
    let capped = startDummyRecord()
    let finished = false
    for (let i = 0; i < MAX_DUMMY_RECORD_TICKS; i++) {
      const out = recordDummyTick(capped, idleInput)
      capped = out.state
      finished = out.finished
    }
    expect(finished).toBe(true)
    expect(capped.mode).toBe('idle')
    expect(capped.frames).toHaveLength(MAX_DUMMY_RECORD_TICKS)
  })

  it('reports positive air jump-in advantage, armor labels, and projectile contact in Practice frame data', () => {
    // Deep airborne jump-in uses landing recovery, not ground recovery.
    const airRound = createRound('Lira', true, 'Dangal')
    airRound.player.lift = 36
    airRound.player.velocity = -6
    airRound.player.attack = {
      move: fighters.Lira.moves.air, x: airRound.player.x, facing: 1,
      airborne: { lift: 36, velocity: -6 }, age: fighters.Lira.moves.air.startup, contact: 'hit', comboQueued: false,
    }
    airRound.opponent.stun = 15
    const airReadout = samplePracticeFrameData(airRound, null)
    expect(airReadout?.contact).toBe('Hit')
    expect(airReadout?.advantage).toBe(9)

    // Armor absorb labels as Armor instead of Hit.
    const armorRound = createRound('Lira', true, 'Simo')
    armorRound.player.attack = {
      move: fighters.Lira.moves.light, x: armorRound.player.x, facing: 1,
      age: fighters.Lira.moves.light.startup, contact: 'hit', comboQueued: false,
    }
    armorRound.opponent.feedback = { kind: 'block', ticks: 12, heavy: true, trait: 'armor', damage: 2 }
    expect(samplePracticeFrameData(armorRound, null)?.contact).toBe('Armor')

    // Air repeat dummy fires on descent regardless of jump height or stage gravity.
    const talaTerraces = createRound('Mina', true, 'Tala', 'terraces')
    talaTerraces.opponent.lift = 90
    talaTerraces.opponent.velocity = -4
    expect(freePracticeInput(talaTerraces, 'repeat', 'air').attack).toBe('light')
  })
})

it('replays the same impact ticks without adding each hit pause twice', () => {
  const recorded = createRound('Lira', true, 'Dangal')
  const replay = createRound('Lira', true, 'Dangal')
  let tape = startDummyRecord()
  const hits: number[] = []
  const replayHits: number[] = []
  for (let t = 0; t < 145; t++) {
    const hp = recorded.player.health
    tape = stepDummyTape(recorded, tape, t % 48 === 0 ? { ...idleInput, attack: 'heavy' } : idleInput)
    if (recorded.player.health < hp) hits.push(t)
  }
  tape = toggleDummyPlayback(stopDummyRecord(tape))
  for (let t = 0; t < tape.frames.length; t++) {
    const hp = replay.player.health
    tape = stepDummyTape(replay, tape, idleInput)
    if (replay.player.health < hp) replayHits.push(t)
  }
  expect(hits).toEqual([18, 66, 114])
  expect(replayHits).toEqual(hits)
  expect(replay).toEqual(recorded)
  expect(tape.cursor).toBe(0)
})

it('keeps a one-tick follow-up pressed during hitstop', () => {
  const live = createRound('Dangal', true, 'Lira')
  let tape = startDummyRecord()
  for (let t = 0; t < 34; t++) {
    if (t === 7) expect(live.hitstop).toBeGreaterThan(0)
    tape = stepDummyTape(live, tape, { ...idleInput, attack: t === 0 ? 'light' : t === 7 ? 'heavy' : null })
  }
  expect(live.player.comboHits).toBe(2)
  const replay = createRound('Dangal', true, 'Lira')
  tape = toggleDummyPlayback(stopDummyRecord(tape))
  for (let t = 0; t < 34; t++) tape = stepDummyTape(replay, tape, idleInput)
  expect(replay).toEqual(live)
})

it('guards low Echo strikes and walks into true shockwave reach in Repeat mode', () => {
  const echoRound = createRound('Lira', true, 'Dangal')
  echoRound.player.echo = {
    move: fighters.Lira.moves.low, age: 2, x: echoRound.opponent.x - 40, facing: 1, contact: null, comboQueued: false,
  }
  expect(freePracticeInput(echoRound, 'guard', 'light')).toMatchObject({ guard: true, crouch: true })
  expect(freePracticeInput(echoRound, 'reversal', 'light')).toMatchObject({ guard: true, crouch: true })

  // Nardo's Batingaw ng Bagyo (radius 136 vs Lira width 50 -> max hit 161px): at 175px Repeat must walk closer instead of whiffing.
  const repeatRound = createRound('Lira', true, 'Nardo')
  repeatRound.player.x = 340
  repeatRound.opponent.x = 340 + 175
  repeatRound.elapsed = 45
  const step = freePracticeInput(repeatRound, 'repeat', 'ability')
  expect(step.move).toBe(-1)
  expect(step.attack).toBeNull()
})
