import { describe, expect, it } from 'vitest'
import { arena, ATTACK_BUFFER_TICKS, attackPhase, createRound, echoLift, echoPosition, ECHO_CUE, idleInput, PARRY_LOCKOUT, secondsLeft, stepRound } from '../src/game/combat'
import { fighters, roster } from '../src/game/moves'
import { freePracticeInput, practiceInput, startDrill, updateDrill } from '../src/game/practice'

function advance(round: ReturnType<typeof createRound>, ticks: number) {
  const until = round.elapsed + ticks
  while (round.elapsed < until && !round.result) stepRound(round, idleInput)
}

describe('graybox round', () => {
  it.each(['Lira', 'Dangal'] as const)('%s can hit once at the authored timing in mirrored test positions', (name) => {
    const round = createRound(name)
    round.player.x = name === 'Lira' ? 455 : 545
    round.opponent.x = name === 'Lira' ? 545 : 455
    const move = fighters[name].moves.light

    stepRound(round, { ...idleInput, attack: 'light' })
    advance(round, move.startup - 1)
    expect(attackPhase(round.player.attack)).toBe('windup')
    expect(round.opponent.health).toBe(100)
    advance(round, 1)
    expect(attackPhase(round.player.attack)).toBe('active')
    expect(round.opponent.health).toBe(100 - move.damage)
    advance(round, move.active)
    expect(attackPhase(round.player.attack)).toBe('recovery')
    expect(round.opponent.health).toBe(100 - move.damage)
    advance(round, move.recovery - 1)
    expect(attackPhase(round.player.attack)).toBe('recovery')
    advance(round, 1)
    expect(round.player.attack).toBeNull()
  })

  it('guards a strike without taking damage', () => {
    const round = createRound('Lira')
    round.player.x = 455
    round.opponent.x = 545
    const guard = { ...idleInput, guard: true }
    stepRound(round, { ...idleInput, attack: 'light' }, guard)
    for (let step = 0; step < fighters.Lira.moves.light.startup; step++) stepRound(round, idleInput, guard)
    expect(round.opponent.health).toBe(100)
    expect(round.opponent.feedback?.kind).toBe('block')
  })

  it('occludes an attack when the opponent jumps above its hitbox', () => {
    const round = createRound('Lira')
    round.player.x = 455
    round.opponent.x = 545
    stepRound(round, idleInput, { ...idleInput, jump: true })
    stepRound(round, { ...idleInput, attack: 'light' })
    advance(round, fighters.Lira.moves.light.startup + fighters.Lira.moves.light.active)
    expect(round.opponent.lift).toBeGreaterThan(81)
    expect(round.opponent.health).toBe(100)
  })

  it('keeps both fighters inside the stage and prevents walking through them', () => {
    const round = createRound('Lira')
    const walkRight = { ...idleInput, move: 1 } as const
    for (let step = 0; step < 200; step++) stepRound(round, walkRight, walkRight)
    expect(round.opponent.x).toBe(arena.right - fighters.Dangal.width / 2)
    expect(round.opponent.x - round.player.x).toBe((fighters.Lira.width + fighters.Dangal.width) / 2)
  })

  it('resolves simultaneous knockout contacts as a draw and freezes the round', () => {
    const round = createRound('Lira')
    round.player.x = 455
    round.opponent.x = 545
    round.player.health = 1
    round.opponent.health = 1
    stepRound(round, { ...idleInput, attack: 'light' }, { ...idleInput, attack: 'light' })
    round.elapsed = 0
    round.player.attack!.age = fighters.Lira.moves.light.startup - 1
    round.opponent.attack!.age = fighters.Dangal.moves.light.startup - 1
    stepRound(round, idleInput)
    expect(round.result).toEqual({ winner: null, reason: 'knockout' })
    advance(round, 1)
    expect(round.elapsed).toBe(1)
    expect(createRound('Dangal').player.health).toBe(100)
  })

  it('ends at 60 seconds and awards the round to the healthier fighter', () => {
    const round = createRound('Dangal')
    round.opponent.health = 99
    advance(round, 3599)
    expect(secondsLeft(round)).toBe(1)
    expect(round.result).toBeNull()
    advance(round, 1)
    expect(secondsLeft(round)).toBe(0)
    expect(round.result).toEqual({ winner: 'Dangal', reason: 'time' })
  })
})

const light = { ...idleInput, attack: 'light' } as const
const heavy = { ...idleInput, attack: 'heavy' } as const
const guard = { ...idleInput, guard: true } as const
const parry = { ...guard, guardPressed: true } as const
const echo = { ...idleInput, echo: true } as const

