import type { StageId } from '../game/stages'
import { daylightPainting } from './soft-daylight'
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

type Painting = HTMLImageElement | HTMLCanvasElement
const titleSources = new Set(Object.values(titleArt))
const images = new Map<string, Painting | null>()

export function exchangeImage(src?: string) {
  if (!src || typeof Image === 'undefined') return null
  if (!images.has(src)) {
    // Prepare the four paintings once during preload, before any zoom, fades or UI.
    images.set(src, null)
    const image = new Image()
    image.decoding = 'async'
    image.src = src
    void image.decode().then(() => {
      images.set(src, titleSources.has(src) ? daylightPainting(image) : image)
    }).catch(() => {
      if (image.naturalWidth) images.set(src, image)
    })
  }
  return images.get(src) ?? null
}

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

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
  ctx: CanvasRenderingContext2D, image: Painting, art: MenuArt,
  shot: ReturnType<typeof galleryShot>, title: boolean, visible: number,
) {
  const { panel, zoom } = shot
  const { center, w, h, stacked } = panelLayout(visible, title)
  const { width, height } = camera
  const cols = art.grid ? 2 : 1
  const sw = image.width / cols
  const sh = image.height / cols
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
