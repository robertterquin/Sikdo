import type { CombatName } from '../expansion/combatants'
import type { HomeId } from '../expansion/catalog'
import type { ArenaLight } from './arena-light'
import type { Fighter } from '../game/combat'
import type { FighterName } from '../game/moves'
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
  /** Horizontal spread of low-angle sunlight relative to the overhead cast. */
  castReach?: number
  /** Base opacity of the tight contact shadow right beneath the feet. */
  contactAlpha: number
  /** Subtle ambient color grading tint composited onto fighter art (rgba). */
  ambientTint: string
  /** Blend mode for subtle ambient integration ('multiply' for dusk/night, 'soft-light' for daylight). */
  ambientMode: GlobalCompositeOperation
  /** Subtle dark ground-contact bounce gradient applied across the fighter's lower ankles & sandals. */
  groundShade: string
  /** Feather-light atmospheric air veil matching the stage's mist/dusk haze. */
  hazeTint: string
  /** Directional komiks rim-light color along the lit silhouette edge. */
  rimColor: string
  /** Rim highlight intensity (0..1). */
  rimAlpha: number
  /** Crisp ink separation border alpha so fighters pop cleanly off complex backgrounds. */
  inkPopAlpha: number
  /** Wet stone/waterfront surfaces cast a subtle feathered color bounce beneath grounded sandals. */
  wetSurface?: boolean
  /** Optional vertical floor alignment offset (px) to seat duel feet squarely on the painted ground plane. */
  floorOffset?: number
}

