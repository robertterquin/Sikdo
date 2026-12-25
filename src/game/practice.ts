import { AIR_ATTACK_LANDING_RECOVERY, activeBellZone, attackPhase, idleInput, liveShot, stepRound, type Direction, type Input, type Round, type Strike } from './combat'
import { fighters, type MoveId } from './moves'
import { packInput, unpackInput } from '../net/rollback'

type Phase = 'parry' | 'strike' | 'retreat' | 'echo' | 'complete'
export type Drill = { phase: Phase; recordedBeforeParry: Strike | null }

export const startDrill = (): Drill => ({ phase: 'parry', recordedBeforeParry: null })

const retreated = (x: number, strike: Strike) => (x - strike.x) * strike.facing <= -32

export function updateDrill(drill: Drill, round: Round): Drill {
  const player = round.player
  if (drill.phase === 'parry') {
    return player.charge ? { phase: 'strike', recordedBeforeParry: player.latestStrike } : drill
  }
  if (drill.phase === 'complete') return drill
  if (!player.charge) {
    return player.echo && retreated(player.x, player.echo) && drill.phase !== 'strike'
      ? { ...drill, phase: 'complete' }
      : startDrill()
  }
  if (drill.phase === 'strike') {
    return player.latestStrike && player.latestStrike !== drill.recordedBeforeParry
      ? { ...drill, phase: 'retreat' }
      : drill
  }
  const phase = player.latestStrike && retreated(player.x, player.latestStrike) ? 'echo' : 'retreat'
  return phase === drill.phase ? drill : { ...drill, phase }
}

export function practiceInput(round: Round, drill: Drill): Input {
  if (drill.phase !== 'parry') return idleInput
  const { player, opponent } = round
  const move = fighters[opponent.name].moves.heavy
  const reach = move.reach + (fighters[player.name].width + fighters[opponent.name].width) / 2
  const distance = Math.abs(opponent.x - player.x)
  return {
    ...idleInput,
    move: distance > reach - 28 ? (player.x < opponent.x ? -1 : 1) : 0,
    attack: distance <= reach && round.elapsed % 98 === 50 ? 'heavy' : null,
  }
}

export type PracticeMode =
  | 'guided'
  | 'stand'
  | 'crouch'
  | 'jump'
  | 'guard'
  | 'guardAfterHit'
  | 'reversal'
  | 'repeat'

export function freePracticeInput(round: Round, mode: Exclude<PracticeMode, 'guided'>, id: MoveId): Input {
  if (mode === 'stand') return idleInput
  if (mode === 'crouch') return { ...idleInput, crouch: true }
  if (mode === 'jump') {
    return { ...idleInput, jump: round.opponent.lift === 0 && round.elapsed % 66 === 10 }
  }
  const activeEcho = round.player.echo && !round.player.echo.contact && round.player.echo.age >= -4
    ? round.player.echo.move : undefined
  const threat = activeBellZone(round.player, 1) ? fighters.Nardo.moves.ability.aftershock
    : liveShot(round.player.projectile)?.move ?? liveShot(round.player.followShot)?.move ?? activeEcho ?? round.player.attack?.move
  if (mode === 'guard') {
    return { ...idleInput, guard: true, crouch: threat?.guard === 'low' }
  }
  if (mode === 'guardAfterHit') {
    const recoveringFromHit =
      round.opponent.stun > 0 ||
      round.opponent.comboHits > 0 ||
      round.opponent.feedback?.kind === 'hit' ||
      round.opponent.feedback?.kind === 'block'
    if (!recoveringFromHit) return idleInput
    return { ...idleInput, guard: true, crouch: threat?.guard === 'low' }
  }
  if (mode === 'reversal') {
    const opp = round.opponent
    // Guard incoming pressure, then fire a crisp frame-1 jab reversal as stun expires.
    if (opp.stun > 1) return { ...idleInput, guard: true, crouch: threat?.guard === 'low' }
    if (opp.stun === 1 || (opp.stun === 0 && opp.feedback && opp.feedback.ticks >= 8 && !opp.attack)) {
      return { ...idleInput, attack: 'light' }
    }
    if (threat) return { ...idleInput, guard: true, crouch: threat.guard === 'low' }
    return idleInput
  }

  const { player, opponent } = round
  const { moves, width } = fighters[opponent.name]
  const attack = moves[id]
  const toward = player.x < opponent.x ? -1 : 1
  const baseReach = attack.shockwave?.radius ?? attack.reach + width / 2
  const reach = baseReach + fighters[player.name].width / 2 + (attack.travel ?? 0)
  const beat = round.elapsed % 100
  const inRange = Math.abs(player.x - opponent.x) <= reach - 15
  if (id === 'air' && opponent.lift > 0) {
    // Trigger on descent so tall jumpers (e.g. Tala on Cloud Terraces) still reach standing rivals cleanly.
    return { ...idleInput, attack: !opponent.attack && opponent.velocity < 0 && opponent.lift <= 135 ? 'light' : null }
  }
  if (!inRange) return { ...idleInput, move: toward }
  if (beat !== 45) return idleInput
  if (id === 'air') return { ...idleInput, jump: true }
  if (id === 'ability') return { ...idleInput, attack: 'ability' }
  if (id === 'special') return { ...idleInput, crouch: true, attack: 'ability' }
  return {
    ...idleInput,
    crouch: id === 'low' || id === 'antiAir',
    move: id === 'forward' ? toward : id === 'back' ? toward === 1 ? -1 : 1 : 0,
    attack: id === 'light' || id === 'low' ? 'light' : 'heavy',
  }
}

