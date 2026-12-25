import {
  idleInput,
  stepRound,
  type Direction,
  type Fighter,
  type Input,
  type Round,
  type Strike,
} from '../game/combat'

import { collectExchanges, sampleExchange, type Exchange } from '../game/exchanges'

export type PlayerSlot = 0 | 1

export type InputBundle = {
  frame: number
  bits: number[]
  ack: number
}

export type RollbackOptions = {
  inputDelay?: number
  maxRollback?: number
  historySize?: number
}

export type RollbackStepResult = {
  exchanges: Exchange[]
  advanced: boolean
  waitingForPeer: boolean
  rolledBackFrames: number
  frame: number
  round: Round
}

const ATTACK_TO_BITS: Record<NonNullable<Input['attack']>, number> = {
  light: 1,
  heavy: 2,
  ability: 3,
}

const BITS_TO_ATTACK: readonly Input['attack'][] = [null, 'light', 'heavy', 'ability']

function packDir(value: Direction | 0): number {
  return value === 1 ? 1 : value === -1 ? 2 : 0
}

function unpackDir(bits: number): Direction | 0 {
  return bits === 1 ? 1 : bits === 2 ? -1 : 0
}

export const IDLE_PACKED = 0

export function packInput(input: Input): number {
  let bits = 0
  bits |= packDir(input.move)
  bits |= packDir(input.dash) << 2
  if (input.jump) bits |= 1 << 4
  if (input.crouch) bits |= 1 << 5
  if (input.guard) bits |= 1 << 6
  if (input.guardPressed) bits |= 1 << 7
  if (input.attack) bits |= ATTACK_TO_BITS[input.attack] << 8
  if (input.echo) bits |= 1 << 10
  if (input.sukdulan) bits |= 1 << 11
  return bits
}

export function unpackInput(bits: number): Input {
  if (bits === 0) return { ...idleInput }
  return {
    move: unpackDir(bits & 0b11),
    dash: unpackDir((bits >> 2) & 0b11),
    jump: Boolean(bits & (1 << 4)),
    crouch: Boolean(bits & (1 << 5)),
    guard: Boolean(bits & (1 << 6)),
    guardPressed: Boolean(bits & (1 << 7)),
    attack: BITS_TO_ATTACK[(bits >> 8) & 0b11] ?? null,
    ...(bits & (1 << 11) ? { sukdulan: true } : {}),
    echo: Boolean(bits & (1 << 10)),
  }
}

// Predict held movement/guard states while clearing one-shot triggers (attack, jump, dash, parry, echo).
const HELD_MASK = 0b11 | (1 << 5) | (1 << 6)

export function predictRemoteInput(lastConfirmedPacked: number): number {
  return lastConfirmedPacked & HELD_MASK
}

function cloneStrike(strike: Strike | null): Strike | null {
  if (!strike) return null
  return {
    move: strike.move,
    x: strike.x,
    facing: strike.facing,
    airborne: strike.airborne ? { ...strike.airborne } : undefined,
  }
}

function cloneActiveStrike(strike: Fighter['attack']): Fighter['attack'] {
  if (!strike) return null
  return {
    ...strike,
    airborne: strike.airborne ? { ...strike.airborne } : undefined,
  }
}

function cloneFighter(fighter: Fighter): Fighter {
  return {
    ...fighter,
    footwork: fighter.footwork ? { ...fighter.footwork } : null,
    dash: fighter.dash ? { ...fighter.dash } : null,
    evadeOrigin: fighter.evadeOrigin ? { ...fighter.evadeOrigin } : undefined,
    attack: cloneActiveStrike(fighter.attack),
    bufferedAttack: fighter.bufferedAttack ? { ...fighter.bufferedAttack } : null,
    projectile: fighter.projectile ? { ...fighter.projectile } : null,
    followShot: fighter.followShot ? { ...fighter.followShot } : null,
    thrown: fighter.thrown ? { ...fighter.thrown } : null,
    latestStrike: cloneStrike(fighter.latestStrike),
    attackPattern: fighter.attackPattern ? { ...fighter.attackPattern } : null,
    echo: cloneActiveStrike(fighter.echo),
    feedback: fighter.feedback ? { ...fighter.feedback } : null,
  }
}