function inRange(practice = false) {
  const round = createRound('Lira', practice)
  round.player.x = 450
  round.opponent.x = 550
  return round
}

describe('Phase 3 combat', () => {
  it.each([['Lira', 1], ['Lira', -1], ['Dangal', 1], ['Dangal', -1]] as const)(
    'selects all five moves for %s facing %s',
    (name, facing) => {
      const cases = [
        [light, 'light'],
        [{ ...light, crouch: true }, 'low'],
        [heavy, 'heavy'],
        [{ ...heavy, move: facing }, 'forward'],
        [{ ...heavy, move: -facing as -1 | 1 }, 'back'],
      ] as const
      for (const [input, move] of cases) {
        const round = createRound(name)
        round.player.x = 500 - facing * 80
        round.opponent.x = 500 + facing * 80
        stepRound(round, input)
        expect(round.player.latestStrike).toEqual({ move: fighters[name].moves[move], x: 500 - facing * 80, facing })
      }
    },
  )

  it('requires low guard for sweeps and standing guard for overheads', () => {
    for (const crouch of [false, true]) {
      const low = inRange()
      const blocking = { ...guard, crouch }
      stepRound(low, { ...light, crouch: true }, blocking)
      for (let i = 0; i < fighters.Lira.moves.low.startup; i++) stepRound(low, idleInput, blocking)
      expect(low.opponent.health).toBe(crouch ? 100 : 91)

      const overhead = inRange()
      stepRound(overhead, blocking, heavy)
      for (let i = 0; i < fighters.Dangal.moves.heavy.startup; i++) stepRound(overhead, blocking)
      expect(overhead.player.health).toBe(crouch ? 82 : 100)
    }
  })

  it.each(roster)('lets %s chain the designed combo after a clean light hit', (name) => {
    const round = createRound(name, true)
    const { light: starter } = fighters[name].moves
    const followup = starter.combo!
    stepRound(round, light)
    advance(round, starter.startup)
    expect(round.opponent.health).toBe(100 - starter.damage)
    stepRound(round, { ...heavy, move: followup === 'forward' ? round.player.facing : 0 })
    expect(round.player.attack?.move).toBe(starter)
    advance(round, 1)
    expect(round.player.attack?.move).toBe(fighters[name].moves[followup])
    while (attackPhase(round.player.attack) === 'windup') stepRound(round, idleInput, guard)
    expect(round.opponent.health).toBe(100 - starter.damage - fighters[name].moves[followup].damage)
  })

  it.each([true, false])('keeps light recovery after a block or miss (blocked = %s)', (blocked) => {
    const round = blocked ? inRange() : createRound('Lira')
    stepRound(round, light, blocked ? guard : idleInput)
    for (let i = 0; i < fighters.Lira.moves.light.startup; i++) {
      stepRound(round, idleInput, blocked ? guard : idleInput)
    }
    stepRound(round, heavy)
    expect(round.player.attack?.move).toBe(fighters.Lira.moves.light)
    expect(round.opponent.health).toBe(100)
  })

  it('rewards a fresh parry with one charge and sends the live attacker into extended recovery', () => {
    const round = inRange()
    const move = fighters.Dangal.moves.light
    stepRound(round, idleInput, light)
    advance(round, move.startup - 1)
    stepRound(round, parry)
    expect(round.player.health).toBe(100)
    expect(round.player.charge).toBe(true)
    expect(round.player.feedback?.kind).toBe('parry')
    expect(round.opponent.attack?.move.recovery).toBe(move.recovery + 6)
    expect(attackPhase(round.opponent.attack)).toBe('recovery')
  })

  it('continues ordinary guard after the parry window and suppresses a fresh parry during lockout', () => {
    const round = inRange()
    stepRound(round, parry, light)
    advance(round, 6)
    stepRound(round, parry)
    stepRound(round, guard)
    expect(round.player.charge).toBe(false)
    expect(round.player.feedback?.kind).toBe('block')
    expect(round.player.health).toBe(100)
    expect(round.player.parryLockout).toBe(PARRY_LOCKOUT - 8)
  })

  it('keeps the charge for an invalid activation and replays a whiff at its old spot after a side switch', () => {
    const round = createRound('Lira')
    round.player.charge = true
    stepRound(round, echo)
    expect(round.player.charge).toBe(true)
    const x = round.player.x
    stepRound(round, light)
    advance(round, 24)
    expect(round.opponent.health).toBe(100)

    round.player.x = 800
    round.opponent.x = x + 80
    stepRound(round, { ...echo, move: 1 })
    expect(round.player.x).toBeGreaterThan(800)
    expect(echoPosition(round.player)).toBe(x)
    expect(round.player.echo?.facing).toBe(1)
    expect(round.player.facing).toBe(-1)
    expect(round.player.charge).toBe(false)
    advance(round, ECHO_CUE + fighters.Lira.moves.light.startup - 1)
    expect(round.opponent.health).toBe(100)
    advance(round, 1)
    expect(round.opponent.health).toBe(96)
    advance(round, 25)
    expect(round.opponent.health).toBe(96)
    expect(round.player.echo).toBeNull()
  })

  it('replays an interrupted sweep and allows a crouching parry from either side without granting charge', () => {
    const round = inRange()
    round.player.charge = true
    stepRound(round, { ...light, crouch: true }, light)
    advance(round, fighters.Dangal.moves.light.startup)
    expect(round.player.attack).toBeNull()
    expect(round.player.latestStrike?.move).toBe(fighters.Lira.moves.low)
    stepRound(round, echo)
    expect(round.player.echo).toBeNull()
    expect(round.player.charge).toBe(true)
    advance(round, fighters.Dangal.moves.light.hitStun!)
    round.player.x = 700
    stepRound(round, echo)
    expect(round.player.echo?.age).toBe(-ECHO_CUE)
    advance(round, ECHO_CUE + fighters.Lira.moves.low.startup - 1)
    stepRound(round, idleInput, { ...parry, crouch: true })
    expect(round.opponent.health).toBe(100)
    expect(round.opponent.feedback?.kind).toBe('parry')
    expect(round.opponent.charge).toBe(false)
  })

  it('handles a same-step live-and-Echo contact as one live hit', () => {
    const round = inRange()
    stepRound(round, light)
    round.player.echo = { ...round.player.attack!, age: fighters.Lira.moves.light.startup - 1 }
    advance(round, fighters.Lira.moves.light.startup + 1)
    expect(round.opponent.health).toBe(89)

    const simultaneous = inRange()
    stepRound(simultaneous, light)
    simultaneous.player.attack!.age = fighters.Lira.moves.light.startup - 1
    simultaneous.player.echo = { ...simultaneous.player.attack! }
    advance(simultaneous, 1)
    expect(simultaneous.opponent.health).toBe(93)
    expect(simultaneous.player.echo?.contact).toBe('spent')
    advance(simultaneous, 3)
    expect(simultaneous.opponent.health).toBe(93)
  })

  it('clamps a retreating Echo at the arena edge', () => {
    const round = inRange()
    round.player.charge = true
    round.player.x = arena.left + fighters.Lira.width / 2 + 1
    stepRound(round, { ...heavy, move: -1 })
    advance(round, 41)
    stepRound(round, echo)
    advance(round, ECHO_CUE + fighters.Lira.moves.back.startup)
    expect(echoPosition(round.player)).toBe(arena.left + fighters.Lira.width / 2)
  })
})

