import type { Duelist, Fighter } from './combat'
import { rushTiming } from '../expansion/skills'
import { echoPlus } from './passives'

export function echoReady(f: Fighter) {
  return f.charge && !!f.latestStrike && !f.echo
}

export function skillCue(f: Duelist) {
  const attack = f.attack
  const action = attack?.move.technique
  // The toss stays alive during startup for chord cancellation, but the player
  // has already chosen a follow-up. Do not prompt a second time.
  if (f.tossAge !== undefined && action !== 'volley' && action !== 'spike') {
    return f.tossAge < 20 ? 'Volley' : 'Spike'
  }
  if (f.lidCooldown) return 'Lid · ' + (f.lidCooldown / 60).toFixed(1) + 's'
  if (f.projectile?.move.technique === 'roll') return f.projectile.pass ? 'Returning' : 'Rolling'
  if (attack && action === 'rush') {
    if (attack.age >= rushTiming.brakeFrom && attack.age <= rushTiming.brakeThrough) return 'Brake'
    if (Math.abs(f.x - attack.x) >= rushTiming.fullSteamDistance) return 'Full Steam'
  }
  if (f.passiveTicks) {
    if (f.name === 'Pio') return 'Air kick+'
    if (f.name === 'Maya' && action !== 'extendedThrust') return 'Tiklop+'
    if (f.name === 'Nena' && action !== 'catchMid') return 'Firm Grip'
  }
  return ''
}

export function echoLabel(f: Duelist) {
  if (!f.echo && !f.charge) return skillCue(f) || 'Echo empty'
  if (f.echo) return echoPlus(f.name, f.echo.move) ? 'Echo+ live' : 'Echo live'
  if (!f.latestStrike) return 'Strike first'
  if (f.echoQueuedUntil !== undefined) return 'Echo queued'
  const m = f.latestStrike.move
  return (echoPlus(f.name, m) ? 'Echo+ ' : 'Echo ') + (m.guard === 'overhead' ? 'high' : m.guard)
}

/** Derive from simulation ticks so hitstop, rollback and replay all hold the same expression. */
export function portraitExpression(fighter: Fighter, reduced: boolean) {
  if (reduced) return 'focus'
  const { feedback, attack } = fighter
  if (fighter.health <= 0 || feedback?.kind === 'hit' || feedback?.trait === 'guardBreak') return 'wince'
  if (feedback?.kind === 'parry' || feedback?.trait === 'clash') return 'effort'
  // Include the last instant of anticipation and first beats of recovery for fast jabs.
  if (attack && attack.age >= attack.move.startup - 3 &&
      attack.age < attack.move.startup + attack.move.active + 4) return 'effort'
  return 'focus'
}

export type DamageTrail = {
  current: number
  trail: number
  hold: number
}

export type ComboState = {
  count: number
  damage: number
  active: boolean
  echo: boolean
  linger: number
  hitSeq: number
}

export type CalloutKind = 'deflect' | 'parry' | 'counter' | 'echo' | 'block' | 'guardBreak' | 'armor' | 'counterStance' | 'pull' | 'echoGrant' | 'clash' | 'throwTech' | 'wallBounce'

export type CalloutState = {
  kind: CalloutKind | null
  label: string
  remaining: number
  seq: number
}

const TRAIL_HOLD_SECONDS = .34
const TRAIL_DRAIN_PER_SECOND = 48
const COMBO_LINGER_SECONDS = 1.25

export const CALLOUT_LABELS: Record<CalloutKind, string> = {
  deflect: 'BUKÁS!',
  parry: 'SALAG!',
  counter: 'COUNTER!',
  echo: 'ALINGAWNGAW!',
  block: 'BLOCKED',
  guardBreak: 'GUARD BREAK!',
  armor: 'IRON ARMOR',
  counterStance: 'BALIK-SIKDO!',
  pull: 'SNARED!',
  echoGrant: '+ECHO',
  clash: 'PINGKIAN!',
  throwTech: 'KAWALA!',
  wallBounce: 'WALL SLAM!',
}

export const CALLOUT_DURATIONS: Record<CalloutKind, number> = {
  deflect: .95,
  parry: .95,
  counter: .85,
  echo: 1.05,
  block: .48,
  guardBreak: 1.0,
  armor: .75,
  counterStance: 1.05,
  pull: .75,
  echoGrant: .85,
  clash: .9,
  throwTech: .85,
  wallBounce: .85,
}