export function cloneRound(round: Round): Round {
  return {
    player: cloneFighter(round.player),
    opponent: cloneFighter(round.opponent),
    practice: round.practice,
    twistStage: round.twistStage ?? null,
    elapsed: round.elapsed,
    hitstop: round.hitstop,
    clash: round.clash ? { ...round.clash } : null,
    wallBounce: round.wallBounce ? { ...round.wallBounce } : null,
    result: round.result ? { ...round.result } : null,
  }
}

export class RollbackSession {
  readonly localSlot: PlayerSlot
  readonly inputDelay: number
  readonly maxRollback: number
  readonly historySize: number
  round: Round
  frame = 0
  remoteConfirmedFrame = -1
  remoteLatestFrame = -1
  totalRollbacks = 0

  private resultFrame: number | null = null

  get resultConfirmed(): boolean {
    return this.resultFrame !== null && this.resultFrame <= this.confirmedFrame
  }

  // A peer can still need the deciding input after we stop ticking.
  resultRetry(ack: number): InputBundle | null {
    return this.resultConfirmed && ack < this.resultFrame! ? this.latestLocalBundle() : null
  }

  private stalledChord = false
  private confirmedFrame = -1
  private peerAck = -1
  private readonly recoverySize: number
  private pendingRollbackFrame: number | null = null
  private localInputs = new Map<number, number>()
  private remoteInputs = new Map<number, number>()
  private predictedRemoteInputs = new Map<number, number>()
  private exchanges = new Map<number, Exchange[]>()
  private snapshots = new Map<number, Round>()

  constructor(initialRound: Round, localSlot: PlayerSlot, options: RollbackOptions = {}) {
    this.round = cloneRound(initialRound)
    this.localSlot = localSlot
    this.inputDelay = Math.max(0, options.inputDelay ?? 2)
    this.maxRollback = Math.max(1, options.maxRollback ?? 12)
    this.historySize = Math.max(2, options.historySize ?? 8)
    // Both peers can advance to their prediction limits before they stall.
    this.recoverySize = Math.max(this.historySize, 2 * (this.maxRollback + this.inputDelay + 1) + 1)
    this.peerAck = this.inputDelay - 1

    for (let f = 0; f < this.inputDelay; f++) {
      this.localInputs.set(f, IDLE_PACKED)
      this.remoteInputs.set(f, IDLE_PACKED)
    }
    this.remoteConfirmedFrame = this.inputDelay - 1
    this.remoteLatestFrame = this.inputDelay - 1
  }

  submitLocalInput(input: Input): InputBundle {
    const targetFrame = this.frame + this.inputDelay
    // Repeated sends while stalled must agree with the first copy the peer saw.
    const submitted = this.localInputs.get(targetFrame)
    if (submitted === undefined) {
      const next = this.stalledChord ? { ...input, sukdulan: true } : input
      this.localInputs.set(targetFrame, packInput(next))
      this.stalledChord = false
    } else if (input.sukdulan && !(submitted & (1 << 11))) {
      // Keep confirmed data immutable. Carry a late edge to the first unsent frame.
      this.stalledChord = true
    }
    this.localInputs.delete(targetFrame - this.recoverySize - 1)
    return this.buildBundle(targetFrame)
  }

  latestLocalBundle(): InputBundle {
    const targetFrame = Math.max(0, this.frame + this.inputDelay - 1)
    return this.buildBundle(targetFrame)
  }

  private buildBundle(latestFrame: number): InputBundle {
    const bits: number[] = []
    // Expand only while the other player is missing earlier inputs.
    const count = Math.min(this.recoverySize, Math.max(this.historySize, latestFrame - this.peerAck))
    for (let offset = 0; offset < count; offset++) {
      const f = latestFrame - offset
      if (f < 0) break
      bits.push(this.localInputs.get(f) ?? IDLE_PACKED)
    }
    return {
      frame: latestFrame,
      bits,
      ack: this.remoteConfirmedFrame,
    }
  }

