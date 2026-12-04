export type DamageTrail = {
  current: number
  trail: number
  hold: number
}

export type ComboState = {
  count: number
  active: boolean
  echo: boolean
  linger: number
  hitSeq: number
}

const TRAIL_HOLD_SECONDS = .34
const TRAIL_DRAIN_PER_SECOND = 48
const COMBO_LINGER_SECONDS = 1.15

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
  return { count: 0, active: false, echo: false, linger: 0, hitSeq: 0 }
}

export function resetComboState(state: ComboState) {
  state.count = 0
  state.active = false
  state.echo = false
  state.linger = 0
}

/** Records a landed hit onto the defender and extends or starts the attacker's combo chain. */
export function recordComboHit(state: ComboState, viaEcho: boolean) {
  if (!state.active) {
    state.count = 1
    state.echo = viaEcho
    state.active = true
  } else {
    state.count += 1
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
      state.echo = false
    }
  }
}
