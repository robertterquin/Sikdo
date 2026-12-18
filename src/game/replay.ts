import { createRound, stepRound, type Input, type Round } from './combat'
import type { FighterName } from './moves'
import type { StageId } from './stages'
import { packInput, unpackInput } from '../net/rollback'

export const MAX_REPLAY_TICKS = 60 * 90

export type RoundReplay = {
  player: FighterName
  opponent: FighterName
  stage: StageId
  twistStage: StageId | null
  initialPlayerHealth: number
  climax: boolean
  frames: Array<[number, number]>
}

export type ReplayReturnScreen = 'roundResult' | 'matchResult'

export type ReplayPlayback = {
  replay: RoundReplay
  round: Round
  cursor: number
  slowMo: boolean
  paused: boolean
  showHitboxes: boolean
  returnScreen: ReplayReturnScreen
}

export function createRoundReplay(round: Round, stage: StageId, climax = false): RoundReplay {
  return {
    player: round.player.name,
    opponent: round.opponent.name,
    stage,
    twistStage: round.twistStage ?? null,
    initialPlayerHealth: round.player.health,
    climax,
    frames: [],
  }
}

export function recordReplayTick(replay: RoundReplay, playerInput: Input, opponentInput: Input): void {
  if (replay.frames.length >= MAX_REPLAY_TICKS) return
  replay.frames.push([packInput(playerInput), packInput(opponentInput)])
}

export function createReplayPlayback(
  replay: RoundReplay,
  returnScreen: ReplayReturnScreen,
  slowMo = false,
  showHitboxes = false,
): ReplayPlayback {
  const round = createRound(replay.player, false, replay.opponent, replay.twistStage)
  round.player.health = replay.initialPlayerHealth
  return {
    replay,
    round,
    cursor: 0,
    slowMo,
    paused: false,
    showHitboxes,
    returnScreen,
  }
}

export function restartReplayPlayback(playback: ReplayPlayback): ReplayPlayback {
  return createReplayPlayback(playback.replay, playback.returnScreen, playback.slowMo, playback.showHitboxes)
}

export function formatReplayFrame(playback: ReplayPlayback): string {
  return `${playback.cursor}/${playback.replay.frames.length}`
}

export function stepReplayPlayback(playback: ReplayPlayback): { stepped: boolean; done: boolean } {
  if (playback.cursor >= playback.replay.frames.length) {
    return { stepped: false, done: true }
  }
  const [p1Bits, p2Bits] = playback.replay.frames[playback.cursor++]
  stepRound(playback.round, unpackInput(p1Bits), unpackInput(p2Bits))
  const done = playback.cursor >= playback.replay.frames.length
  return { stepped: true, done }
}

export function replayProgress(playback: ReplayPlayback): number {
  const total = playback.replay.frames.length
  if (total === 0) return 1
  return Math.min(1, playback.cursor / total)
}