  receiveRemoteBundle(bundle: InputBundle) {
    if (!Number.isInteger(bundle.frame) || bundle.frame < 0 || !Array.isArray(bundle.bits)) return
    if (Number.isInteger(bundle.ack) && bundle.ack <= this.frame + this.inputDelay) {
      this.peerAck = Math.max(this.peerAck, bundle.ack)
    }
    if (bundle.frame > this.remoteLatestFrame) {
      this.remoteLatestFrame = bundle.frame
    }

    for (let offset = 0; offset < bundle.bits.length; offset++) {
      const f = bundle.frame - offset
      if (f < 0 || f <= this.confirmedFrame) break
      if (this.remoteInputs.has(f)) continue
      const packed = bundle.bits[offset] & 0xfff
      this.remoteInputs.set(f, packed)
      if (f < this.frame) {
        const predicted = this.predictedRemoteInputs.get(f)
        if (predicted !== undefined && predicted !== packed) {
          this.pendingRollbackFrame = this.pendingRollbackFrame === null
            ? f
            : Math.min(this.pendingRollbackFrame, f)
        }
      }
    }

    while (this.remoteInputs.has(this.remoteConfirmedFrame + 1)) {
      this.remoteConfirmedFrame++
    }
  }

  frameAdvantage(): number {
    const estimatedRemoteFrame = Math.max(0, this.remoteLatestFrame - this.inputDelay)
    return this.frame - estimatedRemoteFrame
  }

  step(): RollbackStepResult {
    let rolledBackFrames = 0

    if (this.pendingRollbackFrame !== null) {
      const start = this.pendingRollbackFrame
      this.pendingRollbackFrame = null
      const snapshot = this.snapshots.get(start)
      if (snapshot) {
        this.round = cloneRound(snapshot)
        if (!snapshot.result) this.resultFrame = null
        for (let f = start; f < this.frame; f++) {
          this.snapshots.set(f, cloneRound(this.round))
          this.simulateFrame(f)
        }
        rolledBackFrames = this.frame - start
        this.totalRollbacks++
      }
    }

    if (this.frame - this.remoteConfirmedFrame > this.maxRollback) {
      return {
        exchanges: [],
        advanced: false,
        waitingForPeer: true,
        rolledBackFrames,
        frame: this.frame,
        round: this.round,
      }
    }

    this.snapshots.set(this.frame, cloneRound(this.round))
    this.simulateFrame(this.frame)
    this.frame++
    const exchanges = this.pruneConfirmed()

    return {
      exchanges,
      advanced: true,
      waitingForPeer: false,
      rolledBackFrames,
      frame: this.frame,
      round: this.round,
    }
  }

  private resolveRemotePacked(f: number): number {
    const confirmed = this.remoteInputs.get(f)
    if (confirmed !== undefined) {
      this.predictedRemoteInputs.set(f, confirmed)
      return confirmed
    }
    const base = this.remoteConfirmedFrame >= 0
      ? this.remoteInputs.get(this.remoteConfirmedFrame) ?? IDLE_PACKED
      : IDLE_PACKED
    const predicted = predictRemoteInput(base)
    this.predictedRemoteInputs.set(f, predicted)
    return predicted
  }

  private simulateFrame(f: number) {
    const localPacked = this.localInputs.get(f) ?? IDLE_PACKED
    const remotePacked = this.resolveRemotePacked(f)
    const p1Packed = this.localSlot === 0 ? localPacked : remotePacked
    const p2Packed = this.localSlot === 0 ? remotePacked : localPacked
    const before = [sampleExchange(this.round.player), sampleExchange(this.round.opponent)]
    stepRound(this.round, unpackInput(p1Packed), unpackInput(p2Packed))
    const events = collectExchanges(this.round, before)
    if (events.length) this.exchanges.set(f, events)
    else this.exchanges.delete(f)
    if (this.round.result && this.resultFrame === null) this.resultFrame = f
  }

  private pruneConfirmed() {
    const newConfirmed = Math.min(this.frame - 1, this.remoteConfirmedFrame)
    const confirmed: Exchange[] = []
    if (newConfirmed <= this.confirmedFrame) return confirmed
    for (let f = this.confirmedFrame + 1; f <= newConfirmed; f++) {
      const events = this.exchanges.get(f)
      if (events) confirmed.push(...events)
      this.exchanges.delete(f)
    }
    for (let f = Math.max(0, this.confirmedFrame); f < newConfirmed; f++) {
      this.snapshots.delete(f)
      this.predictedRemoteInputs.delete(f)
      this.remoteInputs.delete(f)
    }
    this.confirmedFrame = newConfirmed
    return confirmed
  }
}