export const stageLightingProfiles: Record<StageId | HomeId, StageLightingProfile> = {
  schoolyard: {
    lightDirX: -.64, rimOffsetY: -2, shadowRgb: [54, 39, 29], castReach: 1.3, castAlpha: .42, contactAlpha: .68,
    ambientTint: 'rgba(255, 207, 146, .14)', ambientMode: 'soft-light', groundShade: 'rgba(86, 53, 32, .27)',
    hazeTint: 'rgba(225, 214, 176, .03)', rimColor: '#ffe5ae', rimAlpha: .44, inkPopAlpha: .54,
  },
  theater: {
    lightDirX: .41, rimOffsetY: -2, shadowRgb: [34, 22, 28], castReach: 1.32, castAlpha: .35, contactAlpha: .62,
    ambientTint: 'rgba(238, 176, 118, .16)', ambientMode: 'soft-light', groundShade: 'rgba(39, 25, 26, .31)',
    hazeTint: 'rgba(203, 160, 124, .035)', rimColor: '#ffdca4', rimAlpha: .49, inkPopAlpha: .55,
  },
  kiln: {
    lightDirX: -.72, rimOffsetY: -1, shadowRgb: [47, 28, 21], castReach: 1.88, castAlpha: .42, contactAlpha: .68,
    ambientTint: 'rgba(245, 153, 92, .16)', ambientMode: 'soft-light', groundShade: 'rgba(67, 38, 24, .30)',
    hazeTint: 'rgba(244, 182, 134, .04)', rimColor: '#ffc083', rimAlpha: .47, inkPopAlpha: .54,
  },
  spring: {
    lightDirX: -.38, rimOffsetY: -2, shadowRgb: [24, 40, 33], castReach: 1.18, castAlpha: .32, contactAlpha: .64,
    ambientTint: 'rgba(119, 170, 152, .14)', ambientMode: 'soft-light', groundShade: 'rgba(26, 51, 49, .27)',
    hazeTint: 'rgba(188, 224, 208, .045)', rimColor: '#d2fce9', rimAlpha: .42, inkPopAlpha: .56, wetSurface: true,
  },
  station: {
    lightDirX: -.6, rimOffsetY: -1.5, shadowRgb: [17, 24, 42], castReach: 1.62, castAlpha: .40, contactAlpha: .68,
    ambientTint: 'rgba(101, 124, 163, .18)', ambientMode: 'multiply', groundShade: 'rgba(20, 30, 46, .31)',
    hazeTint: 'rgba(124, 155, 194, .045)', rimColor: '#ffc884', rimAlpha: .5, inkPopAlpha: .57, wetSurface: true,
  },
  harbor: {
    lightDirX: -.28,
    rimOffsetY: -1.6,
    shadowRgb: [16, 28, 36],
    castAlpha: .38,
    contactAlpha: .62,
    ambientTint: 'rgba(56, 98, 124, 0.25)',
    ambientMode: 'multiply',
    groundShade: 'rgba(18, 32, 42, 0.34)',
    hazeTint: 'rgba(138, 174, 186, 0.08)',
    rimColor: '#c8e4ef',
    rimAlpha: .34,
    inkPopAlpha: .48,
    wetSurface: true,
    floorOffset: 18,
  },
  market: {
    lightDirX: .16,
    rimOffsetY: -1.9,
    shadowRgb: [14, 18, 30],
    castAlpha: .44,
    contactAlpha: .68,
    ambientTint: 'rgba(38, 44, 82, 0.27)',
    ambientMode: 'multiply',
    groundShade: 'rgba(16, 18, 34, 0.36)',
    hazeTint: 'rgba(255, 198, 122, 0.07)',
    rimColor: '#ffd082',
    rimAlpha: .44,
    inkPopAlpha: .55,
    wetSurface: true,
  },
  terraces: {
    lightDirX: -.48,
    rimOffsetY: -1.5,
    shadowRgb: [28, 42, 38],
    castAlpha: .34,
    contactAlpha: .56,
    ambientTint: 'rgba(196, 222, 210, 0.16)',
    ambientMode: 'soft-light',
    groundShade: 'rgba(28, 44, 36, 0.26)',
    hazeTint: 'rgba(220, 236, 228, 0.09)',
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
    ambientTint: 'rgba(234, 178, 102, 0.19)',
    ambientMode: 'soft-light',
    groundShade: 'rgba(44, 30, 20, 0.28)',
    hazeTint: 'rgba(246, 198, 126, 0.08)',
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
    ambientTint: 'rgba(244, 174, 96, 0.20)',
    ambientMode: 'soft-light',
    groundShade: 'rgba(42, 28, 24, 0.28)',
    hazeTint: 'rgba(252, 212, 138, 0.07)',
    rimColor: '#ffdc96',
    rimAlpha: .42,
    inkPopAlpha: .46,
  },
  courier: {
    lightDirX: -.64, rimOffsetY: -1.3, shadowRgb: [40, 39, 42],
    castAlpha: .38, contactAlpha: .61, ambientTint: 'rgba(184, 198, 218, 0.15)',
    ambientMode: 'soft-light', groundShade: 'rgba(43, 39, 42, 0.29)',
    hazeTint: 'rgba(176, 190, 208, 0.07)', rimColor: '#ffdab2', rimAlpha: .36, inkPopAlpha: .46,
  },
  boatyard: {
    lightDirX: .32, rimOffsetY: -1.9, shadowRgb: [49, 40, 33],
    castAlpha: .33, contactAlpha: .59, ambientTint: 'rgba(196, 209, 211, 0.14)',
    ambientMode: 'soft-light', groundShade: 'rgba(56, 43, 30, 0.28)',
    hazeTint: 'rgba(176, 201, 204, 0.06)', rimColor: '#e9e7d5', rimAlpha: .31, inkPopAlpha: .44,
  },
  forge: {
    lightDirX: .55, rimOffsetY: -1.1, shadowRgb: [39, 31, 29],
    castAlpha: .42, contactAlpha: .64, ambientTint: 'rgba(103, 115, 131, 0.18)',
    ambientMode: 'multiply', groundShade: 'rgba(43, 34, 30, 0.30)',
    hazeTint: 'rgba(204, 163, 135, 0.05)', rimColor: '#ffd39e', rimAlpha: .38, inkPopAlpha: .50,
  },
  weavery: {
    lightDirX: .58, rimOffsetY: -2.1, shadowRgb: [43, 37, 33],
    castAlpha: .36, contactAlpha: .60, ambientTint: 'rgba(201, 192, 172, 0.15)',
    ambientMode: 'soft-light', groundShade: 'rgba(43, 38, 34, 0.29)',
    hazeTint: 'rgba(223, 209, 181, 0.05)', rimColor: '#fbe7b8', rimAlpha: .36, inkPopAlpha: .47,
  },
  watchtower: {
    lightDirX: .52, rimOffsetY: -2.1, shadowRgb: [28, 31, 37],
    castAlpha: .40, contactAlpha: .62, ambientTint: 'rgba(85, 107, 131, 0.19)',
    ambientMode: 'multiply', groundShade: 'rgba(29, 32, 39, 0.30)',
    hazeTint: 'rgba(155, 176, 197, 0.06)', rimColor: '#cddded', rimAlpha: .41, inkPopAlpha: .53,
  },
  // The playing strip is dry earth in front of the reflective salt pans.
  saltpans: {
    lightDirX: -.56, rimOffsetY: -1.6, shadowRgb: [55, 42, 33],
    castReach: 1.65, castAlpha: .43, contactAlpha: .66, ambientTint: 'rgba(237, 211, 165, 0.13)',
    ambientMode: 'soft-light', groundShade: 'rgba(68, 49, 33, 0.28)',
    hazeTint: 'rgba(171, 195, 206, 0.035)', rimColor: '#ffe6ac', rimAlpha: .38, inkPopAlpha: .57,
  },
  canyon: {
    lightDirX: -.32, rimOffsetY: -2.1, shadowRgb: [43, 35, 27],
    castReach: 1.2, castAlpha: .41, contactAlpha: .67, ambientTint: 'rgba(209, 218, 188, 0.13)',
    ambientMode: 'soft-light', groundShade: 'rgba(62, 42, 26, 0.31)',
    hazeTint: 'rgba(181, 210, 212, 0.045)', rimColor: '#ffe8b7', rimAlpha: .39, inkPopAlpha: .55,
  },
  // The sunset stays the key light as the much smaller lantern turns.
  beacon: {
    lightDirX: -.61, rimOffsetY: -1.1, shadowRgb: [20, 29, 40],
    castReach: 1.85, castAlpha: .38, contactAlpha: .68, ambientTint: 'rgba(91, 118, 147, 0.20)',
    ambientMode: 'multiply', groundShade: 'rgba(25, 36, 49, 0.34)',
    hazeTint: 'rgba(157, 185, 200, 0.055)', rimColor: '#ffcb8c', rimAlpha: .49, inkPopAlpha: .54,
    wetSurface: true,
  },
  banyan: {
    lightDirX: -.40, rimOffsetY: -2, shadowRgb: [35, 37, 26],
    castReach: 1.15, castAlpha: .34, contactAlpha: .65, ambientTint: 'rgba(163, 181, 126, 0.12)',
    ambientMode: 'soft-light', groundShade: 'rgba(44, 42, 30, 0.31)',
    hazeTint: 'rgba(224, 212, 168, 0.035)', rimColor: '#ffe0a3', rimAlpha: .40, inkPopAlpha: .56,
  },
  canefield: {
    lightDirX: -.78, rimOffsetY: -1.05, shadowRgb: [53, 32, 29],
    castReach: 2.25, castAlpha: .47, contactAlpha: .68, ambientTint: 'rgba(241, 165, 98, 0.19)',
    ambientMode: 'soft-light', groundShade: 'rgba(65, 37, 24, 0.33)',
    hazeTint: 'rgba(208, 161, 138, 0.04)', rimColor: '#ffc379', rimAlpha: .51, inkPopAlpha: .53,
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
  /** Horizontal offset from fighter center to each grounded sandal contact point. */
  footSpan: number
  footRadiusX: number
  footRadiusY: number
  wetReflectionAlpha: number
  rgb: readonly [number, number, number]
}

/**
 * Computes a soft multi-layer grounded shadow (broad feathered stance shadow + twin-foot sandal
 * contact occlusion + subtle wet-stone reflection on rainy stages) that reacts cleanly to jump
 * height, crouch stance, and each arena's light direction.
 */
export function computeFighterShadow(
  stage: StageId,
  x: number,
  fighterWidth: number,
  lift: number,
  crouching: boolean,
  landing: number,
  figureScale: number,
  landingTicks = 1,
  lights: readonly ArenaLight[] = [],
): FighterShadowSpec {
  const profile = stageLightingProfiles[stage]
  const clampedLift = Math.max(0, lift)
  const airCast = Math.max(.34, 1 - clampedLift / 270)
  // Contact shadow tightens and fades quickly as feet leave the ground so jumps read crisply.
  const airContact = Math.max(0, 1 - clampedLift / 95)
  const reach = profile.castReach ?? 1
  const load = Math.min(1, Math.max(0, landing / Math.max(1, landingTicks)))
  const stanceWide = crouching ? 1.14 : 1 + .14 * load

  // Cast shadow spans the full martial-arts stance width and leans gently away from the stage light.
  let shadowDir = -profile.lightDirX
  let exposure = 0
  for (const light of lights) {
    const offset = (x - light.x) / light.radius
    if (Math.abs(offset) >= 1) continue
    const amount = light.intensity * (1 - offset * offset) ** 2
    exposure += amount
    shadowDir += (offset - shadowDir) * amount * 2
  }
  const baseHalfW = fighterWidth * figureScale
  const castOffset = shadowDir * (10 * reach + clampedLift * .14) * figureScale
  const castStretch = 1 + Math.abs(profile.lightDirX) * .22 * reach

  return {
    castX: x + castOffset,
    castRadiusX: baseHalfW * 1.18 * castStretch * airCast * stanceWide,
    castRadiusY: 9.2 * figureScale * airCast,
    castAlpha: profile.castAlpha * airCast * (1 + exposure),
    contactX: x,
    contactRadiusX: baseHalfW * .96 * stanceWide * (.65 + .35 * airContact),
    contactRadiusY: 4.8 * figureScale * (.55 + .45 * airContact),
    contactAlpha: profile.contactAlpha * airContact * airContact,
    footSpan: baseHalfW * .69 * stanceWide,
    footRadiusX: baseHalfW * .34 * (.75 + .25 * airContact),
    footRadiusY: 3.4 * figureScale * (.6 + .4 * airContact),
    wetReflectionAlpha: profile.wetSurface ? (.16 + exposure * .36) * airContact * airContact : 0,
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
      const base = feedback.heavy ? .34 : .22
      return {
        color: '#ffebd0',
        alpha: reduced ? Math.min(.18, base * .52) * intensity : base * intensity,
        mode: feedback.ticks >= 11 && !reduced ? 'fill' : 'rim',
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

export type MirrorPaletteSpec = {
  /** Komiks ink-wash color tint shifting P2's colorway opposite P1's dominant palette without muddying skin or ink. */
  washColor: string
  /** Alpha for 'color' blend pass (preserves luminance & deep ink blacks cleanly). */
  washAlpha: number
  /** Subtle warm/cool accent rim override so mirror silhouettes separate instantly in scrambles. */
  rimAccent: string
}

/** Authentic alternate komiks print colorways used for P2 whenever both players choose the same fighter. */
export const mirrorMatchPalettes: Record<CombatName, MirrorPaletteSpec> = {
  Pio: { washColor: '#984728', washAlpha: .44, rimAccent: '#ffc785' },
  Maya: { washColor: '#345e87', washAlpha: .43, rimAccent: '#adcaff' },
  Badong: { washColor: '#426b61', washAlpha: .41, rimAccent: '#9ff7dd' },
  Nena: { washColor: '#854567', washAlpha: .41, rimAccent: '#ffc6ee' },
  Isko: { washColor: '#916432', washAlpha: .44, rimAccent: '#ffd683' },
  Lira: { washColor: '#b84a3c', washAlpha: .40, rimAccent: '#ffd4a6' },
  Dangal: { washColor: '#2e648c', washAlpha: .44, rimAccent: '#bce0f2' },
  Sela: { washColor: '#b36238', washAlpha: .40, rimAccent: '#ffd8a8' },
  Simo: { washColor: '#356a7c', washAlpha: .44, rimAccent: '#c4e4ec' },
  Ines: { washColor: '#c28632', washAlpha: .40, rimAccent: '#ffe2a6' },
  Belen: { washColor: '#2f5d78', washAlpha: .44, rimAccent: '#b8e0f5' },
  Kiko: { washColor: '#b8503a', washAlpha: .42, rimAccent: '#ffd6a8' },
  Mina: { washColor: '#4c4688', washAlpha: .42, rimAccent: '#d2ccf4' },
  Aris: { washColor: '#2f6d60', washAlpha: .40, rimAccent: '#bee8dc' },
  Tala: { washColor: '#385d90', washAlpha: .42, rimAccent: '#c4dcf5' },
  Tomas: { washColor: '#3a6c7a', washAlpha: .42, rimAccent: '#d6eff6' },
  Dalisay: { washColor: '#2e686c', washAlpha: .42, rimAccent: '#c4ece6' },
  Nardo: { washColor: '#2c6472', washAlpha: .44, rimAccent: '#bceaf2' },
  Pilar: { washColor: '#6c4b78', washAlpha: .40, rimAccent: '#e4d0f2' },
  Ramon: { washColor: '#2c5a6e', washAlpha: .42, rimAccent: '#c4e6f2' },
}

export function mirrorMatchPaletteFor(name: FighterName): MirrorPaletteSpec {
  return mirrorMatchPalettes[name]
}

export type StageReactionStyle = {
  kind: 'droplet' | 'ember' | 'chaff' | 'petal' | 'grain'
  groundOnly?: boolean
  colors: readonly [string, string, string]
  ripple: boolean
  gravity: number
}

export const stageReactionStyles: Record<StageId | HomeId, StageReactionStyle> = {
  schoolyard: { kind: 'grain', groundOnly: true, colors: ['#ffdfa3', '#a8784d', '#eab675'], ripple: false, gravity: 340 },
  theater: { kind: 'petal', groundOnly: true, colors: ['#b13b42', '#fad392', '#c39954'], ripple: false, gravity: 235 },
  kiln: { kind: 'grain', groundOnly: true, colors: ['#af6144', '#d89163', '#83422c'], ripple: false, gravity: 370 },
  spring: { kind: 'droplet', groundOnly: true, colors: ['#aee0db', '#ecf9f2', '#74cbb0'], ripple: true, gravity: 425 },
  station: { kind: 'droplet', groundOnly: true, colors: ['#ebb875', '#b6cde3', '#aabbd1'], ripple: true, gravity: 455 },
  harbor: { kind: 'droplet', colors: ['#d8eef2', '#f0d8a8', '#9ec2cc'], ripple: true, gravity: 240 },
  market: { kind: 'ember', colors: ['#ffdf8e', '#ffa24e', '#f2e0ba'], ripple: true, gravity: -38 },
  terraces: { kind: 'chaff', colors: ['#e8dfb4', '#9ec076', '#f7ecd0'], ripple: true, gravity: 48 },
  mill: { kind: 'ember', colors: ['#ffdd84', '#f2783c', '#ffd09c'], ripple: false, gravity: -64 },
  plaza: { kind: 'petal', colors: ['#e36b58', '#f2cf78', '#78b0c4'], ripple: false, gravity: 56 },
  courier: { kind: 'chaff', colors: ['#ebc8a5', '#b18d73', '#f3dcc2'], ripple: false, gravity: 52 },
  boatyard: { kind: 'chaff', colors: ['#c0aa83', '#907754', '#efe1b9'], ripple: false, gravity: 65 },
  forge: { kind: 'ember', colors: ['#ffbf77', '#f16b37', '#ffe5af'], ripple: false, gravity: -60 },
  weavery: { kind: 'petal', colors: ['#a2806c', '#dbc49b', '#758494'], ripple: false, gravity: 46 },
  watchtower: { kind: 'chaff', colors: ['#b6bfc8', '#777f87', '#e6d4b3'], ripple: false, gravity: 52 },
  saltpans: { kind: 'grain', groundOnly: true, colors: ['#ffefcf', '#edcea0', '#ceb18c'], ripple: false, gravity: 510 },
  canyon: { kind: 'chaff', groundOnly: true, colors: ['#d8bc8e', '#ae7849', '#e7c98d'], ripple: false, gravity: 390 },
  beacon: { kind: 'droplet', groundOnly: true, colors: ['#d8e6f0', '#a6c4d8', '#f5d298'], ripple: true, gravity: 480 },
  banyan: { kind: 'petal', groundOnly: true, colors: ['#b8c46d', '#8f9f48', '#d5af65'], ripple: false, gravity: 290 },
  canefield: { kind: 'chaff', groundOnly: true, colors: ['#e0b571', '#b98650', '#f7d492'], ripple: false, gravity: 345 },
}

const atmosphereCache = new WeakMap<CanvasRenderingContext2D, Map<string, CanvasGradient>>()

// Atmospheric perspective belongs behind the actors. Ease off at the
// skyline and before the floor so the painted contact shadows stay crisp.
export function drawFightAtmosphere(ctx: CanvasRenderingContext2D, stage: StageId, width: number, floor: number) {
  let byStage = atmosphereCache.get(ctx)
  if (!byStage) {
    byStage = new Map()
    atmosphereCache.set(ctx, byStage)
  }
  const key = `${stage}:${floor}`
  let band = byStage.get(key)
  if (!band) {
    const profile = stageLightingProfiles[stage]
    band = ctx.createLinearGradient(0, floor - 380, 0, floor)
    band.addColorStop(0, 'transparent')
    band.addColorStop(.38, profile.hazeTint)
    band.addColorStop(.78, profile.hazeTint)
    band.addColorStop(1, 'transparent')
    byStage.set(key, band)
  }
  ctx.save()
  ctx.fillStyle = band
  ctx.fillRect(0, floor - 380, width, 380)
  ctx.restore()
}
