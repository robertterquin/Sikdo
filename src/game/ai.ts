import { rushTiming } from '../expansion/skills'
import { fighters } from './moves'
import {
  activeBellZone,
  activeTwist,
  echoLift,
  echoPosition,
  SALT_RADIUS,
  THREAD_RADIUS,
  arena,
  ATTACK_PATTERN_TICKS,
  attackPhase,
  beatWindow,
  hurtbox,
  idleInput,
  inComboWindow,
  liveShot,
  projectedAirLift,
  strikePositionAt,
  strikeZone,
  type Direction,
  type Duelist,
  type Input,
  type Duel,
} from './combat'
import { sukdulan, sukdulanReady } from './sukdulan'
import type { Move, MoveId } from './moves'
import { type CombatName } from '../expansion/combatants'

export type Difficulty = 'easy' | 'normal' | 'fierce'

export const difficultyLabels: Record<Difficulty, string> = {
  easy: 'Easy',
  normal: 'Normal',
  fierce: 'Fierce',
}

type DifficultyConfig = {
  reactionTicks: number
  patternThreshold: number
  patternGuardRate: number
  guardReadRate: number
  guardRate: number
  parryRate: number
  comboRate: number
  punishRate: number
  antiAirRate: number
  attackInterval: number
  dashRate: number
  echoRate: number
}

const difficultyConfigs: Record<Difficulty, DifficultyConfig> = {
  easy: {
    reactionTicks: 24,
    patternThreshold: 4,
    patternGuardRate: .70,
    guardReadRate: .35,
    guardRate: .30,
    parryRate: 0,
    comboRate: .30,
    punishRate: .12,
    antiAirRate: .15,
    attackInterval: 55,
    dashRate: .12,
    echoRate: .22,
  },
  normal: {
    reactionTicks: 15,
    patternThreshold: 3,
    patternGuardRate: .85,
    guardReadRate: .50,
    guardRate: .50,
    parryRate: .09,
    comboRate: .50,
    punishRate: .40,
    antiAirRate: .42,
    attackInterval: 46,
    dashRate: .32,
    echoRate: .55,
  },
  fierce: {
    reactionTicks: 9,
    patternThreshold: 2,
    patternGuardRate: 1,
    guardReadRate: 1,
    guardRate: .65,
    parryRate: .18,
    comboRate: .84,
    punishRate: .66,
    antiAirRate: .72,
    attackInterval: 34,
    dashRate: .56,
    echoRate: .80,
  },
}

const guardAnswers: readonly MoveId[] = ['low', 'heavy', 'special', 'ability']

type Archetype = {
  /** Preferred combat spacing band (min..max center-to-center distance). */
  idealMin: number
  idealMax: number
  /** Weighted move preferences in neutral range. */
  neutralPool: readonly MoveId[]
  /** Preferred punish move when catching an opponent's whiffed recovery. */
  punishMove: MoveId
  /** Aggressiveness bias (higher = presses forward & dashes more; lower = holds space & baits). */
  aggression: number
  /** Prefers command throw / ability against blocking opponents when close. */
  guardBreaker: MoveId
}

