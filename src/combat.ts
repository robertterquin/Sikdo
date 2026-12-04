import { defaultRival, fighters, type FighterName, type GuardType, type Move, type MoveId, type ProjectileProfile } from './moves'
import { footworkProfiles, updateFootwork, type Footwork } from './footwork'

export const TICKS_PER_SECOND = 60
export const MAX_HEALTH = 100
export const PARRY_WINDOW = 4
export const PARRY_LOCKOUT = 20
export const ECHO_CUE = 8
export const ATTACK_BUFFER_TICKS = 5
export const arena = { width: 1000, height: 430, floor: 340, left: 62, right: 938 }

export type Direction = -1 | 1
export type Rect = { x: number; y: number; width: number; height: number }
type AttackPhase = 'windup' | 'active' | 'recovery'
type Impact = 'hit' | 'block' | 'parry'

export type Input = {
  move: Direction | 0
  dash: Direction | 0
  jump: boolean
  crouch: boolean
  guard: boolean
  guardPressed: boolean
  attack: 'light' | 'heavy' | 'ability' | null
  echo: boolean
}

const GRAVITY = 0.9
const AIR_ATTACK_LANDING_RECOVERY = 6
const THROW_TRAVEL_TICKS = 10

export type Strike = {
  move: Move
  x: number
  facing: Direction
  airborne?: { lift: number; velocity: number }
}
type ActiveStrike = Strike & { age: number; contact: Impact | 'spent' | null; comboQueued: boolean }
export type Projectile = {
  move: Move
  profile: ProjectileProfile
  x: number
  facing: Direction
  remaining: number
}

export type Fighter = {
  name: FighterName
  x: number
  lift: number
  velocity: number
  facing: Direction
  health: number
  crouching: boolean
  walking: boolean
  lateralSpeed: number
  stride: number
  landing: number
  footwork: Footwork | null
  dash: { direction: Direction; age: number; duration: number; back: boolean } | null
  guarding: boolean
  attack: ActiveStrike | null
  bufferedAttack: { move: MoveId; expiresAt: number } | null
  projectile: Projectile | null
  thrown: { speed: number; ticks: number } | null
  latestStrike: Strike | null
  echo: ActiveStrike | null
  charge: boolean
  parry: number
  parryLockout: number
  stun: number
  guardStun: boolean
  feedback: { kind: Impact; ticks: number; heavy: boolean } | null
}

export type Round = {
  player: Fighter
  opponent: Fighter
  practice: boolean
  elapsed: number
  hitstop: number
  result: { winner: FighterName | null; reason: 'knockout' | 'time' } | null
}

export const idleInput: Input = {
  move: 0, dash: 0, jump: false, crouch: false, guard: false, guardPressed: false, attack: null, echo: false,
}

export function createRound(player: FighterName, practice = false, rival = defaultRival(player)): Round {
  const makeFighter = (name: FighterName, x: number, facing: Direction): Fighter => ({
    name, x, facing, health: MAX_HEALTH, lift: 0, velocity: 0, crouching: false, walking: false, guarding: false,
    lateralSpeed: 0, stride: 0, landing: 0, footwork: null, dash: null,
    attack: null, bufferedAttack: null, projectile: null, thrown: null, latestStrike: null, echo: null, charge: false, parry: 0, parryLockout: 0,
    stun: 0, guardStun: false, feedback: null,
  })
  const spacing = practice ? 53 : 170
  return {
    player: makeFighter(player, 500 - spacing, 1),
    opponent: makeFighter(rival === player ? defaultRival(player) : rival, 500 + spacing, -1),
    practice, elapsed: 0, hitstop: 0, result: null,
  }
}

export function secondsLeft(round: Round): number {
  return Math.max(0, Math.ceil((60 * TICKS_PER_SECOND - round.elapsed) / TICKS_PER_SECOND))
}

export function hurtbox(fighter: Fighter): Rect {
  const { width, height } = fighters[fighter.name]
  const poseHeight = fighter.crouching ? height * 0.68 : height
  return { x: fighter.x - width / 2, y: arena.floor - fighter.lift - poseHeight, width, height: poseHeight }
}

export function attackPhase(attack: ActiveStrike | null): AttackPhase | null {
  if (!attack) return null
  if (attack.age < attack.move.startup) return 'windup'
  if (attack.age < attack.move.startup + attack.move.active) return 'active'
  return 'recovery'
}

