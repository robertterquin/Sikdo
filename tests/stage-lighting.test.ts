import { describe, expect, it } from 'vitest'
import { roster } from '../src/game/moves'
import { stageIds } from '../src/game/stages'
import { computeCombatFlash, computeFighterShadow, computeLocalRimVector, mirrorMatchPaletteFor, stageLightingProfiles, stageReactionStyles } from '../src/render/stage-lighting'

describe('stage lighting & grounded fighter shadows', () => {
  it('defines a complete lighting profile for every stage', () => {
    for (const id of stageIds) {
      const p = stageLightingProfiles[id]
      expect(p).toBeDefined()
      expect(p.castAlpha).toBeGreaterThan(0)
      expect(p.contactAlpha).toBeGreaterThan(p.castAlpha)
      expect(p.rimAlpha).toBeGreaterThan(0)
    }
  })

  it('casts shadows opposite each stage light source and fades contact shadow when airborne', () => {
    const plazaGround = computeFighterShadow('plaza', 400, 38, 0, false, 0, 1.35)
    const millGround = computeFighterShadow('mill', 400, 38, 0, false, 0, 1.35)
    // Plaza light comes from the left -> shadow casts right; Mill light comes from the right -> shadow casts left.
    expect(plazaGround.castX).toBeGreaterThan(400)
    expect(millGround.castX).toBeLessThan(400)
    expect(plazaGround.contactAlpha).toBeGreaterThan(.5)

    const airborne = computeFighterShadow('plaza', 400, 38, 110, false, 0, 1.35)
    expect(airborne.contactAlpha).toBe(0)
    expect(airborne.castRadiusX).toBeLessThan(plazaGround.castRadiusX)
    expect(airborne.castAlpha).toBeLessThan(plazaGround.castAlpha)

    const crouched = computeFighterShadow('plaza', 400, 38, 0, true, 0, 1.35)
    expect(crouched.castRadiusX).toBeGreaterThan(plazaGround.castRadiusX)
    expect(crouched.footSpan).toBeGreaterThan(plazaGround.footSpan)

    const harborWet = computeFighterShadow('harbor', 400, 50, 0, false, 0, 1.35)
    expect(harborWet.wetReflectionAlpha).toBeGreaterThan(0)
    expect(plazaGround.wetReflectionAlpha).toBe(0)
  })

  it('flips sprite-local rim vectors when a fighter turns around so the lit side tracks the stage light', () => {
    const rightFacing = computeLocalRimVector('mill', 1)
    const leftFacing = computeLocalRimVector('mill', -1)
    expect(rightFacing.offsetX).toBeGreaterThan(0)
    expect(leftFacing.offsetX).toBe(-rightFacing.offsetX)
    expect(rightFacing.offsetY).toBeLessThan(0)
    expect(leftFacing.offsetY).toBe(rightFacing.offsetY)

    const marketRight = computeLocalRimVector('market', 1)
    expect(Math.abs(marketRight.offsetX)).toBeGreaterThanOrEqual(.9)
  })

  it.each([
    ['courier', -1], ['boatyard', 1], ['forge', 1], ['weavery', 1], ['watchtower', 1],
    ['canyon', -1], ['banyan', -1], ['saltpans', -1], ['canefield', -1], ['beacon', -1],
  ] as const)('keeps %s rim, shadow, and contact consistent with the painted light', (stage, direction) => {
    const profile = stageLightingProfiles[stage]
    const right = computeLocalRimVector(stage, 1)
    const left = computeLocalRimVector(stage, -1)
    expect(Math.sign(right.offsetX)).toBe(direction)
    expect(left.offsetX).toBe(-right.offsetX)
    expect(Number.isFinite(right.offsetY)).toBe(true)
    expect(right.offsetY).toBeLessThan(0)
    for (const alpha of [profile.castAlpha, profile.contactAlpha, profile.rimAlpha, profile.inkPopAlpha]) {
      expect(alpha).toBeGreaterThan(0)
      expect(alpha).toBeLessThanOrEqual(1)
    }
    const ground = computeFighterShadow(stage, 400, 38, 0, false, 0, 1.35)
    const air = computeFighterShadow(stage, 400, 38, 110, false, 0, 1.35)
    expect(Math.sign(ground.castX - 400)).toBe(-direction)
    expect(ground.contactAlpha).toBeGreaterThan(ground.castAlpha)
    expect(ground.wetReflectionAlpha > 0).toBe(stage === 'beacon')
    expect(air.wetReflectionAlpha).toBe(0)
    expect(air.contactAlpha).toBe(0)
    expect(air.castAlpha).toBeLessThan(ground.castAlpha)
    expect(air.castRadiusX).toBeLessThan(ground.castRadiusX)
  })

  it('spreads the sunset cast farther than the shaded canopy without displacing the feet', () => {
    const dusk = computeFighterShadow('canefield', 500, 52, 0, false, 0, 1.48)
    const shade = computeFighterShadow('banyan', 500, 52, 0, false, 0, 1.48)
    expect(dusk.castX).toBeGreaterThan(shade.castX)
    expect(dusk.castRadiusX).toBeGreaterThan(shade.castRadiusX)
    expect(dusk.contactX).toBe(500)
    expect(dusk.footSpan).toBe(shade.footSpan)
  })

  it('relaxes the contact footprint over the landing recovery', () => {
    const span = (ticks: number) => computeFighterShadow('canyon', 300, 52, 0, false, ticks, 1.48, 8).footSpan
    expect(span(8)).toBeGreaterThan(span(4))
    expect(span(4)).toBeGreaterThan(span(0))
  })

  it('produces crisp silhouette hit-flash, guard/parry rim sheen, and respects reduced-effects mode', () => {
    expect(computeCombatFlash(null, 0, false)).toBeNull()

    const heavyHit = computeCombatFlash({ kind: 'hit', ticks: 12, heavy: true }, 0, false)
    expect(heavyHit?.mode).toBe('fill')
    expect(heavyHit?.alpha).toBeGreaterThan(.28)
    expect(heavyHit?.alpha).toBeLessThanOrEqual(.38)

    const reducedHit = computeCombatFlash({ kind: 'hit', ticks: 12, heavy: true }, 0, true)
    expect(reducedHit?.mode).toBe('rim')
    expect(reducedHit?.alpha).toBeLessThanOrEqual(.22)

    const expiredHit = computeCombatFlash({ kind: 'hit', ticks: 6, heavy: true }, 0, false)
    expect(expiredHit).toBeNull()

    const blockRim = computeCombatFlash({ kind: 'block', ticks: 11, heavy: false }, 0, false)
    expect(blockRim?.mode).toBe('rim')
    expect(blockRim?.color).toBe('#bce7ef')

    const guardBreak = computeCombatFlash({ kind: 'block', ticks: 13, heavy: true, trait: 'guardBreak' }, 0, false)
    expect(guardBreak?.mode).toBe('fill')

    const activeParry = computeCombatFlash(null, 4, false)
    expect(activeParry?.mode).toBe('rim')
    expect(activeParry?.color).toBe('#ffe8a3')
  })

  it('defines a distinct komiks ink-wash alternate mirror palette for every fighter', () => {
    for (const name of roster) {
      const palette = mirrorMatchPaletteFor(name)
      expect(palette.washColor).toMatch(/^#[0-9a-f]{6}$/i)
      expect(palette.rimAccent).toMatch(/^#[0-9a-f]{6}$/i)
      expect(palette.washAlpha).toBeGreaterThanOrEqual(.35)
      expect(palette.washAlpha).toBeLessThanOrEqual(.5)
    }
  })

  it('defines reactive stage impact prop styles for every arena', () => {
    for (const id of stageIds) {
      const style = stageReactionStyles[id]
      expect(style).toBeDefined()
      expect(style.colors).toHaveLength(3)
      for (const hex of style.colors) expect(hex).toMatch(/^#[0-9a-f]{6}$/i)
    }
    expect(stageReactionStyles.harbor.ripple).toBe(true)
    expect(stageReactionStyles.mill.gravity).toBeLessThan(0)
    expect(stageReactionStyles.plaza.kind).toBe('petal')
  })
})