export function createDamageTrail(health = 100): DamageTrail {
  return { current: health, trail: health, hold: 0 }
}

export function resetDamageTrail(state: DamageTrail, health = 100) {
  state.current = health
  state.trail = health
  state.hold = 0
}

/** Updates a fighting-game delayed health-bar trail: holds briefly on impact, then drains smoothly. */
export function updateDamageTrail(state: DamageTrail, health: number, dtSeconds: number, reduced: boolean) {
  if (reduced || health >= state.current) {
    state.current = health
    if (reduced || health > state.trail) {
      state.trail = health
      state.hold = 0
    }
  } else {
    state.current = health
    state.hold = TRAIL_HOLD_SECONDS
  }

  if (state.trail > state.current) {
    const drainDt = Math.max(0, dtSeconds - state.hold)
    state.hold = Math.max(0, state.hold - dtSeconds)
    if (drainDt > 0) {
      state.trail = Math.max(state.current, state.trail - TRAIL_DRAIN_PER_SECOND * drainDt)
    }
  }
}

export function createComboState(): ComboState {
  return { count: 0, damage: 0, active: false, echo: false, linger: 0, hitSeq: 0 }
}

export function resetComboState(state: ComboState) {
  state.count = 0
  state.damage = 0
  state.active = false
  state.echo = false
  state.linger = 0
}

/** Records a landed hit onto the defender, tracking hit count, total combo damage, and Echo involvement. */
export function recordComboHit(state: ComboState, damage: number, viaEcho: boolean) {
  const dealt = Math.max(0, Math.round(damage))
  if (!state.active) {
    state.count = 1
    state.damage = dealt
    state.echo = viaEcho
    state.active = true
  } else {
    state.count += 1
    state.damage += dealt
    if (viaEcho) state.echo = true
  }
  state.linger = COMBO_LINGER_SECONDS
  state.hitSeq += 1
}

/** Ends an active chain once the defender leaves hitstun, then counts down the display linger. */
export function updateComboState(state: ComboState, defenderInHitstun: boolean, dtSeconds: number) {
  if (!defenderInHitstun) state.active = false
  if (!state.active && state.linger > 0) {
    state.linger = Math.max(0, state.linger - dtSeconds)
    if (state.linger === 0) {
      state.count = 0
      state.damage = 0
      state.echo = false
    }
  }
}

export function createCalloutState(): CalloutState {
  return { kind: null, label: '', remaining: 0, seq: 0 }
}

export function resetCalloutState(state: CalloutState) {
  state.kind = null
  state.label = ''
  state.remaining = 0
}

const CALLOUT_PRIORITY: Record<CalloutKind, number> = {
  block: 1,
  pull: 2,
  armor: 2,
  echoGrant: 2,
  counter: 2,
  echo: 3,
  wallBounce: 3,
  guardBreak: 4,
  deflect: 4,
  parry: 4,
  clash: 4,
  throwTech: 4,
  counterStance: 5,
}

export function triggerCallout(state: CalloutState, kind: CalloutKind) {
  if (state.kind && state.remaining > .18 && CALLOUT_PRIORITY[kind] < CALLOUT_PRIORITY[state.kind]) return
  state.kind = kind
  state.label = CALLOUT_LABELS[kind]
  state.remaining = CALLOUT_DURATIONS[kind]
  state.seq += 1
}

export function updateCalloutState(state: CalloutState, dtSeconds: number) {
  if (state.remaining <= 0) return
  state.remaining = Math.max(0, state.remaining - dtSeconds)
  if (state.remaining === 0) {
    state.kind = null
    state.label = ''
  }
}

export type RoundAccolade = 'PERFECT!' | 'COMEBACK!' | 'SALAG MASTER!'

/** Awards a crisp fighting-game round accolade for flawless, clutch, or parry-heavy wins. */
export function roundAccoladeFor(winnerHealth: number, maxHealth: number, winnerParries = 0): RoundAccolade | null {
  if (winnerHealth >= maxHealth) return 'PERFECT!'
  if (winnerHealth > 0 && winnerHealth <= 20) return 'COMEBACK!'
  if (winnerParries >= 3) return 'SALAG MASTER!'
  return null
}
