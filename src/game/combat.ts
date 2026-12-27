import { defaultRival, type FighterName, type GuardType, type Move, type MoveId, type ProjectileProfile } from './moves'
import { skillIntent } from '../expansion/skills'
import { footworkProfiles, updateFootwork, type Footwork } from './footwork'
import { computeCpuInput, type Difficulty } from './ai'
import { combatants as fighters, kits, newcomer, type CombatName } from '../expansion/combatants'
import { sukdulan, sukdulanReady } from './sukdulan'
import { bonusWindow, echoPlus } from './passives'
import { STANDARD_TWIST, stageTwists, type StageId, type StageTwist } from './stages'

export const TICKS_PER_SECOND = 60
export const MAX_HEALTH = 100
export const PARRY_WINDOW = 4
export const PARRY_LOCKOUT = 20
export const ECHO_CUE = 8
export const ATTACK_BUFFER_TICKS = 5
export const THROW_TECH_WINDOW = 6
export const ATTACK_PATTERN_TICKS = 120
export const arena = { width: 1000, height: 430, floor: 340, left: 62, right: 938 }

const COMBO_SCALING = [1, 1, .85, .72, .6] as const

/** Returns progressive combo damage scaling (full damage on hits 1–2, smooth proration on 3+ hit chains). */
export function comboScaleFactor(priorHits: number): number {
  const index = Math.max(0, Math.min(COMBO_SCALING.length - 1, Math.floor(priorHits)))
  return COMBO_SCALING[index]
}

export type Direction = -1 | 1
export type Rect = { x: number; y: number; width: number; height: number }
type AttackPhase = 'windup' | 'active' | 'recovery'
type Impact = 'hit' | 'block' | 'parry'
export type FeedbackTrait = 'armor' | 'guardBreak' | 'counterStance' | 'pull' | 'counterHit' | 'echoGrant' | 'clash' | 'throwTech' | 'wallBounce'

export type Input = {
  move: Direction | 0
  dash: Direction | 0
  jump: boolean
  crouch: boolean
  guard: boolean
  guardPressed: boolean
  attack: 'light' | 'heavy' | 'ability' | null
  echo: boolean
  sukdulan?: boolean
}

const GRAVITY = 0.9
export const AIR_ATTACK_LANDING_RECOVERY = 6
export const THROW_TRAVEL_TICKS = 16

export type Strike = {
  move: Move
  x: number
  facing: Direction
  airborne?: { lift: number; velocity: number }
  reverse?: boolean
}
type ActiveStrike = Strike & {
  comboFrom?: string
  // The second button can arrive a few frames after a raw Skill or Heavy.
  chord?: Readonly<{ recording: Strike | null; heat?: number }>
  age: number; contact: Impact | 'spent' | null; comboQueued: boolean; weave?: boolean; selfPull?: boolean; reel?: number; armorUsed?: boolean; timing?: 'early' | 'onBeat'; parriedPenalty?: number }
export type Projectile = {
  move: Move
  profile: ProjectileProfile
  x: number
  facing: Direction
  remaining: number
  // Second passes never recursively spawn a third one.
  pass?: 'return' | 'repeat'
  delay?: number
  spent?: boolean
}

export type Duelist = Fighter<CombatName>
export type Fighter<N extends CombatName = FighterName> = {
  name: N
  x: number
  lift: number
  velocity: number
  facing: Direction
  field?: Readonly<{ kind: 'thread' | 'salt' | 'bell' | 'smoke'; x: number; facing: Direction; age: number; duration: number; spent?: boolean }>
  airStep?: 'ready' | number
  heat?: number
  /** Remaining simulation ticks for a single earned follow-up. */
  passiveTicks?: number
  tossAge?: number
  lidCooldown?: number
  health: number
  sukdulanSpent?: boolean
  sukdulanQueued?: boolean
  crouching: boolean
  walking: boolean
  lateralSpeed: number
  stride: number
  landing: number
  footwork: Footwork | null
  dash: { direction: Direction; age: number; duration: number; back: boolean; origin?: number } | null
  evadeOrigin?: { x: number; expiresAt: number }
  guarding: boolean
  attack: ActiveStrike | null
  bufferedAttack: { move: MoveId; expiresAt: number; toward?: boolean; reverse?: boolean } | null
  projectile: Projectile | null
  followShot?: Projectile | null
  thrown: { speed: number; ticks: number; bounceable?: boolean; arc?: number } | null
  latestStrike: Strike | null
  attackPattern: { move: MoveId; repetitions: number; startedAt: number } | null
  echo: ActiveStrike | null
  charge: boolean
  echoQueuedUntil?: number
  parry: number
  parryLockout: number
  stun: number
  guardStun: boolean
  comboHits: number
  throwTechReady: number
  feedback: { kind: Impact; ticks: number; heavy: boolean; trait?: FeedbackTrait; net?: 'caught' | 'tight'; incoming?: Direction; sukdulanBeat?: number; comboFrom?: string; moveName?: string; echo?: boolean; damage?: number } | null
}

export type Duel = Round<CombatName>
export type Round<N extends CombatName = FighterName> = {
  player: Fighter<N>
  opponent: Fighter<N>
  practice: boolean
  twistStage?: StageId | null
  elapsed: number
  hitstop: number
  clash: { x: number; y: number; ticks: number } | null
  wallBounce: { x: number; y: number; side: Direction; ticks: number } | null
  result: { winner: N | null; reason: 'knockout' | 'time' } | null
}

export function activeTwist(round: Duel): StageTwist {
  return round.twistStage ? stageTwists[round.twistStage] : STANDARD_TWIST
}

export const idleInput: Input = {
  move: 0, dash: 0, jump: false, crouch: false, guard: false, guardPressed: false, attack: null, echo: false,
}

export function createRound(
  player: FighterName,
  practice = false,
  rival = defaultRival(player),
  twistStage: StageId | null = null,
): Round {
  return createDuel(player, rival === player ? defaultRival(player) : rival, practice, twistStage)
}

export function createDuel<N extends CombatName>(player: N, rival: N, practice = false, twistStage: StageId | null = null): Round<N> {
  const makeFighter = (name: N, x: number, facing: Direction): Fighter<N> => ({
    name, x, facing, health: MAX_HEALTH, lift: 0, velocity: 0, crouching: false, walking: false, guarding: false,
    lateralSpeed: 0, stride: 0, landing: 0, footwork: null, dash: null,
    attack: null, bufferedAttack: null, projectile: null, followShot: null, thrown: null, latestStrike: null, attackPattern: null, echo: null, charge: false, parry: 0, parryLockout: 0,
    stun: 0, guardStun: false, comboHits: 0, throwTechReady: 0, feedback: null,
  })
  const spacing = practice ? 53 : 170
  return {
    player: makeFighter(player, 500 - spacing, 1),
    opponent: makeFighter(rival, 500 + spacing, -1),
    practice, twistStage, elapsed: 0, hitstop: 0, clash: null, wallBounce: null, result: null,
  }
}

export function secondsLeft(round: Duel): number {
  return Math.max(0, Math.ceil((60 * TICKS_PER_SECOND - round.elapsed) / TICKS_PER_SECOND))
}

export function hurtbox(fighter: Duelist): Rect {
  const { width, height } = fighters[fighter.name]
  const poseHeight = fighter.crouching ? height * 0.68 : height
  return { x: fighter.x - width / 2, y: arena.floor - fighter.lift - poseHeight, width, height: poseHeight }
}

export function inComboWindow(attack: ActiveStrike) {
  return attack.age < attack.move.startup + attack.move.active + 4
}

export function attackPhase(attack: ActiveStrike | null): AttackPhase | null {
  if (!attack) return null
  if (attack.age < attack.move.startup) return 'windup'
  if (attack.age < attack.move.startup + attack.move.active) return 'active'
  return 'recovery'
}

function travelAt(strike: Strike, age: number) {
  const progress = Math.max(0, Math.min(age, strike.move.startup)) / strike.move.startup
  const stance = strike.move.counterStance
  const travel = strike.move.travel ?? 0
  if (stance?.sidestep) {
    const step = Math.min(1, Math.max(0, age) / stance.window)
    const thrust = Math.max(0, (Math.min(age, strike.move.startup) - stance.window) / (strike.move.startup - stance.window))
    return strike.facing * (-stance.sidestep * step + (travel + stance.sidestep) * thrust)
  }
  return travel * strike.facing * progress
}

