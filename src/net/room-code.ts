import { roster, type FighterName } from '../game/moves'
import { isArenaChoice, isStageId, type ArenaChoice } from '../game/select'
import type { StageId } from '../game/stages'

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
// Mixed rulesets would simulate different hits from the same packed inputs.
const PEER_PREFIX = 'sikdo-p2p-v7-'

export function generateRoomCode(random = Math.random): string {
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[Math.floor(random() * ROOM_ALPHABET.length)]
  }
  return code
}

export function normalizeRoomCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/^SIKDO[-_\s]*/i, '')
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6)
}

export function isValidRoomCode(raw: string): boolean {
  const code = normalizeRoomCode(raw)
  return code.length >= 4 && code.length <= 6
}

export function roomCodeToPeerId(raw: string): string {
  return PEER_PREFIX + normalizeRoomCode(raw).toLowerCase()
}

export function buildInviteUrl(code: string, href: string): string {
  const url = new URL(href)
  url.searchParams.set('room', normalizeRoomCode(code))
  return url.toString()
}

export function readRoomCodeFromUrl(search: string): string | null {
  const params = new URLSearchParams(search)
  const raw = params.get('room')
  if (!raw) return null
  const normalized = normalizeRoomCode(raw)
  return isValidRoomCode(normalized) ? normalized : null
}

export type NetMessage =
  | { t: 'in'; matchId: number; attempt: number; f: number; bits: number[]; ack: number }
  | { t: 'lobby'; fighter: FighterName; locked: boolean; arena: ArenaChoice }
  | { t: 'start'; p1: FighterName; p2: FighterName; stage: StageId; matchId: number }
  | { t: 'startAck'; matchId: number }
  | { t: 'nextRound' | 'nextRoundAck'; matchId: number; attempt: number }
  | { t: 'rematch'; matchId: number; want: boolean }
  | { t: 'toSelect' }
  | { t: 'leave' }
  | { t: 'ping'; id: number; sentAt: number }
  | { t: 'pong'; id: number; sentAt: number }

// A retry after a lost acknowledgement must never start another round.
export function roundRequestAction(current: number, requested: number, betweenRounds: boolean) {
  if (requested === current - 1) return 'ack'
  if (requested === current && betweenRounds) return 'advance'
  return 'ignore'
}

export type RoomState = 'idle' | 'creating' | 'waiting' | 'joining' | 'connected' | 'disconnected' | 'error'

export type OnlineRoomCallbacks = {
  onState: (state: RoomState, detail?: string) => void
  onMessage: (message: NetMessage) => void
  onPing: (rttMs: number) => void
}

function isRosterFighter(value: unknown): value is FighterName {
  return roster.some(name => name === value)
}

function integerAtLeast(value: unknown, min: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min
}

export function isNetMessage(data: unknown): data is NetMessage {
  if (!data || typeof data !== 'object' || !('t' in data) || typeof data.t !== 'string') return false
  if (data.t === 'lobby') {
    return 'fighter' in data && isRosterFighter(data.fighter) &&
      'locked' in data && typeof data.locked === 'boolean' &&
      'arena' in data && typeof data.arena === 'string' && isArenaChoice(data.arena)
  }
  if (data.t === 'leave' || data.t === 'toSelect') return true
  if (data.t === 'ping' || data.t === 'pong') {
    return 'id' in data && integerAtLeast(data.id, 0) &&
      'sentAt' in data && typeof data.sentAt === 'number' && Number.isFinite(data.sentAt) && data.sentAt >= 0
  }
  if (!('matchId' in data) || !integerAtLeast(data.matchId, 1)) return false
  if (data.t === 'startAck') return true
  if (data.t === 'rematch') return 'want' in data && typeof data.want === 'boolean'
  if (data.t === 'start') {
    return 'p1' in data && isRosterFighter(data.p1) &&
      'p2' in data && isRosterFighter(data.p2) &&
      data.p1 !== data.p2 &&
      'stage' in data && typeof data.stage === 'string' && isStageId(data.stage)
  }
  if (!('attempt' in data) || !integerAtLeast(data.attempt, 1)) return false
  if (data.t === 'nextRound' || data.t === 'nextRoundAck') return true
  // Input history runs backwards from f. A fresh peer can acknowledge -1.
  return data.t === 'in' &&
    'f' in data && integerAtLeast(data.f, 0) &&
    'ack' in data && integerAtLeast(data.ack, -1) &&
    'bits' in data && Array.isArray(data.bits) &&
    data.bits.length > 0 && data.bits.length <= data.f + 1 &&
    data.bits.every(value => integerAtLeast(value, 0) && value <= 0xfff)
}
