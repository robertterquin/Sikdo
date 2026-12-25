import Peer, { type DataConnection, type PeerOptions } from 'peerjs'
import type { FighterName } from '../game/moves'
import { isArenaChoice, isStageId, type ArenaChoice } from '../game/select'
import type { StageId } from '../game/stages'
import type { PlayerSlot } from './rollback'

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
// Mixed rulesets would simulate different hits from the same packed inputs.
const PEER_PREFIX = 'sikdo-p2p-v6-'
const PING_INTERVAL_MS = 1500
const PEER_TIMEOUT_MS = 12000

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

function buildPeerOptions(): PeerOptions {
  const env = import.meta.env
  const options: PeerOptions = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  }
  if (env.VITE_PEER_HOST) {
    options.host = String(env.VITE_PEER_HOST)
    if (env.VITE_PEER_PORT) options.port = Number(env.VITE_PEER_PORT)
    if (env.VITE_PEER_PATH) options.path = String(env.VITE_PEER_PATH)
    if (env.VITE_PEER_SECURE !== undefined) options.secure = env.VITE_PEER_SECURE === 'true'
  }
  return options
}

export function isNetMessage(data: unknown): data is NetMessage {
  if (!data || typeof data !== 'object' || !('t' in data) || typeof data.t !== 'string') return false
  if (data.t === 'lobby') return 'arena' in data && typeof data.arena === 'string' && isArenaChoice(data.arena)
  if (data.t === 'start') return 'stage' in data && typeof data.stage === 'string' && isStageId(data.stage)
  return true
}

export class OnlineRoom {
  role: 'host' | 'guest' = 'host'
  slot: PlayerSlot = 0
  code = ''
  state: RoomState = 'idle'
  rttMs: number | null = null

  private peer: Peer | null = null
  private conn: DataConnection | null = null
  private callbacks: OnlineRoomCallbacks
  private pingTimer: number | null = null
  private joinTimer: number | null = null
  private pingSeq = 0
  private lastReceivedAt = 0
  private waitingSince: number | null = null
  private closed = false

  constructor(callbacks: OnlineRoomCallbacks) {
    this.callbacks = callbacks
  }

  createRoom(customCode?: string) {
    this.teardown()
    this.closed = false
    this.role = 'host'
    this.slot = 0
    this.code = customCode ? normalizeRoomCode(customCode) : generateRoomCode()
    this.setState('creating', 'Opening room…')

    const peer = new Peer(roomCodeToPeerId(this.code), buildPeerOptions())
    this.peer = peer

    peer.on('open', () => {
      if (this.closed || this.peer !== peer) return
      this.setState('waiting', 'Share the room code or invite link.')
    })

    peer.on('connection', (incoming) => {
      if (this.closed || this.peer !== peer) {
        incoming.close()
        return
      }
      if (this.conn && this.conn.open) {
        incoming.close()
        return
      }
      this.attachConnection(incoming)
    })

    peer.on('error', (err) => {
      if (this.closed || this.peer !== peer) return
      // Once the direct WebRTC DataConnection is open, transient signaling errors must not kill the match.
      if (this.state === 'connected' && this.conn?.open) return
      const errType = (err as { type?: string }).type
      if (errType === 'unavailable-id' && !customCode) {
        this.createRoom()
        return
      }
      this.setState('error', this.friendlyError(errType, err.message))
    })

    peer.on('disconnected', () => {
      if (this.closed || this.peer !== peer || this.state === 'connected' || this.state === 'error') return
      this.setState('error', 'Lost signaling connection. Try creating the room again.')
    })
  }

  joinRoom(rawCode: string) {
    const code = normalizeRoomCode(rawCode)
    if (!isValidRoomCode(code)) {
      this.setState('error', 'Enter a 4–6 character room code.')
      return
    }
    this.teardown()
    this.closed = false
    this.role = 'guest'
    this.slot = 1
    this.code = code
    this.setState('joining', `Connecting to room ${code}…`)

    const peer = new Peer(buildPeerOptions())
    this.peer = peer

    this.joinTimer = window.setTimeout(() => {
      if (this.closed || this.peer !== peer || this.state === 'connected') return
      this.setState('error', `Could not reach room ${code}. Check the code and try again.`)
      this.teardown(false)
    }, 12000)

    peer.on('open', () => {
      if (this.closed || this.peer !== peer) return
      const conn = peer.connect(roomCodeToPeerId(code), {
        serialization: 'json',
        reliable: false,
      })
      this.attachConnection(conn)
    })

    peer.on('error', (err) => {
      if (this.closed || this.peer !== peer) return
      if (this.state === 'connected' && this.conn?.open) return
      const errType = (err as { type?: string }).type
      this.clearJoinTimer()
      this.setState('error', this.friendlyError(errType, err.message))
      this.teardown(false)
    })

    peer.on('disconnected', () => {
      if (this.closed || this.peer !== peer || this.state === 'connected' || this.state === 'error') return
      this.clearJoinTimer()
      this.setState('error', 'Lost signaling connection. Try joining again.')
      this.teardown(false)
    })
  }