function withinArena(name: CombatName, x: number, wallInset = 0) {
  const half = fighters[name].width / 2
  return Math.max(arena.left + wallInset + half, Math.min(arena.right - wallInset - half, x))
}

export function strikePositionAt(name: CombatName, strike: Strike, age: number, wallInset: number): number {
  return withinArena(name, strike.x + travelAt(strike, age), wallInset)
}

export function echoPosition(fighter: Duelist, wallInset = 0): number | null {
  const echo = fighter.echo
  return echo ? strikePositionAt(fighter.name, echo, echo.age, wallInset) : null
}

function vaultLiftAt(move: Move, age: number): number {
  if (!move.vault) return 0
  const span = move.startup + move.active
  if (age <= 0 || age >= span) return 0
  return Math.round(move.vault.lift * Math.sin(Math.PI * (age / span)))
}

export function projectedAirLift(lift: number, velocity: number, ticks: number): number {
  return Math.max(0, lift + velocity * ticks - GRAVITY * ticks * (ticks - 1) / 2)
}

export function echoLift(fighter: Duelist): number {
  const echo = fighter.echo
  if (!echo) return 0
  if (!echo.airborne) return vaultLiftAt(echo.move, echo.age)
  const { lift, velocity } = echo.airborne
  const ticks = Math.max(0, echo.age + 1)
  return projectedAirLift(lift, velocity, ticks)
}

export function strikeZone(name: CombatName, x: number, strike: Strike, lift = 0): Rect {
  const { reach, guard, trajectory, shockwave, vault } = strike.move
  if (shockwave) {
    const height = guard === 'low' ? 46 : 96
    const top = guard === 'low' ? 46 : 112
    return { x: x - shockwave.radius, y: arena.floor - top, width: shockwave.radius * 2, height }
  }
  const front = x + strike.facing * fighters[name].width / 2
  const effectiveLift = vault && !strike.airborne ? Math.min(lift, 24) : lift
  const [top, height] = trajectory === 'air' ? [78, 100]
    // Ilaw ng Sereno's lantern flare reaches grounded guards as well as aerial targets.
    : trajectory === 'antiAir' ? [230, strike.move.guardBreak ? 166 : 99]
      : guard === 'low' ? [44, 29] : guard === 'overhead' ? [115, 67] : [81, 39]
  return { x: strike.facing === 1 ? front : front - reach, y: arena.floor - effectiveLift - top, width: reach, height }
}

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y

function command(fighterName: CombatName, input: Input, toward: Direction, grounded: boolean): MoveId | null {
  if (!grounded) {
    if (input.attack === 'ability' && fighters[fighterName].moves.ability.airStartup) return 'ability'
    return input.attack === 'light' || input.attack === 'heavy' ? 'air' : null
  }
  if (input.attack === 'ability') return input.crouch ? 'special' : 'ability'
  if (input.attack === 'light') return input.crouch ? 'low' : 'light'
  if (input.attack === 'heavy') {
    if (input.crouch) return 'antiAir'
    if (input.move === toward) return 'forward'
    return input.move ? 'back' : 'heavy'
  }
  return null
}

function facingToward(fighter: Duelist, opponentX: number): Direction {
  if (opponentX === fighter.x) return fighter.facing
  return opponentX > fighter.x ? 1 : -1
}

export function beatWindow(attack: Duelist['attack']) {
  const beat = attack?.move.beat
  if (!attack || !beat || attack.timing || attack.age > beat.close || attack.age < 0) return null
  return attack.age >= beat.open ? 'onBeat' : 'early'
}

function bufferAttack(fighter: Duelist, opponentX: number, input: Input, tick: number, practice: boolean) {
  // Only grounded openers carry a chord. Tala and Pilar can already be
  // vaulting by the time the second button arrives.
  const canStart = fighter.attack ? fighter.attack.chord && fighter.attack.age < 4 : !fighter.lift
  if (input.sukdulan && canStart && sukdulanReady(fighter, practice) && !fighter.stun &&
      !fighter.thrown && !fighter.dash && !fighter.parry && !input.guard && !input.jump) {
    fighter.sukdulanQueued = true
    return
  }
  const move = command(fighter.name, input, facingToward(fighter, opponentX), fighter.lift === 0)
  const attack = fighter.attack
  if (move === 'ability' && attack?.move.beat && attack.age < attack.move.startup) {
    const timing = beatWindow(attack)
    if (timing) {
      attack.timing = timing
      const { beat, damage } = attack.move
      if (timing === 'onBeat') {
        // Keep the base move in the Echo recording. Timing belongs to this performance only.
        attack.move = { ...attack.move, damage: damage + beat.bonus, shockwave: { radius: beat.radius } }
      }
    }
    return
  }
  if (move) {
    fighter.bufferedAttack = { move, expiresAt: tick + ATTACK_BUFFER_TICKS }
    if (move === 'ability' && input.move === facingToward(fighter, opponentX)) fighter.bufferedAttack.toward = true
    const data = fighters[fighter.name].moves[move]
    if ((data.throwDistance || data.awaySkill) && input.move === -facingToward(fighter, opponentX)) {
      fighter.bufferedAttack.reverse = true
    }
  }
}

function beginStrike(fighter: Duelist, move: MoveId, facing: Direction, tick: number, finisher?: Move) {
  fighter.echoQueuedUntil = undefined
  fighter.evadeOrigin = undefined
  const pattern = fighter.attackPattern
  const repeats = pattern?.move === move && tick - pattern.startedAt <= ATTACK_PATTERN_TICKS
  fighter.attackPattern = { move, repetitions: repeats ? pattern.repetitions + 1 : 1, startedAt: tick }
  const strike: Strike = { move: finisher ?? fighters[fighter.name].moves[move], x: fighter.x, facing }
  if (strike.move.towardSkill && fighter.bufferedAttack?.toward) strike.move = strike.move.towardSkill
  if (strike.move.awaySkill && fighter.bufferedAttack?.reverse) strike.move = strike.move.awaySkill
  if (strike.move.decoy) {
    fighter.field = { kind: 'smoke', x: fighter.x, facing, age: 0, duration: 36 }
  }
  if (strike.move.throwDistance && fighter.bufferedAttack?.reverse) strike.reverse = true
  if (move === 'air') {
    strike.airborne = { lift: fighter.lift, velocity: fighter.velocity }
  } else if (fighter.lift > 0 && strike.move.airStartup) {
    const startup = strike.move.airStartup
    strike.move = { ...strike.move, startup }
    // Aim the first active frame just above the floor. Late inputs can still land during windup.
    const ticksToContact = startup + 1
    const contactLift = 32
    fighter.velocity = Math.min(-3, (contactLift - fighter.lift) / ticksToContact + GRAVITY * startup / 2)
    strike.airborne = { lift: fighter.lift, velocity: fighter.velocity }
  }
  const selfPull = strike.move.skillVfx === 'rope' && strike.move.pullDistance && fighter.bufferedAttack?.toward
  fighter.facing = facing
  fighter.bufferedAttack = null
  const feint = strike.move.damage === 0
  if (!feint && strike.move.technique !== 'shatter' && !strike.move.trap && !strike.move.projectile && !strike.move.throwDistance) fighter.latestStrike = strike
  fighter.attack = { ...strike, age: 0, contact: feint ? 'spent' : null, comboQueued: false }
  if (selfPull) fighter.attack.selfPull = true
  if (strike.move.signaturePose === 'forge-slam' && fighter.heat) {
    fighter.attack.move = { ...strike.move, damage: strike.move.damage + fighter.heat * 3 }
    fighter.heat = 0
  }
  fighter.crouching = false
  return fighter.attack
}

function tickStrike(strike: ActiveStrike): boolean {
  strike.age++
  return strike.age < strike.move.startup + strike.move.active + strike.move.recovery
}

function finisherFor(name: CombatName) {
  return newcomer(name) ? kits[name].ultimate : sukdulan[name]
}

function startSukdulan(fighter: Duelist, facing: Direction, index: number) {
  const move = finisherFor(fighter.name).strikes[index]
  fighter.attack = { move, x: fighter.x, facing, age: 0, contact: null, comboQueued: false }
  if (move.throwDistance) fighter.attack.reverse = true
  if (move.decoy) fighter.field = { kind: 'smoke', x: fighter.x, facing, age: 0, duration: 36 }
  fighter.bufferedAttack = null
  fighter.echoQueuedUntil = undefined
  fighter.attackPattern = null
  fighter.facing = facing
  fighter.lateralSpeed = 0
  fighter.crouching = fighter.guarding = false
  fighter.throwTechReady = 0
}

