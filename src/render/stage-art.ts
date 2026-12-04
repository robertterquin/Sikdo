import harbor from '../assets/stages/lumang-pantalan-komiks.webp'
import market from '../assets/stages/pamilihan-sa-gabi-komiks.webp'
import terraces from '../assets/stages/hagdan-ng-palayan-komiks.webp'
import mill from '../assets/stages/bakuran-ng-gilingan-komiks.webp'
import plaza from '../assets/stages/plasa-ng-bayan-komiks.webp'
import { drawHarborMotion } from './harbor-motion'
import { camera } from './resolution'
import { drawStageMotion } from './stage-motion'
import { DEFAULT_STAGE, type StageId } from '../game/stages'

const sources = { harbor, market, terraces, mill, plaza }
const cache = new Map<StageId, { image: HTMLImageElement; ready: Promise<boolean> }>()

export function preloadStage(stage: StageId): Promise<boolean> {
  const cached = cache.get(stage)
  if (cached) return cached.ready

  const image = new Image()
  image.decoding = 'async'
  image.src = sources[stage]
  const ready = image.decode().then(() => true, () => {
    cache.delete(stage)
    return false
  })
  cache.set(stage, { image, ready })
  return ready
}

void preloadStage(DEFAULT_STAGE)

export function drawStage(ctx: CanvasRenderingContext2D, stage: StageId, seconds?: number, reveal = 1) {
  const image = cache.get(stage)?.image
  const harborImage = cache.get(DEFAULT_STAGE)?.image
  const { width, height } = camera
  if (!image?.complete || !image.naturalWidth) {
    if (stage === DEFAULT_STAGE) return false
    return drawStage(ctx, DEFAULT_STAGE, seconds)
  }

  const blend = stage !== DEFAULT_STAGE && reveal < 1 && harborImage?.complete && harborImage.naturalWidth
  if (blend) {
    ctx.drawImage(harborImage, 0, 0, width, height)
    ctx.save()
    ctx.globalAlpha = reveal
  }
  ctx.drawImage(image, 0, 0, width, height)
  if (blend) ctx.restore()
  else if (seconds !== undefined) {
    if (stage === DEFAULT_STAGE) drawHarborMotion(ctx, image, seconds)
    else drawStageMotion(ctx, stage, image, seconds)
  }
  return true
}
