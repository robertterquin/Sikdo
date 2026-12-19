import { expect, it } from 'vitest'
import { createRound, stepRound, idleInput, type Input } from '../src/game/combat'
import { roster } from '../src/game/moves'
import { createReplayPlayback, createRoundReplay, recordReplayTick, stepReplayPlayback } from '../src/game/replay'
import { homeStageFor } from '../src/game/stages'
import { RollbackSession } from '../src/net/rollback'

it.each(roster)('replays %s on the home stage with a delayed Sukdulan packet', name => {
  const stage = homeStageFor(name)
  const initial = () => {
    const round = createRound(name, false, undefined, stage)
    round.player.health = 40
    return round
  }
  const live = initial()
  const replay = createRoundReplay(live, stage)
  const host = new RollbackSession(initial(), 0, { inputDelay: 0 })
  const guest = new RollbackSession(initial(), 1, { inputDelay: 0 })
  for (let t = 0; t < 170; t++) {
    const input: Input = t < 46 ? { ...idleInput, move: 1 }
      : t === 47 ? { ...idleInput, attack: 'heavy' }
      : t === 49 ? { ...idleInput, attack: 'ability', sukdulan: true }
      : idleInput
    const rival: Input = t < 46 ? { ...idleInput, move: -1 } : idleInput
    const packet = host.submitLocalInput(input)
    const answer = guest.submitLocalInput(rival)
    // The remote sees Heavy start, predicts six frames, then corrects it.
    if (t < 49 || t >= 55) guest.receiveRemoteBundle(packet)
    host.receiveRemoteBundle(answer)
    host.step()
    guest.step()
    recordReplayTick(replay, input, rival)
    stepRound(live, input, rival)
    if (t === 55) expect(guest.round.player.attack?.move.sukdulan).toBe(0)
  }
  const playback = createReplayPlayback(replay, 'roundResult')
  for (const _ of replay.frames) stepReplayPlayback(playback)
  expect(guest.totalRollbacks).toBeGreaterThan(0)
  expect(live.opponent.health).toBeLessThanOrEqual(75)
  expect(live.player.sukdulanSpent).toBe(true)
  expect(live.player.latestStrike).toBeNull()
  expect(guest.round).toEqual(live)
  expect(host.round).toEqual(live)
  expect(playback.round).toEqual(live)
})
