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