export const archetypes: Record<CombatName, Archetype> = {
  Pio: {
    idealMin: 75, idealMax: 132, aggression: .74, punishMove: 'light', guardBreaker: 'special',
    neutralPool: ['light', 'forward', 'special', 'low', 'back'],
  },
  Maya: {
    idealMin: 99, idealMax: 152, aggression: .46, punishMove: 'special', guardBreaker: 'low',
    neutralPool: ['back', 'light', 'special', 'forward', 'low'],
  },
  Badong: {
    idealMin: 68, idealMax: 116, aggression: .76, punishMove: 'light', guardBreaker: 'low',
    neutralPool: ['light', 'special', 'low', 'forward', 'ability'],
  },
  Nena: {
    idealMin: 68, idealMax: 112, aggression: .61, punishMove: 'ability', guardBreaker: 'low',
    neutralPool: ['light', 'low', 'ability', 'heavy', 'back'],
  },
  Isko: {
    idealMin: 72, idealMax: 124, aggression: .62, punishMove: 'light', guardBreaker: 'low',
    neutralPool: ['light', 'heavy', 'special', 'low', 'back'],
  },
  // Lira: close-range rushdown + Liham ng Hangin dispatch toss from afar.
  Lira: {
    idealMin: 74,
    idealMax: 112,
    neutralPool: ['light', 'low', 'forward', 'special', 'back', 'heavy'],
    punishMove: 'light',
    aggression: .68,
    guardBreaker: 'low',
  },
  // Dangal: long staff spacing, Harbor Drop overheads, Tindig ng Bantay armor, and Yanig ng Pantalan tremors.
  Dangal: {
    idealMin: 114,
    idealMax: 162,
    neutralPool: ['light', 'forward', 'low', 'heavy', 'special', 'back'],
    punishMove: 'light',
    aggression: .58,
    guardBreaker: 'heavy',
  },
  // Sela: agile mid-range footsies, shimmies, Laktaw-Bangka vaults, and Agos ng Ilog keel sweeps.
  Sela: {
    idealMin: 74,
    idealMax: 116,
    neutralPool: ['light', 'low', 'forward', 'ability', 'special', 'back'],
    punishMove: 'light',
    aggression: .68,
    guardBreaker: 'low',
  },
  // Simo: patient heavyweight grappler fishing for directional throws & Balikat ng Pantalan armor charges.
  Simo: {
    idealMin: 58,
    idealMax: 96,
    neutralPool: ['light', 'low', 'heavy', 'forward', 'special', 'ability'],
    punishMove: 'heavy',
    aggression: .62,
    guardBreaker: 'ability',
  },
  // Ines: rhythm mixups alternating fast beats, drum shockwaves, and delayed overheads.
  Ines: {
    idealMin: 78,
    idealMax: 122,
    neutralPool: ['light', 'low', 'forward', 'special', 'ability', 'back'],
    punishMove: 'light',
    aggression: .64,
    guardBreaker: 'low',
  },
  // Belen: patient blacksmith crushing guards with Pukpok sa Palihan & armored Bagang Bakal.
  Belen: {
    idealMin: 72,
    idealMax: 112,
    neutralPool: ['light', 'heavy', 'low', 'special', 'forward', 'back'],
    punishMove: 'light',
    aggression: .62,
    guardBreaker: 'ability',
  },
  // Kiko: river ferryman controlling mid-range with broad paddle sweeps, Hampas-Sagwan, and net pulls.
  Kiko: {
    idealMin: 88,
    idealMax: 136,
    neutralPool: ['light', 'low', 'forward', 'special', 'heavy', 'back'],
    punishMove: 'light',
    aggression: .62,
    guardBreaker: 'low',
  },
  // Mina: ultra-fast weaver darting in with Habi ng Sinulid rushes, Habi ng Tadhana threads, and Balik-Sikdo counter stances.
  Mina: {
    idealMin: 66,
    idealMax: 104,
    neutralPool: ['light', 'low', 'heavy', 'forward', 'special', 'ability', 'back'],
    punishMove: 'light',
    aggression: .66,
    guardBreaker: 'low',
  },
  // Aris: disciplined town watchman punishing whiffs with Ronda and shattering turtles with Ilaw ng Sereno.
  Aris: {
    idealMin: 82,
    idealMax: 124,
    neutralPool: ['light', 'forward', 'low', 'back', 'heavy', 'ability'],
    punishMove: 'ability',
    aggression: .60,
    guardBreaker: 'special',
  },
  // Tala: agile highland runner vaulting over lows with Laktaw-Hagdan and Talon sa Palayan.
  Tala: {
    idealMin: 74,
    idealMax: 118,
    neutralPool: ['light', 'forward', 'low', 'special', 'ability', 'back'],
    punishMove: 'light',
    aggression: .68,
    guardBreaker: 'ability',
  },
  // Tomas: salt-pan space controller zoning ground lanes with Hila ng Asinan and wide rake sweeps.
  Tomas: {
    idealMin: 135,
    idealMax: 180,
    neutralPool: ['light', 'low', 'heavy', 'special', 'forward', 'back'],
    punishMove: 'light',
    aggression: .60,
    guardBreaker: 'low',
  },
  // Dalisay: nimble canyon-bridge tether fighter weaving mid-range whip lashes and vaulting Ligtas-Lubid swings.
  Dalisay: {
    idealMin: 86,
    idealMax: 136,
    neutralPool: ['light', 'forward', 'heavy', 'low', 'ability', 'special', 'back'],
    punishMove: 'light',
    aggression: .65,
    guardBreaker: 'low',
  },
  // Nardo: sea-braced lighthouse zoner controlling mid-range with resonant bell shockwaves and armored guard breaks.
  Nardo: {
    idealMin: 94,
    idealMax: 144,
    neutralPool: ['light', 'heavy', 'low', 'ability', 'forward', 'back'],
    punishMove: 'light',
    aggression: .58,
    guardBreaker: 'special',
  },
  // Pilar: agile herbalist trickster darting through lows with Usok ng Balete and punishing whiffs with brass pestle cracks.
  Pilar: {
    idealMin: 74,
    idealMax: 122,
    neutralPool: ['light', 'forward', 'low', 'heavy', 'ability', 'special', 'back'],
    punishMove: 'light',
    aggression: .68,
    guardBreaker: 'low',
  },
  // Ramon: technical doble-baston duelist chaining crisp sinawali overheads and crossed-stick parry ripostes.
  Ramon: {
    idealMin: 76,
    idealMax: 120,
    neutralPool: ['light', 'heavy', 'forward', 'low', 'ability', 'special', 'back'],
    punishMove: 'light',
    aggression: .64,
    guardBreaker: 'ability',
  },
}

