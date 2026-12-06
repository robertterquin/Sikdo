import type { Fighter } from '../game/combat'
import type { StageId } from '../game/stages'

export type StageLightingProfile = {
  /** Horizontal light direction (-1 = strong left light, +1 = strong right light). */
  lightDirX: number
  /** Vertical rim offset in sprite-local pixels (negative = top-down rim highlight). */
  rimOffsetY: number
  /** Grounded shadow tint (matches stage surface & atmospheric ink). */
  shadowRgb: readonly [number, number, number]
  /** Base opacity of the directional cast shadow on the floor. */
  castAlpha: number
  /** Base opacity of the tight contact shadow right beneath the feet. */
  contactAlpha: number
  /** Subtle ambient color grading tint composited onto fighter art (rgba). */
  ambientTint: string
  /** Blend mode for subtle ambient integration ('multiply' for dusk/night, 'soft-light' for daylight). */
  ambientMode: GlobalCompositeOperation
  /** Directional komiks rim-light color along the lit silhouette edge. */
  rimColor: string
  /** Rim highlight intensity (0..1). */
  rimAlpha: number
  /** Crisp ink separation border alpha so fighters pop cleanly off complex backgrounds. */
  inkPopAlpha: number
}

export const stageLightingProfiles: Record<StageId, StageLightingProfile> = {
  harbor: {
    lightDirX: -.28,
    rimOffsetY: -1.6,
    shadowRgb: [16, 28, 36],
    castAlpha: .38,
    contactAlpha: .62,
    ambientTint: 'rgba(64, 108, 134, 0.16)',
    ambientMode: 'multiply',
    rimColor: '#c8e4ef',
    rimAlpha: .34,
    inkPopAlpha: .48,
  },
  market: {
    lightDirX: .16,
    rimOffsetY: -1.9,
    shadowRgb: [14, 18, 30],
    castAlpha: .44,
    contactAlpha: .68,
    ambientTint: 'rgba(42, 46, 82, 0.20)',
    ambientMode: 'multiply',
    rimColor: '#ffd082',
    rimAlpha: .44,
    inkPopAlpha: .55,
  },
  terraces: {
    lightDirX: -.48,
    rimOffsetY: -1.5,
    shadowRgb: [28, 42, 38],
    castAlpha: .34,
    contactAlpha: .56,
    ambientTint: 'rgba(218, 232, 224, 0.11)',
    ambientMode: 'soft-light',
    rimColor: '#ffe8c2',
    rimAlpha: .36,
    inkPopAlpha: .42,
  },
  mill: {
    lightDirX: .55,
    rimOffsetY: -1.4,
    shadowRgb: [44, 34, 24],
    castAlpha: .42,
    contactAlpha: .60,
    ambientTint: 'rgba(232, 188, 118, 0.13)',
    ambientMode: 'soft-light',
    rimColor: '#fff2c9',
    rimAlpha: .40,
    inkPopAlpha: .44,
  },
  plaza: {
    lightDirX: -.62,
    rimOffsetY: -1.2,
    shadowRgb: [38, 28, 28],
    castAlpha: .44,
    contactAlpha: .60,
    ambientTint: 'rgba(242, 178, 102, 0.14)',
    ambientMode: 'soft-light',
    rimColor: '#ffdc96',
    rimAlpha: .42,
    inkPopAlpha: .46,
  },
}

export type LocalRimVector = {
  /** Horizontal offset in sprite-local pixels (positive = light strikes front/right of sprite). */
  offsetX: number
  /** Vertical offset in sprite-local pixels (negative = light strikes from above). */
  offsetY: number
}

/**
 * Converts a stage's world-space light direction into sprite-local rim offsets,
 * accounting for horizontal character flip (`facing = 1 | -1`) so the lit rim
 * always faces the arena's true sun or lantern side.
 */
export function computeLocalRimVector(stage: StageId, facing: 1 | -1): LocalRimVector {
  const profile = stageLightingProfiles[stage]
  const localDirX = profile.lightDirX * facing
  // Clamp minimum horizontal rim so overhead stages (like Night Market lanterns) still show a crisp edge highlight.
  const signedX = localDirX === 0 ? 0 : Math.sign(localDirX) * Math.max(.9, Math.abs(localDirX) * 2.6)
  return {
    offsetX: signedX,
    offsetY: profile.rimOffsetY,
  }
}