function travelAt(strike: Strike, age: number) {
  const progress = Math.max(0, Math.min(age, strike.move.startup)) / strike.move.startup
  return (strike.move.travel ?? 0) * strike.facing * progress
}

function withinArena(name: FighterName, x: number) {
  const half = fighters[name].width / 2
  return Math.max(arena.left + half, Math.min(arena.right - half, x))
}

export function echoPosition(fighter: Fighter): number | null {
  const echo = fighter.echo
  return echo ? withinArena(fighter.name, echo.x + travelAt(echo, echo.age)) : null
}

export function echoLift(fighter: Fighter): number {
  const echo = fighter.echo
  if (!echo?.airborne) return 0
  const { lift, velocity } = echo.airborne
  const ticks = Math.max(0, echo.age + 1)
  return Math.max(0, lift + velocity * ticks - GRAVITY * ticks * (ticks - 1) / 2)
}

export function strikeZone(name: FighterName, x: number, strike: Strike, lift = 0): Rect {
  const { reach, guard, trajectory } = strike.move
  const front = x + strike.facing * fighters[name].width / 2
  const [top, height] = trajectory === 'air' ? [78, 100]
    : trajectory === 'antiAir' ? [230, 99]
      : guard === 'low' ? [44, 29] : guard === 'overhead' ? [115, 67] : [81, 39]
  return { x: strike.facing === 1 ? front : front - reach, y: arena.floor - lift - top, width: reach, height }
}

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y

function command(input: Input, toward: Direction, grounded: boolean): MoveId | null {
  if (!grounded) return input.attack === 'light' || input.attack === 'heavy' ? 'air' : null
  if (input.attack === 'ability') return 'ability'
  if (input.attack === 'light') return input.crouch ? 'low' : 'light'
  if (input.attack === 'heavy') {
    if (input.crouch) return 'antiAir'
    if (input.move === toward) return 'forward'
    return input.move ? 'back' : 'heavy'
  }
  return null
}

function facingToward(fighter: Fighter, opponentX: number): Direction {
  if (opponentX === fighter.x) return fighter.facing
  return opponentX > fighter.x ? 1 : -1
}

function bufferAttack(fighter: Fighter, opponentX: number, input: Input, tick: number) {
  const move = command(input, facingToward(fighter, opponentX), fighter.lift === 0)
  if (move) fighter.bufferedAttack = { move, expiresAt: tick + ATTACK_BUFFER_TICKS }
}

function beginStrike(fighter: Fighter, move: MoveId, facing: Direction) {
  const strike: Strike = { move: fighters[fighter.name].moves[move], x: fighter.x, facing }
  if (move === 'air') strike.airborne = { lift: fighter.lift, velocity: fighter.velocity }
  fighter.facing = facing
  fighter.bufferedAttack = null
  if (!strike.move.projectile && !strike.move.throwDistance) fighter.latestStrike = strike
  fighter.attack = { ...strike, age: 0, contact: null, comboQueued: false }
  fighter.crouching = false
}

function tickStrike(strike: ActiveStrike): boolean {
  strike.age++
  return strike.age < strike.move.startup + strike.move.active + strike.move.recovery
}

function stepDash(fighter: Fighter, dash: NonNullable<Fighter['dash']>) {
  const progress = (dash.age + .5) / dash.duration
  const speed = fighters[fighter.name].dashSpeed * Math.sin(Math.PI * progress) * (dash.back ? .76 : 1)
  fighter.x = withinArena(fighter.name, fighter.x + speed * dash.direction)
  dash.age++
}

function moveLaterally(fighter: Fighter, direction: Direction | 0, airborne: boolean) {
  const data = fighters[fighter.name]
  const topSpeed = airborne ? data.airSpeed : data.speed
  const target = topSpeed * direction
  const maxChange = topSpeed * (direction ? .58 : .83)
  const change = Math.max(-maxChange, Math.min(maxChange, target - fighter.lateralSpeed))
  fighter.lateralSpeed += change
  const x = withinArena(fighter.name, fighter.x + fighter.lateralSpeed)
  if (x === fighter.x) fighter.lateralSpeed = 0
  fighter.walking = !airborne && x !== fighter.x
  fighter.x = x
}

