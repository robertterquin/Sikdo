import { describe, expect, it } from 'vitest'
import { stageIds } from '../src/game/stages'
import { computeFighterShadow, computeLocalRimVector, stageLightingProfiles } from '../src/render/stage-lighting'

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
})
