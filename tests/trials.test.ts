import { describe, expect, it } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster, type MoveId } from '../src/game/moves'
import {
  buildFighterTrials,
  evaluateCompletedTrials,
  fighterTrialCount,
  isFighterMastered,
  loadTrialProgress,
  markTrialComplete,
  saveTrialProgress,
} from '../src/game/trials'

const sampleKeys: Record<MoveId, string> = {
  light: 'J', low: 'S+J', heavy: 'K', forward: 'D+K', back: 'A+K',
  antiAir: 'S+K', air: 'Air J/K', ability: 'I', special: 'S+I',
}

describe('fighter combo trials & mastery tracking', () => {
  it('builds 5 distinct progressive trials including a bespoke trait trial for every fighter', () => {
    const traitTitles = new Set<string>()
    for (const name of roster) {
      const trials = buildFighterTrials(name, sampleKeys)
      expect(trials).toHaveLength(5)
      expect(trials.map(t => t.id)).toEqual(['target', 'skill', 'echo', 'trait', 'sukdulan'])
      expect(trials[0].recipe).toContain(fighters[name].moves.light.name)
      expect(trials[1].recipe).toContain(fighters[name].moves.ability.name)
      expect(trials[4].recipe).toContain('I + K')
      expect(trials[3].title).toMatch(/^4\./)
      expect(trials[3].recipe.length).toBeGreaterThan(6)
      traitTitles.add(trials[3].title)
    }
    expect(traitTitles.size).toBe(roster.length)
  })

  it('detects target combos, signature skill hits, Echo finishers, and fighter trait trials accurately', () => {
    expect(evaluateCompletedTrials({
      fighter: 'Lira', comboCount: 1, comboDamage: 7, comboEcho: false,
      lastHitMove: fighters.Lira.moves.light.name, lastFeedbackTrait: null,
    })).toEqual([])

    expect(evaluateCompletedTrials({
      fighter: 'Lira', comboCount: 2, comboDamage: 18, comboEcho: false,
      comboFrom: fighters.Lira.moves.light.name, lastHitMove: fighters.Lira.moves.heavy.name, lastFeedbackTrait: null,
    })).toEqual(['target'])

    expect(evaluateCompletedTrials({
      fighter: 'Lira', comboCount: 1, comboDamage: 13, comboEcho: false,
      lastHitMove: fighters.Lira.moves.special.name, lastFeedbackTrait: null,
    })).toEqual(['skill', 'trait'])

    expect(evaluateCompletedTrials({
      fighter: 'Lira', comboCount: 2, comboDamage: 24, comboEcho: true,
      lastHitMove: fighters.Lira.moves.ability.name, lastFeedbackTrait: null,
    })).toEqual(['skill', 'echo'])

    // Trait-specific triggers across different archetypes
    expect(evaluateCompletedTrials({
      fighter: 'Dangal', comboCount: 0, comboDamage: 0, comboEcho: false,
      lastHitMove: null, lastFeedbackTrait: 'armor',
    })).toEqual(['trait'])
    expect(evaluateCompletedTrials({
      fighter: 'Belen', comboCount: 0, comboDamage: 0, comboEcho: false,
      lastHitMove: null, lastFeedbackTrait: 'guardBreak',
    })).toEqual(['skill', 'trait'])
    expect(evaluateCompletedTrials({
      fighter: 'Ramon', comboCount: 0, comboDamage: 0, comboEcho: false,
      lastHitMove: null, lastFeedbackTrait: 'counterStance',
    })).toEqual(['skill', 'trait'])
  })

  it.each(['near', 'far'])('credits the skill that landed at %s range', range => {
    const round = createRound('Dangal', true, 'Lira')
    if (range === 'far') round.player.x = 96
    stepRound(round, { ...idleInput, attack: 'ability' }, idleInput)
    for (let tick = 0; tick < 100 && !round.opponent.feedback; tick++) {
      stepRound(round, idleInput, idleInput)
    }
    const { player, opponent } = round
    if (range === 'far') expect(player.attack).toBeNull()
    expect(player.projectile).toBeNull()
    expect(opponent.feedback?.kind).toBe('hit')
    expect(evaluateCompletedTrials({
      fighter: player.name, comboCount: 1, comboDamage: 100 - opponent.health,
      comboEcho: opponent.feedback?.echo ?? false,
      lastHitMove: opponent.feedback?.moveName ?? null,
      lastFeedbackTrait: opponent.feedback?.trait ?? null,
    })).toEqual(['skill'])
  })

  it('tracks and persists mastery progress safely without duplicates', () => {
    const store = new Map<string, string>()
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) },
    }
    let progress = loadTrialProgress(mockStorage)
    expect(fighterTrialCount(progress, 'Dangal')).toBe(0)
    expect(isFighterMastered(progress, 'Dangal')).toBe(false)

    ;({ progress } = markTrialComplete(progress, 'Dangal', 'target'))
    const dup = markTrialComplete(progress, 'Dangal', 'target')
    expect(dup.added).toBe(false)
    ;({ progress } = markTrialComplete(progress, 'Dangal', 'skill'))
    ;({ progress } = markTrialComplete(progress, 'Dangal', 'echo'))
    expect(isFighterMastered(progress, 'Dangal')).toBe(false)
    ;({ progress } = markTrialComplete(progress, 'Dangal', 'trait'))

    expect(fighterTrialCount(progress, 'Dangal')).toBe(4)
    expect(isFighterMastered(progress, 'Dangal')).toBe(true)

    saveTrialProgress(progress, mockStorage)
    const reloaded = loadTrialProgress(mockStorage)
    expect(isFighterMastered(reloaded, 'Dangal')).toBe(true)
  })
})