export const SALT_RADIUS = 86

function stepDash(fighter: Duelist, dash: NonNullable<Duelist['dash']>, twist: StageTwist, traction: number) {
  const progress = (dash.age + .5) / dash.duration
  const speed = fighters[fighter.name].dashSpeed * traction * twist.dashScale * Math.sin(Math.PI * progress) * (dash.back ? .76 : 1)
  fighter.x = withinArena(fighter.name, fighter.x + speed * dash.direction, twist.wallInset)
  dash.age++
}

function moveLaterally(fighter: Duelist, direction: Direction | 0, airborne: boolean, traction: number, wallInset = 0) {
  const data = fighters[fighter.name]
  const topSpeed = airborne ? data.airSpeed : data.speed * traction
  const target = topSpeed * direction
  const steering = airborne && fighter.name === 'Tala' ? .78 : .58
  const maxChange = topSpeed * (direction ? steering : .83)
  const change = Math.max(-maxChange, Math.min(maxChange, target - fighter.lateralSpeed))
  fighter.lateralSpeed += change
  const x = withinArena(fighter.name, fighter.x + fighter.lateralSpeed, wallInset)
  if (x === fighter.x) fighter.lateralSpeed = 0
  fighter.walking = !airborne && x !== fighter.x
  fighter.x = x
}

