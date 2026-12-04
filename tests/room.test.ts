import { describe, expect, it } from 'vitest'
import {
  buildInviteUrl,
  generateRoomCode,
  isValidRoomCode,
  normalizeRoomCode,
  readRoomCodeFromUrl,
  roomCodeToPeerId,
} from '../src/net/room'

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
    expect(roomCodeToPeerId('K7M4P2')).toBe('sikdo-p2p-k7m4p2')

    const invite = buildInviteUrl('k7m4p2', 'https://sikdo.example/play')
    expect(invite).toBe('https://sikdo.example/play?room=K7M4P2')
    expect(readRoomCodeFromUrl(new URL(invite).search)).toBe('K7M4P2')
    expect(readRoomCodeFromUrl('?room=bad')).toBeNull()
    expect(readRoomCodeFromUrl('')).toBeNull()
  })
})
