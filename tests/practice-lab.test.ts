import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import {
  formatInputToken,
  freePracticeInput,
  pushInputTape,
  samplePracticeFrameData,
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
})
