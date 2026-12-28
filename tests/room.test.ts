import { describe, expect, it } from 'vitest'
import {
  buildInviteUrl,
  generateRoomCode,
  isNetMessage,
  isValidRoomCode,
  normalizeRoomCode,
  readRoomCodeFromUrl,
  roomCodeToPeerId,
  roundRequestAction,
} from '../src/net/room'
import { roster, defaultRival } from '../src/game/moves'
import { stageIds } from '../src/game/stages'

it('allows the current roster and rejects incompatible peer picks before loading a fight', () => {
  for (const name of roster) {
    const lobby = { t: 'lobby', fighter: name, locked: true, arena: 'random' }
    const start = { t: 'start', p1: name, p2: defaultRival(name), stage: 'station', matchId: 1 }
    expect(isNetMessage(lobby)).toBe(true)
    expect(isNetMessage(start)).toBe(true)
    expect(isNetMessage({ ...lobby, fighter: 'unknown' })).toBe(false)
    expect(isNetMessage({ ...start, p1: 'unknown' })).toBe(false)
    expect(isNetMessage({ ...start, p2: undefined })).toBe(false)
  }
})

it('accepts every arena in online lobbies and requires a concrete arena when the host starts', () => {
  const lobby = { t: 'lobby', fighter: 'Lira', locked: true }
  const start = { t: 'start', p1: 'Dangal', p2: 'Lira', matchId: 1 }
  for (const stage of stageIds) {
    expect(isNetMessage({ ...lobby, arena: stage })).toBe(true)
    expect(isNetMessage({ ...start, stage })).toBe(true)
  }
  expect(isNetMessage({ ...lobby, arena: 'random' })).toBe(true)
  expect(isNetMessage({ ...lobby, arena: 'unknown' })).toBe(false)
  expect(isNetMessage({ ...start, stage: 'random' })).toBe(false)
  expect(isNetMessage(start)).toBe(false)
})

describe('online room codes and invite URLs', () => {
  it('generates clean 6-character unambiguous room codes', () => {
    const code = generateRoomCode(() => 0.42)
    expect(code).toHaveLength(6)
    expect(isValidRoomCode(code)).toBe(true)
    expect(code).not.toMatch(/[0O1I]/)
  })

  it('normalizes pasted room codes and optional SIKDO- prefixes', () => {
    expect(normalizeRoomCode(' sikdo-k7m 4p2 ')).toBe('K7M4P2')
    expect(normalizeRoomCode('ab-99cd')).toBe('AB99CD')
    expect(isValidRoomCode('K7M4P2')).toBe(true)
    expect(isValidRoomCode('AB')).toBe(false)
  })

  it('maps room codes to namespaced PeerJS IDs and invite links', () => {
    expect(roomCodeToPeerId('K7M4P2')).toBe('sikdo-p2p-v7-k7m4p2')

    const invite = buildInviteUrl('k7m4p2', 'https://sikdo.example/play')
    expect(invite).toBe('https://sikdo.example/play?room=K7M4P2')
    expect(readRoomCodeFromUrl(new URL(invite).search)).toBe('K7M4P2')
    expect(readRoomCodeFromUrl('?room=bad')).toBeNull()
    expect(readRoomCodeFromUrl('')).toBeNull()
  })
})

it('waits for local scoring and acknowledges retries without skipping rounds', () => {
  expect(roundRequestAction(1, 1, false)).toBe('ignore')
  expect(roundRequestAction(1, 1, true)).toBe('advance')
  expect(roundRequestAction(2, 1, false)).toBe('ack')
  expect(roundRequestAction(2, 1, true)).toBe('ack')
  expect(roundRequestAction(2, 3, true)).toBe('ignore')
  expect(roundRequestAction(3, 1, true)).toBe('ignore')
})

it('accepts packed inputs and acknowledgements only for valid rounds and frames', () => {
  const inputs = { t: 'in', f: 1, bits: [0xfff, 0], ack: -1, matchId: 1, attempt: 1 }
  expect(isNetMessage(inputs)).toBe(true)
  for (const invalid of [
    { f: 0 }, { f: 2.5 }, { bits: [] }, { bits: [null] }, { bits: [4096] },
    { ack: -2 }, { attempt: 0 }, { matchId: NaN }, { t: 'unknown' },
  ]) expect(isNetMessage({ ...inputs, ...invalid })).toBe(false)
  expect(isNetMessage({ t: 'startAck' })).toBe(false)
  expect(isNetMessage({ t: 'nextRound', matchId: 1 })).toBe(false)
  expect(isNetMessage({ t: 'rematch', matchId: 1, want: 'false' })).toBe(false)
  expect(isNetMessage({ t: 'pong', id: 1, sentAt: Infinity })).toBe(false)
})
