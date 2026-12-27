import type { HomeId } from '../expansion/catalog'
import type { StageId } from '../game/stages'

export type ArenaLight = { x: number; radius: number; intensity: number }

export function forgeHeat(t: number) {
  return .5 + .27 * Math.sin(t * 2.7) + .15 * Math.sin(t * 5.3 + .8) + .08 * Math.sin(t * 9.4)
}

export function lanternGlow(t: number, phase: number) {
  return .18 + .05 * Math.sin(t * 4.5 + phase) + .03 * Math.sin(t * 9.3 + phase)
}

// Open-sky pools drift behind passing cloud, while lamps stay attached
// to their painted locations. Use the same clock as the background.
const daylight = {
  schoolyard: 424, spring: 295,
  terraces: 450, mill: 365, plaza: 580, courier: 270, boatyard: 575,
  weavery: 675, saltpans: 476, canyon: 527, banyan: 542, canefield: 340,
}
export function arenaLights(stage: StageId | HomeId, time: number | undefined, shift: number): ArenaLight[] {
  if (time === undefined) return []
  const light = (x: number, radius: number, intensity: number) => ({ x: x + shift, radius, intensity })
  switch (stage) {
    case 'theater': return [light(63, 218, lanternGlow(time, .5) * .8), light(939, 218, lanternGlow(time, 2) * .8)]
    case 'station': return [light(286, 140, lanternGlow(time, 1) * .6), light(455, 152, lanternGlow(time, 2) * .65)]
    case 'kiln': return [light(160, 210, .07 + .14 * forgeHeat(time))]
    case 'forge': return [light(747, 192, .08 + .14 * forgeHeat(time))]
    case 'market': return [light(133, 158, lanternGlow(time, .2) * .62), light(921, 136, lanternGlow(time, 1.4) * .55)]
    case 'beacon': return [light(751, 200, .02 + .14 * Math.max(0, Math.sin(time * Math.PI / 5)) ** 8)]
    case 'watchtower': {
      const moonBreak = .5 + .5 * Math.sin(time * .24 - .55)
      return [
        light(363, 128, .095 + .026 * Math.sin(time * 3.6) + .016 * Math.sin(time * 7.3 + .6)),
        light(685, 220, .025 + .065 * moonBreak),
        light(872, 92, .054 + .016 * Math.sin(time * 3.1 + 1.9)),
      ]
    }
    case 'harbor': return [light(125, 155, .078 + .015 * Math.sin(time * 2.3))]
    default: {
      const center = daylight[stage]
      const sway = Math.sin(time * .32 + center * .013)
      const open = stage === 'saltpans' || stage === 'terraces' || stage === 'canyon'
      return [light(center + sway * (open ? 170 : 48), open ? 360 : 193, .065 + .038 * Math.sin(time * .5 + sway))]
    }
  }
}
