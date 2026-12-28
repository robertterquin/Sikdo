import { describe, expect, it } from 'vitest'
import { expansion, newcomers } from '../src/expansion/catalog'
import { cloneRound } from '../src/net/rollback'
import { createRound, idleInput, sparringInput, stepRound } from '../src/game/combat'
import {
  createReplayPlayback,
  createRoundReplay,
  formatReplayFrame,
  MAX_REPLAY_TICKS,
  recordReplayTick,
  replayProgress,
  restartReplayPlayback,
  stepReplayPlayback,
} from '../src/game/replay'

describe('deterministic round replay', () => {
  it.each(newcomers)('replays %s skills and resumes a mid-skill snapshot on the home stage', name => {
    const { stage } = expansion[name]
    const live = createRound(name, false, undefined, stage)
    const recorded = createRoundReplay(live, stage)
    const playback = createReplayPlayback(recorded, 'roundResult')
    let resumed: ReturnType<typeof cloneRound> | undefined
    for (let tick = 0; tick < 150; tick++) {
      const input = {
        ...idleInput,
        attack: [0, 16, 75].includes(tick) ? 'ability' as const : null,
        crouch: tick === 75,
      }
      recordReplayTick(recorded, input, idleInput)
      stepRound(live, input, idleInput)
      stepReplayPlayback(playback)
      expect(playback.round).toEqual(live)
      if (resumed) {
        stepRound(resumed, input, idleInput)
        expect(resumed).toEqual(live)
      } else if (tick === 4) {
        expect(live.player.attack).not.toBeNull()
        resumed = cloneRound(live)
      }
    }
  })

  it('reproduces a full AI vs AI round tick-for-tick including final health, positions, and result', () => {
    const live = createRound('Lira', false, 'Dangal', 'harbor')
    live.player.health = 82 // Verify Survival carry-over HP is preserved too
    const recorded = createRoundReplay(live, 'harbor', true)

    let guard = 0
    while (!live.result && guard++ < 4000) {
      const p1 = sparringInput(live, 'normal')
      const mirrored = { ...live, player: live.opponent, opponent: live.player }
      const p2 = sparringInput(mirrored, 'normal')
      recordReplayTick(recorded, p1, p2)
      stepRound(live, p1, p2)
    }

    expect(recorded.frames.length).toBeGreaterThan(0)
    expect(live.result).not.toBeNull()

    const playback = createReplayPlayback(recorded, 'matchResult')
    while (true) {
      const { done } = stepReplayPlayback(playback)
      if (done) break
    }

    expect(playback.round.elapsed).toBe(live.elapsed)
    expect(playback.round.player.health).toBe(live.player.health)
    expect(playback.round.opponent.health).toBe(live.opponent.health)
    expect(playback.round.player.x).toBe(live.player.x)
    expect(playback.round.opponent.x).toBe(live.opponent.x)
    expect(playback.round.result).toEqual(live.result)
    expect(replayProgress(playback)).toBe(1)
  })

  it('preserves slow-mo and hitbox toggles while resetting pause on restart', () => {
    const live = createRound('Sela', false, 'Simo')
    const recorded = createRoundReplay(live, 'market')
    const p1 = { move: 1 as const, dash: 0 as const, jump: false, crouch: false, guard: false, guardPressed: false, attack: 'light' as const, echo: false }
    const p2 = { move: -1 as const, dash: 0 as const, jump: false, crouch: false, guard: false, guardPressed: false, attack: null, echo: false }
    for (let i = 0; i < 20; i++) recordReplayTick(recorded, p1, p2)

    const playback = createReplayPlayback(recorded, 'roundResult', true, true)
    expect(playback.paused).toBe(false)
    expect(playback.showHitboxes).toBe(true)
    expect(formatReplayFrame(playback)).toBe('0/20')
    for (let i = 0; i < 10; i++) stepReplayPlayback(playback)
    playback.paused = true
    expect(formatReplayFrame(playback)).toBe('10/20')
    expect(replayProgress(playback)).toBeCloseTo(0.5, 5)

    const restarted = restartReplayPlayback(playback)
    expect(restarted.cursor).toBe(0)
    expect(restarted.slowMo).toBe(true)
    expect(restarted.showHitboxes).toBe(true)
    expect(restarted.paused).toBe(false)
    expect(restarted.returnScreen).toBe('roundResult')
    expect(restarted.round.elapsed).toBe(0)
  })

  it('caps recorded frames at MAX_REPLAY_TICKS', () => {
    const live = createRound('Belen', false, 'Kiko')
    const recorded = createRoundReplay(live, 'mill')
    const idle = { move: 0 as const, dash: 0 as const, jump: false, crouch: false, guard: false, guardPressed: false, attack: null, echo: false }
    for (let i = 0; i < MAX_REPLAY_TICKS + 25; i++) {
      recordReplayTick(recorded, idle, idle)
    }
    expect(recorded.frames.length).toBe(MAX_REPLAY_TICKS)
  })
})
