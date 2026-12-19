import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound, type Input } from '../src/game/combat'
import { fighters } from '../src/game/moves'
import {
  cloneRound,
  packInput,
  predictRemoteInput,
  RollbackSession,
  unpackInput,
  type InputBundle,
} from '../src/net/rollback'

describe('input packing and prediction', () => {
  it('round-trips every input field losslessly through 12-bit packing', () => {
    const samples: Input[] = [
      idleInput,
      { ...idleInput, attack: 'ability', sukdulan: true },
      { move: 1, dash: 0, jump: true, crouch: false, guard: false, guardPressed: false, attack: 'light', echo: false },
      { move: -1, dash: -1, jump: false, crouch: true, guard: true, guardPressed: true, attack: 'heavy', echo: true },
      { move: 0, dash: 1, jump: false, crouch: false, guard: true, guardPressed: false, attack: 'ability', echo: false },
    ]
    for (const input of samples) {
      expect(unpackInput(packInput(input))).toEqual(input)
    }
  })

  it('predicts continuous movement/guard while stripping one-shot action edges', () => {
    const packed = packInput({
      move: -1,
      dash: -1,
      jump: true,
      crouch: true,
      guard: true,
      guardPressed: true,
      attack: 'heavy',
      echo: true,
      sukdulan: true,
    })
    const predicted = unpackInput(predictRemoteInput(packed))
    expect(predicted).toEqual({
      move: -1,
      dash: 0,
      jump: false,
      crouch: true,
      guard: true,
      guardPressed: false,
      attack: null,
      echo: false,
    })
  })

  it('clones round state deeply while preserving static move references', () => {
    const round = createRound('Lira', false, 'Dangal')
    stepRound(round, { ...idleInput, attack: 'ability' }, idleInput)
    const cloned = cloneRound(round)
    expect(cloned).toEqual(round)
    expect(cloned.player).not.toBe(round.player)
    expect(cloned.player.attack).not.toBe(round.player.attack)
    // Static move identity is preserved so ability audio cues keep working after rollback.
    expect(cloned.player.attack?.move).toBe(fighters.Lira.moves.ability)
  })
})

