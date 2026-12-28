import { afterEach, expect, it, vi } from 'vitest'
import { OnlineRoom } from '../src/net/room'

const peer = vi.hoisted(() => ({ on: vi.fn(), destroy: vi.fn() }))
vi.mock('peerjs', () => ({
  default: class {
    on = peer.on
    destroy = peer.destroy
  },
}))

function connect() {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  const handlers = new Map<string, (data?: unknown) => void>()
  const channel = {
    open: true,
    on: (name: string, handler: () => void) => handlers.set(name, handler),
    send: vi.fn(),
    close: vi.fn(() => handlers.get('close')?.()),
  }
  peer.on.mockImplementation((name, handler) => {
    if (name === 'connection') handler(channel)
  })
  const onState = vi.fn()
  const room = new OnlineRoom({ onState, onMessage: vi.fn(), onPing: vi.fn() })
  room.createRoom()
  expect(room.state).toBe('connected')
  return { room, channel, destroy: peer.destroy, onState, emit: (name: string, data?: unknown) => handlers.get(name)?.(data) }
}

afterEach(() => {
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('announces an intentional exit before tearing down the channel', () => {
  const { room, channel } = connect()
  channel.send.mockClear()
  room.close()
  room.close()
  expect(channel.send).toHaveBeenCalledExactlyOnceWith({ t: 'leave' })
  expect(channel.send.mock.invocationCallOrder.at(-1)).toBeLessThan(channel.close.mock.invocationCallOrder[0])
})

it('returns to the lobby immediately on peer departure even without a channel close event', () => {
  const { room, emit, onState, destroy } = connect()
  emit('data', { t: 'leave' })
  expect(room.state).toBe('disconnected')
  expect(onState).toHaveBeenLastCalledWith('disconnected', 'Opponent left the room.')
  emit('close')
  vi.advanceTimersByTime(15000)
  expect(destroy).toHaveBeenCalledOnce()
})

it('ends a silent room even if the channel never signals close', () => {
  const { room, channel, destroy, onState } = connect()
  vi.advanceTimersByTime(11999)
  expect(room.state).toBe('connected')
  vi.advanceTimersByTime(1)
  expect(onState).toHaveBeenLastCalledWith('disconnected', expect.stringContaining('timed out'))
  expect(channel.close).toHaveBeenCalledOnce()
  expect(destroy).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('keeps a room alive through idle menus, missed pings, and resumed combat', () => {
  const { room, emit } = connect()
  for (const message of [{ t: 'ping', id: 1, sentAt: 0 }, { t: 'in', matchId: 1, attempt: 1, f: 0, bits: [0], ack: 0 }]) {
    vi.advanceTimersByTime(10500)
    emit('data', message)
  }
  vi.advanceTimersByTime(10500)
  expect(room.state).toBe('connected')
  room.close()
  vi.advanceTimersByTime(15000)
  expect(room.state).toBe('idle')
  expect(vi.getTimerCount()).toBe(0)
})

it.each(['close', 'error'])('ends a connected duel immediately on channel %s', event => {
  const { room, emit, destroy, onState } = connect()
  emit(event, new Error('Lost connection'))
  emit('close')
  vi.advanceTimersByTime(15000)
  expect(room.state).toBe('disconnected')
  expect(destroy).toHaveBeenCalledOnce()
  expect(onState.mock.calls.filter(([state]) => state === 'disconnected')).toHaveLength(1)
})

it('ends a stalled fight even while the opponent still answers pings', () => {
  const { room, emit, onState } = connect()
  room.setWaitingForInput(true)
  vi.advanceTimersByTime(10500)
  emit('data', { t: 'ping', id: 1, sentAt: 0 })
  room.setWaitingForInput(true)
  vi.advanceTimersByTime(1500)
  expect(onState).toHaveBeenLastCalledWith('disconnected', expect.stringContaining('stopped responding'))
  expect(vi.getTimerCount()).toBe(0)
})

it('clears a brief input stall when the simulation resumes', () => {
  const { room, emit } = connect()
  for (let i = 0; i < 3; i++) {
    room.setWaitingForInput(true)
    vi.advanceTimersByTime(6000)
    room.setWaitingForInput(false)
    emit('data', { t: 'ping', id: i, sentAt: 0 })
    vi.advanceTimersByTime(1500)
  }
  expect(room.state).toBe('connected')
  room.close()
})

it('ignores stale peer errors after recreating a room and preserves specific create errors over disconnect', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  const peerHandlers: Map<string, (arg?: unknown) => void>[] = []
  peer.on.mockImplementation((name, handler) => {
    const current = peerHandlers[peerHandlers.length - 1]
    current?.set(name, handler)
  })
  const origDestroy = peer.destroy
  peer.destroy.mockImplementation(() => {
    // PeerJS emits 'disconnected' synchronously inside destroy().
    peerHandlers[peerHandlers.length - 1]?.get('disconnected')?.()
  })
  const onState = vi.fn()
  const room = new OnlineRoom({ onState, onMessage: vi.fn(), onPing: vi.fn() })
  peerHandlers.push(new Map())
  room.createRoom('ABCDEF')
  // Fatal signaling error followed synchronously by disconnected must keep the specific error text.
  peerHandlers[0].get('error')?.({ type: 'browser-incompatible', message: 'no webrtc' })
  peerHandlers[0].get('disconnected')?.()
  expect(onState).toHaveBeenLastCalledWith('error', expect.stringContaining('WebRTC'))
  // Recreating the room detaches peer 0 so late events from peer 0 never kill peer 1.
  peerHandlers.push(new Map())
  room.createRoom('GHIJKL')
  peerHandlers[1].get('open')?.()
  expect(room.state).toBe('waiting')
  peerHandlers[0].get('error')?.({ type: 'network', message: 'late' })
  expect(room.state).toBe('waiting')
  peer.destroy = origDestroy
  room.close()
})

it('keeps a live connected WebRTC duel alive when the PeerJS signaling socket emits an error', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  const peerHandlers = new Map<string, (arg?: unknown) => void>()
  const connHandlers = new Map<string, (arg?: unknown) => void>()
  const channel = {
    open: true,
    on: (name: string, handler: () => void) => connHandlers.set(name, handler),
    send: vi.fn(),
    close: vi.fn(),
  }
  peer.on.mockImplementation((name, handler) => {
    peerHandlers.set(name, handler)
    if (name === 'connection') handler(channel)
  })
  const onState = vi.fn()
  const room = new OnlineRoom({ onState, onMessage: vi.fn(), onPing: vi.fn() })
  room.createRoom('ABCDEF')
  expect(room.state).toBe('connected')

  // Transient signaling server socket error must NOT tear down the active WebRTC match.
  peerHandlers.get('error')?.({ type: 'network', message: 'Lost signaling socket' })
  expect(room.state).toBe('connected')
  expect(peer.destroy).not.toHaveBeenCalled()
  room.close()
})

it('does not let incomplete packets postpone the lost connection timeout', () => {
  const { room, emit } = connect()
  vi.advanceTimersByTime(10500)
  emit('data', { t: 'in', matchId: 1 })
  emit('data', { t: 'pong' })
  vi.advanceTimersByTime(1500)
  expect(room.state).toBe('disconnected')
})
