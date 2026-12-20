import type { StageId } from '../game/stages'
import { gradeMenuPainting } from './menu-color'
import { camera } from './resolution'
import courier from '../assets/cinematics/courier.webp'
import forge from '../assets/cinematics/forge.webp'
import watchtower from '../assets/cinematics/watchtower.webp'
import harbor from '../assets/cinematics/harbor.webp'
import survival from '../assets/cinematics/survival.webp'
import versus from '../assets/cinematics/versus.webp'
import records from '../assets/cinematics/records.webp'
import online from '../assets/cinematics/online.webp'

export const EXCHANGE_SECONDS = 8
const titleArt = { courier, forge, watchtower, harbor }
export const TITLE_SHOWCASE_STAGES = Object.keys(titleArt) as readonly (keyof typeof titleArt)[]
export const homeArt = {
  arcade: { stage: 'courier', src: courier },
  survival: { stage: 'forge', src: survival },
  match: { stage: 'harbor', src: harbor, mirrored: true },
  versus: { stage: 'watchtower', src: versus },
  online: { stage: 'market', src: online },
  practice: { stage: 'harbor', src: harbor },
  dossier: { stage: 'watchtower', src: records },
  title: { stage: 'forge', src: forge },
} as const satisfies Record<string, MenuArt>

export type HomeModeKey = keyof typeof homeArt
type MenuArt = {
  stage: StageId
  src: string
  mirrored?: boolean
}

export function menuArt(stage: StageId, mode?: HomeModeKey): MenuArt {
  if (mode) return homeArt[mode]
  const id = TITLE_SHOWCASE_STAGES.find(key => key === stage) ?? TITLE_SHOWCASE_STAGES[0]
  return { stage: id, src: titleArt[id] }
}

type Painting = HTMLImageElement | HTMLCanvasElement
const images = new Map<string, Painting | null>()
const failedAt = new Map<string, number>()

export function exchangeImage(src?: string, upcoming?: string) {
  if (!src || typeof Image === 'undefined') return null
  const retryAfter = failedAt.get(src)
  if (retryAfter !== undefined && Date.now() >= retryAfter) {
    failedAt.delete(src)
    images.delete(src)
  }
  if (!images.has(src)) {
    // Prepare each painting once during preload, before any zoom, fades or UI.
    images.set(src, null)
    const image = new Image()
    image.decoding = 'async'
    image.src = src
    void image.decode().then(() => {
      failedAt.delete(src)
      images.set(src, gradeMenuPainting(image))
    }).catch(() => {
      if (image.naturalWidth) {
        failedAt.delete(src)
        images.set(src, image)
      } else {
        failedAt.set(src, Date.now() + 4000)
      }
    }).finally(() => {
      // Don't compete with the first visible panel on a slow connection.
      if (upcoming) exchangeImage(upcoming)
    })
  } else if (upcoming && images.get(src)) {
    exchangeImage(upcoming)
  }
  return images.get(src) ?? null
}

function ease(start: number, end: number, time: number) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export function galleryZoom(seconds: number, reduced: boolean) {
  const phase = (seconds % EXCHANGE_SECONDS) / EXCHANGE_SECONDS
  return reduced ? 1 : 1 + .024 * Math.sin(Math.PI * phase) ** 2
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
  zoom: number, title: boolean, visible: number,
) {
  const { center, w, h, stacked } = panelLayout(visible, title)
  const { width, height } = camera
  const ink = '#061b22'
  const top = stacked && title ? Math.max(0, (height * .49 - h) * .72) : 0
  ctx.save()
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, width, height)
  ctx.save()
  ctx.translate(center, top + Math.min(h, height) / 2)
  ctx.scale(art.mirrored ? -zoom : zoom, zoom)
  ctx.drawImage(image, -w / 2, -h / 2, w, h)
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