describe('RollbackSession determinism under latency and packet loss', () => {
  it('converges to bit-identical state across two peers with simulated 5-frame lag and dropped packets', () => {
    const initial = createRound('Lira', false, 'Dangal')
    const host = new RollbackSession(initial, 0, { inputDelay: 2, maxRollback: 12, historySize: 8 })
    const guest = new RollbackSession(initial, 1, { inputDelay: 2, maxRollback: 12, historySize: 8 })
    const reference = createRound('Lira', false, 'Dangal')

    const toGuest: { deliverAt: number; bundle: InputBundle }[] = []
    const toHost: { deliverAt: number; bundle: InputBundle }[] = []
    const hostHistory = new Map<number, Input>()
    const guestHistory = new Map<number, Input>()
    hostHistory.set(0, idleInput)
    hostHistory.set(1, idleInput)
    guestHistory.set(0, idleInput)
    guestHistory.set(1, idleInput)

    const p1Script = (t: number): Input => ({
      ...idleInput,
      move: t < 25 ? 1 : t < 40 ? -1 : 1,
      attack: t === 14 ? 'light' : t === 28 ? 'heavy' : null,
      jump: t === 35,
    })
    const p2Script = (t: number): Input => ({
      ...idleInput,
      move: t < 20 ? -1 : 0,
      guard: t >= 12 && t <= 22,
      guardPressed: t === 12,
      attack: t === 26 ? 'light' : t === 42 ? 'ability' : null,
    })

    for (let tick = 0; tick < 70; tick++) {
      // Deliver packets scheduled for this tick
      for (let i = toGuest.length - 1; i >= 0; i--) {
        if (toGuest[i].deliverAt <= tick) {
          guest.receiveRemoteBundle(toGuest[i].bundle)
          toGuest.splice(i, 1)
        }
      }
      for (let i = toHost.length - 1; i >= 0; i--) {
        if (toHost[i].deliverAt <= tick) {
          host.receiveRemoteBundle(toHost[i].bundle)
          toHost.splice(i, 1)
        }
      }

      const p1In = p1Script(tick)
      const p2In = p2Script(tick)
      const b1 = host.submitLocalInput(p1In)
      const b2 = guest.submitLocalInput(p2In)
      hostHistory.set(b1.frame, p1In)
      guestHistory.set(b2.frame, p2In)

      // Drop every 4th packet to verify redundant history self-heals completely!
      if (tick % 4 !== 1) toGuest.push({ deliverAt: tick + 5, bundle: b1 })
      if (tick % 4 !== 2) toHost.push({ deliverAt: tick + 5, bundle: b2 })

      host.step()
      guest.step()
    }

    // Flush remaining in-flight packets and step once more so both converge completely.
    for (const pkt of toGuest) guest.receiveRemoteBundle(pkt.bundle)
    for (const pkt of toHost) host.receiveRemoteBundle(pkt.bundle)
    guest.receiveRemoteBundle(host.latestLocalBundle())
    host.receiveRemoteBundle(guest.latestLocalBundle())
    host.step()
    guest.step()

    // Simulate ground-truth offline reference for the exact same frame count
    for (let f = 0; f < host.frame; f++) {
      stepRound(reference, hostHistory.get(f) ?? idleInput, guestHistory.get(f) ?? idleInput)
    }

    expect(host.totalRollbacks).toBeGreaterThan(0)
    expect(guest.totalRollbacks).toBeGreaterThan(0)
    expect(host.round).toEqual(guest.round)
    expect(host.round).toEqual(reference)
  })

  it.each([8, 10, 40])('recovers the original inputs after %i consecutive missing packets', lost => {
    const initial = createRound('Lira', false, 'Dangal')
    const a = new RollbackSession(initial, 0)
    const b = new RollbackSession(initial, 1)
    const reference = cloneRound(initial)
    const input = (frame: number): Input => ({ ...idleInput, move: frame < 35 ? 1 : 0, jump: frame === 20 })
    for (let tick = 0; tick < 180; tick++) {
      const outgoing = a.submitLocalInput(input(a.frame))
      const reply = b.submitLocalInput(idleInput)
      if (tick < 20 || tick >= 20 + lost) b.receiveRemoteBundle(outgoing)
      a.receiveRemoteBundle(reply)
      a.step()
      b.step()
    }
    expect(b.frame).toBeGreaterThan(100)
    expect(a.latestLocalBundle().bits.length).toBe(a.historySize)
    for (let f = 0; f < b.frame; f++) {
      stepRound(reference, f < a.inputDelay ? idleInput : input(f - a.inputDelay), idleInput)
    }
    expect(b.round).toEqual(reference)
  })

  it('keeps an already sent action stable when a frame stalls', () => {
    const session = new RollbackSession(createRound('Sela'), 0)
    const first = session.submitLocalInput({ ...idleInput, attack: 'light' })
    expect(session.submitLocalInput(idleInput)).toEqual(first)
  })

  it('pauses advancement instead of desyncing when remote exceeds maxRollback', () => {
    const initial = createRound('Sela', false, 'Ines')
    const session = new RollbackSession(initial, 0, { inputDelay: 2, maxRollback: 4 })

    let stalled = false
    for (let t = 0; t < 12; t++) {
      session.submitLocalInput({ ...idleInput, move: 1 })
      const result = session.step()
      if (result.waitingForPeer) {
        stalled = true
        expect(result.advanced).toBe(false)
        break
      }
    }
    expect(stalled).toBe(true)
  })
})