function move(round: Duel, fighter: Duelist, opponentX: number, input: Input, tick: number) {
  const data = fighters[fighter.name]
  const twist = activeTwist(round)
  const field = (fighter === round.player ? round.opponent : round.player).field
  const salted = field?.kind === 'salt' && Math.abs(field.x - fighter.x) <= SALT_RADIUS
  const home = fighter.name === 'Tomas' && fighter.field?.kind === 'salt' && Math.abs(fighter.field.x - fighter.x) <= SALT_RADIUS
  const traction = (salted ? .6 : 1) * (home ? 1.12 : 1)
  const toward = facingToward(fighter, opponentX)
  const grounded = fighter.lift === 0
  if (fighter.bufferedAttack && fighter.bufferedAttack.expiresAt < tick) fighter.bufferedAttack = null
  if (fighter.evadeOrigin && fighter.evadeOrigin.expiresAt < tick) fighter.evadeOrigin = undefined
  fighter.walking = false
  if (fighter.landing > 0) fighter.landing--
  if (fighter.lidCooldown) fighter.lidCooldown--
  if (fighter.tossAge !== undefined && ++fighter.tossAge >= 40) fighter.tossAge = undefined
  if (fighter.passiveTicks) fighter.passiveTicks--
  if (typeof fighter.airStep === 'number' && fighter.airStep > 0) fighter.airStep--
  if (fighter.feedback && --fighter.feedback.ticks === 0) fighter.feedback = null
  if (fighter.stun > 0 && --fighter.stun === 0) fighter.guardStun = false
  if (fighter.stun === 0 && !fighter.thrown) fighter.comboHits = 0
  if (fighter.parryLockout > 0) fighter.parryLockout--
  if (fighter.parry > 0) fighter.parry--
  if (fighter.throwTechReady > 0) fighter.throwTechReady--
  if (grounded && fighter.stun === 0 && (input.attack === 'ability' || (input.guard && input.attack === 'light'))) {
    fighter.throwTechReady = THROW_TECH_WINDOW
  }
  if (fighter.echo && (!tickStrike(fighter.echo) || (
    fighter.echo.airborne && fighter.echo.age >= 0 && echoLift(fighter) === 0
  ))) fighter.echo = null

  if (fighter.sukdulanQueued) {
    fighter.sukdulanQueued = false
    const chord = fighter.attack?.chord
    if (chord) {
      fighter.lift = fighter.velocity = 0
      fighter.latestStrike = chord.recording
      fighter.heat = chord.heat
    }
    fighter.sukdulanSpent = !round.practice
    startSukdulan(fighter, toward, 0)
    return
  }

  if (fighter.thrown) {
    const arc = fighter.thrown.arc
    if (arc) {
      const t = 1 - (fighter.thrown.ticks - 1) / THROW_TRAVEL_TICKS
      fighter.lift = 4 * arc * t * (1 - t)
    }
    const nextX = fighter.x + fighter.thrown.speed
    const clamped = withinArena(fighter.name, nextX, twist.wallInset)
    if (fighter.thrown.bounceable && Math.abs(clamped - nextX) > .5 && (arc || Math.abs(fighter.thrown.speed) >= 4.5)) {
      const side: Direction = nextX < clamped ? -1 : 1
      fighter.x = clamped
      const bounceSpeed = twist.dashScale > 1 ? 4.8 : 4.2
      fighter.thrown = { speed: -side * bounceSpeed, ticks: 8, bounceable: false }
      fighter.velocity = arc ? 4 : Math.max(fighter.velocity, 7.2)
      fighter.lift = Math.max(fighter.lift, 2)
      fighter.stun = Math.max(fighter.stun, 14)
      fighter.feedback = { kind: 'hit', ticks: 14, heavy: true, trait: 'wallBounce', damage: 0 }
      round.hitstop = Math.max(round.hitstop, 4)
      round.wallBounce = {
        x: side === -1 ? arena.left + twist.wallInset : arena.right - twist.wallInset,
        y: arena.floor - Math.max(54, fighter.lift + 68),
        side,
        ticks: 14,
      }
    } else {
      fighter.x = clamped
      if (--fighter.thrown.ticks === 0) {
        fighter.thrown = null
        if (arc) {
          fighter.landing = footworkProfiles[fighter.name].landing.ticks
          round.hitstop = Math.max(round.hitstop, 3)
        }
      }
      if (arc) return
    }
  }
  if (fighter.dash && fighter.dash.age === fighter.dash.duration) fighter.dash = null
  if (fighter.dash) {
    stepDash(fighter, fighter.dash, twist, traction)
    return
  }

  if (fighter.attack) {
    const attack = fighter.attack
    const follow = fighter.bufferedAttack?.move
    if (attack.move.technique === 'rush' && follow === 'special' && attack.age >= 4 && attack.age < 17) {
      // A brake sacrifices the shoulder hit. The lantern only strikes from neutral.
      const technique = skillIntent({ name: 'Isko', rushing: true }, follow)!
      beginStrike(fighter, 'special', toward, tick, {
        ...data.moves.special, technique, damage: 0, reach: 0, startup: 4, active: 1, recovery: 9,
      })
      return
    }
    if (attack.weave && attack.contact === 'hit' && follow === 'light' &&
        inComboWindow(attack)) {
      beginStrike(fighter, 'light', toward, tick, data.moves.ability.branches!.light)
      return
    }
    if (attack.move.branches && (attack.contact === 'hit' || attack.contact === 'block') &&
        attack.age < attack.move.startup + attack.move.active + 5 && follow) {
      const branch = follow === 'light' || follow === 'low' ? 'light'
        : follow === 'heavy' || follow === 'forward' || follow === 'back' || follow === 'antiAir' ? 'heavy' : null
      if (branch) {
        beginStrike(fighter, branch, toward, tick, attack.move.branches[branch])
        return
      }
    }
    if (fighter.bufferedAttack && attack.move.combo === fighter.bufferedAttack.move &&
        inComboWindow(attack)) {
      attack.comboQueued = true
      fighter.bufferedAttack = null
    }
    if (attack.contact === 'hit' && attack.comboQueued && attack.move.combo) {
      const next = beginStrike(fighter, attack.move.combo, toward, tick, attack.move.finisher)
      next.comboFrom = attack.move.name
      // Only a confirmed Tap → Cross unlocks the third beat, never a standalone Cross or an Echo.
      if (fighter.name === 'Ramon' && attack.move === data.moves.light) next.weave = true
      return
    }
    if (attack.reel) {
      const span = (data.width + fighters[(round.player === fighter ? round.opponent : round.player).name].width) / 2
      const distance = Math.min(Math.abs(attack.reel), Math.max(0, Math.abs(opponentX - fighter.x) - span))
      const step = Math.min(distance, 13)
      fighter.x = withinArena(fighter.name, fighter.x + toward * step, twist.wallInset)
      attack.reel = distance - step
    }
    const oldTravel = travelAt(attack, attack.age)
    const active = tickStrike(attack)
    if (attack.reverse && attack.contact === 'hit' && attack.age === attack.move.startup + THROW_TRAVEL_TICKS / 2) {
      fighter.facing = attack.facing === 1 ? -1 : 1
    }
    if (active && attack.move.travel) {
      let nextX = withinArena(fighter.name, fighter.x + travelAt(attack, attack.age) - oldTravel, twist.wallInset)
      if (attack.move.vault && attack.move.travel > 0 && attack.move.sukdulan !== undefined) {
        const rival = round.player === fighter ? round.opponent : round.player
        const span = (data.width + fighters[rival.name].width) / 2
        if ((rival.x - fighter.x) * attack.facing > 0) {
          const limit = rival.x - attack.facing * span
          if ((nextX - limit) * attack.facing > 0) nextX = limit
        }
      }
      fighter.x = nextX
    }
    if (attack.move.vault && !attack.airborne) {
      fighter.lift = active ? vaultLiftAt(attack.move, attack.age) : 0
      fighter.velocity = 0
    }
    const index = attack.move.sukdulan
    if (index !== undefined && attack.contact === 'hit' && attackPhase(attack) === 'recovery'
        && finisherFor(fighter.name).strikes[index + 1]) {
      startSukdulan(fighter, toward, index + 1)
      return
    }
    if (!active && !attack.airborne) fighter.attack = null
  }

  const free = fighter.stun === 0
  const canAct = free && !fighter.attack
  const canGuard = grounded && (canAct || fighter.guardStun)
  if (canAct || fighter.guardStun) fighter.facing = toward
  if (canGuard && input.guardPressed && fighter.parryLockout === 0) {
    fighter.parry = PARRY_WINDOW
    fighter.parryLockout = PARRY_LOCKOUT
  }
  fighter.guarding = canGuard && input.guard
  fighter.crouching = grounded && input.crouch && (canAct || fighter.guardStun)
  if (canAct && grounded && (input.echo || (fighter.echoQueuedUntil ?? -1) >= tick) &&
      fighter.charge && fighter.latestStrike && !fighter.echo) {
    fighter.echoQueuedUntil = undefined
    fighter.echo = { ...fighter.latestStrike, age: -ECHO_CUE, contact: null, comboQueued: false }
    fighter.charge = false
  }
  if (free && !fighter.guarding && fighter.parry === 0) {
    if (canAct) {
      const jumping = grounded && input.jump && !fighter.crouching
      if (jumping) {
        fighter.velocity = data.jumpSpeed * twist.jumpScale
        if (fighter.name === 'Tala') fighter.airStep = 'ready'
      } else if (!grounded && input.jump && fighter.airStep === 'ready') {
        // Reserve headroom for Tala's pole even at the apex on Cloud Terraces.
        const headroom = Math.max(0, 250 - fighter.lift)
        const boost = Math.sqrt(2 * GRAVITY * headroom) - GRAVITY / 2
        fighter.velocity = Math.max(fighter.velocity, Math.min(13, boost))
        fighter.lateralSpeed = input.move * data.airSpeed
        fighter.airStep = 12
      }
      const buffered = fighter.bufferedAttack?.move
      const strike = jumping && buffered && buffered !== 'ability' && buffered !== 'special' ? 'air' : buffered
      const airborne = !grounded || jumping
      const projectileBlocked = Boolean(strike && fighters[fighter.name].moves[strike].projectile && (fighter.projectile || fighter.followShot))
      const strikeAllowed = Boolean(strike) && (
        airborne
          ? strike === 'air' || Boolean(fighters[fighter.name].moves[strike!].airStartup)
          : strike !== 'air'
      )
      if (strike && strikeAllowed && !projectileBlocked) {
        const chordMove = strike === 'heavy' || strike === 'forward' || strike === 'back' || strike === 'antiAir' ||
          strike === 'ability' || strike === 'special'
        const chord = !airborne && chordMove && sukdulanReady(fighter, round.practice)
          ? { recording: fighter.latestStrike, heat: fighter.heat } : undefined
        let variation: Move | undefined
        if (fighter.name === 'Pio' && (strike === 'ability' || strike === 'special')) {
          const age = fighter.tossAge
          const technique = skillIntent({ name: 'Pio', sipa: age === undefined ? 'held' : age < 20 ? 'rising' : 'falling' }, strike)
          if (!technique || fighter.projectile) {
            fighter.bufferedAttack = null
            return
          }
          const base = data.moves[strike]
          if (technique === 'volley' || technique === 'spike') {
            const spike = technique === 'spike'
            variation = {
              ...base, technique, startup: spike ? 11 : 6, damage: spike ? 15 : 9,
              reach: spike ? 260 : 405, recovery: spike ? 22 : 16,
              projectile: { width: 26, height: 24, speed: spike ? 13 : 15, altitude: spike ? 114 : 75 },
            }
          } else variation = { ...base, technique }
        }
        if (fighter.name === 'Maya' && (strike === 'ability' || strike === 'special')) {
          const technique = skillIntent({ name: 'Maya', deflected: Boolean(fighter.passiveTicks) }, strike)!
          variation = { ...data.moves[strike], technique }
          if (technique === 'extendedThrust') variation.travel = 74
        }
        if (fighter.name === 'Badong' && (strike === 'ability' || strike === 'special')) {
          const lid = fighter.lidCooldown ? 'broken' : fighter.projectile ? 'rolling' : 'held'
          const technique = skillIntent({ name: 'Badong', lid }, strike)
          if (!technique) {
            fighter.bufferedAttack = null
            return
          }
          variation = { ...data.moves[strike], technique }
        }
        if (fighter.name === 'Nena' && (strike === 'ability' || strike === 'special')) {
          const technique = skillIntent({ name: 'Nena' }, strike)!
          variation = { ...data.moves[strike], technique }
          if (technique === 'catchMid') variation.counterStance = { window: fighter.passiveTicks ? 10 : 7, damage: 15, reach: 78 }
        }
        if (fighter.name === 'Isko' && (strike === 'ability' || strike === 'special')) {
          const technique = skillIntent({ name: 'Isko', rushing: false }, strike)!
          variation = { ...data.moves[strike], technique }
        }
        const started = beginStrike(fighter, strike, toward, tick, variation)
        if (chord) started.chord = chord
      } else if (input.dash && !airborne && !fighter.crouching) {
        const back = input.dash !== toward
        fighter.lateralSpeed = 0
        fighter.dash = { direction: input.dash, age: 0, duration: back ? 11 : 13, back }
        if (back && (fighter.name === 'Sela' || fighter.name === 'Pilar')) {
          fighter.dash.origin = fighter.x
          fighter.evadeOrigin = { x: fighter.x, expiresAt: tick + 25 }
        } else {
          fighter.evadeOrigin = undefined
        }
        stepDash(fighter, fighter.dash, twist, traction)
        return
      }
    }
    const airborne = !grounded || fighter.velocity > 0
    if (!fighter.crouching && (airborne || !fighter.attack)) {
      moveLaterally(fighter, input.move, airborne, traction, twist.wallInset)
    } else {
      fighter.lateralSpeed = 0
    }
  } else {
    fighter.lateralSpeed = 0
  }
  if ((!grounded || fighter.velocity > 0) && (!fighter.attack?.move.vault || Boolean(fighter.attack?.airborne))) {
    fighter.lift = Math.max(0, fighter.lift + fighter.velocity)
    fighter.velocity = fighter.lift > 0 ? fighter.velocity - GRAVITY : 0
    if (fighter.lift === 0) {
      fighter.airStep = undefined
      fighter.landing = footworkProfiles[fighter.name].landing.ticks
      if (fighter.bufferedAttack?.move === 'air') fighter.bufferedAttack = null
      if (fighter.attack?.airborne) {
        const extraPenalty = fighter.attack.parriedPenalty ?? 0
        fighter.attack = null
        fighter.stun = Math.max(fighter.stun, AIR_ATTACK_LANDING_RECOVERY + extraPenalty)
      }
    }
  }
}

function separateBodies(player: Duelist, opponent: Duelist, previousOrder: Direction, wallInset = 0) {
  // The throw controls the crossing until the defender lands.
  if (player.thrown?.arc || opponent.thrown?.arc) return
  const a = hurtbox(player)
  const b = hurtbox(opponent)
  if (!overlaps(a, b)) return
  const left = previousOrder === -1 ? player : opponent
  const right = previousOrder === -1 ? opponent : player
  const span = (a.width + b.width) / 2
  // A dash or a jump stops at a grounded rival instead of dragging them along.
  const leftCommitted = left.lift > 0 || Boolean(left.dash)
  const rightCommitted = right.lift > 0 || Boolean(right.dash)
  const middle = leftCommitted && !rightCommitted ? right.x - span / 2
    : rightCommitted && !leftCommitted ? left.x + span / 2 : (left.x + right.x) / 2
  left.x = withinArena(left.name, middle - span / 2, wallInset)
  right.x = withinArena(right.name, middle + span / 2, wallInset)
  if (right.x - left.x < span) {
    if (left.x > middle - span / 2) right.x = left.x + span
    else left.x = right.x - span
  }
}