describe('Alingawngaw drill', () => {
  it('repeats a strike, recognizes a parry, and follows the record, retreat, and replay sequence', () => {
    const round = createRound('Lira', true)
    let drill = startDrill()
    function tick(input = idleInput) {
      stepRound(round, input, practiceInput(round, drill))
      drill = updateDrill(drill, round)
    }

    for (let i = 0; i < 50 + fighters.Dangal.moves.heavy.startup; i++) tick()
    tick(parry)
    expect(drill.phase).toBe('strike')
    tick(light)
    while (round.hitstop > 0) tick()
    tick()
    expect(drill.phase).toBe('retreat')
    for (let i = 0; drill.phase === 'retreat' && i < 45; i++) tick({ ...idleInput, move: -1 })
    expect(drill.phase).toBe('echo')
    tick(echo)
    expect(drill.phase).toBe('complete')
    expect(echoPosition(round.player)).toBe(447)
    expect(round.player.charge).toBe(false)
  })
})

describe('directional jumps and aerial skills', () => {
  it.each([['Lira', 1], ['Lira', -1], ['Dangal', 1], ['Dangal', -1]] as const)(
    'lets %s cross a standing opponent while jumping toward %s and turn to face them',
    (name, direction) => {
      const round = createRound(name)
      round.player.x = 500 - direction * 70
      round.opponent.x = 500
      const toward = { ...idleInput, move: direction }
      stepRound(round, { ...toward, jump: true })
      for (let tick = 0; tick < 45; tick++) stepRound(round, toward)
      expect(round.player.lift).toBe(0)
      expect((round.player.x - round.opponent.x) * direction).toBeGreaterThan(57)
      expect(round.opponent.x).toBe(500)
      expect(round.player.facing).toBe(-direction)
      expect(round.opponent.facing).toBe(direction)
    },
  )

  it('resolves a crossover at the wall without overlapping or leaving the arena', () => {
    const round = createRound('Lira')
    round.opponent.x = arena.right - fighters.Dangal.width / 2
    round.player.x = round.opponent.x - 70
    const toward = { ...idleInput, move: 1 } as const
    stepRound(round, { ...toward, jump: true })
    for (let tick = 0; tick < 45; tick++) stepRound(round, toward)
    expect(round.player.lift).toBe(0)
    expect(round.player.x).toBeLessThanOrEqual(arena.right - fighters.Lira.width / 2)
    expect(round.opponent.x).toBeLessThanOrEqual(arena.right - fighters.Dangal.width / 2)
    expect(Math.abs(round.player.x - round.opponent.x)).toBeGreaterThanOrEqual(57.5)
  })

  it.each(['Lira', 'Dangal'] as const)('%s can hit a crouching opponent on descent and recover on landing', (name) => {
    const round = createRound(name)
    round.player.x = 450
    round.opponent.x = 540
    const lowGuard = { ...guard, crouch: true }
    stepRound(round, { ...idleInput, jump: true }, lowGuard)
    advance(round, 24)
    stepRound(round, light, lowGuard)
    const air = fighters[name].moves.air
    expect(round.player.attack?.move).toBe(air)
    for (let tick = 0; tick < air.startup + air.active && round.opponent.health === 100; tick++) {
      stepRound(round, idleInput, lowGuard)
    }
    expect(round.player.lift).toBeGreaterThan(0)
    expect(round.opponent.health).toBe(100 - air.damage)
    for (let tick = 0; tick < 25 && round.player.lift > 0; tick++) stepRound(round, light)
    expect(round.player.lift).toBe(0)
    expect(round.player.attack).toBeNull()
    expect(round.player.stun).toBeGreaterThan(0)
    stepRound(round, light)
    expect(round.player.attack).toBeNull()
  })

  it.each(['Lira', 'Dangal'] as const)('%s uses crouch + heavy to intercept a jump and cannot hit a grounded rival with it', (name) => {
    const antiAir = { ...heavy, crouch: true } as const
    for (const jumping of [false, true]) {
      const round = createRound(name)
      round.player.x = 450
      round.opponent.x = 540
      const move = fighters[name].moves.antiAir
      stepRound(round, antiAir, { ...idleInput, jump: jumping })
      expect(round.player.attack?.move).toBe(move)
      advance(round, move.startup + move.active)
      expect(round.opponent.health).toBe(jumping ? 100 - move.damage : 100)
    }
  })

  it('replays an airborne strike from its original position and height after landing', () => {
    const round = inRange()
    const { player, opponent } = round
    stepRound(round, { ...idleInput, jump: true })
    advance(round, 24)
    const lift = player.lift
    stepRound(round, light)
    const airStrike = player.latestStrike!
    expect(airStrike.airborne?.lift).toBe(lift)
    const air = fighters.Lira.moves.air
    advance(round, 30)
    expect(opponent.health).toBe(100 - air.damage)
    const retreat = { ...idleInput, move: -1 } as const
    for (let tick = 0; tick < 20; tick++) stepRound(round, retreat)
    player.charge = true
    stepRound(round, echo)
    expect(player.charge).toBe(false)
    expect(echoPosition(player)).toBe(airStrike.x)
    expect(echoLift(player)).toBe(lift)
    advance(round, ECHO_CUE + air.startup)
    expect(echoLift(player)).toBeLessThan(lift)
    expect(opponent.health).toBe(100 - air.damage - Math.round(air.damage * .55))
    advance(round, 30)
    expect(player.echo).toBeNull()
  })

  it('lets the practice opponent repeat its air attack and its anti-air', () => {
    const round = inRange(true)
    for (let tick = 0; tick <= 72; tick++) stepRound(round, idleInput, freePracticeInput(round, 'repeat', 'air'))
    expect(round.opponent.latestStrike?.move).toBe(fighters.Dangal.moves.air)
    const other = inRange(true)
    for (let tick = 0; tick <= 46; tick++) stepRound(other, idleInput, freePracticeInput(other, 'repeat', 'antiAir'))
    expect(other.opponent.latestStrike?.move).toBe(fighters.Dangal.moves.antiAir)
  })
})