export type FrameDataReadout = {
  moveName: string
  startup: number
  active: number
  recovery: number
  age: number
  phase: 'windup' | 'active' | 'recovery' | 'idle'
  advantage: number | null
  contact: string | null
}

/** Computes live Practice-mode startup/active/recovery & frame advantage for the player. */
export function samplePracticeFrameData(round: Round, previous: FrameDataReadout | null): FrameDataReadout | null {
  const { player, opponent } = round
  const attack = player.attack
  const freshFeedback = opponent.feedback && opponent.feedback.ticks >= 11 && !opponent.feedback.echo ? opponent.feedback : null
  const contactLabel = (kind: string, trait?: string) =>
    trait === 'armor' ? 'Armor' : kind === 'hit' ? 'Hit' : kind === 'block' ? 'Block' : 'Parry'

  if (!attack) {
    if (!previous) return null
    // Projectiles and delayed fields can connect after the caster has already finished recovery.
    if (freshFeedback && freshFeedback.moveName === previous.moveName) {
      return {
        ...previous,
        phase: 'idle',
        age: previous.startup + previous.active + previous.recovery,
        advantage: Math.max(0, opponent.stun),
        contact: contactLabel(freshFeedback.kind, freshFeedback.trait),
      }
    }
    return { ...previous, phase: 'idle', age: previous.startup + previous.active + previous.recovery }
  }
  const { move } = attack
  const total = move.startup + move.active + move.recovery
  const phase = attackPhase(attack) ?? 'recovery'
  let advantage: number | null = null
  let contact: string | null = null
  const remaining = attack.airborne
    ? AIR_ATTACK_LANDING_RECOVERY + (attack.parriedPenalty ?? 0)
    : Math.max(0, total - attack.age)
  const continuing = previous?.moveName === move.name && previous.phase !== 'idle' && previous.age <= attack.age
  if (attack.contact && attack.contact !== 'spent') {
    const isArmor = opponent.feedback?.trait === 'armor' && opponent.feedback.ticks >= 10
    advantage = continuing && previous.advantage !== null
      ? previous.advantage
      : Math.max(0, opponent.stun) - remaining
    contact = isArmor ? 'Armor' : contactLabel(attack.contact)
  } else if (freshFeedback && freshFeedback.moveName === move.name) {
    advantage = Math.max(0, opponent.stun) - remaining
    contact = contactLabel(freshFeedback.kind, freshFeedback.trait)
  }

  return {
    moveName: move.name,
    startup: move.startup,
    active: move.active,
    recovery: move.recovery,
    age: Math.min(total, Math.max(0, attack.age)),
    phase,
    advantage,
    contact,
  }
}

