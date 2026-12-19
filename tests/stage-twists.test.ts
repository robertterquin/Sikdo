import { describe, expect, it } from 'vitest'
import { activeTwist, arena, createRound, echoPosition, idleInput, MAX_HEALTH, stepRound, type Input } from '../src/game/combat'
import { createMatch, nextRound, scoreRound } from '../src/game/match'
import { fighters } from '../src/game/moves'
import { STANDARD_TWIST, stageIds, stageTwists } from '../src/game/stages'
import { cloneRound } from '../src/net/rollback'

describe('symmetric arena twists', () => {
  it('defines a distinct non-standard twist rule for every stage and keeps standard mode neutral', () => {
    const standard = createRound('Lira', false, 'Dangal')
    expect(activeTwist(standard)).toEqual(STANDARD_TWIST)

    const titles = new Set<string>()
    for (const id of stageIds) {
      const t = stageTwists[id]
      expect(t).not.toEqual(STANDARD_TWIST)
      expect(t.title.length).toBeGreaterThan(3)
      expect(t.summary.length).toBeGreaterThan(8)
      expect(
        t.dashScale !== 1 || t.wallInset !== 0 || t.jumpScale !== 1 || t.heavyBlockChip !== 0 || t.parryHeal !== 0,
      ).toBe(true)
      titles.add(t.title)
    }
    expect(titles.size).toBe(stageIds.length)
  })

  it('harbor Slick Pier increases dash travel symmetrically', () => {
    const std = createRound('Lira', false, 'Dangal', null)
    const harbor = createRound('Lira', false, 'Dangal', 'harbor')
    std.player.x = harbor.player.x = 300
    std.opponent.x = harbor.opponent.x = 760

    const dashIn: Input = { ...idleInput, dash: 1 }
    stepRound(std, dashIn, idleInput)
    stepRound(harbor, dashIn, idleInput)
    for (let i = 0; i < 12; i++) {
      stepRound(std, idleInput, idleInput)
      stepRound(harbor, idleInput, idleInput)
    }
    expect(harbor.player.x - 300).toBeGreaterThan((std.player.x - 300) * 1.1)
  })

  it('market Tight Alley clamps both left and right walls inward symmetrically', () => {
    const market = createRound('Lira', false, 'Dangal', 'market')
    const walkLeft: Input = { ...idleInput, move: -1 }
    const walkRight: Input = { ...idleInput, move: 1 }
    for (let i = 0; i < 90; i++) stepRound(market, walkLeft, walkRight)

    const halfLira = fighters.Lira.width / 2
    const halfDangal = fighters.Dangal.width / 2
    expect(market.player.x).toBeGreaterThanOrEqual(62 + stageTwists.market.wallInset + halfLira - 0.1)
    expect(market.opponent.x).toBeLessThanOrEqual(938 - stageTwists.market.wallInset - halfDangal + 0.1)
  })

  it.each([-1, 1] as const)('stops traveling projectiles and Echoes at the market wall (facing %s)', facing => {
    const round = createRound('Lira', false, 'Dangal', 'market')
    const { wallInset } = activeTwist(round)
    const wall = facing === 1 ? arena.right - wallInset : arena.left + wallInset
    round.player.x = wall - 115 * facing
    round.opponent.x = wall - 36 * facing
    stepRound(round, { ...idleInput, attack: 'ability' })
    // Clear the projectile's path after the cast commits to one direction.
    round.opponent.x = 500
    const path: number[] = []
    for (let tick = 0; tick < 60; tick++) {
      stepRound(round, idleInput)
      if (round.player.projectile) path.push(round.player.projectile.x)
    }
    expect(facing === 1 ? Math.max(...path) : Math.min(...path)).toBe(wall)
    expect((wall - path.at(-1)!) * facing).toBeGreaterThan(0)
    expect(round.player.projectile).toBeNull()

    const move = fighters.Lira.moves.special
    const edgeOfStance = wall - facing * fighters.Lira.width / 2
    round.player.charge = true
    round.player.latestStrike = { move, x: edgeOfStance, facing }
    stepRound(round, { ...idleInput, echo: true })
    for (let tick = 0; tick < 15; tick++) stepRound(round, idleInput)
    expect(echoPosition(round.player, wallInset)).toBe(edgeOfStance)
    expect((echoPosition(round.player)! - edgeOfStance) * facing).toBeGreaterThan(0)
  })

  it('terraces Highland Gust boosts jump apex height', () => {
    const std = createRound('Tala', false, 'Lira', null)
    const terraces = createRound('Tala', false, 'Lira', 'terraces')
    const jump: Input = { ...idleInput, jump: true }
    let maxStd = 0
    let maxTerraces = 0
    stepRound(std, jump, idleInput)
    stepRound(terraces, jump, idleInput)
    for (let i = 0; i < 45; i++) {
      stepRound(std, idleInput, idleInput)
      stepRound(terraces, idleInput, idleInput)
      if (std.player.lift > maxStd) maxStd = std.player.lift
      if (terraces.player.lift > maxTerraces) maxTerraces = terraces.player.lift
    }
    expect(maxTerraces).toBeGreaterThan(maxStd * 1.15)
  })

  it('mill Forge Heat adds non-lethal chip damage on blocked heavy strikes', () => {
    const mill = createRound('Belen', false, 'Lira', 'mill')
    mill.player.x = 450
    mill.opponent.x = 530
    const heavy: Input = { ...idleInput, attack: 'heavy' }
    const guard: Input = { ...idleInput, guard: true }
    stepRound(mill, heavy, guard)
    for (let i = 0; i < 24; i++) stepRound(mill, idleInput, guard)
    expect(mill.opponent.health).toBe(MAX_HEALTH - stageTwists.mill.heavyBlockChip)

    // Never KOs on chip damage (stops at 1 HP)
    const lowHp = createRound('Belen', false, 'Lira', 'mill')
    lowHp.player.x = 450
    lowHp.opponent.x = 530
    lowHp.opponent.health = 1
    stepRound(lowHp, heavy, guard)
    for (let i = 0; i < 24; i++) stepRound(lowHp, idleInput, guard)
    expect(lowHp.opponent.health).toBe(1)
  })

  it('plaza Fiesta Crowd restores +4 HP on a perfect SALAG! parry', () => {
    const plaza = createRound('Lira', false, 'Dangal', 'plaza')
    plaza.player.x = 450
    plaza.opponent.x = 530
    plaza.opponent.health = 70
    const light: Input = { ...idleInput, attack: 'light' }
    const parry: Input = { ...idleInput, guard: true, guardPressed: true }
    stepRound(plaza, light, idleInput)
    // Press guard right before Lira's 6f jab connects
    for (let i = 1; i < fighters.Lira.moves.light.startup; i++) stepRound(plaza, idleInput, idleInput)
    stepRound(plaza, idleInput, parry)
    stepRound(plaza, idleInput, idleInput)
    expect(plaza.opponent.charge).toBe(true)
    expect(plaza.opponent.health).toBe(70 + stageTwists.plaza.parryHeal)
  })

  it('forge Furnace Pressure deals +3 non-lethal heavy chip and narrows the hearth walls', () => {
    const forge = createRound('Belen', false, 'Sela', 'forge')
    forge.player.x = 450
    forge.opponent.x = 530
    const heavy: Input = { ...idleInput, attack: 'heavy' }
    const guard: Input = { ...idleInput, guard: true }
    stepRound(forge, heavy, guard)
    for (let i = 0; i < 24; i++) stepRound(forge, idleInput, guard)
    expect(forge.opponent.health).toBe(MAX_HEALTH - stageTwists.forge.heavyBlockChip)
    expect(stageTwists.forge.wallInset).toBeGreaterThan(0)
  })

  it('persists twistStage through createMatch, nextRound, and rollback cloneRound', () => {
    const match = createMatch('Lira', 'Dangal', 'mill', true)
    expect(match.round.twistStage).toBe('mill')
    expect(cloneRound(match.round).twistStage).toBe('mill')
    match.round.result = { winner: 'Lira', reason: 'knockout' }
    scoreRound(match)
    nextRound(match)
    expect(match.round.twistStage).toBe('mill')
  })
})
