import { fighters } from './moves'
import type { Direction, Duelist, Input } from './combat'
import { kits, type CombatName } from '../expansion/combatants'

export type FootworkProfile = {
  push: number
  brake: number
  pivot: number
  plant: number
  firstBeat: number
  lean: number
  load: number
  brace: number
  landing: { ticks: number; compression: number }
}

export const footworkProfiles: Record<CombatName, FootworkProfile> = {
  Pio: kits.Pio.footwork, Maya: kits.Maya.footwork, Badong: kits.Badong.footwork,
  Nena: kits.Nena.footwork, Isko: kits.Isko.footwork,
  // Lira breaks into a short step and quickly squares up again.
  Lira: { push: 3, brake: 4, pivot: 4, plant: .64, firstBeat: .94, lean: .110, load: .065, brace: .025, landing: { ticks: 6, compression: .11 } },
  // Dangal keeps his staff level over a deliberate, wide base.
  Dangal: { push: 5, brake: 7, pivot: 7, plant: .72, firstBeat: 1, lean: .052, load: .083, brace: .052, landing: { ticks: 9, compression: .16 } },
  // Sela keeps her hips low through the advance and the change of direction.
  Sela: { push: 4, brake: 5, pivot: 5, plant: .61, firstBeat: .91, lean: .083, load: .102, brace: .036, landing: { ticks: 7, compression: .135 } },
  // Simo transfers his weight over a long, grounded push and settles deep.
  Simo: { push: 6, brake: 8, pivot: 8, plant: .73, firstBeat: 1, lean: .126, load: .115, brace: .074, landing: { ticks: 10, compression: .192 } },
  // Ines steps in a short-long pair and keeps her drum upright.
  Ines: { push: 4, brake: 5, pivot: 5, plant: .65, firstBeat: .78, lean: .057, load: .075, brace: .023, landing: { ticks: 7, compression: .125 } },
  // Belen plants wide and heavy like a blacksmith bracing over an anvil.
  Belen: { push: 5, brake: 7, pivot: 7, plant: .73, firstBeat: 1, lean: .082, load: .094, brace: .056, landing: { ticks: 9, compression: .17 } },
  // Kiko glides in balanced river-boat footing with smooth weight shifts.
  Kiko: { push: 4, brake: 5, pivot: 5, plant: .66, firstBeat: .92, lean: .074, load: .078, brace: .034, landing: { ticks: 7, compression: .13 } },
  // Mina darts in quick, crisp weaver’s steps and recovers upright instantly.
  Mina: { push: 3, brake: 4, pivot: 4, plant: .60, firstBeat: .88, lean: .098, load: .062, brace: .022, landing: { ticks: 5, compression: .10 } },
  // Aris patrols with an upright, measured watchman stride and clean stops.
  Aris: { push: 4, brake: 5, pivot: 5, plant: .68, firstBeat: .95, lean: .064, load: .074, brace: .038, landing: { ticks: 7, compression: .135 } },
  // Tala bounds lightly across steep ground with springy landings.
  Tala: { push: 3, brake: 4, pivot: 4, plant: .62, firstBeat: .90, lean: .115, load: .068, brace: .024, landing: { ticks: 5, compression: .095 } },
  // Tomas keeps sure-footed coastal dike traction with steady wide raking steps.
  Tomas: { push: 4, brake: 6, pivot: 5, plant: .69, firstBeat: .94, lean: .072, load: .084, brace: .040, landing: { ticks: 8, compression: .14 } },
  // Dalisay moves with agile suspension-bridge balance and crisp pivot recoveries.
  Dalisay: { push: 3, brake: 4, pivot: 4, plant: .63, firstBeat: .91, lean: .096, load: .070, brace: .028, landing: { ticks: 6, compression: .105 } },
  // Nardo plants heavy sea-weathered lighthouse steps with rock-steady braking.
  Nardo: { push: 5, brake: 6, pivot: 6, plant: .72, firstBeat: .98, lean: .074, load: .088, brace: .048, landing: { ticks: 8, compression: .155 } },
  // Pilar glides on nimble weightless herbalist steps with rapid deceptive pivots.
  Pilar: { push: 3, brake: 4, pivot: 4, plant: .61, firstBeat: .89, lean: .108, load: .064, brace: .024, landing: { ticks: 5, compression: .098 } },
  // Ramon snaps through tight triangle arnis footwork with razor-fast stops.
  Ramon: { push: 3, brake: 4, pivot: 3, plant: .62, firstBeat: .90, lean: .104, load: .066, brace: .026, landing: { ticks: 5, compression: .10 } },
}

export type Footwork = {
  phase: 'push' | 'gait' | 'brake' | 'pivot'
  direction: Direction
  age: number
  origin: number
}

