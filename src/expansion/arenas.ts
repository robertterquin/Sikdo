import { camera } from '../render/resolution'
import { expansion, type HomeId, type NewFighter } from './catalog'
import schoolyardMotion from './arenas/schoolyard'
import schoolyard from '../assets/stages/schoolyard-komiks.webp'
import theaterMotion from './arenas/theater'
import theater from '../assets/stages/theater-komiks.webp'
import kilnMotion from './arenas/kiln'
import kiln from '../assets/stages/kiln-komiks.webp'
import springMotion from './arenas/spring'
import spring from '../assets/stages/spring-komiks.webp'
import stationMotion from './arenas/station'
import train from '../assets/stages/night-express.webp'
import station from '../assets/stages/station-komiks.webp'

export type Motion = (ctx: CanvasRenderingContext2D, art: HTMLImageElement,
  seconds: number, compact: boolean, prop?: HTMLImageElement) => void

type Arena = { art: string, motion: Motion, prop?: string }
export const homes: Record<NewFighter, Arena> = {
  Pio: { art: schoolyard, motion: schoolyardMotion },
  Maya: { art: theater, motion: theaterMotion },
  Badong: { art: kiln, motion: kilnMotion },
  Nena: { art: spring, motion: springMotion },
  Isko: { art: station, motion: stationMotion, prop: train },
}

export const homeScenes: Record<HomeId, Arena> = {
  schoolyard: homes.Pio, theater: homes.Maya, kiln: homes.Badong, spring: homes.Nena, station: homes.Isko,
}

export function homeOf(player: NewFighter) {
  return expansion[player].arena
}

async function decode(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export async function loadArena(owner: NewFighter) {
  const scene = homes[owner]
  const [art, prop] = await Promise.all([decode(scene.art), scene.prop ? decode(scene.prop) : undefined])
  return { owner, art, motion: scene.motion, prop }
}

export type Landscape = Awaited<ReturnType<typeof loadArena>>

// Keep scenery in native stage coordinates. Reserve foreground below the fighters
// even when a wide screen crops the sky, and clamp pans at both edges.
export function framing(w: number, h: number, mid: number) {
  const scale = Math.max(w * 1.035 / camera.width, h / camera.height)
  const x = (w - camera.width * scale) * Math.max(.05, Math.min(.95, mid / camera.width))
  const y = Math.min(0, h * .86 - camera.height * scale * .83)
  return { scale, x, y }
}

export function paintArena(ctx: CanvasRenderingContext2D, scene: Landscape, mid: number, seconds: number) {
  const { width, height, clientWidth } = ctx.canvas
  const { scale, x, y } = framing(width, height, mid)
  ctx.save()
  ctx.setTransform(scale, 0, 0, scale, x, y)
  ctx.drawImage(scene.art, 0, 0, camera.width, camera.height)
  scene.motion(ctx, scene.art, seconds, clientWidth < 960, scene.prop)
  ctx.restore()
}
