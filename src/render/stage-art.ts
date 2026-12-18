import { paintBackdrop } from './stage-depth'
import harbor from '../assets/stages/lumang-pantalan-komiks.webp'
import market from '../assets/stages/pamilihan-sa-gabi-komiks.webp'
import terraces from '../assets/stages/hagdan-ng-palayan-komiks.webp'
import mill from '../assets/stages/bakuran-ng-gilingan-komiks.webp'
import plaza from '../assets/stages/plasa-ng-bayan-komiks.webp'
import courier from '../assets/stages/first-light-komiks.webp'
import boatyard from '../assets/stages/waves-and-wood-komiks.webp'
import forge from '../assets/stages/iron-aflame-komiks.webp'
import weavery from '../assets/stages/threads-of-light-komiks.webp'
import watchtower from '../assets/stages/the-quiet-watch-komiks.webp'
import saltpans from '../assets/stages/salt-mirrors-komiks.webp'
import canyon from '../assets/stages/canyon-crossing-komiks.webp'
import beacon from '../assets/stages/storm-beacon-komiks.webp'
import banyan from '../assets/stages/banyan-courtyard-komiks.webp'
import canefield from '../assets/stages/cane-clearing-komiks.webp'
import { drawHarborMotion } from './harbor-motion'
import { camera } from './resolution'
import { drawStageMotion } from './stage-motion'
import { DEFAULT_STAGE, type StageId } from '../game/stages'

export const stageSources: Record<StageId, string> = {
  harbor, market, terraces, mill, plaza, courier, boatyard, forge, weavery, watchtower, saltpans, canyon, beacon, banyan, canefield,
}
const cache = new Map<StageId, { image: HTMLImageElement; ready: Promise<boolean> }>()

export function preloadStage(stage: StageId): Promise<boolean> {
  const cached = cache.get(stage)
  if (cached) return cached.ready

  const image = new Image()
  image.decoding = 'async'
  image.src = stageSources[stage]
  const ready = image.decode().then(() => true, () => {
    cache.delete(stage)
    return false
  })
  cache.set(stage, { image, ready })
  return ready
}

export function drawStage(
  ctx: CanvasRenderingContext2D,
  stage: StageId,
  seconds?: number,
  reveal = 1,
  previousStage: StageId = DEFAULT_STAGE,
  climax = false,
  compact = false,
  pan = 0,
) {
  const image = cache.get(stage)?.image
  const priorImage = cache.get(previousStage)?.image
  const { width, height } = camera
  if (!image?.complete || !image.naturalWidth) {
    if (previousStage !== stage && priorImage?.complete && priorImage.naturalWidth) {
      return drawStage(ctx, previousStage, seconds, 1, DEFAULT_STAGE, climax, compact, pan)
    }
    if (stage === DEFAULT_STAGE) return false
    return drawStage(ctx, DEFAULT_STAGE, seconds, 1, DEFAULT_STAGE, climax, compact, pan)
  }

  const blend = stage !== previousStage && reveal < 1 && priorImage?.complete && priorImage.naturalWidth
  if (blend) {
    ctx.drawImage(priorImage, 0, 0, width, height)
    if (seconds !== undefined) {
      if (previousStage === DEFAULT_STAGE) drawHarborMotion(ctx, priorImage, seconds, climax)
      else drawStageMotion(ctx, previousStage, priorImage, seconds, climax, compact)
    }
    ctx.save()
    ctx.globalAlpha = reveal
  }
  const shift = paintBackdrop(ctx, stage, image, blend ? 0 : pan)
  if (seconds !== undefined) {
    // Reflections, window light and foliage must track their painted sources.
    if (shift) {
      ctx.save()
      ctx.translate(shift, 0)
    }
    if (stage === DEFAULT_STAGE) drawHarborMotion(ctx, image, seconds, climax)
    else drawStageMotion(ctx, stage, image, seconds, climax, compact)
    if (shift) ctx.restore()
  }
  if (blend) ctx.restore()
  return true
}
