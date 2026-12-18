import { afterEach, describe, expect, it, vi } from 'vitest'
import { drawStageForeground, drawStageMotion, updateAndDrawReactiveStageProps } from '../src/render/stage-motion'
import { createRound } from '../src/game/combat'
import { drawMaterialSway, type Region } from '../src/render/motion-helpers'
import { camera } from '../src/render/resolution'

vi.hoisted(() => {
  vi.stubGlobal('Path2D', class { ellipse() {} })
})
vi.mock('../src/render/motion-helpers', async (importOriginal) => {
  const helpers = await importOriginal<typeof import('../src/render/motion-helpers')>()
  // The sprites are cached Canvas elements in the browser. Record their draws here.
  const sprite = () => ({} as HTMLCanvasElement)
  return { ...helpers, mistDawn: sprite, mistLight: sprite, cloudDark: sprite, warmLampGlow: sprite }
})

function recordCanvas() {
  type State = { globalAlpha: number; globalCompositeOperation: string; fillStyle: string; strokeStyle: string; lineWidth: number }
  const initial: State = { globalAlpha: .5, globalCompositeOperation: 'source-over', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1 }
  const stack: State[] = []
  const draws: { coords: number[]; alpha: number }[] = []
  function record(coords: number[]) {
    draws.push({ coords, alpha: recorder.globalAlpha })
  }
  const recorder = {
    ...initial,
    save() {
      stack.push({
        globalAlpha: this.globalAlpha,
        globalCompositeOperation: this.globalCompositeOperation,
        fillStyle: this.fillStyle,
        strokeStyle: this.strokeStyle,
        lineWidth: this.lineWidth,
      })
    },
    restore() {
      const previous = stack.pop()
      expect(previous).toBeDefined()
      Object.assign(this, previous)
    },
    drawImage(_image: unknown, ...coords: number[]) { record(coords) },
    fillRect(...coords: number[]) { record(coords) },
    beginPath() {},
    arc(x: number, y: number, radius: number) { record([x - radius, y - radius, radius * 2, radius * 2]) },
    ellipse(x: number, y: number, rx: number, ry: number) { record([x - rx, y - ry, rx * 2, ry * 2]) },
    moveTo() {},
    quadraticCurveTo() {},
    stroke() {},
    fill() {},
  }
  function assertRestored() {
    expect(stack).toHaveLength(0)
    expect(recorder).toMatchObject(initial)
  }
  return { ctx: recorder as unknown as CanvasRenderingContext2D, draws, assertRestored }
}

const art = { naturalWidth: 1672, naturalHeight: 941 } as HTMLImageElement

function recordMaterialLayers() {
  const layers: number[][][] = []
  vi.stubGlobal('document', {
    createElement: () => {
      const transform: number[] = []
      const bands: number[][] = []
      layers.push(bands)
      const ctx = {
        createLinearGradient: () => ({ addColorStop() {} }),
        fillRect() {},
        clearRect() {},
        drawImage() {
          if (transform.length) bands.push([...transform])
        },
        setTransform(...values: number[]) { transform.splice(0, transform.length, ...values) },
        resetTransform() { transform.length = 0 },
      }
      return { getContext: () => ctx }
    },
  })
  return layers
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('revised arena motion', () => {
  it.each(['courier', 'boatyard', 'forge', 'weavery', 'watchtower'] as const)('draws bounded %s motion without leaking state or defeating a crossfade', stage => {
    recordMaterialLayers()
    const frames = []
    for (const time of [0, 1.25, 32.9]) {
      const { ctx, draws, assertRestored } = recordCanvas()
      drawStageMotion(ctx, stage, art, time, true)
      expect(draws.length).toBeGreaterThan(0)
      assertRestored()
      drawStageForeground(ctx, stage, time, true)
      assertRestored()
      frames.push(draws)
      for (const { coords, alpha } of draws) {
        expect(coords.every(Number.isFinite)).toBe(true)
        const [x, y, width, height] = coords.slice(-4)
        expect(width).toBeGreaterThan(0)
        expect(height).toBeGreaterThan(0)
        expect(x).toBeGreaterThanOrEqual(0)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(x + width).toBeLessThanOrEqual(camera.width)
        expect(y + height).toBeLessThanOrEqual(camera.height)
        expect(width * height).toBeLessThan(camera.width * camera.height * .5)
        expect(alpha).toBeGreaterThanOrEqual(0)
        expect(alpha).toBeLessThanOrEqual(.5)
        if (coords.length === 8) {
          const [sx, sy, sw, sh] = coords
          expect(sx).toBeGreaterThanOrEqual(0)
          expect(sy).toBeGreaterThanOrEqual(0)
          expect(sx + sw).toBeLessThanOrEqual(art.naturalWidth)
          expect(sy + sh).toBeLessThanOrEqual(art.naturalHeight)
        }
      }
    }
    expect(frames[0]).not.toEqual(frames[1])
    expect(frames[1]).not.toEqual(frames[2])
  })

  it('reuses its feathered layer and keeps the moving bands joined at fractional offsets', () => {
    const layers = recordMaterialLayers()
    const { ctx, draws, assertRestored } = recordCanvas()
    const region: Region = [218, 306, 70, 34]
    drawMaterialSway(ctx, art, region, 0.6, 6, 1.4, .2, 'top')
    drawMaterialSway(ctx, art, region, 1.1, 6, 1.4, .2, 'top')
    expect(layers).toHaveLength(2)
    expect(draws).toEqual([{ coords: [...region], alpha: .5 }, { coords: [...region], alpha: .5 }])
    const [bands] = layers
    expect(bands).toHaveLength(6)
    for (const start of [0, 3]) {
      expect(bands[start][4]).toBe(0)
      for (const joint of [1, 2]) {
        const row = joint * region[3] / 3
        const before = bands[start + joint - 1]
        const after = bands[start + joint]
        expect(before[2] * row + before[4]).toBeCloseTo(after[2] * row + after[4], 9)
      }
    }
    expect(bands[1]).not.toEqual(bands[4])
    assertRestored()
  })

  it('spawns reactive stage motes on arena twist parry heals and heavy block chip', () => {
    const mockCtx = {
      save() {},
      restore() {},
      translate() {},
      rotate() {},
      beginPath() {},
      ellipse() {},
      arc() {},
      fillRect() {},
      moveTo() {},
      lineTo() {},
      closePath() {},
      stroke() {},
      fill() {},
      globalAlpha: 1,
      strokeStyle: '#000',
      fillStyle: '#000',
      lineWidth: 1,
    }
    const drawSpy = vi.spyOn(mockCtx, 'fill')

    // Parry heal twist on weavery
    const parryRound = createRound('Mina', false, 'Aris', 'weavery')
    parryRound.elapsed = 10
    parryRound.player.feedback = { kind: 'parry', ticks: 12, heavy: false }
    updateAndDrawReactiveStageProps(mockCtx as unknown as CanvasRenderingContext2D, parryRound, 'weavery', 1 / 60, false)
    expect(drawSpy).toHaveBeenCalled()

    // Heavy block chip twist on forge
    drawSpy.mockClear()
    const chipRound = createRound('Belen', false, 'Sela', 'forge')
    chipRound.elapsed = 1
    chipRound.opponent.feedback = { kind: 'block', ticks: 12, heavy: true }
    updateAndDrawReactiveStageProps(mockCtx as unknown as CanvasRenderingContext2D, chipRound, 'forge', 1 / 60, false)
    expect(drawSpy).toHaveBeenCalled()
  })
})
