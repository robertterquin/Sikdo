import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { drawStage, preloadStage, stageSources } from '../src/render/stage-art'
import { drawStageMotion } from '../src/render/stage-motion'

vi.mock('../src/render/harbor-motion', () => ({ drawHarborMotion: vi.fn() }))
vi.mock('../src/render/stage-motion', () => ({ drawStageMotion: vi.fn() }))

const stages = ['beacon', 'canyon', 'banyan', 'canefield', 'saltpans'] as const

beforeEach(() => {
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
    globalAlpha: 1,
    drawImage(image: HTMLImageElement) { frames.push([image.src, this.globalAlpha]) },
    save() { stack.push(this.globalAlpha) },
    restore() { this.globalAlpha = stack.pop()! },
  }
  return { ctx: canvas as unknown as CanvasRenderingContext2D, frames }
}

it.each(stages)('keeps both backgrounds synchronized when switching to %s on mobile', async stage => {
  const prior = stages[(stages.indexOf(stage) + stages.length - 1) % stages.length]
  await Promise.all([preloadStage(stage), preloadStage(prior)])
  const { ctx, frames } = surface()
  expect(drawStage(ctx, stage, 27.8, .4, prior, true, true)).toBe(true)
  expect(frames).toEqual([[stageSources[prior], 1], [stageSources[stage], .4]])
  expect(ctx.globalAlpha).toBe(1)
  expect(vi.mocked(drawStageMotion).mock.calls.map(([, id, , t, climax, compact]) =>
    [id, t, climax, compact])).toEqual([[prior, 27.8, true, true], [stage, 27.8, true, true]])
  vi.clearAllMocks()
  drawStage(ctx, stage, 28, 1, prior, false, true)
  expect(drawStageMotion).toHaveBeenCalledOnce()
  expect(vi.mocked(drawStageMotion).mock.calls[0][1]).toBe(stage)
})

it.each(stages)('renders the full %s painting without weather in Reduced Effects', async stage => {
  await preloadStage(stage)
  const { ctx, frames } = surface()
  expect(drawStage(ctx, stage, undefined, 1, stage, false, true)).toBe(true)
  expect(frames).toEqual([[stageSources[stage], 1]])
  expect(drawStageMotion).not.toHaveBeenCalled()
})