it('keeps trials playable when reading the browser storage property itself throws', () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() { throw new DOMException('Storage blocked', 'SecurityError') },
  })
  try {
    const initial = loadTrialProgress()
    expect(initial).toEqual({})
    const { progress } = markTrialComplete(initial, 'Lira', 'target')
    expect(() => saveTrialProgress(progress)).not.toThrow()
    expect(fighterTrialCount(progress, 'Lira')).toBe(1)
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

it.each([
  ['Mina', fighters.Mina.moves.ability.towardSkill!],
  ['Nardo', fighters.Nardo.moves.ability.aftershock!],
  ['Ramon', fighters.Ramon.moves.ability.branches!.light],
  ['Ramon', fighters.Ramon.moves.ability.branches!.heavy],
] as const)('credits %s for a signature follow-up even if the opener missed or was blocked', (fighter, move) => {
  expect(evaluateCompletedTrials({
    fighter, comboCount: 1, comboDamage: move.damage, comboEcho: false,
    lastHitMove: move.name, lastFeedbackTrait: null,
  })).toContain('skill')
})

it.each(roster)('%s earns the bonus only on the last connected strike', fighter => {
  const r = createRound(fighter, true)
  stepRound(r, { ...idleInput, sukdulan: true })
  const checks: string[][] = []
  for (let t = 0; t < 110; t++) {
    const before = r.opponent.health
    stepRound(r, idleInput)
    const hit = r.opponent.feedback
    if (hit && before > r.opponent.health) checks.push(evaluateCompletedTrials({
      fighter, comboCount: r.opponent.comboHits, comboDamage: 100 - r.opponent.health,
      comboEcho: false, lastFeedbackTrait: hit.trait ?? null, lastHitMove: hit.moveName ?? null,
      sukdulanBeat: hit.sukdulanBeat,
    }))
  }
  expect(checks.pop()).toEqual(['sukdulan'])
  expect(checks.flat()).toEqual([])
})

it('preserves core mastery while saving the bonus separately', () => {
  const progress = loadTrialProgress({ getItem: () => '{"Lira":["target","skill","echo","sukdulan","sukdulan"]}' })
  expect(fighterTrialCount(progress, 'Lira')).toBe(4)
  expect(isFighterMastered(progress, 'Lira')).toBe(false)
})

it.each(roster)('%s earns Target Combo with the displayed light route', fighter => {
  const r = createRound(fighter, true)
  const { moves } = fighters[fighter]
  const move = moves.light.combo === 'forward' ? 1 : 0
  stepRound(r, { ...idleInput, attack: 'light' })
  for (let t = 0; t < moves.light.startup; t++) stepRound(r, idleInput)
  stepRound(r, { ...idleInput, move, attack: 'heavy' })
  for (let t = 0; t < 35 && r.opponent.comboHits < 2; t++) stepRound(r, idleInput)
  const hit = r.opponent.feedback!
  const awards = evaluateCompletedTrials({
    fighter, comboCount: r.opponent.comboHits, comboDamage: 100 - r.opponent.health,
    comboEcho: false, comboFrom: hit.comboFrom, lastHitMove: hit.moveName!, lastFeedbackTrait: null,
  })
  expect(awards).toContain('target')
  if (fighter === 'Mina') expect(awards).not.toContain('trait')
})

it('distinguishes Sela and Mina skill follow-ups from a light opener', () => {
  const shared = { comboCount: 2, comboDamage: 21, comboEcho: false, lastFeedbackTrait: null }
  const sela = fighters.Sela.moves
  expect(evaluateCompletedTrials({ ...shared, fighter: 'Sela',
    comboFrom: sela.ability.name, lastHitMove: sela.ability.finisher!.name,
  })).not.toContain('target')
  const mina = fighters.Mina.moves
  expect(evaluateCompletedTrials({ ...shared, fighter: 'Mina',
    comboFrom: mina.special.name, lastHitMove: mina.heavy.name,
  })).toEqual(['trait'])
})

describe('situational trials', () => {
  const attempt = (fighter: keyof typeof fighters, move: MoveId, lastFeedbackTrait: string | null, comboCount = 1) =>
    evaluateCompletedTrials({
      fighter, comboCount, comboDamage: 12, comboEcho: false,
      lastHitMove: fighters[fighter].moves[move].name, lastFeedbackTrait,
    })

  it.each(['Ramon', 'Aris', 'Nardo', 'Pilar'] as const)('%s earns only skill credit against Stand', fighter => {
    expect(attempt(fighter, 'special', null)).toEqual(['skill'])
  })

  it('distinguishes a real Twin-Stick Counter from an unopposed strike', () => {
    const r = createRound('Ramon', true)
    stepRound(r, { ...idleInput, crouch: true, attack: 'ability' }, { ...idleInput, attack: 'light' })
    for (let t = 0; t < 10 && !r.player.feedback; t++) stepRound(r, idleInput)
    expect(r.player.feedback?.trait).toBe('counterStance')
    expect(attempt('Ramon', 'special', r.player.feedback!.trait!)).toContain('trait')
    expect(attempt('Ramon', 'forward', null)).not.toContain('trait')
    expect(attempt('Ramon', 'forward', null, 2)).toContain('trait')
  })

  it.each(['Sela', 'Aris'] as const)('%s must counter with the listed technique', fighter => {
    expect(attempt(fighter, 'light', 'counterHit')).not.toContain('trait')
    expect(attempt(fighter, 'ability', 'counterHit')).toContain('trait')
  })

  it('accepts the alternate requirements for guard breaks, armor and recovery punishes', () => {
    expect(attempt('Aris', 'special', 'guardBreak')).toContain('trait')
    expect(attempt('Aris', 'ability', 'counterStance')).toContain('trait')
    expect(attempt('Nardo', 'special', 'armor')).toContain('trait')
    expect(attempt('Nardo', 'special', 'guardBreak')).toContain('trait')
    expect(attempt('Pilar', 'special', 'punish')).toContain('trait')
    expect(attempt('Pilar', 'light', 'counterHit')).toContain('trait')
  })
})

it.each([
  ['Pio', 'volley'], ['Maya', 'deflect'], ['Badong', 'shatter'], ['Isko', 'rush'],
] as const)('%s requires a confirmed technique for trait credit', (fighter, technique) => {
  const base = { fighter, comboCount: 1, comboDamage: 9, comboEcho: false, lastHitMove: null, lastFeedbackTrait: null }
  expect(evaluateCompletedTrials(base)).not.toContain('trait')
  expect(evaluateCompletedTrials({ ...base, technique })).toContain('trait')
})