export function projectileBox(projectile: Projectile): Rect {
  const { width, height, altitude } = projectile.profile
  return { x: projectile.x - width / 2, y: arena.floor - altitude - height / 2, width, height }
}

export function liveShot(shot?: Projectile | null) {
  return shot && !shot.delay && !shot.spent ? shot : null
}

function secondPass(shot: Projectile, second: NonNullable<ProjectileProfile['second']>): Projectile {
  return {
    ...shot, pass: second.kind, spent: false, delay: second.delay,
    move: { ...shot.move, damage: second.damage, hitStun: 9 },
  }
}

function advanceShot(shot: Projectile, owner: Duelist): Projectile | null {
  if (shot.pass === 'return' && (owner.x - shot.x) * shot.facing <= shot.profile.speed) return null
  if (shot.delay) {
    shot.delay--
    return shot
  }
  if (shot.remaining > 0) {
    const travel = Math.min(shot.profile.speed, shot.remaining)
    shot.x += shot.facing * travel
    shot.remaining -= travel
    if (shot.move.technique === 'spike') {
      shot.profile = { ...shot.profile, altitude: Math.max(14, shot.profile.altitude - travel * .4) }
    }
    return shot
  }
  const second = shot.profile.second
  if (!shot.pass && second?.kind === 'return') {
    const back = secondPass(shot, second)
    back.facing = shot.facing === 1 ? -1 : 1
    if (shot.move.technique === 'roll') back.spent = true
    back.remaining = arena.width
    return back
  }
  return null
}

// Resolve before either contact is collected so player order cannot change
// the reflection. Reflected projectiles never inherit return or repeat passes.
function reflectShot(round: Duel, fan: Duelist, source: Duelist) {
  const cast = fan.attack
  if (cast?.move.technique !== 'deflect' || cast.age < 1 || cast.age > cast.move.startup || fan.projectile) return
  const box = hurtbox(fan)
  for (const slot of ['projectile', 'followShot'] as const) {
    const shot = liveShot(source[slot])
    if (!shot || shot.facing === fan.facing || !overlaps(projectileBox(shot), box)) continue
    const profile = { ...shot.profile, second: undefined }
    source[slot] = null
    fan.projectile = {
      profile, move: { ...shot.move, projectile: profile, skillVfx: undefined, technique: 'deflect' },
      x: shot.x, facing: fan.facing, remaining: shot.move.reach,
    }
    fan.passiveTicks = 90
    cast.age = cast.move.startup
    fan.feedback = { kind: 'parry', ticks: 12, heavy: false }
    round.hitstop = Math.max(3, round.hitstop)
    return
  }
}

function scatterSalt(owner: Duelist, shot: Projectile) {
  owner.field = { kind: 'salt', x: shot.x, facing: shot.facing, age: 0, duration: 120 }
}

function advanceProjectile(fighter: Duelist, wallInset: number) {
  if (fighter.followShot) fighter.followShot = advanceShot(fighter.followShot, fighter)
  if (fighter.projectile) {
    const shot = fighter.projectile
    fighter.projectile = advanceShot(shot, fighter)
    if (!fighter.projectile && shot.move.skillVfx === 'salt') scatterSalt(fighter, shot)
  }
  if (fighter.projectile || fighter.followShot) return

  const attack = fighter.attack
  if (attack && attack.age === attack.move.startup) {
    if (attack.move.technique === 'extendedThrust') fighter.passiveTicks = 0
    if (attack.move.technique === 'shatter') fighter.lidCooldown = 120
    if (attack.move.technique === 'catchMid') fighter.passiveTicks = 0
    if (attack.move.technique === 'toss') fighter.tossAge = 0
    if (attack.move.technique === 'volley' || attack.move.technique === 'spike') fighter.tossAge = undefined
  }
  const profile = attack?.move.projectile
  if (!attack || !profile || attack.age !== attack.move.startup) return
  const facing = attack.facing
  const x = fighter.x + facing * (fighters[fighter.name].width + profile.width) / 2
  const edge = facing === 1 ? arena.right - wallInset : arena.left + wallInset
  const remaining = Math.min(attack.move.reach, (edge - x) * facing)
  if (remaining <= 0) return
  fighter.projectile = { move: attack.move, profile, x, facing, remaining }
  if (profile.second?.kind === 'repeat') fighter.followShot = secondPass(fighter.projectile, profile.second)
}

type Contact = { kind: Impact; move: Move; echo: boolean; strike?: ActiveStrike; incoming?: Direction }

function impactFor(defender: Duelist, guard: GuardType, facingThreat: boolean): Impact {
  const rightHeight = guard === 'mid' || defender.crouching === (guard === 'low')
  if (rightHeight && facingThreat && defender.lift === 0) {
    if (defender.parry > 0) return 'parry'
    if (defender.guarding) return 'block'
  }
  return 'hit'
}

function strikeImpact(attacker: Duelist, defender: Duelist, strike: ActiveStrike | null, x: number, echo: boolean): Impact | null {
  if (!strike || strike.move.trap || strike.move.projectile || strike.contact || attackPhase(strike) !== 'active') return null
  const lift = echo ? echoLift(attacker) : attacker.lift
  if (!overlaps(strikeZone(attacker.name, x, strike, lift), hurtbox(defender))) return null
  if (strike.move.throwDistance) return defender.lift === 0 ? 'hit' : null
  return impactFor(defender, strike.move.guard, echo || defender.facing === (x > defender.x ? 1 : -1))
}

function resolveWeaponClash(round: Duel): boolean {
  const { player, opponent } = round
  const pa = player.attack
  const oa = opponent.attack
  if (!pa || !oa || pa.contact || oa.contact) return false
  if (pa.move.trap || oa.move.trap || pa.move.projectile || oa.move.projectile || pa.move.throwDistance || oa.move.throwDistance) return false
  if (attackPhase(pa) !== 'active' || attackPhase(oa) !== 'active') return false

  const pZone = strikeZone(player.name, player.x, pa, player.lift)
  const oZone = strikeZone(opponent.name, opponent.x, oa, opponent.lift)
  if (!overlaps(pZone, oZone)) return false

  // Comparable-weight weapons clash; heavy/armored/Sukdulan swings are not stopped by quick light jabs.
  const pHeavy = pa.move.damage >= 11 || Boolean(pa.move.armor) || pa.move.sukdulan !== undefined
  const oHeavy = oa.move.damage >= 11 || Boolean(oa.move.armor) || oa.move.sukdulan !== undefined
  if (pHeavy !== oHeavy) return false

  // Point-blank light-vs-light body trades still resolve normally (preserving simultaneous Double-KOs);
  // mid-range blade intercepts and heavy-vs-heavy collisions trigger Pingkian.
  if (!pHeavy && overlaps(pZone, hurtbox(opponent)) && overlaps(oZone, hurtbox(player))) return false

  const cx = (Math.max(pZone.x, oZone.x) + Math.min(pZone.x + pZone.width, oZone.x + oZone.width)) / 2
  const cy = (Math.max(pZone.y, oZone.y) + Math.min(pZone.y + pZone.height, oZone.y + oZone.height)) / 2
  round.clash = { x: cx, y: cy, ticks: 14 }
  round.hitstop = Math.max(round.hitstop, 6)

  const playerDir: Direction = player.x <= opponent.x ? -1 : 1
  for (const [fighter, away] of [[player, playerDir], [opponent, -playerDir as Direction]] as const) {
    fighter.attack = null
    fighter.dash = null
    fighter.lateralSpeed = 0
    fighter.guardStun = false
    fighter.stun = 4
    fighter.thrown = { speed: away * 22 / 6, ticks: 6 }
    fighter.feedback = { kind: 'block', ticks: 14, heavy: true, trait: 'clash' }
  }
  return true
}

