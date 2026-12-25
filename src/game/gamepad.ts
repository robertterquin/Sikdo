import { sukdulanChord } from './sukdulan'
import { idleInput, type Direction, type Input } from './combat'

export type GamepadLike = {
  connected?: boolean
  axes: readonly number[]
  buttons: readonly { pressed: boolean; value?: number }[]
}

export type GamepadFrame = {
  input: Input
  pausePressed: boolean
}

export type GamepadEdgeState = {
  jump: boolean
  guard: boolean
  light: boolean
  heavy: boolean
  ability: boolean
  echo: boolean
  dash: boolean
  pause: boolean
  move: Direction | 0
  pendingJump: boolean
  pendingGuard: boolean
  pendingEcho: boolean
  pendingDash: Direction | 0
}

const STICK_DEADZONE = 0.38
const VERTICAL_THRESHOLD = 0.52

export function createGamepadEdgeState(): GamepadEdgeState {
  return {
    jump: false,
    guard: false,
    light: false,
    heavy: false,
    ability: false,
    echo: false,
    dash: false,
    pause: false,
    move: 0,
    pendingJump: false,
    pendingGuard: false,
    pendingEcho: false,
    pendingDash: 0,
  }
}

function btn(pad: GamepadLike, index: number): boolean {
  const b = pad.buttons[index]
  return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)))
}

/**
 * Maps a standard W3C gamepad (Xbox / PlayStation / fightstick) to Sikdo combat Input
 * with rising-edge detection so held buttons never re-trigger attacks or parries.
 *
 * Standard layout:
 * - D-pad / Left stick: Move, Jump (up), Crouch (down)
 * - X / Square (2): Light · Y / Triangle (3): Heavy · B / Circle (1): Skill
 * - A / Cross (0) or LB/L1 (4): Guard / Parry
 * - RB/R1 (5) or RT/R2 (7): Alingawngaw Echo
 * - LT/L2 (6) + direction: Dash
 * - Start / Options (9): Pause
 */
export function sampleGamepad(
  pad: GamepadLike | null | undefined,
  prev: GamepadEdgeState,
  preserveNonAttackEdges = false,
): GamepadFrame {
  if (!pad || pad.connected === false) {
    Object.assign(prev, createGamepadEdgeState())
    return { input: { ...idleInput }, pausePressed: false }
  }

  const axisX = pad.axes[0] ?? 0
  const axisY = pad.axes[1] ?? 0
  const left = btn(pad, 14) || axisX < -STICK_DEADZONE
  const right = btn(pad, 15) || axisX > STICK_DEADZONE
  const move: Direction | 0 = left === right ? 0 : left ? -1 : 1

  const upHeld = btn(pad, 12) || axisY < -VERTICAL_THRESHOLD
  const crouch = btn(pad, 13) || axisY > VERTICAL_THRESHOLD
  const guardHeld = btn(pad, 0) || btn(pad, 4)
  const lightHeld = btn(pad, 2)
  const heavyHeld = btn(pad, 3)
  const abilityHeld = btn(pad, 1)
  const echoHeld = btn(pad, 5) || btn(pad, 7)
  const dashHeld = btn(pad, 6)
  const pauseHeld = btn(pad, 9)

  const jumpEdge = upHeld && !prev.jump
  const guardEdge = guardHeld && !prev.guard
  const echoEdge = echoHeld && !prev.echo
  const pausePressed = pauseHeld && !prev.pause

  let attack: Input['attack'] = null
  if (abilityHeld && !prev.ability) attack = 'ability'
  else if (heavyHeld && !prev.heavy) attack = 'heavy'
  else if (lightHeld && !prev.light) attack = 'light'

  let dashEdge: Direction | 0 = 0
  if (move !== 0 && ((dashHeld && !prev.dash) || (dashHeld && move !== prev.move))) {
    dashEdge = move
  }

  const chord = sukdulanChord(abilityHeld && !prev.ability, heavyHeld && !prev.heavy, abilityHeld, heavyHeld)
  prev.jump = upHeld
  prev.guard = guardHeld
  prev.light = lightHeld
  prev.heavy = heavyHeld
  prev.ability = abilityHeld
  prev.echo = echoHeld
  prev.dash = dashHeld
  prev.pause = pauseHeld
  prev.move = move

  let jump = jumpEdge
  let guardPressed = guardEdge
  let guard = guardHeld
  let echo = echoEdge
  let dash = dashEdge
  if (preserveNonAttackEdges) {
    if (jumpEdge) prev.pendingJump = true
    if (guardEdge) prev.pendingGuard = true
    if (echoEdge) prev.pendingEcho = true
    if (dashEdge) prev.pendingDash = dashEdge
  } else {
    jump = jumpEdge || prev.pendingJump
    guardPressed = guardEdge || prev.pendingGuard
    guard = guardHeld || prev.pendingGuard
    echo = echoEdge || prev.pendingEcho
    dash = dashEdge || prev.pendingDash
    prev.pendingJump = false
    prev.pendingGuard = false
    prev.pendingEcho = false
    prev.pendingDash = 0
  }

  return {
    input: {
      move,
      dash,
      jump,
      crouch,
      guard,
      guardPressed,
      ...chord,
      attack,
      echo,
    },
    pausePressed,
  }
}

/** Combines keyboard and gamepad inputs cleanly so players can use either seamlessly. */
export function mergeInputs(primary: Input, secondary: Input): Input {
  return {
    move: primary.move || secondary.move,
    dash: primary.dash || secondary.dash,
    jump: primary.jump || secondary.jump,
    crouch: primary.crouch || secondary.crouch,
    guard: primary.guard || secondary.guard,
    guardPressed: primary.guardPressed || secondary.guardPressed,
    ...(primary.sukdulan || secondary.sukdulan ? { sukdulan: true } : {}),
    attack: primary.attack ?? secondary.attack,
    echo: primary.echo || secondary.echo,
  }
}