function move(fighter: Fighter, opponentX: number, input: Input, tick: number) {
  const data = fighters[fighter.name]
  const toward = facingToward(fighter, opponentX)
  const grounded = fighter.lift === 0
  if (fighter.bufferedAttack && fighter.bufferedAttack.expiresAt < tick) fighter.bufferedAttack = null
  fighter.walking = false
  if (fighter.landing > 0) fighter.landing--
  if (fighter.feedback && --fighter.feedback.ticks === 0) fighter.feedback = null
  if (fighter.stun > 0 && --fighter.stun === 0) fighter.guardStun = false
  if (fighter.parryLockout > 0) fighter.parryLockout--
  if (fighter.parry > 0) fighter.parry--
  if (fighter.echo && (!tickStrike(fighter.echo) || (
    fighter.echo.airborne && fighter.echo.age >= 0 && echoLift(fighter) === 0
  ))) fighter.echo = null

  if (fighter.thrown) {
    fighter.x = withinArena(fighter.name, fighter.x + fighter.thrown.speed)
    if (--fighter.thrown.ticks === 0) fighter.thrown = null
  }
  if (fighter.dash && fighter.dash.age === fighter.dash.duration) fighter.dash = null
  if (fighter.dash) {
    stepDash(fighter, fighter.dash)
    return
  }

  if (fighter.attack) {
    const attack = fighter.attack
    if (fighter.bufferedAttack && attack.move.combo === fighter.bufferedAttack.move &&
        attack.age < attack.move.startup + attack.move.active + 4) {
      attack.comboQueued = true
      fighter.bufferedAttack = null
    }
    if (attack.contact === 'hit' && attack.comboQueued && attack.move.combo) {
      beginStrike(fighter, attack.move.combo, toward)
      return
    }
    const oldTravel = travelAt(attack, attack.age)
    const active = tickStrike(attack)
    if (active && attack.move.travel) {
      fighter.x = withinArena(fighter.name, fighter.x + travelAt(attack, attack.age) - oldTravel)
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
  if (canAct && grounded && input.echo && fighter.charge && fighter.latestStrike && !fighter.echo) {
    fighter.echo = { ...fighter.latestStrike, age: -ECHO_CUE, contact: null, comboQueued: false }
    fighter.charge = false
  }
  if (free && !fighter.guarding && fighter.parry === 0) {
    if (canAct) {
      const jumping = grounded && input.jump && !fighter.crouching
      if (jumping) fighter.velocity = data.jumpSpeed
      const buffered = fighter.bufferedAttack?.move
      const strike = jumping && buffered && buffered !== 'ability' ? 'air' : buffered
      const airborne = !grounded || jumping
      if (strike && (strike === 'air') === airborne && (strike !== 'ability' || !fighter.projectile)) {
        beginStrike(fighter, strike, toward)
      } else if (input.dash && !airborne && !fighter.crouching) {
        const back = input.dash !== toward
        fighter.lateralSpeed = 0
        fighter.dash = { direction: input.dash, age: 0, duration: back ? 11 : 13, back }
        stepDash(fighter, fighter.dash)
        return
      }
    }
    const airborne = !grounded || fighter.velocity > 0
    if (!fighter.crouching && (airborne || !fighter.attack)) {
      moveLaterally(fighter, input.move, airborne)
    } else {
      fighter.lateralSpeed = 0
    }
  } else {
    fighter.lateralSpeed = 0
  }
  if (!grounded || fighter.velocity > 0) {
    fighter.lift = Math.max(0, fighter.lift + fighter.velocity)
    fighter.velocity = fighter.lift > 0 ? fighter.velocity - GRAVITY : 0
    if (fighter.lift === 0) {
      fighter.landing = footworkProfiles[fighter.name].landing.ticks
      if (fighter.bufferedAttack?.move === 'air') fighter.bufferedAttack = null
      if (fighter.attack?.airborne) {
        fighter.attack = null
        fighter.stun = Math.max(fighter.stun, AIR_ATTACK_LANDING_RECOVERY)
      }
    }
  }
}

function separateBodies(player: Fighter, opponent: Fighter, previousOrder: Direction) {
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
  left.x = withinArena(left.name, middle - span / 2)
  right.x = withinArena(right.name, middle + span / 2)
  if (right.x - left.x < span) {
    if (left.x > middle - span / 2) right.x = left.x + span
    else left.x = right.x - span
  }
}

export function projectileBox(projectile: Projectile): Rect {
  const { width, height, altitude } = projectile.profile
  return { x: projectile.x - width / 2, y: arena.floor - altitude - height / 2, width, height }
}

function advanceProjectile(fighter: Fighter) {
  const projectile = fighter.projectile
  if (projectile && projectile.remaining > 0) {
    const travel = Math.min(projectile.profile.speed, projectile.remaining)
    projectile.x += projectile.facing * travel
    projectile.remaining -= travel
    return
  }
  fighter.projectile = null

  const attack = fighter.attack
  const profile = attack?.move.projectile
  if (!attack || !profile || attack.age !== attack.move.startup) return
  const facing = attack.facing
  const x = fighter.x + facing * (fighters[fighter.name].width + profile.width) / 2
  const edge = facing === 1 ? arena.right : arena.left
  const remaining = Math.min(attack.move.reach, (edge - x) * facing)
  if (remaining > 0) fighter.projectile = { move: attack.move, profile, x, facing, remaining }
}

type Contact = { kind: Impact; move: Move; echo: boolean; strike?: ActiveStrike }

function impactFor(defender: Fighter, guard: GuardType, facingThreat: boolean): Impact {
  const rightHeight = guard === 'mid' || defender.crouching === (guard === 'low')
  if (rightHeight && facingThreat && defender.lift === 0) {
    if (defender.parry > 0) return 'parry'
    if (defender.guarding) return 'block'
  }
  return 'hit'
}

function strikeImpact(attacker: Fighter, defender: Fighter, strike: ActiveStrike | null, x: number, echo: boolean): Impact | null {
  if (!strike || strike.move.projectile || strike.contact || attackPhase(strike) !== 'active') return null
  const lift = echo ? echoLift(attacker) : attacker.lift
  if (!overlaps(strikeZone(attacker.name, x, strike, lift), hurtbox(defender))) return null
  if (strike.move.throwDistance) return defender.lift === 0 ? 'hit' : null
  return impactFor(defender, strike.move.guard, echo || defender.facing === (x > defender.x ? 1 : -1))
}

function checkContact(attacker: Fighter, defender: Fighter): Contact | null {
  const live = attacker.attack
  const echo = attacker.echo
  const projectile = attacker.projectile
  const liveImpact = strikeImpact(attacker, defender, live, attacker.x, false)
  const echoImpact = strikeImpact(attacker, defender, echo, echoPosition(attacker) ?? attacker.x, true)
  const projectileImpact = projectile && overlaps(projectileBox(projectile), hurtbox(defender))
    ? impactFor(defender, projectile.move.guard, defender.facing === -projectile.facing) : null
  if (projectileImpact) attacker.projectile = null
  if (liveImpact && live) {
    live.contact = liveImpact
    if (echoImpact && echo) echo.contact = 'spent'
    return { kind: liveImpact, move: live.move, strike: live, echo: false }
  }
  if (projectileImpact && projectile) {
    if (echoImpact && echo) echo.contact = 'spent'
    return { kind: projectileImpact, move: projectile.move, echo: false }
  }
  if (!echoImpact || !echo) return null
  echo.contact = echoImpact
  return { kind: echoImpact, move: echo.move, strike: echo, echo: true }
}

function applyContact(round: Round, defender: Fighter, attacker: Fighter, contact: Contact | null) {
  if (!contact) return
  const heavy = !contact.echo && contact.move.damage >= 14
  const pause = contact.kind === 'parry' ? 5 : contact.kind === 'hit' ? (heavy ? 6 : 3) : 0
  round.hitstop = Math.max(round.hitstop, pause)
  defender.feedback = { kind: contact.kind, ticks: 12, heavy }
  defender.parry = 0
  if (contact.kind === 'parry') {
    defender.stun = 0
    defender.guardStun = false
    if (!contact.echo) {
      defender.charge = true
      if (contact.strike && attacker.attack === contact.strike) {
        // Start at the first recovery step and extend it by six steps.
        const move = contact.strike.move
        attacker.attack = { ...contact.strike, age: move.startup + move.active, move: { ...move, recovery: move.recovery + 6 } }
      }
    }
    return
  }
  defender.guardStun = contact.kind === 'block'
  defender.stun = defender.guardStun ? 6 : contact.echo ? 10 : contact.move.hitStun ?? 14
  if (defender.guardStun) return
  const damage = contact.move.damage
  defender.health = Math.max(0, defender.health - (contact.echo ? Math.round(damage * 0.55) : damage))
  if (contact.move.throwDistance && contact.strike) {
    defender.thrown = {
      speed: contact.strike.facing * contact.move.throwDistance / THROW_TRAVEL_TICKS,
      ticks: THROW_TRAVEL_TICKS,
    }
    defender.velocity = 6
  }
  defender.attack = null
  defender.dash = null
  defender.lateralSpeed = 0
  defender.guarding = false
}

export function stepRound(round: Round, playerInput: Input, opponentInput: Input = idleInput) {
  const { player, opponent } = round
  if (!round.result) {
    bufferAttack(player, opponent.x, playerInput, round.elapsed)
    bufferAttack(opponent, player.x, opponentInput, round.elapsed)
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
  move(player, opponentX, playerInput, round.elapsed)
  move(opponent, playerX, opponentInput, round.elapsed)
  separateBodies(player, opponent, previousOrder)
  for (const [fighter, start] of [[player, playerX], [opponent, opponentX]] as const) {
    if (!fighter.walking) continue
    const distance = Math.abs(fighter.x - start)
    fighter.walking = distance > .001
    if (fighter.walking) fighter.stride += distance
  }
  advanceProjectile(player)
  advanceProjectile(opponent)

  // Collect both contacts before either fighter can be put in hit stun.
  const playerContact = checkContact(opponent, player)
  const opponentContact = checkContact(player, opponent)
  applyContact(round, player, opponent, playerContact)
  applyContact(round, opponent, player, opponentContact)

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

const cpuMoves = ['light', 'heavy', 'low', 'forward'] as const

export function sparringInput(round: Round): Input {
  const { opponent, player } = round
  const data = fighters[opponent.name]
  const choice = cpuMoves[Math.floor(round.elapsed / 64) % cpuMoves.length]
  const move = data.moves[choice]
  const toward = player.x > opponent.x ? 1 : -1
  const reach = move.reach + (data.width + fighters[player.name].width) / 2 + (move.travel ?? 0)
  const distance = Math.abs(player.x - opponent.x)

  const threat = player.attack
  const reaction = opponent.name === 'Dangal' ? 16 : 15
  if (!opponent.attack && threat && distance <= reach && Math.floor(round.elapsed / 64) % 3 === 1 &&
      threat.age >= reaction && attackPhase(threat) !== 'recovery') {
    return { ...idleInput, guard: true, guardPressed: threat.age === reaction, crouch: threat.move.guard === 'low' }
  }

  const saved = opponent.latestStrike
  const echo = opponent.charge && saved && !opponent.echo && round.elapsed % 64 === 18 &&
    overlaps(strikeZone(opponent.name, saved.x + (saved.move.travel ?? 0) * saved.facing, saved), hurtbox(player))
  if (echo) return { ...idleInput, echo: true }

  const antiAir = data.moves.antiAir
  const antiAirReach = antiAir.reach + (data.width + fighters[player.name].width) / 2
  if (player.lift > 35 && player.velocity > 0 && distance <= antiAirReach && round.elapsed % 24 === 0) {
    return { ...idleInput, crouch: true, attack: 'heavy' }
  }

  const incoming = player.projectile
  if (incoming && (opponent.x - incoming.x) * incoming.facing > 0 &&
      Math.abs(opponent.x - incoming.x) <= incoming.profile.speed * 7 &&
      Math.floor(round.elapsed / 80) % 3 !== 0) {
    return { ...idleInput, guard: true, crouch: incoming.move.guard === 'low' }
  }
  const ability = data.moves.ability
  const abilityRange = ability.reach + (data.width + fighters[player.name].width) / 2 + (ability.travel ?? 0)
  const canUseAbility = ability.projectile ? distance > 215 && distance < ability.reach : distance <= abilityRange
  if (canUseAbility && player.lift < 20 && round.elapsed % 140 === 38) {
    return { ...idleInput, attack: 'ability' }
  }

  if (distance <= reach && player.lift < 45 && round.elapsed % 64 === 30) {
    return {
      ...idleInput,
      move: choice === 'forward' ? toward : 0,
      crouch: choice === 'low',
      attack: choice === 'light' || choice === 'low' ? 'light' : 'heavy',
    }
  }
  if (distance > reach + 70 && round.elapsed % 128 === 24) return { ...idleInput, dash: toward }
  return { ...idleInput, move: distance > reach - 18 ? toward : 0 }
}