function advanceField(owner: Duelist, wallInset: number) {
  const field = owner.field
  if (field) owner.field = field.age + 1 < field.duration ? { ...field, age: field.age + 1 } : undefined
  const cast = owner.attack
  if (!cast || cast.age !== cast.move.startup) return
  if (cast.move.aftershock) {
    const { startup, active, recovery } = cast.move.aftershock
    owner.field = { kind: 'bell', x: owner.x, facing: cast.facing, age: 0, duration: startup + active + recovery }
  }
  if (cast.move.trap) {
    const x = withinArena(owner.name, owner.x + cast.facing * cast.move.reach, wallInset)
    owner.field = { kind: 'thread', facing: cast.facing, x, age: 0, duration: 150 }
  }
}

export const THREAD_RADIUS = 36

export function activeBellZone(owner: Duelist, lookAhead = 0): Rect | null {
  const field = owner.field
  if (!field || field.spent || field.kind !== 'bell') return null
  const move = fighters.Nardo.moves.ability.aftershock!
  const age = field.age + lookAhead
  if (age < move.startup || age >= move.startup + move.active) return null
  return strikeZone(owner.name, field.x, { move, x: field.x, facing: field.facing })
}

function fieldContact(owner: Duelist, rival: Duelist, previousX: number): Contact | null {
  const field = owner.field
  if (!field || field.spent) return null
  if (field.kind === 'bell') {
    const zone = activeBellZone(owner)
    if (zone && overlaps(zone, hurtbox(rival))) {
      const move = fighters.Nardo.moves.ability.aftershock!
      owner.field = { ...field, spent: true }
      return { kind: impactFor(rival, move.guard, true), move, echo: false }
    }
  }
  if (field.kind === 'thread' && field.age >= 8 && !rival.lift && !rival.thrown && !rival.stun &&
      (previousX - rival.x) * field.facing > 0 && Math.abs(field.x - rival.x) <= THREAD_RADIUS) {
    owner.field = { ...field, age: 0, duration: 9, spent: true }
    return { kind: impactFor(rival, 'low', true), move: fighters.Mina.moves.ability.towardSkill!, echo: false }
  }
  return null
}

function checkContact(attacker: Duelist, defender: Duelist, wallInset: number, previousX: number): Contact | null {
  const live = attacker.attack
  const echo = attacker.echo
  const liveImpact = strikeImpact(attacker, defender, live, attacker.x, false)
  const echoImpact = strikeImpact(attacker, defender, echo, echoPosition(attacker, wallInset) ?? attacker.x, true)
  const primary = liveShot(attacker.projectile)
  const projectile = primary && overlaps(projectileBox(primary), hurtbox(defender))
    ? primary : liveShot(attacker.followShot)
  let projectileImpact: Impact | null = null
  if (projectile && overlaps(projectileBox(projectile), hurtbox(defender))) {
    // Block a returning baton by guarding toward its owner, just like Echo.
    projectileImpact = impactFor(defender, projectile.move.guard,
      projectile.pass === 'return' || defender.facing === -projectile.facing)
    if (projectile.move.skillVfx === 'salt' && projectileImpact !== 'parry') scatterSalt(attacker, projectile)
    if (projectile.profile.second?.kind === 'return' && projectileImpact !== 'parry') {
      projectile.spent = true
    } else if (projectile === primary) attacker.projectile = null
    else attacker.followShot = null
  }
  if (liveImpact && live) {
    live.contact = liveImpact
    if (echoImpact && echo) echo.contact = 'spent'
    return { kind: liveImpact, move: live.move, strike: live, echo: false }
  }
  if (projectileImpact && projectile) {
    if (projectile.move.skillVfx === 'net' && attacker.bufferedAttack?.move === 'ability') attacker.bufferedAttack = null
    if (echoImpact && echo) echo.contact = 'spent'
    return { kind: projectileImpact, move: projectile.move, echo: false, incoming: projectile.facing }
  }
  if (!echoImpact || !echo) return fieldContact(attacker, defender, previousX)
  echo.contact = echoImpact
  return { kind: echoImpact, move: echo.move, strike: echo, echo: true }
}

// Resolve on confirmed damage, after guard, parry, counter and armor checks.
// Fields, projectiles and Echoes cannot spend a stored physical follow-up.
function followUpDamage(f: Duelist, target: Duelist, contact: Contact) {
  if (contact.echo || contact.move.sukdulan !== undefined) return 0
  const { move, strike } = contact
  if (move.skillVfx === 'net') f.passiveTicks = bonusWindow(f.name)
  if (move.technique === 'rush' && strike && Math.abs(f.x - strike.x) >= 80) return 4
  if (move.technique === 'wring' && strike) f.passiveTicks = 110
  if (f.name === 'Pio') {
    if (!strike && (move.technique === 'volley' || move.technique === 'spike')) f.passiveTicks = 120
    if (strike && move.trajectory === 'air' && f.passiveTicks) {
      f.passiveTicks = 0
      return 3
    }
  }
  if (!strike) return 0
  if (f.name === 'Aris' && target.attack?.contact === null && attackPhase(target.attack) === 'recovery') return 2
  if (f.name === 'Dalisay' && !move.skillVfx && !move.trajectory) {
    const gap = Math.abs(f.x - target.x) - (fighters[f.name].width + fighters[target.name].width) / 2
    if (gap >= move.reach * .8) return 2
  }
  const spend = f.passiveTicks && (f.name === 'Mina' || f.name === 'Kiko' ||
    (f.name === 'Ines' && move.skillVfx === 'drum') || (f.name === 'Sela' && move.finisher?.rising))
  if (spend) f.passiveTicks = 0
  if (strike.timing === 'onBeat') f.passiveTicks = bonusWindow(f.name)
  return spend ? 2 : 0
}

