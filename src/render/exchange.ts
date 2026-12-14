import { createRound, type Fighter } from '../game/combat'
import { fighters, type FighterName } from '../game/moves'
import type { StageId } from '../game/stages'
import { camera } from './resolution'
import courier from '../assets/cinematics/courier.webp'
import forge from '../assets/cinematics/forge.webp'
import watchtower from '../assets/cinematics/watchtower.webp'
import harbor from '../assets/cinematics/harbor.webp'
import survival from '../assets/cinematics/survival.webp'
import versus from '../assets/cinematics/versus.webp'
import online from '../assets/cinematics/online.webp'

export const EXCHANGE_SECONDS = 8
const titleArt = { courier, forge, watchtower, harbor }
export const TITLE_SHOWCASE_STAGES = Object.keys(titleArt) as readonly (keyof typeof titleArt)[]
export const homeArt = {
  arcade: { stage: 'courier', src: courier },
  survival: { stage: 'forge', src: survival, grid: true },
  match: { stage: 'harbor', src: harbor, mirrored: true },
  versus: { stage: 'watchtower', src: versus, grid: true },
  online: { stage: 'market', src: online, grid: true },
  practice: { stage: 'harbor', src: harbor },
  dossier: { stage: 'watchtower', src: versus, grid: true, portrait: true },
  title: { stage: 'forge', src: forge },
} as const satisfies Record<string, MenuArt>

export type HomeModeKey = keyof typeof homeArt
type MenuArt = {
  stage: StageId
  src: string
  grid?: boolean
  mirrored?: boolean
  portrait?: boolean
}

export function menuArt(stage: StageId, mode?: HomeModeKey): MenuArt {
  if (mode) return homeArt[mode]
  const id = TITLE_SHOWCASE_STAGES.find(key => key === stage) ?? TITLE_SHOWCASE_STAGES[0]
  return { stage: id, src: titleArt[id] }
}

const images = new Map<string, HTMLImageElement>()

export function exchangeImage(src?: string) {
  if (!src || typeof Image === 'undefined') return null
  let image = images.get(src)
  if (!image) {
    image = new Image()
    image.decoding = 'async'
    image.src = src
    void image.decode().catch(() => null)
    images.set(src, image)
  }
  return image.complete && image.naturalWidth ? image : null
}

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export const CONTACT = 2.05
export const COUNTER = 3.16
export const PARRY = 5.04

// Each title stays on one painting. Mode sheets dissolve between four inked panels.
export function galleryShot(art: MenuArt, seconds: number, reduced: boolean) {
  const phase = (seconds % EXCHANGE_SECONDS) / EXCHANGE_SECONDS
  const panel = !art.grid || art.portrait ? 0 : reduced ? 1 : Math.floor(phase * 4)
  const zoom = reduced ? 1 : 1 + .024 * Math.sin(Math.PI * phase) ** 2
  return { panel, zoom }
}

export function transitionOpacity(elapsed: number, duration: number) {
  return 1 - ease(0, duration, elapsed)
}

// Render-only samples. Never step a match or touch its input, spring slots or rollback history.
const neutral = createRound('Lira').player
export function exchangeFighter(name: FighterName, facing: 1 | -1, t: number, center: number, spacing: number, mirrored = false): Fighter {
  const lead = mirrored ? facing === -1 : facing === 1
  const closing = ease(1.26, 1.94, t)
  const duck = ease(3.94, 4.42, t)
  const drive = ease(4.7, PARRY, t)
  const release = ease(PARRY + .09, 5.34, t)
  const distance = 1 - .23 * closing + .16 * duck - .2 * drive + .19 * release + .08 * ease(5.46, 5.94, t)
  const x = center - facing * spacing * distance
  const fighter = { ...neutral, name, facing, x }
  fighter.crouching = lead && t >= COUNTER && t < 4.3
  fighter.guarding = !lead && ((t >= 1.75 && t < 2.76) || (t >= 4.82 && t < 5.52))
  fighter.walking = (t > 1.26 && t < 1.73) || (t > 5.5 && t < 5.94)
  fighter.stride = (1 - distance) * spacing
  const strikeTime = lead ? (t < COUNTER ? CONTACT : PARRY) : COUNTER
  const move = fighters[name].moves[lead ? 'light' : 'heavy']
  // Hold contact briefly, then play the character's authored recovery poses.
  const age = t < strikeTime ? move.startup * (1 - (strikeTime - t) / .32)
    : move.startup + Math.max(0, t - strikeTime - .075) * 42
  if (age >= 0 && age < move.startup + move.active + move.recovery) {
    fighter.attack = { move, x, facing, age, contact: null, comboQueued: false }
  }
  if (!lead && t >= PARRY && t < PARRY + .24) {
    fighter.feedback = { kind: 'parry', ticks: Math.ceil((PARRY + .24 - t) * 50), heavy: true }
  }
  return fighter
}

// The 16:9 canvas uses object-fit: cover on menus. Frame faces inside the visible crop.
export function panelLayout(visible: number, title: boolean) {
  const width = camera.width * visible
  const stacked = visible <= .675
  const w = stacked ? Math.max(width * 1.05, Math.min(width * 1.22, camera.height * .71))
    : width * (title ? .79 : .72)
  const center = (camera.width - width) / 2 + width * (stacked ? .5 : title ? .65 : .708)
  return { center, w, h: w / 1.5, stacked }
}

export function drawExchangePanel(
  ctx: CanvasRenderingContext2D, image: HTMLImageElement, art: MenuArt,
  shot: ReturnType<typeof galleryShot>, title: boolean, visible: number,
) {
  const { panel, zoom } = shot
  const { center, w, h, stacked } = panelLayout(visible, title)
  const { width, height } = camera
  const cols = art.grid ? 2 : 1
  const sw = image.naturalWidth / cols
  const sh = image.naturalHeight / cols
  const gutter = art.grid ? 5 : 0
  const ink = '#061b22'
  const top = stacked && title ? Math.max(0, (height * .49 - h) * .72) : 0
  ctx.save()
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(center, top + Math.min(h, height) / 2)
  ctx.scale(art.mirrored ? -zoom : zoom, zoom)
  ctx.drawImage(image, (panel % cols) * sw + gutter, Math.floor(panel / cols) * sh + gutter,
    sw - 2 * gutter, sh - 2 * gutter, -w / 2, -h / 2, w, h)
  ctx.restore()
  if (!stacked) {
    const edge = center - w / 2
    const fade = ctx.createLinearGradient(edge + 6, 0, edge + w * .23, 0)
    fade.addColorStop(0, ink)
    fade.addColorStop(1, 'rgba(6,27,34,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  if (top > 0) {
    const fade = ctx.createLinearGradient(0, top + 2, 0, top + h * .19)
    fade.addColorStop(0, ink)
    fade.addColorStop(1, 'rgba(6,27,34,0)')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  if (h < height) {
    const fade = ctx.createLinearGradient(0, top + h * .74, 0, top + h - 5)
    fade.addColorStop(0, 'rgba(6,27,34,0)')
    fade.addColorStop(1, ink)
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, width, height)
  }
  ctx.restore()
}