describe('ranged abilities', () => {
  const ability = { ...idleInput, attack: 'ability' } as const

  it.each(['Lira', 'Dangal'] as const)('%s resolves the full ranged skill from starting distance', (name) => {
    const round = createRound(name)
    const { player, opponent } = round
    const move = fighters[name].moves.ability
    const origin = player.x
    stepRound(round, ability)
    advance(round, move.startup - 1)
    expect(player.projectile).toBeNull()
    expect(opponent.health).toBe(100)

    advance(round, 1)
    const shot = player.projectile!
    const launchX = shot.x
    expect(shot.facing * (launchX - origin)).toBeGreaterThan(0)
    advance(round, 1)
    expect(shot.x).toBe(launchX + shot.facing * shot.profile.speed)
    expect(opponent.health).toBe(100)

    advance(round, 90)
    expect(player.projectile).toBeNull()
    expect(opponent.health).toBe(100 - move.damage - (move.projectile?.second?.damage ?? 0))
  })

  it('requires crouch guard against Yanig ng Pantalan and lets a timed jump clear it', () => {
    const move = fighters.Dangal.moves.ability
    for (const crouch of [false, true]) {
      const round = createRound('Dangal')
      stepRound(round, ability, { ...guard, crouch })
      for (let tick = 0; tick < 65; tick++) stepRound(round, idleInput, { ...guard, crouch })
      expect(round.opponent.health).toBe(crouch ? 100 : 100 - move.damage)
    }

    const jumping = createRound('Dangal')
    stepRound(jumping, ability)
    advance(jumping, move.startup + 21)
    stepRound(jumping, idleInput, { ...idleInput, jump: true })
    advance(jumping, 60)
    expect(jumping.opponent.health).toBe(100)
  })

  it('lets a projectile earn a parry charge without changing the distant caster’s recovery', () => {
    const round = createRound('Lira')
    const { player, opponent } = round
    stepRound(round, ability)
    advance(round, fighters.Lira.moves.ability.startup)
    const shot = player.projectile!
    const parryDistance = shot.profile.speed + (shot.profile.width + fighters.Dangal.width) / 2
    for (let tick = 0; tick < 30 && opponent.x - shot.x > parryDistance; tick++) stepRound(round, idleInput)
    expect(opponent.x - shot.x).toBeLessThanOrEqual(parryDistance)
    const cast = player.attack
    stepRound(round, idleInput, parry)
    expect(player.attack).toBe(cast)
    expect(player.projectile).toBeNull()
    expect(opponent.charge).toBe(true)
    expect(opponent.health).toBe(100)
  })

  it('keeps the previous Echo recording and prevents an airborne cast', () => {
    const round = createRound('Lira')
    const { player, opponent } = round
    opponent.x = 580
    stepRound(round, light)
    const recorded = player.latestStrike
    advance(round, 20)
    stepRound(round, ability)
    advance(round, 96) // Wait for the return before isolating the airborne input.
    expect(player.projectile).toBeNull()
    expect(player.latestStrike).toBe(recorded)

    stepRound(round, { ...idleInput, jump: true })
    stepRound(round, ability)
    expect(player.attack).toBeNull()
    expect(player.projectile).toBeNull()

    advance(round, 45)
    player.charge = true
    stepRound(round, echo)
    expect(player.echo?.move).toBe(fighters.Lira.moves.light)
  })

  it('prevents a second cast until both out-of-range tremors expire', () => {
    const round = createRound('Dangal')
    round.player.x = 800
    round.opponent.x = 150
    const move = fighters.Dangal.moves.ability
    stepRound(round, ability)
    advance(round, move.startup)
    const shot = round.player.projectile
    expect(shot).not.toBeNull()

    for (let tick = 0; tick < move.active + move.recovery; tick++) stepRound(round, ability)
    expect(round.player.projectile).toBe(shot)
    expect(round.player.attack).toBeNull()

    advance(round, 12)
    expect(round.player.projectile).toBeNull()
    expect(round.opponent.health).toBe(100)
    expect(round.player.followShot).toBeTruthy()
    stepRound(round, ability)
    expect(round.player.attack).toBeNull()
    advance(round, 18)
    expect(round.player.followShot).toBeNull()
    stepRound(round, ability)
    expect(round.player.attack?.move).toBe(move)
  })

  it('lets the practice opponent repeat its ranged ability', () => {
    const round = createRound('Lira', true)
    round.player.x = 300
    round.opponent.x = 620
    for (let tick = 0; tick < 120; tick++) stepRound(round, idleInput, freePracticeInput(round, 'repeat', 'ability'))
    expect(round.player.health).toBe(100 - 15)
  })
})