/** Fast deterministic [0, 1) hash so AI decisions vary organically without hidden mutable RNG. */
function roll(seed: number): number {
  let x = (seed ^ 0x9e3779b9) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function overlaps(a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
}

function moveReach(attacker: Duelist, defender: Duelist, move: Move, travel = move.travel ?? 0) {
  const reach = move.shockwave?.radius ?? move.reach + fighters[attacker.name].width / 2
  return reach + fighters[defender.name].width / 2 + travel
}

function inputForMove(id: MoveId, toward: Direction): Input {
  if (id === 'ability') return { ...idleInput, attack: 'ability' }
  if (id === 'special') return { ...idleInput, crouch: true, attack: 'ability' }
  if (id === 'low') return { ...idleInput, crouch: true, attack: 'light' }
  if (id === 'antiAir') return { ...idleInput, crouch: true, attack: 'heavy' }
  if (id === 'forward') return { ...idleInput, move: toward, attack: 'heavy' }
  if (id === 'back') return { ...idleInput, move: (toward === 1 ? -1 : 1), attack: 'heavy' }
  if (id === 'light') return { ...idleInput, attack: 'light' }
  return { ...idleInput, attack: 'heavy' }
}

/**
 * Archetype-aware CPU sparring AI with selectable difficulty (Easy / Normal / Fierce).
 * Obeys the exact same movement, startup, guard, parry, and Echo rules as a human player.
 */
export function computeCpuInput(round: Duel, difficulty: Difficulty = 'normal'): Input {
  const { opponent: cpu, player } = round
  const config = difficultyConfigs[difficulty]
  const data = fighters[cpu.name]
  const style = archetypes[cpu.name]
  const toward: Direction = player.x > cpu.x ? 1 : -1
  const away: Direction = toward === 1 ? -1 : 1
  const distance = Math.abs(player.x - cpu.x)
  const { wallInset } = activeTwist(round)
  const decisionTicks = 14
  const bucket = Math.floor(round.elapsed / decisionTicks)
  const decisionSeed = bucket * 31 + Math.round(distance) * 7 + cpu.health * 13
  const pattern = player.attackPattern
  const learned = pattern && pattern.repetitions >= config.patternThreshold
    && round.elapsed - pattern.startedAt <= ATTACK_PATTERN_TICKS
    ? fighters[player.name].moves[pattern.move].name : null

  const available = !cpu.attack && !cpu.stun && !cpu.dash && !cpu.lift && !cpu.thrown
  // Commit to a single follow-up per toss. The rising window closes at tick 20.
  if (cpu.name === 'Pio' && available && cpu.tossAge !== undefined && !cpu.projectile) {
    const spike = distance < 230 && difficulty !== 'easy'
    if (cpu.tossAge === (spike ? 21 : 11)) return inputForMove(spike ? 'special' : 'ability', toward)
  }
  // One read during the brake window. Easy commits, Normal reacts later than Fierce.
  const rush = cpu.attack
  if (cpu.name === 'Isko' && rush?.move.technique === 'rush' && difficulty !== 'easy' &&
      rush.age === config.reactionTicks && roll(round.elapsed * 31) < config.guardReadRate) {
    const impactX = strikePositionAt(cpu.name, rush, rush.move.startup, wallInset)
    const remaining = (impactX - cpu.x) * rush.facing
    const lift = projectedAirLift(player.lift, player.velocity, rush.move.startup - rush.age)
    const willMiss = toward !== rush.facing || distance >= moveReach(cpu, player, rush.move, remaining) ||
      lift >= arena.floor - strikeZone(cpu.name, impactX, rush).y
    if (player.guarding || willMiss) return inputForMove('special', toward)
  }

  // A neutral lantern swing uses the same input as Preno. Keep the normal
  // attack picker from accidentally cancelling a committed rush.
  if (rush?.move.technique === 'rush' && rush.age <= rushTiming.brakeThrough) return idleInput

  // Reel a distant catch into paddle range. Do not waste the net's
  // short damage bonus waiting for the next neutral attack interval.
  if (cpu.name === 'Kiko' && cpu.passiveTicks && cpu.stun === 0 && !cpu.dash &&
      !cpu.lift && !player.guarding && difficulty !== 'easy') {
    if (player.feedback?.net === 'caught' && distance > style.idealMax) {
      return inputForMove('ability', toward)
    }
    if (!cpu.attack && !player.attack && !player.lift) {
      if (distance < moveReach(cpu, player, data.moves.light)) return inputForMove('light', toward)
      if (distance < moveReach(cpu, player, data.moves.forward)) return inputForMove('forward', toward)
    }
  }

  // Decide once per drum performance. A missed beat stays missed.
  if (cpu.attack && beatWindow(cpu.attack) === 'onBeat' &&
      cpu.attack.age === cpu.attack.move.beat!.open + 5 &&
      roll((cpu.attackPattern?.startedAt ?? 0) * 19 + 7) < config.comboRate) {
    return { ...idleInput, attack: 'ability' }
  }

  // Decide once per hit/block. Support target combos, Ramon's Sinawali branches, and 3rd-hit weave follow-ups.
  if (cpu.attack && !cpu.attack.comboQueued && inComboWindow(cpu.attack)) {
    const start = cpu.attackPattern?.startedAt ?? round.elapsed - cpu.attack.age
    if (cpu.attack.contact === 'hit' && cpu.attack.move.combo) {
      return roll(start * 17 + 5) < config.comboRate ? inputForMove(cpu.attack.move.combo, toward) : idleInput
    }
    if ((cpu.attack.contact === 'hit' || cpu.attack.contact === 'block') && cpu.attack.move.branches) {
      if (roll(start * 23 + 11) < config.comboRate) {
        const useOverhead = player.crouching || roll(start * 37 + 3) < .5
        return { ...idleInput, attack: useOverhead ? 'heavy' : 'light' }
      }
      return idleInput
    }
    if (cpu.attack.contact === 'hit' && cpu.attack.weave) {
      return roll(start * 29 + 7) < config.comboRate ? { ...idleInput, attack: 'light' } : idleInput
    }
  }

  // 2. Active threat defense: guard or time a parry against incoming strikes & projectiles.
  const primary = liveShot(player.projectile)
  const incomingProjectile = primary && (cpu.x - primary.x) * primary.facing > 0
    ? primary : liveShot(player.followShot)
  if (
    cpu.lift === 0 && !cpu.attack && incomingProjectile
    && (cpu.x - incomingProjectile.x) * incomingProjectile.facing > 0
    && Math.abs(cpu.x - incomingProjectile.x) <= incomingProjectile.profile.speed * 8
  ) {
    const recognized = incomingProjectile.move.name === learned
    // The projected end tick stays fixed as the shot travels.
    const projSeed = recognized && pattern ? pattern.startedAt
      : round.elapsed + Math.ceil(incomingProjectile.remaining / incomingProjectile.profile.speed)
    if (cpu.name === 'Maya' && available && !cpu.projectile && difficulty !== 'easy'
        && roll(projSeed * 23) < config.guardRate) return inputForMove('ability', toward)
    if (roll(projSeed * 19) < (recognized ? config.patternGuardRate : config.guardRate)) {
      const wantParry = Math.abs(cpu.x - incomingProjectile.x) <= incomingProjectile.profile.speed * 3
        && roll(projSeed * 29) < config.parryRate
      return {
        ...idleInput,
        guard: true,
        guardPressed: wantParry,
        crouch: incomingProjectile.move.guard === 'low',
      }
    }
  }

  // Defend against Nardo's delayed low bell aftershock and active Echo strikes.
  if (cpu.lift === 0 && !cpu.attack) {
    const bellBox = activeBellZone(player, 2) ?? activeBellZone(player, 0)
    if (bellBox && overlaps(bellBox, hurtbox(cpu))) {
      const bellSeed = Math.round(bellBox.x) * 17 + 7
      if (roll(bellSeed) < config.guardRate) {
        return { ...idleInput, guard: true, crouch: true }
      }
    }
    const echo = player.echo
    const echoX = echo ? echoPosition(player, wallInset) : null
    if (echo && echoX !== null && echo.age >= 0 && !echo.contact && attackPhase(echo) !== 'recovery') {
      const echoZone = strikeZone(player.name, echoX, echo, echoLift(player))
      if (overlaps(echoZone, hurtbox(cpu))) {
        // Hash static recorded anchor echo.x so moving Echoes do not flicker guard every windup tick.
        const echoSeed = Math.round(echo.x) * 13 + echo.move.startup * 29
        if (roll(echoSeed) < config.guardRate) {
          const nearImpact = echo.age === Math.max(0, echo.move.startup - 2)
          return {
            ...idleInput,
            guard: true,
            guardPressed: nearImpact && roll(echoSeed + 73) < config.parryRate,
            crouch: echo.move.guard === 'low',
          }
        }
      }
    }
  }

  const threat = player.attack
  if (cpu.lift === 0 && !cpu.attack && threat && !threat.contact && !threat.move.projectile
    && (threat.move.trajectory !== 'antiAir' || threat.move.guardBreak)
    && threat.facing === -toward && attackPhase(threat) !== 'recovery') {
    const recognized = threat.move.name === learned
    const travelLeft = (threat.move.travel ?? 0) * Math.max(0, 1 - threat.age / threat.move.startup)
    const threatReach = moveReach(player, cpu, threat.move, travelLeft) + 14
    // Short windups leave less time to block unless the CPU has learned the pattern.
    const tell = Math.max(4, threat.move.startup - 2)
    const reaction = Math.min(config.reactionTicks, tell)
    const reactAt = recognized ? Math.max(1, reaction - 3) : reaction
    const guardRate = config.guardRate * Math.min(1, threat.move.startup / config.reactionTicks)
    if (distance <= threatReach && threat.age >= reactAt) {
      const defendSeed = Math.round(threat.x) * 11 + threat.move.startup * 37 + (pattern?.startedAt ?? 0) * 13
      // Throws ignore guard and parry — tech, jump, or backdash instead of freezing in standing guard.
      if (threat.move.throwDistance) {
        if (roll(defendSeed) < (recognized ? config.patternGuardRate : guardRate)) {
          if (threat.age >= threat.move.startup - 4 && !cpu.stun && roll(defendSeed + 41) < .65) {
            return { ...idleInput, attack: 'ability' }
          }
          if (!cpu.dash && !cpu.stun) {
            return roll(defendSeed + 59) < .55 ? { ...idleInput, jump: true, move: away } : { ...idleInput, dash: away }
          }
        }
      } else if (threat.move.guardBreak) {
        // Guard breaks shatter passive block (+6f) — evade, interrupt unarmored windups, or timed-parry instead of freezing.
        if (roll(defendSeed) < (recognized ? config.patternGuardRate : guardRate)) {
          const nearImpact = threat.age === Math.max(reactAt, threat.move.startup - 2)
          const roomToBackdash = (away === 1 ? arena.right - cpu.x : cpu.x - arena.left) > wallInset + data.width / 2 + 24
          if (difficulty !== 'easy' && !cpu.dash && !cpu.stun && threat.age <= threat.move.startup - 6) {
            const actionRoll = roll(defendSeed + 127)
            if (!threat.move.armor && distance <= moveReach(cpu, player, data.moves.light)
              && data.moves.light.startup + 1 < threat.move.startup - threat.age && actionRoll < .34) {
              return inputForMove('light', toward)
            }
            if (roomToBackdash && actionRoll < .68) {
              return { ...idleInput, dash: away }
            }
            if (!threat.move.trajectory && actionRoll < .82) {
              return { ...idleInput, jump: true, move: away }
            }
          }
          const wantParry = nearImpact && roll(defendSeed + 101) < Math.min(.75, config.parryRate * 1.6)
          return {
            ...idleInput,
            guard: true,
            guardPressed: wantParry,
            crouch: threat.move.guard === 'low',
          }
        }
      } else {
        // Read the visible tell once. A retreating CPU can clear a late low
        // shockwave by jumping, but cannot jump out of a confirmed chain.
        if (threat.move.sukdulan === 0 && threat.move.guard === 'low' &&
            threat.age === reactAt && threat.move.startup - reactAt >= 6 &&
            !cpu.dash && !cpu.stun && roll(threat.x + threat.move.startup) < config.antiAirRate) {
          return { ...idleInput, jump: true, move: toward }
        }
        // Sela (River Flow) and Pilar (Incense Veil) occasionally backdash-evade slow telegraphed swings.
        if ((cpu.name === 'Sela' || cpu.name === 'Pilar') && difficulty !== 'easy' &&
            threat.move.startup >= 12 && threat.age === reactAt && !cpu.dash && !cpu.stun) {
          const roomToBackdash = (away === 1 ? arena.right - cpu.x : cpu.x - arena.left) > wallInset + data.width / 2 + 24
          if (roomToBackdash && roll(defendSeed + 167) < config.antiAirRate * .42) {
            return { ...idleInput, dash: away }
          }
        }
        if (cpu.name === 'Nena' && available && !player.lift && threat.move.guard === 'mid'
            && difficulty !== 'easy' && distance <= 78 + (data.width + fighters[player.name].width) / 2
            && threat.age === Math.max(reactAt, threat.move.startup - (cpu.passiveTicks ? 9 : 6))
            && threat.age < threat.move.startup && roll(defendSeed + 137) < config.guardRate * .7) {
          return inputForMove('special', toward)
        }
        // Mina (Balik-Sikdo) and Ramon (Salubong-Bahi) can answer telegraphed melee pressure with counter stances.
        if ((cpu.name === 'Mina' || cpu.name === 'Ramon') && difficulty !== 'easy' && !cpu.stun && !cpu.dash &&
            threat.age >= Math.max(reactAt, threat.move.startup - 6) && threat.age <= threat.move.startup - 1) {
          const stanceMove = cpu.name === 'Mina' ? data.moves.ability : data.moves.special
          const stanceReach = (stanceMove.counterStance?.reach ?? 0) + (data.width + fighters[player.name].width) / 2
          if (distance <= stanceReach + 24 && roll(defendSeed + 137) < config.parryRate * 1.45) {
            return inputForMove(cpu.name === 'Mina' ? 'ability' : 'special', toward)
          }
        }
        if (roll(defendSeed) < (recognized ? config.patternGuardRate : guardRate)) {
          const nearImpact = threat.age === Math.max(reactAt, threat.move.startup - 2)
          const wantParry = nearImpact && (recognized || threat.move.startup >= 12)
            && roll(defendSeed + 101) < config.parryRate
          return {
            ...idleInput,
            guard: true,
            guardPressed: wantParry,
            crouch: threat.move.guard === 'low',
          }
        }
      }
    }
  }

  // Avoid walking blindly into Mina's visible floor trip thread.
  if (cpu.lift === 0 && !cpu.attack && !cpu.dash && !cpu.stun && player.field?.kind === 'thread' && !player.field.spent) {
    const threadDist = (player.field.x - cpu.x) * toward
    if (threadDist > 0 && threadDist <= THREAD_RADIUS + 26 && roll(decisionSeed + 83) < config.guardRate) {
      return { ...idleInput, jump: true, move: toward }
    }
  }

  if (cpu.stun > 1) return idleInput

  if (cpu.lift > 0 && !cpu.attack) {
    if (cpu.name === 'Tala' && difficulty !== 'easy') {
      // Tala uses her midair redirect (Lundag ng Agila) and airborne Laktaw-Hagdan dive.
      if (cpu.airStep === 'ready' && cpu.velocity < -2 && distance > 110 && distance < 220
        && roll(decisionSeed + 149) < config.comboRate * .45) {
        return { ...idleInput, jump: true, move: toward }
      }
      if (cpu.velocity <= 1 && cpu.lift >= 48 && distance > 85 && distance <= moveReach(cpu, player, data.moves.ability)
        && roll(decisionSeed + 157) < config.comboRate * .55) {
        return { ...idleInput, attack: 'ability' }
      }
    }
    const move = data.moves.air
    const contactLift = projectedAirLift(cpu.lift, cpu.velocity, move.startup)
    const target = hurtbox(player)
    const hitZone = strikeZone(cpu.name, cpu.x, { move, x: cpu.x, facing: toward }, contactLift)
    const canHit = cpu.velocity <= 0 && contactLift > 0 && distance <= moveReach(cpu, player, move)
      && hitZone.y < target.y + target.height && hitZone.y + hitZone.height > target.y
    const bodyGap = (data.width + fighters[player.name].width) / 2
    return { ...idleInput, move: distance > bodyGap + 12 ? toward : 0, attack: canHit ? 'heavy' : null }
  }

  // Commit the single attempt only in range. Punish a long recovery or
  // test an open guard on a decision beat. Never spend it into a visible
  // projectile, a matching block, an airborne target or an incoming Echo.
  if (!cpu.attack && !cpu.dash && !cpu.stun && !cpu.thrown && !cpu.parry && !cpu.lift &&
      !player.lift && !player.thrown && !player.echo && !incomingProjectile &&
      sukdulanReady(cpu, round.practice)) {
    const opener = sukdulan[cpu.name].strikes[0]
    const open = !player.guarding || (opener.guard === 'low' && !player.crouching) ||
      (opener.guard === 'overhead' && player.crouching)
    const recovery = threat && attackPhase(threat) === 'recovery'
      ? threat.move.startup + threat.move.active + threat.move.recovery - threat.age : 0
    const punish = recovery >= opener.startup + 1
    const neutral = !threat && round.elapsed % config.attackInterval === 0
    if (open && distance < moveReach(cpu, player, opener) && (punish || neutral) &&
        roll(decisionSeed + 103) < (punish ? config.punishRate : config.comboRate)) {
      return { ...idleInput, sukdulan: true }
    }
  }

  // 3. Smart Alingawngaw (Echo) trigger when the player steps into the recorded strike zone.
  const saved = cpu.latestStrike
  if (cpu.charge && saved && !cpu.echo && round.elapsed % 10 === 0) {
    const echoX = strikePositionAt(cpu.name, saved, saved.move.startup, wallInset)
    const echoContactLift = saved.airborne
      ? projectedAirLift(saved.airborne.lift, saved.airborne.velocity, saved.move.startup)
      : 0
    const hitsNow = overlaps(strikeZone(cpu.name, echoX, saved, echoContactLift), hurtbox(player))
    if (hitsNow && roll(decisionSeed + 53) < config.echoRate) {
      return { ...idleInput, echo: true }
    }
  }

  // 4. Anti-air check against reckless jump-ins.
  const antiAir = data.moves.antiAir
  const antiAirReach = moveReach(cpu, player, antiAir)
  if (player.lift > 32 && player.velocity > -2 && distance <= antiAirReach && round.elapsed % 8 === 0) {
    if (roll(decisionSeed + 71) < config.antiAirRate) {
      return inputForMove('antiAir', toward)
    }
  }

  // Counter in the opening, or give a repeated attack room to miss.
  if (!cpu.attack && !cpu.dash && cpu.lift === 0 && threat
    && attackPhase(threat) === 'recovery' && player.lift < 16) {
    const recognized = threat.move.name === learned
    if ((recognized || threat.contact !== 'hit') && threat.contact !== 'parry') {
      const { startup, active, recovery } = threat.move
      const remaining = startup + active + recovery - threat.age
      const canPunish = (id: MoveId) => {
        const move = data.moves[id]
        return move.startup + 1 < remaining && distance <= moveReach(cpu, player, move)
      }
      const punish = canPunish(style.punishMove) ? style.punishMove : canPunish('light') ? 'light' : null
      const rate = recognized ? (config.punishRate + config.patternGuardRate) / 2 : config.punishRate
      const attackStart = pattern?.startedAt ?? round.elapsed - threat.age
      if (punish && roll(attackStart * 31 + 89) < rate) return inputForMove(punish, toward)
    }

    const roomToRetreat = (away === 1 ? arena.right - cpu.x : cpu.x - arena.left) > wallInset + data.width / 2 + 8
    if (recognized && roomToRetreat && distance <= moveReach(player, cpu, threat.move)) {
      return { ...idleInput, move: away }
    }
  }

  // Tomas can close on a rival slowed by his salt. Avoid starting a
  // second slow attack when the opponent is already swinging.
  if (cpu.field?.kind === 'salt' && Math.abs(player.x - cpu.field.x) <= SALT_RADIUS &&
      !cpu.attack && !cpu.dash && !cpu.lift && !player.lift && !threat && !player.guarding &&
      difficulty !== 'easy' && round.elapsed % 12 === 0) {
    if (distance < moveReach(cpu, player, data.moves.light)) return inputForMove('light', toward)
    if (distance < moveReach(cpu, player, data.moves.forward)) return inputForMove('forward', toward)
  }

  // Give Abante room to build Full Steam. Sample once per decision, not every
  // frame spent walking through the same range, and leave a gap after a rush.
  if (cpu.name === 'Isko' && available && !cpu.parry && !threat && !incomingProjectile &&
      !player.guarding && !player.lift && !player.thrown && round.elapsed >= config.reactionTicks &&
      round.elapsed % decisionTicks === 0) {
    const recentRush = cpu.attackPattern?.move === 'ability' &&
      round.elapsed - cpu.attackPattern.startedAt < 2 * config.attackInterval
    const reach = moveReach(cpu, player, data.moves.ability)
    if (!recentRush && distance > style.idealMax + 35 && distance < reach - 6 &&
        roll(decisionSeed + 47) < config.comboRate * .75) return inputForMove('ability', toward)
  }

  // 6. Ranged ability poke (for projectile zoners like Lira, Dangal, Kiko, & Tomas when spaced out).
  const ability = data.moves.ability
  if (cpu.name === 'Pio' && available && !cpu.projectile && cpu.tossAge === undefined && !threat
    && distance > 170 && distance < 387 && round.elapsed % config.attackInterval === 8) {
    return inputForMove('ability', toward)
  }
  if (ability.projectile && !cpu.lidCooldown && !cpu.projectile && !cpu.followShot && !threat
    && distance > Math.max(142, style.idealMin + 24) && distance < ability.reach - 20 && player.lift < 20) {
    const cadence = Math.max(36, Math.round(config.attackInterval * 1.5))
    if (round.elapsed % cadence === 16 && roll(decisionSeed + 41) < .68) {
      return { ...idleInput, attack: 'ability' }
    }
  }

  // 7. Attack cadence & guard-breaking mixups inside fighting range.
  const beatAge = round.elapsed % config.attackInterval
  // Keep one attack opportunity even when a decision bucket changes mid-beat.
  const beatSeed = Math.floor((round.elapsed - beatAge) / decisionTicks)
  const readyBeat = beatAge === Math.floor(roll(beatSeed * 13) * 7)
  if (readyBeat && player.lift < 42) {
    if (cpu.name === 'Maya' && cpu.passiveTicks && distance <= moveReach(cpu, player, data.moves.special, 74)) {
      return inputForMove('special', toward)
    }
    if (cpu.name === 'Pio' && cpu.passiveTicks && available && distance < 168 && !threat) {
      return { ...idleInput, jump: true, move: toward }
    }
    // Belen cashes in 2 banked Forge Heat embers with Pukpok sa Palihan when in range.
    if (cpu.name === 'Belen' && (cpu.heat ?? 0) >= 2 && distance <= moveReach(cpu, player, data.moves.ability)
      && roll(decisionSeed + 173) < config.comboRate) {
      return inputForMove('ability', toward)
    }

    // Test the guard height before favoring the archetype's usual answer.
    if (player.guarding && roll(decisionSeed + 131) < config.guardReadRate) {
      const guardAnswer = player.crouching ? 'overhead' : 'low'
      const beatsGuard = (id: MoveId) => {
        const move = data.moves[id]
        if (id === 'ability' && (cpu.name === 'Maya' || cpu.name === 'Badong' || cpu.name === 'Pio')) return false
        if (id === 'special' && cpu.name === 'Pio' && cpu.projectile) return false
        return (move.throwDistance || move.guard === guardAnswer || (move.guardBreak && player.health > 1))
          && distance < moveReach(cpu, player, move)
      }
      const breaker = beatsGuard(style.guardBreaker) ? style.guardBreaker : guardAnswers.find(beatsGuard)
      if (breaker) return inputForMove(breaker, toward)
      if (player.crouching && !cpu.attack && !cpu.dash && cpu.lift === 0
        && distance <= moveReach(cpu, player, data.moves.air) + 48) {
        return { ...idleInput, move: toward, jump: true }
      }
    }

    // Choose a weighted move from the fighter's archetype pool that actually reaches.
    const startIdx = Math.floor(roll(decisionSeed + 17) * style.neutralPool.length)
    for (let offset = 0; offset < style.neutralPool.length; offset++) {
      const candidate = style.neutralPool[(startIdx + offset) % style.neutralPool.length]
      const move = data.moves[candidate]
      if (move.projectile) continue
      if (candidate === 'special' && (cpu.name === 'Badong' || cpu.name === 'Pio') &&
          (cpu.lidCooldown || cpu.projectile || cpu.tossAge !== undefined)) continue
      // Mina's toward+ability lays Habi ng Tadhana floor trip thread at mid-range; counter-stance stays defensive.
      if (cpu.name === 'Mina' && candidate === 'ability') {
        if (!cpu.field && distance >= 88 && distance <= 210) {
          return { ...idleInput, move: toward, attack: 'ability' }
        }
        continue
      }
      // Keep Ramon's Salubong-Bahi counter-stance reactive unless player is actively pressuring close.
      if (cpu.name === 'Ramon' && candidate === 'special') continue
      const reach = moveReach(cpu, player, move)
      // Avoid throwing Simo's point-blank grab unless actually in grab range.
      if (move.throwDistance && distance > reach) continue
      if (distance <= reach) {
        if (candidate === 'ability') {
          const cornered = (away === 1 ? arena.right - cpu.x : cpu.x - arena.left) < wallInset + 115
          if (cpu.name === 'Simo' && cornered) return { ...idleInput, move: away, attack: 'ability' }
          if (cpu.name === 'Dalisay' && roll(decisionSeed + 163) < .45) return { ...idleInput, move: toward, attack: 'ability' }
          if (cpu.name === 'Pilar' && distance < style.idealMin && roll(decisionSeed + 179) < .4) {
            return { ...idleInput, move: away, attack: 'ability' }
          }
        }
        return inputForMove(candidate, toward)
      }
    }
  }

  // 8. Archetype footsies: dash in, advance into ideal range, shimmy, or back-step when crowded!
  if (distance > style.idealMax + 65 && round.elapsed % 28 === 12) {
    if (roll(decisionSeed + 61) < config.dashRate * style.aggression + .12) {
      return { ...idleInput, dash: toward }
    }
  }

  if (distance > style.idealMax) {
    return { ...idleInput, move: toward }
  }

  if (distance < style.idealMin) {
    // Zoners & footsie fighters step or backdash out when crowded; rushdown/grapplers hold ground.
    if (roll(decisionSeed + 97) > style.aggression) {
      if (distance < style.idealMin - 18 && roll(decisionSeed + 109) < config.dashRate * .45) {
        return { ...idleInput, dash: away }
      }
      return { ...idleInput, move: away }
    }
  }

  // Natural micro-footsie shimmy inside preferred range instead of standing frozen.
  const shimmy = roll(Math.floor(round.elapsed / 22) * 43 + cpu.health)
  if (shimmy < .30) return { ...idleInput, move: toward }
  if (shimmy < .52 && style.aggression < .72) return { ...idleInput, move: away }
  return idleInput
}