  send(message: NetMessage) {
    if (!this.conn || !this.conn.open) return
    try {
      this.conn.send(message)
    } catch {
      // Unreliable datachannel sends can fail transiently right before close.
    }
  }

  close() {
    this.closed = true
    this.teardown()
    this.setState('idle')
  }

  private attachConnection(conn: DataConnection) {
    this.conn = conn

    const onOpen = () => {
      if (this.closed || this.conn !== conn) return
      this.clearJoinTimer()
      this.setState('connected', 'Connected')
      this.startPingLoop()
    }

    if (conn.open) onOpen()
    else conn.on('open', onOpen)

    conn.on('data', (data) => {
      if (this.closed || this.conn !== conn || !isNetMessage(data)) return
      this.lastReceivedAt = performance.now()
      if (data.t === 'ping') {
        this.send({ t: 'pong', id: data.id, sentAt: data.sentAt })
        return
      }
      if (data.t === 'pong') {
        const sample = Math.max(1, Math.round(performance.now() - data.sentAt))
        this.rttMs = this.rttMs === null ? sample : Math.round(this.rttMs * 0.65 + sample * 0.35)
        this.callbacks.onPing(this.rttMs)
        return
      }
      this.callbacks.onMessage(data)
    })

    conn.on('close', () => {
      if (this.closed || this.conn !== conn) return
      this.setState('disconnected', 'Opponent disconnected.')
    })

    conn.on('error', (err) => {
      if (this.closed || this.conn !== conn) return
      this.clearJoinTimer()
      const wasConnected = this.state === 'connected'
      this.setState('error', err.message || 'Peer connection error.')
      if (!wasConnected) this.teardown(false)
    })
  }

  // A background tab can answer pings while its game loop is suspended.
  setWaitingForInput(waiting: boolean) {
    this.waitingSince = waiting ? this.waitingSince ?? performance.now() : null
  }

  private startPingLoop() {
    this.stopPingLoop()
    this.lastReceivedAt = performance.now()
    const sendPing = () => {
      if (this.closed) return
      // A vanished tab can leave the data channel open without a close event.
      const now = performance.now()
      if (now - this.lastReceivedAt >= PEER_TIMEOUT_MS) {
        this.setState('disconnected', 'Connection to opponent timed out. Create or join a new room.')
        return
      }
      if (this.waitingSince !== null && now - this.waitingSince >= PEER_TIMEOUT_MS) {
        this.setState('disconnected', 'Opponent stopped responding during the fight. Create or join a new room.')
        return
      }
      this.send({ t: 'ping', id: ++this.pingSeq, sentAt: now })
    }
    sendPing()
    this.pingTimer = window.setInterval(sendPing, PING_INTERVAL_MS)
  }

  private stopPingLoop() {
    this.waitingSince = null
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer)
      this.pingTimer = null
    }
  }

  private clearJoinTimer() {
    if (this.joinTimer !== null) {
      window.clearTimeout(this.joinTimer)
      this.joinTimer = null
    }
  }

  private teardown(resetCode = true) {
    this.stopPingLoop()
    this.clearJoinTimer()
    this.rttMs = null
    // Detach references before close/destroy so synchronous PeerJS events from torn-down instances are ignored.
    const oldConn = this.conn
    this.conn = null
    if (oldConn) {
      try { oldConn.close() } catch { /* ignore */ }
    }
    const oldPeer = this.peer
    this.peer = null
    if (oldPeer) {
      try { oldPeer.destroy() } catch { /* ignore */ }
    }
    if (resetCode) this.code = ''
  }

  private setState(state: RoomState, detail?: string) {
    if (state === 'error' && this.state === 'connected') state = 'disconnected'
    if (state === 'disconnected') {
      this.closed = true
      this.teardown()
    }
    this.state = state
    this.callbacks.onState(state, detail)
  }

  private friendlyError(type?: string, fallback?: string): string {
    if (type === 'peer-unavailable') return `Room ${this.code} was not found. Check the code or ask the host to open a room.`
    if (type === 'network' || type === 'server-error' || type === 'socket-error') {
      return 'Could not reach the signaling server. Check your connection and try again.'
    }
    if (type === 'browser-incompatible') return 'This browser does not support WebRTC peer-to-peer rooms.'
    return fallback || 'Could not establish a peer-to-peer connection.'
  }
}