describe('hitstop and attack buffering', () => {
  it.each([
    ['Lira', light, 3],
    ['Dangal', heavy, 6],
  ] as const)('freezes a clean %s hit without spending recovery or stun ticks', (name, input, duration) => {
    const round = createRound(name)
    round.player.x = 450
    round.opponent.x = 550
    const move = fighters[name].moves[input.attack]
    stepRound(round, input)
    advance(round, move.startup)
    const { elapsed, player, opponent } = round
    expect(round.hitstop).toBe(duration)
    expect(opponent.feedback?.heavy).toBe(duration === 6)
    const age = player.attack?.age
    const stun = opponent.stun
    const health = opponent.health

    for (let tick = 0; tick < duration; tick++) stepRound(round, { ...idleInput, move: -1 })
    expect(round.hitstop).toBe(0)
    expect(round.elapsed).toBe(elapsed)
    expect(player.attack?.age).toBe(age)
    expect(opponent.stun).toBe(stun)
    expect(opponent.health).toBe(health)
    stepRound(round, idleInput)
    expect(round.elapsed).toBe(elapsed + 1)
    expect(opponent.stun).toBe(stun - 1)
  })

  it('holds a perfect parry for five ticks and keeps ordinary blocks at normal speed', () => {
    for (const parrying of [false, true]) {
      const round = inRange()
      stepRound(round, light, guard)
      for (let tick = 1; tick < fighters.Lira.moves.light.startup; tick++) {
        stepRound(round, idleInput, guard)
      }
      stepRound(round, idleInput, parrying ? parry : guard)
      expect(round.opponent.feedback?.kind).toBe(parrying ? 'parry' : 'block')
      expect(round.hitstop).toBe(parrying ? 5 : 0)
      expect(round.opponent.charge).toBe(parrying)
    }
  })

  it('spends a short directional command on the first available tick without repeating it', () => {
    const round = createRound('Lira')
    stepRound(round, heavy)
    const { startup, active, recovery } = fighters.Lira.moves.heavy
    advance(round, startup + active + recovery - 4)
    stepRound(round, { ...heavy, move: -1 })
    expect(round.player.attack?.move).toBe(fighters.Lira.moves.heavy)
    advance(round, 3)
    expect(round.player.attack?.move).toBe(fighters.Lira.moves.back)
    expect(round.player.bufferedAttack).toBeNull()
    advance(round, 60)
    expect(round.player.attack).toBeNull()
  })

  it('expires a stale follow-up during a longer recovery', () => {
    const round = createRound('Lira')
    stepRound(round, heavy)
    advance(round, fighters.Lira.moves.heavy.startup + fighters.Lira.moves.heavy.active)
    stepRound(round, light)
    expect(round.player.bufferedAttack?.move).toBe('light')
    advance(round, ATTACK_BUFFER_TICKS + 1)
    expect(round.player.bufferedAttack).toBeNull()
    advance(round, 60)
    expect(round.player.attack).toBeNull()
    expect(round.player.latestStrike?.move).toBe(fighters.Lira.moves.heavy)
  })

  it('allows the last hitstop to finish on a knockout without advancing the round', () => {
    const round = inRange()
    round.opponent.health = 5
    stepRound(round, light)
    advance(round, fighters.Lira.moves.light.startup)
    expect(round.result?.winner).toBe('Lira')
    const elapsed = round.elapsed
    expect(round.hitstop).toBe(3)
    for (let tick = 0; tick < 3; tick++) stepRound(round, heavy)
    expect(round.hitstop).toBe(0)
    expect(round.elapsed).toBe(elapsed)
    expect(round.player.bufferedAttack).toBeNull()
  })
})