function applyContact(
  round: Duel,
  defender: Duelist,
  attacker: Duelist,
  contact: Contact | null,
  preAttack: Duelist['attack'] = defender.attack,
) {
  if (!contact) return
  const move = contact.move
  const incoming = contact.incoming ?? contact.strike?.facing
  if (move.aftershock && !contact.echo && contact.kind === 'parry') attacker.field = undefined

  // 0. Kawala (Throw Tech): an alert grounded defender who pressed ability (I) or guard+light within
  // THROW_TECH_WINDOW breaks the grab cleanly with zero damage and mutual pushback.
  if (
    contact.kind === 'hit' &&
    move.throwDistance &&
    !contact.echo &&
    defender.lift === 0 &&
    defender.stun === 0 &&
    defender.throwTechReady > 0
  ) {
    round.hitstop = Math.max(round.hitstop, 5)
    const awayDef: Direction = defender.x >= attacker.x ? 1 : -1
    for (const [f, dir] of [[defender, awayDef], [attacker, -awayDef as Direction]] as const) {
      f.attack = null
      f.dash = null
      f.lateralSpeed = 0
      f.guardStun = false
      f.guarding = false
      f.stun = Math.max(f.stun, 5)
      f.throwTechReady = 0
      f.thrown = { speed: dir * 32 / 6, ticks: 6 }
      f.feedback = { kind: 'block', ticks: 14, heavy: true, trait: 'throwTech' }
    }
    return
  }

  // 1. Active counter stance (e.g. Mina's Balik-Sikdo): deflects non-throw strikes into an instant Echo riposte.
  const stanceAttack = preAttack
  const stance = stanceAttack?.move.counterStance
  if (
    contact.kind === 'hit' &&
    !move.throwDistance &&
    stance &&
    (stanceAttack?.move.technique !== 'catchMid' ||
      (contact.strike && !contact.echo && !attacker.lift && move.guard === 'mid' &&
        Math.abs(attacker.x - defender.x) <= stance.reach + (fighters[defender.name].width + fighters[attacker.name].width) / 2)) &&
    (!stance.sidestep || (contact.strike && !contact.echo)) &&
    stanceAttack &&
    stanceAttack.age >= 1 &&
    stanceAttack.age <= stance.window
  ) {
    if (contact.strike && move.sukdulan !== undefined) contact.strike.contact = 'spent'
    round.hitstop = Math.max(round.hitstop, 6)
    defender.charge = true
    defender.stun = 0
    defender.guardStun = false
    defender.feedback = { kind: 'parry', ticks: 14, heavy: true, trait: 'counterStance' }
    // Snap counter-stance straight into a brief follow-through pose
    const stanceMove = stanceAttack.move
    defender.attack = { ...stanceAttack, age: stanceMove.startup + stanceMove.active, contact: 'hit' }
    if (contact.strike && !contact.echo) {
      const dist = Math.abs(attacker.x - defender.x)
      if (dist <= stance.reach + (fighters[defender.name].width + fighters[attacker.name].width) / 2) {
        const wasInCombo = (attacker.stun > 0 && !attacker.guardStun) || Boolean(attacker.thrown)
        attacker.comboHits = (wasInCombo ? attacker.comboHits : 0) + 1
        attacker.health = Math.max(0, attacker.health - stance.damage)
        attacker.stun = Math.max(attacker.stun, 18)
        attacker.guardStun = false
        attacker.guarding = false
        attacker.echoQueuedUntil = undefined
        attacker.evadeOrigin = undefined
        attacker.airStep = undefined
        attacker.attack = null
        attacker.dash = null
        attacker.lateralSpeed = 0
        if (stanceMove.technique === 'catchMid') {
          const span = (fighters[attacker.name].width + fighters[defender.name].width) / 2
          const wall = activeTwist(round).wallInset
          const behind = withinArena(attacker.name, defender.x - defender.facing * (span + 42), wall)
          const reverse = (defender.x - behind) * defender.facing >= span
          const distance = reverse ? behind - attacker.x : defender.facing * 65
          defender.attack.reverse = reverse
          defender.attack.age = stanceMove.startup
          attacker.thrown = { speed: distance / THROW_TRAVEL_TICKS, ticks: THROW_TRAVEL_TICKS, arc: 105 }
          attacker.velocity = 0
          attacker.stun = THROW_TRAVEL_TICKS + 5
        }
        attacker.feedback = { kind: 'hit', ticks: 14, heavy: true, trait: 'counterHit', moveName: stanceMove.name, damage: stance.damage }
      } else if (attacker.attack === contact.strike) {
        attacker.attack = {
          ...contact.strike,
          age: move.startup + move.active,
          contact: 'spent',
          parriedPenalty: 8,
          move: { ...move, recovery: move.recovery + 8 },
        }
      }
    }
    return
  }

  // 2. Super Armor (e.g. Belen's Bagang Bakal, Simo's Balikat ng Pantalan, Dangal's Tindig ng Bantay): absorbs 1 non-throw hit.
  if (
    contact.kind === 'hit' &&
    !move.throwDistance &&
    defender.attack?.move.armor &&
    !defender.attack.armorUsed &&
    defender.attack.age < defender.attack.move.startup + defender.attack.move.active
  ) {
    if (contact.strike && (move.finisher || move.branches || move.sukdulan !== undefined)) contact.strike.contact = 'spent'
    defender.attack.armorUsed = true
    const rawDamage = contact.echo ? Math.round(move.damage * 0.55) : move.damage
    const chip = Math.max(1, Math.round(rawDamage * (defender.name === 'Simo' ? .30 : .40)))
    defender.health = Math.max(0, defender.health - chip)
    round.hitstop = Math.max(round.hitstop, 4)
    if (defender.health === 0) {
      defender.attack = null
      defender.dash = null
      defender.lateralSpeed = 0
      defender.guarding = false
      defender.feedback = { kind: 'hit', ticks: 12, heavy: true, incoming, moveName: move.name, echo: contact.echo, damage: chip }
    } else {
      defender.feedback = { kind: 'block', ticks: 12, heavy: true, trait: 'armor', damage: chip }
    }
    return
  }

  const twist = activeTwist(round)
  const sukdulanFinisher = move.sukdulan !== undefined && !finisherFor(attacker.name).strikes[move.sukdulan + 1]
  const heavy = !contact.echo && (move.damage >= 14 || sukdulanFinisher)
  const pause = contact.kind === 'parry' ? 5 : contact.kind === 'hit' ? (heavy ? 6 : 3) : 0
  round.hitstop = Math.max(round.hitstop, pause)
  defender.parry = 0
  if (contact.kind === 'parry') {
    defender.feedback = {
      kind: 'parry', ticks: 12, heavy, incoming, moveName: move.name,
      ...(contact.echo ? { echo: true } : {}),
      ...(move.sukdulan !== undefined ? { sukdulanBeat: move.sukdulan } : {}),
    }
    defender.stun = 0
    defender.guardStun = false
    defender.parryLockout = 0
    if (!contact.echo) {
      defender.charge = true
      if (defender.name === 'Mina') defender.passiveTicks = bonusWindow(defender.name)
      if (twist.parryHeal > 0) {
        defender.health = Math.min(MAX_HEALTH, defender.health + twist.parryHeal)
      }
      if (contact.strike && attacker.attack === contact.strike) {
        // Start at the first recovery step and extend it by six steps (preserved on air landing).
        attacker.attack = {
          ...contact.strike,
          age: move.startup + move.active,
          parriedPenalty: 6,
          move: { ...move, recovery: move.recovery + 6 },
        }
      }
    }
    return
  }

  // 3. Guard Break (e.g. Belen's Pukpok sa Palihan, Aris's Ilaw ng Sereno): shatters normal block (parry still beats it!).
  if (contact.kind === 'block' && move.guardBreak && !contact.echo) {
    round.hitstop = Math.max(round.hitstop, 6)
    const gbChip = 4 + twist.heavyBlockChip
    if (defender.health > 1) defender.health = Math.max(1, defender.health - gbChip)
    defender.guardStun = false
    defender.guarding = false
    const remaining = contact.strike
      ? Math.max(0, move.startup + move.active + move.recovery - contact.strike.age)
      : 0
    defender.stun = Math.max(24, remaining + 6)
    defender.feedback = {
      kind: 'block', ticks: 14, heavy: true, trait: 'guardBreak', moveName: move.name, damage: gbChip,
      ...(move.sukdulan !== undefined ? { sukdulanBeat: move.sukdulan } : {}),
    }
    return
  }

  // Only horizontal knockback is braced. Never shorten a throw or a tether.
  const pushback = (move.pushback ?? 0) * (defender.name === 'Dangal' && !defender.lift ? .8 : 1)
  const wasInCombo = (defender.stun > 0 && !defender.guardStun) || Boolean(defender.thrown)
  defender.guardStun = contact.kind === 'block'
  const echoStun = contact.echo && (newcomer(attacker.name)
    ? fighters[attacker.name].moves[kits[attacker.name].echo].name === move.name
    : echoPlus(attacker.name, move)) ? 12 : 10
  // Grounded live normals/skills stay safe on clean hit (-2f worst case, never punishable for connecting); air jump-ins allow deep links.
  const defaultHitStun = contact.strike
    ? move.trajectory === 'air'
      ? 15
      : !move.trajectory
        ? Math.max(14, move.active + move.recovery - 3)
        : 14
    : 14
  const nextStun = defender.guardStun ? 6 : contact.echo ? echoStun : move.hitStun ?? defaultHitStun
  // Preserve same-tick counter-stance stun symmetrically regardless of P1 vs P2 resolution order.
  const sameTickCounter = !defender.guardStun && defender.feedback?.trait === 'counterHit' && defender.feedback.ticks === 14
  defender.stun = sameTickCounter ? Math.max(defender.stun, nextStun) : nextStun
  if (defender.guardStun) {
    defender.feedback = {
      kind: 'block', ticks: 12, heavy, incoming, moveName: move.name,
      ...(move.sukdulan !== undefined ? { sukdulanBeat: move.sukdulan } : {}),
    }
    const hardened = defender.name === 'Badong' && !defender.lidCooldown && !defender.projectile
    if (heavy && twist.heavyBlockChip > 0 && defender.health > 1) {
      defender.health = Math.max(1, defender.health - Math.max(0, twist.heavyBlockChip - (hardened ? 2 : 0)))
    }
    if (move.pushback && !contact.echo) {
      const away: Direction = defender.x >= attacker.x ? 1 : -1
      defender.thrown = { speed: away * (pushback * (hardened ? .25 : .45)) / 6, ticks: 6 }
    }
    return
  }

  if (!contact.echo && move === fighters.Belen.moves.heavy) {
    attacker.heat = Math.min(2, (attacker.heat ?? 0) + 1)
  }

  // Shorten only the live recovery. The recorded Echo keeps its original timing.
  if (move.sukdulan === undefined && attacker.name === 'Lira' && contact.strike && attacker.attack === contact.strike && move.travel) {
    contact.strike.move = { ...move, recovery: move.recovery - 3 }
  }
  const wasCounterHit = !contact.echo && Boolean(defender.attack)
  const bonusDamage = wasCounterHit && move.counterBonus ? move.counterBonus : 0
  if (bonusDamage > 0) defender.stun += 6
  const priorHits = wasInCombo ? defender.comboHits : 0
  const baseDamage = contact.echo ? Math.round(move.damage * 0.55) : move.damage + bonusDamage + followUpDamage(attacker, defender, contact)
  const scaledDamage = Math.max(1, Math.round(baseDamage * comboScaleFactor(priorHits)))
  defender.comboHits = priorHits + 1
  defender.health = Math.max(0, defender.health - scaledDamage)

  let trait: FeedbackTrait | undefined
  if (bonusDamage > 0) trait = 'counterHit'

  if (move.throwDistance && contact.strike) {
    const facing = contact.strike.facing
    const span = (fighters[attacker.name].width + fighters[defender.name].width) / 2
    const behind = withinArena(defender.name, attacker.x - facing * (span + move.throwDistance), twist.wallInset)
    const reverse = contact.strike.reverse && (attacker.x - behind) * facing >= span
    contact.strike.reverse = Boolean(reverse)
    defender.thrown = {
      speed: (reverse ? behind - defender.x : facing * move.throwDistance) / THROW_TRAVEL_TICKS,
      ticks: THROW_TRAVEL_TICKS, arc: reverse ? 136 : 82, bounceable: !reverse,
    }
    defender.velocity = 0
    defender.stun = THROW_TRAVEL_TICKS + 6
  } else if (move.pullDistance && !contact.echo) {
    const towardAttacker: Direction = attacker.x >= defender.x ? 1 : -1
    const minSpan = (fighters[attacker.name].width + fighters[defender.name].width) / 2 + 12
    const available = Math.max(0, Math.abs(attacker.x - defender.x) - minSpan)
    const pull = Math.min(move.pullDistance, available)
    if (contact.strike?.selfPull) {
      contact.strike.reel = Math.min(96, available)
    } else if (pull > 4) {
      defender.thrown = { speed: towardAttacker * pull / 8, ticks: 8 }
      defender.velocity = 2.5
    }
    trait ??= 'pull'
  } else if (move.pushback && !contact.echo) {
    const away: Direction = defender.x >= attacker.x ? 1 : -1
    defender.thrown = { speed: away * pushback / 8, ticks: 8, bounceable: pushback >= 36 }
    defender.velocity = move.rising ? 6 : 3
  }

  if (move.echoGrant && !contact.echo) {
    attacker.charge = true
    trait ??= 'echoGrant'
  }

  // A projectile may outlive its casting animation or land during another move.
  defender.feedback = {
    kind: 'hit', ticks: 12, heavy: heavy || bonusDamage > 0, trait, damage: scaledDamage,
    ...(move.skillVfx === 'net' ? { net: 'caught' as const } : {}),
    comboFrom: priorHits && !contact.echo ? contact.strike?.comboFrom : undefined,
    moveName: move.name, incoming, echo: contact.echo, sukdulanBeat: move.sukdulan,
  }
  defender.echoQueuedUntil = undefined
  defender.evadeOrigin = undefined
  defender.airStep = undefined
  defender.attack = null
  defender.dash = null
  defender.lateralSpeed = 0
  defender.guarding = false
}