it('preserves one late Sukdulan across resends without rewriting sent frames', () => {
  const session = new RollbackSession(createRound('Mina'), 0)
  const original = session.submitLocalInput(idleInput)
  expect(session.submitLocalInput({ ...idleInput, sukdulan: true })).toEqual(original)
  session.step()
  expect(unpackInput(session.submitLocalInput(idleInput).bits[0]).sukdulan).toBe(true)
  session.step()
  expect(unpackInput(session.submitLocalInput(idleInput).bits[0]).sukdulan).toBeFalsy()
})

describe('online round confirmation', () => {
  it.each([true, false])('waits for the last defense before a knockout (parry %s)', parry => {
    const seed = createRound('Lira', false, 'Dangal')
    seed.player.x = 447
    seed.opponent.x = 553
    seed.opponent.health = 7
    const host = new RollbackSession(seed, 0)
    const guest = new RollbackSession(seed, 1)
    for (let t = 0; t <= 13; t++) {
      guest.receiveRemoteBundle(host.submitLocalInput(t ? idleInput : { ...idleInput, attack: 'light' }))
      const answer = guest.submitLocalInput(parry && t >= 5
        ? { ...idleInput, guard: true, guardPressed: t === 5 } : idleInput)
      if (t < 5 || t === 13) host.receiveRemoteBundle(answer)
      expect(host.resultConfirmed).toBe(false)
      host.step()
      guest.step()
      if (t === 11) {
        expect(host.round.result?.reason).toBe('knockout')
        expect(host.round.hitstop).toBe(0)
      }
    }
    expect(host.round.result).toEqual(guest.round.result)
    expect(host.resultConfirmed).toBe(!parry)
    expect(host.round.opponent.health).toBe(parry ? 7 : 0)
  })

  it('recovers a lost final timeout packet even after one peer has stopped', () => {
    const seed = createRound('Lira')
    seed.elapsed = 60 * 60 - 1
    const host = new RollbackSession(seed, 0, { inputDelay: 0 })
    const guest = new RollbackSession(seed, 1, { inputDelay: 0 })
    host.submitLocalInput(idleInput)
    host.receiveRemoteBundle(guest.submitLocalInput(idleInput))
    host.step()
    guest.step()
    expect(host.resultConfirmed).toBe(true)
    expect(guest.resultConfirmed).toBe(false)
    const retry = host.resultRetry(guest.remoteConfirmedFrame)!
    guest.receiveRemoteBundle(retry)
    guest.step()
    expect(guest.resultConfirmed).toBe(true)
    expect(guest.round.result).toEqual(host.round.result)
    expect(guest.resultRetry(retry.ack)).toBeNull()
  })
})

it.each([true, false])('emits each confirmed exchange once after rollback (parry %s)', parry => {
  const seed = createRound('Lira', false, 'Dangal')
  seed.player.x = 447
  seed.opponent.x = 553
  const host = new RollbackSession(seed, 0)
  const guest = new RollbackSession(seed, 1)
  const events = []
  for (let t = 0; t < 18; t++) {
    guest.receiveRemoteBundle(host.submitLocalInput(t ? idleInput : { ...idleInput, attack: 'light' }))
    const packet = guest.submitLocalInput(parry && t === 5
      ? { ...idleInput, guard: true, guardPressed: true }
      : t === 7 ? { ...idleInput, move: 1 } : idleInput)
    if (t < (parry ? 5 : 7) || t >= 11) host.receiveRemoteBundle(packet)
    const step = host.step()
    if (parry && t < 11) expect(step.exchanges).toEqual([])
    events.push(...step.exchanges)
    guest.step()
  }
  expect(host.totalRollbacks).toBeGreaterThan(0)
  expect(events).toHaveLength(1)
  expect(events[0]).toMatchObject({
    slot: 1, damage: parry ? 0 : 7, comboHits: 1, feedback: { kind: parry ? 'parry' : 'hit' },
  })
  expect(host.round.opponent.health).toBe(parry ? 100 : 93)
})