describe('ground movement and dashes', () => {
  it('accelerates into a walk, brakes in two ticks, and times footwork by distance', () => {
    const round = createRound('Lira')
    const { player } = round
    const walk = { ...idleInput, move: 1 } as const
    const start = player.x
    const topSpeed = fighters.Lira.speed

    stepRound(round, walk)
    expect(player.x - start).toBeGreaterThan(0)
    expect(player.x - start).toBeLessThan(topSpeed)
    stepRound(round, walk)
    expect(player.lateralSpeed).toBe(topSpeed)
    const beforeStop = player.x
    stepRound(round, idleInput)
    expect(player.x - beforeStop).toBeGreaterThan(0)
    expect(player.x - beforeStop).toBeLessThan(topSpeed)
    stepRound(round, idleInput)
    expect(player.lateralSpeed).toBe(0)
    expect(player.walking).toBe(false)
    expect(player.stride).toBeCloseTo(player.x - start)
  })

  it('gives Lira a longer dash and lets either fighter backstep relative to the opponent', () => {
    const forwardDistances = []
    for (const name of ['Lira', 'Dangal'] as const) {
      const round = createRound(name)
      const initialX = round.player.x
      stepRound(round, { ...idleInput, dash: 1 })
      expect(round.player.dash?.back).toBe(false)
      advance(round, 14)
      expect(round.player.dash).toBeNull()
      const forwardX = round.player.x
      forwardDistances.push(forwardX - initialX)

      stepRound(round, { ...idleInput, dash: -1 })
      expect(round.player.dash?.back).toBe(true)
      advance(round, 12)
      expect(round.player.x).toBeLessThan(forwardX - 45)
    }
    expect(forwardDistances[0]).toBeGreaterThan(forwardDistances[1])
  })

  it('keeps a dash inside the arena and stops it at a planted opponent', () => {
    const round = createRound('Dangal')
    round.player.x = 420
    round.opponent.x = 490
    stepRound(round, { ...idleInput, dash: 1 })
    advance(round, 14)
    expect(round.opponent.x).toBe(490)
    expect(round.player.x).toBe(432.5)

    round.player.x = arena.left + fighters.Dangal.width / 2 + 5
    stepRound(round, { ...idleInput, dash: -1 })
    advance(round, 12)
    expect(round.player.x).toBe(arena.left + fighters.Dangal.width / 2)
  })

  it('allows a clean hit to stop a dash even if guard is pressed during the movement', () => {
    const round = inRange()
    const attack = fighters.Dangal.moves.light
    stepRound(round, idleInput, light)
    advance(round, attack.startup - 2)
    stepRound(round, { ...idleInput, dash: 1 })
    expect(round.player.dash).not.toBeNull()
    stepRound(round, guard)
    expect(round.player.health).toBe(100 - attack.damage)
    expect(round.player.dash).toBeNull()
  })

  it('limits dashes to the ground and gives an ordinary landing a short pose transition', () => {
    const round = createRound('Lira')
    stepRound(round, { ...idleInput, jump: true, dash: 1 })
    expect(round.player.lift).toBeGreaterThan(0)
    stepRound(round, { ...idleInput, dash: 1 })
    expect(round.player.dash).toBeNull()
    for (let tick = 0; tick < 50 && round.player.lift > 0; tick++) stepRound(round, idleInput)
    expect(round.player.lift).toBe(0)
    expect(round.player.landing).toBeGreaterThan(0)
    expect(round.player.stun).toBe(0)
  })
})