export type FighterShadowSpec = {
  castX: number
  castRadiusX: number
  castRadiusY: number
  castAlpha: number
  contactX: number
  contactRadiusX: number
  contactRadiusY: number
  contactAlpha: number
  rgb: readonly [number, number, number]
}

/**
 * Computes a two-layer grounded shadow (tight foot-contact shadow + stage-directional cast shadow)
 * that reacts cleanly to jump height, crouch stance, and each arena's light direction.
 */
export function computeFighterShadow(
  stage: StageId,
  x: number,
  fighterWidth: number,
  lift: number,
  crouching: boolean,
  landing: number,
  figureScale: number,
): FighterShadowSpec {
  const profile = stageLightingProfiles[stage]
  const clampedLift = Math.max(0, lift)
  const airCast = Math.max(.34, 1 - clampedLift / 270)
  // Contact shadow tightens and fades quickly as feet leave the ground so jumps read crisply.
  const airContact = Math.max(0, 1 - clampedLift / 95)
  const stanceWide = crouching || landing > 0 ? 1.14 : 1

  // Cast shadow leans away from the stage light source and stretches slightly as height increases.
  const shadowDir = -profile.lightDirX
  const baseHalfW = fighterWidth * figureScale
  const castOffset = shadowDir * (14 + clampedLift * .14) * figureScale
  const castStretch = 1 + Math.abs(profile.lightDirX) * .28

  return {
    castX: x + castOffset,
    castRadiusX: baseHalfW * .88 * castStretch * airCast * stanceWide,
    castRadiusY: 6.2 * figureScale * airCast,
    castAlpha: profile.castAlpha * airCast,
    contactX: x,
    contactRadiusX: baseHalfW * .56 * stanceWide * (.65 + .35 * airContact),
    contactRadiusY: 3.1 * figureScale * (.55 + .45 * airContact),
    contactAlpha: profile.contactAlpha * airContact * airContact,
    rgb: profile.shadowRgb,
  }
}

export type CombatFlashSpec = {
  color: string
  alpha: number
  /** 'fill' flashes the full silhouette (hit / guard break); 'rim' highlights the front guard/parry edge. */
  mode: 'fill' | 'rim'
}

/**
 * Computes crisp komiks silhouette feedback for landed hits, blocks, armor, parries, and active parry frames.
 * Respects reduced-effects mode by capping opacity and softening full-body flashes.
 */
export function computeCombatFlash(
  feedback: Fighter['feedback'],
  parryWindow: number,
  reduced: boolean,
): CombatFlashSpec | null {
  if (feedback) {
    if (feedback.kind === 'hit' && feedback.ticks >= 9) {
      const intensity = Math.min(1, (feedback.ticks - 8) / 4)
      const base = feedback.heavy ? .62 : .46
      return {
        color: '#fff4d9',
        alpha: reduced ? Math.min(.22, base * .45) * intensity : base * intensity,
        mode: reduced ? 'rim' : 'fill',
      }
    }
    if (feedback.kind === 'parry' && feedback.ticks >= 6) {
      const intensity = Math.min(1, (feedback.ticks - 5) / 6)
      return {
        color: '#ffe79e',
        alpha: (reduced ? .32 : .58) * intensity,
        mode: feedback.ticks >= 10 && !reduced ? 'fill' : 'rim',
      }
    }
    if (feedback.kind === 'block' && feedback.ticks >= 7) {
      const intensity = Math.min(1, (feedback.ticks - 6) / 5)
      if (feedback.trait === 'guardBreak') {
        return {
          color: '#ffb07a',
          alpha: (reduced ? .24 : .46) * intensity,
          mode: reduced ? 'rim' : 'fill',
        }
      }
      if (feedback.trait === 'armor') {
        return {
          color: '#e6c387',
          alpha: (reduced ? .34 : .66) * intensity,
          mode: 'rim',
        }
      }
      return {
        color: '#bce7ef',
        alpha: (reduced ? .32 : .64) * intensity,
        mode: 'rim',
      }
    }
  }
  if (parryWindow > 0) {
    return {
      color: '#ffe8a3',
      alpha: reduced ? .30 : .52,
      mode: 'rim',
    }
  }
  return null
}
