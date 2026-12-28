import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DEFAULT_STAGE, stageIds as stages, type StageId } from '../src/game/stages'
import { drawHarborMotion } from '../src/render/harbor-motion'
import { drawStage, preloadStage, StageFade, stageSources } from '../src/render/stage-art'
import { drawStageMotion } from '../src/render/stage-motion'

vi.mock('../src/render/harbor-motion', () => ({ drawHarborMotion: vi.fn() }))
vi.mock('../src/render/stage-motion', () => ({ drawStageMotion: vi.fn() }))

// The harbor has its own renderer. Verify both paths, including their order across fades.
function motionOrder() {
  const motion = vi.mocked(drawStageMotion).mock
  const harbor = vi.mocked(drawHarborMotion).mock
  return [
    ...motion.calls.map(([, id, , time, climax, compact], i) => ({
      order: motion.invocationCallOrder[i], id, time, climax, compact,
    })),
    ...harbor.calls.map(([, , time, climax], i) => ({
      order: harbor.invocationCallOrder[i], id: DEFAULT_STAGE, time, climax, compact: undefined,
    })),
  ].sort((a, b) => a.order - b.order).map(({ id, time, climax, compact }) => [id, time, climax, compact])
}

const incoming = surface()
beforeEach(() => {
  incoming.frames.length = 0
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => incoming.ctx }) })
  vi.stubGlobal('Image', class {
    complete = true
    naturalWidth = 1672
    decode() { return Promise.resolve() }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

function surface() {
  const frames: [string, number][] = []
  const stack: number[] = []
  const canvas = {
    canvas: { width: 1920, height: 1080, src: 'composite' },
    getTransform: () => ({}),
    setTransform() {},
    resetTransform() {},
    clearRect() {},
    globalAlpha: 1,
    drawImage(image: HTMLImageElement) { frames.push([image.src, this.globalAlpha]) },
    save() { stack.push(this.globalAlpha) },
    restore() { this.globalAlpha = stack.pop()! },
  }
  return { ctx: canvas as unknown as CanvasRenderingContext2D, frames }
}

it('keeps the station playable while the train is pending or missing and retries only the train', async () => {
  let rejectTrain!: () => void
  const requests: string[] = []
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    naturalWidth = 1672
    decode() {
      requests.push(this.src)
      if (requests.length === 2) return new Promise<void>((_, reject) => { rejectTrain = reject })
      return Promise.resolve()
    }
  })
  const { ctx } = surface()
  const loading = preloadStage('station')
  expect(preloadStage('station')).toBe(loading)
  await expect(loading).resolves.toBe(true)
  expect(requests).toEqual([stageSources.station, expect.stringContaining('night-express')])
  expect(drawStage(ctx, 'station', 1)).toBe(true)
  expect(vi.mocked(drawStageMotion).mock.lastCall?.[6]).toBeUndefined()
  rejectTrain()
  await Promise.resolve()
  expect(drawStage(ctx, 'station', 2)).toBe(true)
  expect(vi.mocked(drawStageMotion).mock.lastCall?.[6]).toBeUndefined()
  await preloadStage('station')
  expect(requests).toEqual([stageSources.station, requests[1], requests[1]])
  expect(drawStage(ctx, 'station', 3)).toBe(true)
  expect(vi.mocked(drawStageMotion).mock.lastCall?.[6]?.src).toBe(requests[1])
})

it('starts the fade after decode and holds the same opacity while the scene clock is paused', async () => {
  const fade = new StageFade()
  await preloadStage('harbor')
  const loading = preloadStage('market')
  expect(fade.sample('market', 'harbor', 2, .5)).toBe(0)
  await loading
  expect(fade.sample('market', 'harbor', 5, .5)).toBe(0)
  expect(fade.sample('market', 'harbor', 5.25, .5)).toBe(.5)
  expect(fade.sample('market', 'harbor', 5.25, .5)).toBe(.5)
  expect(fade.sample('market', 'harbor', 5.5, .5)).toBe(1)
  expect(fade.sample('harbor', 'market', 6, 0)).toBe(1)
})

it.each(stages)('keeps both backgrounds synchronized when switching to %s on mobile', async stage => {
  const prior = stages[(stages.indexOf(stage) + stages.length - 1) % stages.length]
  await Promise.all([preloadStage(stage), preloadStage(prior)])
  const { ctx, frames } = surface()
  expect(drawStage(ctx, stage, 27.8, .4, prior, true, true)).toBe(true)
  expect(frames).toEqual([[stageSources[prior], 1], ['composite', .4]])
  expect(incoming.frames).toEqual([[stageSources[stage], 1]])
  expect(vi.mocked(drawHarborMotion).mock.calls.every(([target]) =>
    target === (stage === DEFAULT_STAGE ? incoming.ctx : ctx))).toBe(true)
  expect(ctx.globalAlpha).toBe(1)
  const expected = (id: StageId) => [id, 27.8, true, id === DEFAULT_STAGE ? undefined : true]
  expect(motionOrder()).toEqual([expected(prior), expected(stage)])
  vi.clearAllMocks()
  drawStage(ctx, stage, 28, 1, prior, false, true)
  expect(motionOrder()).toEqual([[stage, 28, false, stage === DEFAULT_STAGE ? undefined : true]])
})

it.each(stages)('keeps incoming weather invisible on the first frame of %s', async stage => {
  const prior = stage === DEFAULT_STAGE ? 'market' : DEFAULT_STAGE
  await Promise.all([preloadStage(stage), preloadStage(prior)])
  const { ctx, frames } = surface()
  drawStage(ctx, stage, 12, 0, prior)
  expect(frames).toEqual([[stageSources[prior], 1]])
  expect(motionOrder().map(([id]) => id)).toEqual([prior])
  expect(incoming.frames).toEqual([])
})

it.each(stages)('renders the full %s painting without weather in Reduced Effects', async stage => {
  await preloadStage(stage)
  const { ctx, frames } = surface()
  expect(drawStage(ctx, stage, undefined, 1, stage, false, true)).toBe(true)
  expect(frames).toEqual([[stageSources[stage], 1]])
  expect(motionOrder()).toEqual([])
})