describe('the expanded roster', () => {
  it('gives Sela a low advancing strike that Alingawngaw can replay', () => {
    const round = createRound('Sela', true, 'Simo')
    const { player, opponent } = round
    const lowGuard = { ...guard, crouch: true }
    const move = fighters.Sela.moves.ability
    const start = player.x
    stepRound(round, { ...idleInput, attack: 'ability' }, lowGuard)
    for (let tick = 0; tick < move.startup; tick++) stepRound(round, idleInput, lowGuard)
    expect(player.x).toBeGreaterThan(start)
    expect(opponent.feedback?.kind).toBe('block')
    expect(player.latestStrike?.move).toBe(move)
    advance(round, move.active + move.recovery)
    player.charge = true
    stepRound(round, echo)
    expect(player.echo?.move).toBe(move)
    expect(echoPosition(player)).toBe(start)
  })

  it('gives Simo a tight throw that beats guard, moves a rival, and leaves the last Echo strike intact', () => {
    const round = createRound('Simo', true, 'Ines')
    const { player, opponent } = round
    player.x = 460
    opponent.x = 535
    const start = opponent.x
    stepRound(round, light, guard)
    const jab = fighters.Simo.moves.light
    for (let tick = 0; tick < jab.startup + jab.active + jab.recovery; tick++) {
      stepRound(round, idleInput, guard)
    }
    expect(opponent.health).toBe(100)
    const recorded = player.latestStrike
    stepRound(round, { ...idleInput, attack: 'ability' }, guard)
    for (let tick = 0; tick < fighters.Simo.moves.ability.startup; tick++) stepRound(round, idleInput, guard)
    expect(opponent.health).toBe(100 - fighters.Simo.moves.ability.damage)
    expect(player.latestStrike).toBe(recorded)
    advance(round, 3)
    expect(opponent.x).toBeGreaterThan(start)
    expect(opponent.lift).toBeGreaterThan(0)
  })

  it('lets a jump beat Karga and expires an out-of-range grab', () => {
    for (const jump of [false, true]) {
      const round = createRound('Simo', true, 'Sela')
      if (jump) {
        round.player.x = 460
        round.opponent.x = 535
      }
      stepRound(round, { ...idleInput, attack: 'ability' }, { ...idleInput, jump })
      advance(round, 50)
      expect(round.opponent.health).toBe(100)
      expect(round.player.attack).toBeNull()
    }
  })

  it('makes Ines’s signature a delayed overhead that can be blocked standing', () => {
    for (const crouch of [false, true]) {
      const round = createRound('Ines', true, 'Sela')
      const blocking = { ...guard, crouch }
      const move = fighters.Ines.moves.ability
      stepRound(round, { ...idleInput, attack: 'ability' }, blocking)
      for (let tick = 0; tick < move.startup - 1; tick++) stepRound(round, idleInput, blocking)
      expect(round.opponent.health).toBe(100)
      stepRound(round, idleInput, blocking)
      expect(round.opponent.health).toBe(crouch ? 100 - move.damage : 100)
      expect(round.player.latestStrike?.move).toBe(move)
    }
  })

  it('gives Belen a heavy overhead hammer slam (Pukpok sa Palihan) that breaks crouching guard', () => {
    const round = createRound('Belen', true, 'Kiko')
    const move = fighters.Belen.moves.ability
    const lowGuard = { ...guard, crouch: true }
    stepRound(round, { ...idleInput, attack: 'ability' }, lowGuard)
    for (let tick = 0; tick < move.startup; tick++) stepRound(round, idleInput, lowGuard)
    expect(round.opponent.health).toBe(100 - move.damage)
    expect(round.player.latestStrike?.move).toBe(move)
  })

  it('gives Kiko a weighted net projectile (Hila ng Lambat) that reaches from duel spacing', () => {
    const round = createRound('Kiko', false, 'Aris')
    const move = fighters.Kiko.moves.ability
    stepRound(round, { ...idleInput, attack: 'ability' })
    advance(round, move.startup)
    expect(round.player.projectile?.move).toBe(move)
    advance(round, 40)
    expect(round.opponent.health).toBe(100 - move.damage)
  })

  it('gives Mina a fast 5-frame Shuttle Jab combo and balanced Balik-Sikdo counter strike', () => {
    const round = createRound('Mina', true, 'Belen')
    const lightMove = fighters.Mina.moves.light
    const heavyMove = fighters.Mina.moves.heavy
    expect(lightMove.startup).toBe(5)
    stepRound(round, light)
    advance(round, lightMove.startup)
    expect(round.opponent.health).toBe(100 - lightMove.damage)
    stepRound(round, heavy)
    advance(round, heavyMove.startup + 2)
    expect(round.opponent.health).toBe(100 - lightMove.damage - heavyMove.damage)

    const abilityRound = createRound('Mina', true, 'Aris')
    const ability = fighters.Mina.moves.ability
    expect(ability.startup).toBe(16)
    expect(ability.counterStance?.window).toBe(8)
    stepRound(abilityRound, { ...idleInput, attack: 'ability' })
    advance(abilityRound, ability.startup)
    expect(abilityRound.opponent.health).toBe(100 - ability.damage)
  })

  it('gives Aris a long-range lunging Ronda strike that crosses duel space', () => {
    const round = createRound('Aris', true, 'Tala')
    round.player.x = 420
    round.opponent.x = 580
    const startX = round.player.x
    const move = fighters.Aris.moves.ability
    stepRound(round, { ...idleInput, attack: 'ability' })
    advance(round, move.startup)
    expect(round.player.x).toBeGreaterThan(startX + 40)
    expect(round.opponent.health).toBe(100 - move.damage)
  })

  it('gives Tala the highest jump arc and an advancing overhead Laktaw-Hagdan', () => {
    expect(fighters.Tala.jumpSpeed).toBeGreaterThan(fighters.Lira.jumpSpeed)
    const round = createRound('Tala', true, 'Belen')
    const move = fighters.Tala.moves.ability
    const lowGuard = { ...guard, crouch: true }
    stepRound(round, { ...idleInput, attack: 'ability' }, lowGuard)
    for (let tick = 0; tick < move.startup; tick++) stepRound(round, idleInput, lowGuard)
    expect(round.opponent.health).toBe(100 - move.damage)
  })
})

describe('light attack pressure', () => {
  it.each(roster)('lets a cornered defender guard between repeated %s jabs on either side', name => {
    const jab = fighters[name].moves.light
    expect(jab.startup + jab.recovery + 1 - jab.hitStun!).toBeGreaterThanOrEqual(4)
    for (const direction of [-1, 1] as const) {
      const round = createRound(name)
      const defender = round.opponent
      const edge = direction === 1 ? arena.right : arena.left
      defender.x = edge - direction * fighters[defender.name].width / 2
      round.player.x = defender.x - direction * 96
      const healthAfterHit = 100 - fighters[name].moves.light.damage
      let hit = false
      let blocked = false
      for (let tick = 0; tick < 120; tick++) {
        stepRound(round, tick % 2 === 0 ? light : idleInput, hit ? guard : idleInput)
        hit ||= defender.health < 100
        blocked ||= defender.feedback?.kind === 'block'
      }
      expect(hit).toBe(true)
      expect(blocked).toBe(true)
      expect(defender.health).toBe(healthAfterHit)
    }
  })
})