export function updateFootwork(fighter: Duelist, input: Input, oldStride: number, oldFacing: Direction, oldDash?: Direction) {
  const { name, footwork } = fighter
  const profile = footworkProfiles[name]
  if (fighter.lift > 0 || fighter.dash || fighter.attack || fighter.crouching || fighter.guarding || fighter.stun || fighter.parry) {
    fighter.footwork = null
    return
  }

  if (input.move && fighter.walking) {
    const turning = footwork && (footwork.direction !== input.move || oldFacing !== fighter.facing)
    if (!footwork || turning || footwork.phase === 'brake') {
      fighter.footwork = { phase: turning ? 'pivot' : 'push', direction: input.move, age: 0, origin: oldStride }
    } else if (footwork.phase !== 'gait') {
      const age = footwork.age + 1
      const duration = footwork.phase === 'pivot' ? profile.pivot : profile.push
      fighter.footwork = age >= duration
        ? { ...footwork, phase: 'gait', age: duration }
        : { ...footwork, age }
    }
    return
  }

  if (footwork?.phase === 'brake') {
    const age = footwork.age + 1
    fighter.footwork = age < profile.brake ? { ...footwork, age } : null
  } else {
    const direction = oldDash ?? footwork?.direction
    const origin = footwork?.origin ?? fighter.stride
    fighter.footwork = direction ? { phase: 'brake', direction, age: 0, origin } : null
  }
}

export function getStep(profile: FootworkProfile, length: number, distance: number) {
  const pair = Math.floor(distance / (length * 2))
  const withinPair = distance % (length * 2)
  const firstLength = length * profile.firstBeat
  return withinPair < firstLength
    ? { index: pair * 2, phase: withinPair / firstLength, length: firstLength }
    : { index: pair * 2 + 1, phase: (withinPair - firstLength) / (length * 2 - firstLength), length: length * 2 - firstLength }
}

export function plantedStep(fighter: Duelist, before: Footwork | null, oldStride: number) {
  const current = fighter.footwork
  if (!fighter.walking || !current || current.phase === 'brake') return false
  const profile = footworkProfiles[fighter.name]
  const length = fighters[fighter.name].strideLength
  const plantCount = (stride: number) => {
    const step = getStep(profile, length, Math.max(0, stride - current.origin))
    return step.index + Number(step.phase >= profile.plant)
  }
  const from = before?.origin === current.origin ? oldStride : current.origin
  return plantCount(fighter.stride) > plantCount(from)
}

type FootworkPose = {
  pose: 'ready' | 'step' | 'jump'
  lean: number
  height: number
  width: number
  offset: number
}

const ready: FootworkPose = { pose: 'ready', lean: 0, height: 1, width: 1, offset: 0 }
const easeOut = (value: number) => 1 - (1 - value) ** 2

export function movementPose(fighter: Duelist, fraction: number, reduced: boolean): FootworkPose {
  const { name, dash, footwork } = fighter
  const profile = footworkProfiles[name]
  const strength = reduced ? .58 : 1

  if (fighter.lift > 0) {
    const rise = fighter.velocity / fighters[name].jumpSpeed
    const direction = fighter.lateralSpeed / fighters[name].airSpeed
    const reach = Math.max(0, Math.abs(rise) - .54)
    return {
      ...ready,
      pose: rise > .79 ? 'step' : 'jump',
      lean: -direction * profile.lean * .62 * strength,
      height: 1 + reach * (.16 + profile.load) * strength,
    }
  }

  if (!dash && fighter.landing > 0 && (!fighter.walking || fighter.landing >= profile.landing.ticks * .5)) {
    const landing = fighter.landing / profile.landing.ticks
    const load = profile.landing.compression * easeOut(landing) * strength
    return { ...ready, height: 1 - load, width: 1 + profile.brace * landing * strength }
  }

  if (dash) {
    const progress = Math.max(0, dash.age - 1 + fraction) / dash.duration
    const drive = Math.sin(Math.PI * progress)
    const planted = progress < .16 || progress > .79
    return {
      ...ready,
      pose: planted ? 'ready' : 'step',
      lean: -dash.direction * profile.lean * (dash.back ? .82 : 1.55) * drive * strength,
      height: 1 - profile.load * (planted ? .84 : .42) * drive * strength,
      width: 1 + profile.brace * drive * strength,
    }
  }

  if (!footwork) return ready
  const { phase, direction, origin } = footwork
  const age = Math.max(0, footwork.age - 1 + fraction)
  if (phase === 'push' || phase === 'pivot' || phase === 'brake') {
    const hold = 1 - Math.min(1, age / profile[phase])
    const drive = phase === 'brake' ? -.52 : phase === 'pivot' ? .54 : .86
    return {
      ...ready,
      lean: -direction * profile.lean * drive * easeOut(hold) * strength,
      height: 1 - profile.load * (phase === 'pivot' ? 1.32 : 1) * hold * strength,
      width: 1 + profile.brace * hold * strength,
    }
  }

  const step = getStep(profile, fighters[name].strideLength, Math.max(0, fighter.stride - origin))
  const lifted = step.phase > .16 && step.phase < profile.plant
  const support = step.phase >= profile.plant ? (step.phase - profile.plant) / (1 - profile.plant) : 0
  // Counter the first few pixels of body travel over the planted foot, then release into the next step.
  const plantedTravel = (1 - profile.plant) * step.length * support
  const pin = Math.min(plantedTravel, 6) * (1 - easeOut(support))
  const dip = lifted ? .27 : support ? 1 - easeOut(support) : .55
  return {
    pose: lifted ? 'step' : 'ready',
    lean: -direction * profile.lean * (lifted ? 1 : .48) * strength,
    height: 1 - profile.load * dip * strength,
    width: 1 + profile.brace * dip * strength,
    offset: reduced ? 0 : -direction * pin,
  }
}