// Test the space the fighter left on the last active frame. Only a genuine
// melee miss counts, even if the dash ends at the stage boundary or finished
// cleanly during a slow heavy/skill windup.
function rewardEvasion(f: Duelist, rival: Duelist) {
  const x = f.evadeOrigin?.x ?? f.dash?.origin
  const a = rival.attack
  if (x === undefined || !a || a.contact || a.age !== a.move.startup + a.move.active - 1) return
  if (!strikeImpact(rival, { ...f, x }, a, rival.x, false)) return
  f.evadeOrigin = undefined
  if (f.name === 'Sela') f.passiveTicks = bonusWindow(f.name)
  if (f.name === 'Pilar' && !f.field) {
    f.field = { kind: 'smoke', x, facing: f.facing, age: 0, duration: 16 }
  }
}

function tightenNet(owner: Duelist, rival: Duelist) {
  const request = owner.bufferedAttack
  if (rival.feedback?.net !== 'caught' || owner.stun || request?.move !== 'ability') return
  owner.bufferedAttack = null
  rival.feedback.net = 'tight'
  rival.feedback.ticks = 8
  const gap = Math.abs(owner.x - rival.x)
  const remaining = Math.abs(rival.thrown?.speed ?? 0) * (rival.thrown?.ticks ?? 0)
  const pull = Math.min(remaining + 94, gap - (fighters[owner.name].width + fighters[rival.name].width) / 2 - 12)
  if (pull > 0) rival.thrown = { speed: Math.sign(owner.x - rival.x) * pull / 8, ticks: 8 }
}

// Accept a late recovery tap, including during hitstop. A new strike, a hit
// or an empty recording must never fire the player's old request.
function bufferEcho(f: Duelist, input: Input, tick: number) {
  if (f.echoQueuedUntil !== undefined && (f.echoQueuedUntil < tick || f.stun || f.thrown)) f.echoQueuedUntil = undefined
  if (!input.echo || !f.charge || !f.latestStrike || f.echo || f.lift || f.stun || f.thrown || f.dash) return
  if (f.attack) {
    const { move, age } = f.attack
    if (move.startup + move.active + move.recovery - age > ATTACK_BUFFER_TICKS) return
  }
  f.echoQueuedUntil = tick + ATTACK_BUFFER_TICKS - 1
}

export function stepRound(round: Duel, playerInput: Input, opponentInput: Input = idleInput) {
  const { player, opponent } = round
  if (!round.result) {
    bufferEcho(player, playerInput, round.elapsed)
    bufferEcho(opponent, opponentInput, round.elapsed)
    bufferAttack(player, opponent.x, playerInput, round.elapsed, round.practice)
    bufferAttack(opponent, player.x, opponentInput, round.elapsed, round.practice)
  }
  if (round.hitstop > 0) {
    round.hitstop--
    return
  }
  if (round.result) return
  const playerX = player.x
  const opponentX = opponent.x
  const previousOrder = playerX <= opponentX ? -1 : 1
  const previous = [player, opponent].map(({ facing, stride, dash }) => ({ facing, stride, dash: dash?.direction }))
  if (round.clash && --round.clash.ticks <= 0) round.clash = null
  if (round.wallBounce && --round.wallBounce.ticks <= 0) round.wallBounce = null
  tightenNet(player, opponent)
  tightenNet(opponent, player)
  move(round, player, opponentX, playerInput, round.elapsed)
  move(round, opponent, playerX, opponentInput, round.elapsed)
  const { wallInset } = activeTwist(round)
  separateBodies(player, opponent, previousOrder, wallInset)
  for (const [fighter, start] of [[player, playerX], [opponent, opponentX]] as const) {
    if (!fighter.walking) continue
    const distance = Math.abs(fighter.x - start)
    fighter.walking = distance > .001
    if (fighter.walking) fighter.stride += distance
  }
  advanceProjectile(player, wallInset)
  advanceProjectile(opponent, wallInset)

  reflectShot(round, player, opponent)
  reflectShot(round, opponent, player)

  // Resolve clashes before emitting a new bell pulse.
  const clashed = resolveWeaponClash(round)
  advanceField(player, wallInset)
  advanceField(opponent, wallInset)

  if (!clashed) {
    // Collect both contacts before either fighter can be put in hit stun.
    const playerContact = checkContact(opponent, player, wallInset, playerX)
    const opponentContact = checkContact(player, opponent, wallInset, opponentX)
    if (!playerContact) rewardEvasion(player, opponent)
    if (!opponentContact) rewardEvasion(opponent, player)
    const playerStance = player.attack
    const opponentStance = opponent.attack
    applyContact(round, player, opponent, playerContact, playerStance)
    applyContact(round, opponent, player, opponentContact, opponentStance)
  }

  const [oldPlayer, oldOpponent] = previous
  updateFootwork(player, playerInput, oldPlayer.stride, oldPlayer.facing, oldPlayer.dash)
  updateFootwork(opponent, opponentInput, oldOpponent.stride, oldOpponent.facing, oldOpponent.dash)
  round.elapsed++
  if (round.practice) {
    if (player.health === 0) player.health = MAX_HEALTH
    if (opponent.health === 0) opponent.health = MAX_HEALTH
    return
  }
  const knockout = player.health === 0 || opponent.health === 0
  if (knockout || secondsLeft(round) === 0) {
    const winner = player.health > opponent.health ? player.name : opponent.name
    round.result = { winner: player.health === opponent.health ? null : winner, reason: knockout ? 'knockout' : 'time' }
  }
}

export function sparringInput(round: Round, difficulty: Difficulty = 'normal'): Input {
  return computeCpuInput(round, difficulty)
}
