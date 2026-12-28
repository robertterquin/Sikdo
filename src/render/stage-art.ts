import { homeScenes } from '../expansion/arenas'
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
import { drawStageMotion } from './stage-motion'
import { DEFAULT_STAGE, type StageId } from '../game/stages'

export const stageSources: Record<StageId, string> = {
  schoolyard: homeScenes.schoolyard.art, theater: homeScenes.theater.art, kiln: homeScenes.kiln.art,
  spring: homeScenes.spring.art, station: homeScenes.station.art,
  harbor, market, terraces, mill, plaza, courier, boatyard, forge, weavery, watchtower, saltpans, canyon, beacon, banyan, canefield,
}
type StageArt = {
  image: HTMLImageElement
  ready: Promise<boolean>
  prop?: HTMLImageElement
  loadingProp?: boolean
}
const cache = new Map<StageId, StageArt>()
const decoded = new Set<StageId>()

// A slow decode must not consume the fade. The scene clock stops with
// the game, so returning from Settings also resumes at the same opacity.
export class StageFade {
  private target?: StageId
  private start?: number

  sample(stage: StageId, prior: StageId, time: number, duration: number) {
    if (this.target !== stage) {
      this.target = stage
      this.start = undefined
    }
    if (duration <= 0 || prior === stage || !decoded.has(prior)) {
      this.start = -Infinity
      return 1
    }
    if (!decoded.has(stage)) return 0
    this.start ??= time
    const p = Math.max(0, Math.min(1, (time - this.start) / duration))
    return p * p * (3 - 2 * p)
  }
}

// Only scenery is required to start a duel. A failed train can retry on
// the next preload without evicting the platform or restarting its fade.
function preloadTrain(entry: StageArt) {
  if (entry.prop || entry.loadingProp) return
  entry.loadingProp = true
  const train = new Image()
  train.decoding = 'async'
  train.src = homeScenes.station.prop!
  void train.decode().then(() => {
    entry.prop = train
    entry.loadingProp = false
  }, () => { entry.loadingProp = false })
}

export function preloadStage(stage: StageId): Promise<boolean> {
  let entry = cache.get(stage)
  if (!entry) {
    const image = new Image()
    image.decoding = 'async'
    image.src = stageSources[stage]
    const ready = image.decode().then(() => {
      decoded.add(stage)
      return true
    }, () => {
      cache.delete(stage)
      return false
    })
    entry = { image, ready }
    cache.set(stage, entry)
  }
  if (stage === 'station') preloadTrain(entry)
  return entry.ready
}

// Composite the whole incoming painting at once. Its weather uses independent
// opacity and blend modes that would otherwise leak onto the outgoing arena.
let fadeLayer: CanvasRenderingContext2D | null = null
let fadeDepth = 0

function releaseFadeLayer() {
  if (!fadeLayer) return
  fadeLayer.canvas.width = 0
  fadeLayer.canvas.height = 0
  fadeLayer = null
}

function incomingLayer(ctx: CanvasRenderingContext2D) {
  fadeLayer ??= document.createElement('canvas').getContext('2d')
  if (!fadeLayer) return null
  const { width, height } = ctx.canvas
  const surface = fadeLayer.canvas
  if (surface.width !== width) surface.width = width
  if (surface.height !== height) surface.height = height
  fadeLayer.resetTransform()
  fadeLayer.clearRect(0, 0, width, height)
  fadeLayer.setTransform(ctx.getTransform())
  fadeLayer.imageSmoothingQuality = ctx.imageSmoothingQuality
  return fadeLayer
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
  const entry = cache.get(stage)
  const image = entry?.image
  const priorImage = cache.get(previousStage)?.image
  if (!image?.complete || !image.naturalWidth) {
    if (previousStage !== stage && priorImage?.complete && priorImage.naturalWidth) {
      return drawStage(ctx, previousStage, seconds, 1, DEFAULT_STAGE, climax, compact, pan)
    }
    if (stage === DEFAULT_STAGE) return false
    return drawStage(ctx, DEFAULT_STAGE, seconds, 1, DEFAULT_STAGE, climax, compact, pan)
  }

  if (stage !== previousStage && reveal < 1 && priorImage?.complete && priorImage.naturalWidth) {
    fadeDepth++
    try {
      drawStage(ctx, previousStage, seconds, 1, previousStage, climax, compact, pan)
      if (reveal <= 0) return true
      const layer = incomingLayer(ctx)
      if (!layer) return true
      drawStage(layer, stage, seconds, 1, stage, climax, compact, pan)
      ctx.save()
      ctx.resetTransform()
      ctx.globalAlpha *= reveal
      ctx.drawImage(layer.canvas, 0, 0)
      ctx.restore()
      return true
    } finally {
      fadeDepth--
    }
  }
  if (fadeDepth === 0 && fadeLayer) releaseFadeLayer()

  const shift = paintBackdrop(ctx, stage, image, pan)
  if (seconds !== undefined) {
    // Reflections, window light and foliage must track their painted sources.
    if (shift) {
      ctx.save()
      ctx.translate(shift, 0)
    }
    if (stage === DEFAULT_STAGE) drawHarborMotion(ctx, image, seconds, climax, compact)
    else drawStageMotion(ctx, stage, image, seconds, climax, compact, entry?.prop)
    if (shift) ctx.restore()
  }
  return true
}