export type InputTapeEntry = {
  signature: string
  direction: string
  action: string
  frames: number
}

const MAX_INPUT_TAPE = 8

/** Formats a single combat Input relative to fighter facing into a crisp arcade-notation token. */
export function formatInputToken(input: Input, facing: Direction): { signature: string; direction: string; action: string } | null {
  const forward = input.move !== 0 ? (input.move === facing ? '→' : '←') : ''
  const vertical = input.jump ? '↑' : input.crouch ? '↓' : ''
  const direction = input.dash
    ? (input.dash === facing ? '→→' : '←←')
    : vertical && forward
      ? (vertical === '↓' ? (forward === '→' ? '↘' : '↙') : (forward === '→' ? '↗' : '↖'))
      : vertical || forward

  const actions: string[] = []
  if (input.sukdulan) actions.push('Skl+Hvy')
  else if (input.attack === 'light') actions.push('Lgt')
  else if (input.attack === 'heavy') actions.push('Hvy')
  else if (input.attack === 'ability') actions.push('Skl')
  if (input.guardPressed) actions.push('Parry')
  else if (input.guard) actions.push('Grd')
  if (input.echo) actions.push('Echo')

  const action = actions.join('+')
  if (!direction && !action) return null
  return { signature: `${direction}|${action}`, direction, action }
}

/** Appends or extends the rolling Practice input history tape (bounded to last 8 entries). */
export function pushInputTape(tape: InputTapeEntry[], input: Input, facing: Direction): InputTapeEntry[] {
  const token = formatInputToken(input, facing)
  if (!token) return tape
  const latest = tape[tape.length - 1]
  if (latest && latest.signature === token.signature) {
    latest.frames = Math.min(999, latest.frames + 1)
    return tape
  }
  tape.push({ ...token, frames: 1 })
  if (tape.length > MAX_INPUT_TAPE) tape.splice(0, tape.length - MAX_INPUT_TAPE)
  return tape
}

export const MAX_DUMMY_RECORD_TICKS = 60 * 10

export type DummyRecordingState = {
  mode: 'idle' | 'recording' | 'playing'
  frames: number[]
  cursor: number
}

export function createDummyRecorder(): DummyRecordingState {
  return { mode: 'idle', frames: [], cursor: 0 }
}

export function startDummyRecord(): DummyRecordingState {
  return { mode: 'recording', frames: [], cursor: 0 }
}

export function stopDummyRecord(state: DummyRecordingState): DummyRecordingState {
  return { ...state, mode: 'idle', cursor: 0 }
}

export function recordDummyTick(state: DummyRecordingState, input: Input): { state: DummyRecordingState; finished: boolean } {
  if (state.mode !== 'recording') return { state, finished: false }
  state.frames.push(packInput(input))
  if (state.frames.length >= MAX_DUMMY_RECORD_TICKS) {
    return { state: { ...state, mode: 'idle', cursor: 0 }, finished: true }
  }
  return { state, finished: false }
}

export function toggleDummyPlayback(state: DummyRecordingState): DummyRecordingState {
  if (state.frames.length === 0) return { ...state, mode: 'idle', cursor: 0 }
  if (state.mode === 'playing') return { ...state, mode: 'idle', cursor: 0 }
  return { ...state, mode: 'playing', cursor: 0 }
}

export function sampleDummyPlayback(state: DummyRecordingState): Input {
  if (state.mode !== 'playing' || state.frames.length === 0) return idleInput
  const bits = state.frames[state.cursor]
  state.cursor = (state.cursor + 1) % state.frames.length
  return unpackInput(bits)
}

// The tape runs on simulation ticks, including hitstop. Combat owns the
// pause and buffers attack edges on those ticks in both directions.
export function stepDummyTape(round: Round, tape: DummyRecordingState, input: Input) {
  if (tape.mode === 'recording') {
    const recorded = recordDummyTick(tape, input)
    stepRound(round, idleInput, input)
    return recorded.state
  }
  if (tape.mode === 'playing') stepRound(round, input, sampleDummyPlayback(tape))
  return tape
}
