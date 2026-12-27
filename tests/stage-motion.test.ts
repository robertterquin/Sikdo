import { afterEach, describe, expect, it, vi } from 'vitest'
import { drawHarborMotion } from '../src/render/harbor-motion'
import { drawStageForeground, drawStageMotion, updateAndDrawReactiveStageProps } from '../src/render/stage-motion'
import { createRound } from '../src/game/combat'
import { stageIds, type StageId } from '../src/game/stages'
import { drawCanopySway, drawFeatheredPatch, drawMaterialSway, drawWaveRegion, rainWind, setMotionViewport, type Region } from '../src/render/motion-helpers'
import { beaconWind } from '../src/render/beacon-motion'
import { camera } from '../src/render/resolution'

vi.hoisted(() => {
  vi.stubGlobal('Path2D', class { ellipse() {} })
})
vi.mock('../src/render/motion-helpers', async (importOriginal) => {
  const helpers = await importOriginal<typeof import('../src/render/motion-helpers')>()
  // The sprites are cached Canvas elements in the browser. Record their draws here.
  const sprite = () => ({} as HTMLCanvasElement)
  return {
    ...helpers,
    mistDawn: sprite,
    mistLight: sprite,
    cloudDark: sprite,
    cloudWarm: sprite,
    dawnSkyGlow: sprite,
    coolFlashGlow: sprite,
    millWheelShadow: sprite,
    warmLampGlow: sprite,
  }
})

function recordCanvas() {
  type State = {
    globalAlpha: number
    globalCompositeOperation: string
    fillStyle: string
    strokeStyle: string
    lineWidth: number
    lineDashOffset: number
  }
  const initial: State = {
    globalAlpha: .5,
    globalCompositeOperation: 'source-over',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    lineDashOffset: 0,
  }
  const stack: State[] = []
  const draws: { coords: number[]; alpha: number }[] = []
  function record(coords: number[]) {
    draws.push({ coords, alpha: recorder.globalAlpha })
  }
  const beams: number[][] = []
  let strokes = 0
  const recorder = {
    canvas: { width: 1440 },
    createLinearGradient(...coords: number[]) {
      beams.push(coords)
      return { addColorStop() {} }
    },
    createRadialGradient() {
      return { addColorStop() {} }
    },
    closePath() {},
    rect() {},
    clip() {},
    lineTo() {},
    translate() {},
    rotate() {},
    scale() {},
    transform() {},
    setLineDash() {},
    ...initial,
    save() {
      stack.push({
        globalAlpha: this.globalAlpha,
        globalCompositeOperation: this.globalCompositeOperation,
        fillStyle: this.fillStyle,
        strokeStyle: this.strokeStyle,
        lineWidth: this.lineWidth,
        lineDashOffset: this.lineDashOffset,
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
    bezierCurveTo() {},
    stroke() { strokes++ },
    fill() {},
  }
  function assertRestored() {
    expect(stack).toHaveLength(0)
    expect(recorder).toMatchObject(initial)
  }
  return { ctx: recorder as unknown as CanvasRenderingContext2D, draws, beams, assertRestored, operations: () => draws.length + strokes }
}

const train = { naturalWidth: 2172, naturalHeight: 724 } as HTMLImageElement
const art = { naturalWidth: 1672, naturalHeight: 941 } as HTMLImageElement

function recordMaterialLayers() {
  const layers: number[][][] = []
  vi.stubGlobal('document', {
    createElement: () => {
      const transform: number[] = []
      const bands: number[][] = []
      layers.push(bands)
      const ctx = {
        save() {},
        restore() {},
        beginPath() {},
        arc() {},
        clip() {},
        scale() {},
        createLinearGradient: () => ({ addColorStop() {} }),
        createRadialGradient: () => ({ addColorStop() {} }),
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

const classicStages = new Set<StageId>(['harbor', 'market', 'terraces', 'mill', 'plaza'])

function renderBackdrop(ctx: CanvasRenderingContext2D, stage: StageId, time: number, climax = false, compact = false) {
  if (stage === 'harbor') drawHarborMotion(ctx, art, time, climax, compact)
  else drawStageMotion(ctx, stage, art, time, climax, compact, train)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('revised arena motion', () => {
  it('keeps the train inside the incoming fade and draws the track between passes', () => {
    const render = (t: number) => {
      const { ctx, draws, assertRestored } = recordCanvas()
      drawStageMotion(ctx, 'station', art, t, false, false, train)
      assertRestored()
      expect(draws.every(d => d.alpha <= .5)).toBe(true)
      return draws.some(d => d.coords[2] === train.naturalWidth)
    }
    expect(render(0)).toBe(true)
    expect(render(10)).toBe(false)
  })

  it.each(['courier', 'boatyard', 'forge', 'weavery', 'watchtower', 'canyon', 'banyan', 'canefield', 'saltpans'] as const)('draws bounded %s motion without leaking state or defeating a crossfade', stage => {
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

  it.each(stageIds)(
    'reduces %s background drawing on compact screens without freezing it', stage => {
      recordMaterialLayers()
      const measure = (compact: boolean, time: number) => {
        const { ctx, draws, operations, assertRestored } = recordCanvas()
        renderBackdrop(ctx, stage, time, true, compact)
        assertRestored()
        return { count: operations(), draws }
      }
      const full = measure(false, 2.25)
      const mobile = measure(true, 2.25)
      expect(mobile.count).toBeGreaterThan(0)
      expect(mobile.count).toBeLessThan(full.count)
      expect(mobile.draws).not.toEqual(measure(true, 3.5).draws)
      if (!classicStages.has(stage)) {
        expect(mobile.draws.every(draw => draw.alpha >= 0 && draw.alpha <= .5)).toBe(true)
      }
    },
  )

  it.each(stageIds)(
    'keeps %s motion finite, lively, and state-clean through a 10-minute session', stage => {
      recordMaterialLayers()
      const frames = []
      for (const time of [0, 1.25, 600]) {
        const { ctx, draws, operations, assertRestored } = recordCanvas()
        renderBackdrop(ctx, stage, time, true, false)
        assertRestored()
        drawStageForeground(ctx, stage, time, true, false, 90)
        assertRestored()
        expect(operations()).toBeGreaterThan(0)
        for (const { coords, alpha } of draws) {
          expect(coords.every(Number.isFinite)).toBe(true)
          const [, , w, h] = coords.slice(-4)
          expect(w).toBeGreaterThan(0)
          expect(h).toBeGreaterThan(0)
          expect(Number.isFinite(alpha) && alpha >= 0 && alpha <= 1).toBe(true)
        }
        frames.push(draws)
      }
      expect(frames[0]).not.toEqual(frames[1])
      expect(frames[1]).not.toEqual(frames[2])
    },
  )

  it('keeps the rotating beam anchored in the glass and the spray off the terrace', () => {
    const frame = (time: number) => {
      const { ctx, draws, beams, assertRestored } = recordCanvas()
      drawStageMotion(ctx, 'beacon', art, time, true)
      assertRestored()
      for (const { coords, alpha } of draws) {
        expect(coords.every(Number.isFinite)).toBe(true)
        expect(alpha).toBeGreaterThanOrEqual(0)
        expect(alpha).toBeLessThanOrEqual(.5)
        const [, y, , h] = coords
        if (y > 310 && y < 450) expect(y + h).toBeLessThanOrEqual(435)
      }
      return { draws, beam: beams[0] }
    }
    const left = frame(0)
    expect(left.beam.slice(0, 2)).toEqual([751, 224])
    expect(left.beam[2]).toBeLessThan(751)
    expect(frame(5).beam[2]).toBeGreaterThan(751)
    expect(frame(10).beam[3]).toBeCloseTo(left.beam[3])
    const breaking = frame(2.25)
    expect(breaking.draws.length).toBeGreaterThan(frame(1).draws.length)
    expect(frame(2.25)).toEqual(breaking)
    // Periodic offshore sheet-lightning double-pulse glows strictly above the horizon and skips in compact mode.
    const lightning = frame(5.6)
    expect(lightning.draws.some(({ coords: [, y, , h] }) => y < 60 && y + h < 310)).toBe(true)
    const compactLightning = recordCanvas()
    drawStageMotion(compactLightning.ctx, 'beacon', art, 5.6, true, true)
    compactLightning.assertRestored()
    expect(compactLightning.draws.some(({ coords: [, y, , h] }) => y < 60 && y + h < 310)).toBe(false)
  })

  it.each([[.75, .55, 1.45], [.75, .5, 1], [.85, .4, 1.35]])(
    'keeps rain drift continuous at base %s and response %s throughout a session', (base, response, boost) => {
      const wind = (t: number) => rainWind(t, base, response, 1.15 * boost)
      for (const time of [0, 10, 60, 600, 3600]) {
        const velocity = (wind(time + .001).drift - wind(time - .001).drift) / .002
        expect(velocity).toBeCloseTo(wind(time).slope, 5)
        expect(velocity).toBeGreaterThan(0)
        expect(velocity).toBeLessThan(2)
      }
    },
  )

  it.each(stageIds)(
    'fades the %s foreground at the same rate as its backdrop', stage => {
      const full = recordCanvas()
      const half = recordCanvas()
      full.ctx.globalAlpha = 1
      drawStageForeground(full.ctx, stage, 1.2)
      drawStageForeground(half.ctx, stage, 1.2)
      half.assertRestored()
      expect(full.draws.length).toBeGreaterThan(0)
      expect(half.draws.map(d => d.alpha)).toEqual(full.draws.map(d => d.alpha * .5))
    },
  )

  it('keeps rain travel aligned with the wind even late in a session', () => {
    for (const t of [0, 2.7, 60, 600, 3600]) {
      const { slope } = beaconWind(t)
      const velocity = (beaconWind(t + .001).drift - beaconWind(t - .001).drift) / .002
      expect(velocity).toBeCloseTo(slope, 6)
      expect(velocity).toBeGreaterThan(.15)
      expect(velocity).toBeLessThan(.41)
    }
  })

  it('keeps canyon spray and foliage behind the bridge deck', () => {
    recordMaterialLayers()
    for (const time of [0, .5, 3.8, 300]) {
      const { ctx, draws } = recordCanvas()
      drawStageMotion(ctx, 'canyon', art, time)
      expect(draws.every(({ coords: [, y, , h] }) => y + h < 390)).toBe(true)
    }
  })

  it('keeps the base of each incense trail on the bowl rim through gusts', () => {
    recordMaterialLayers()
    for (const time of [0, 1.6, 8.2]) {
      const { ctx, draws } = recordCanvas()
      drawStageMotion(ctx, 'banyan', art, time)
      const sources = draws.map(({ coords: [x, y, w, h] }) => [x + w / 2, y + h])
      expect(sources).toContainEqual([212, 370])
      expect(sources).toContainEqual([387, 365])
    }
  })

  it('keeps moving cane tips above the fence and the loaded cart', () => {
    recordMaterialLayers()
    const { ctx, draws } = recordCanvas()
    drawStageMotion(ctx, 'canefield', art, 2.4)
    const crowns = draws.filter(({ coords }) => coords.length === 4 && coords[2] >= 100)
    expect(crowns.length).toBeGreaterThan(4)
    for (const { coords: [x, y, w, h] } of crowns) {
      expect(y + h).toBeLessThanOrEqual(x + w > 700 ? 273 : 303)
    }
  })

  it('keeps salt pan ripples and refracted cloud wave fronts clear of the boards, rake and foreground salt', () => {
    for (const time of [0, 1.25, 4.8, 6.49, 6.51, 1800]) {
      const { ctx, draws } = recordCanvas()
      drawStageMotion(ctx, 'saltpans', art, time)
      expect(draws.some(d => d.coords.length === 8)).toBe(true)
      for (const { coords } of draws) {
        const [x, y, w, h] = coords.slice(-4)
        expect(y + h).toBeLessThan(398)
        if (y > 310) expect(x + w <= 529 || (y >= 384 && x >= 636 && x + w <= 811)).toBe(true)
        else expect(y + h).toBeLessThan(302)
      }
    }
  })

  it.each(['flags', 'leaves'])('keeps %s aligned across both axes at every texture join', kind => {
    const { ctx, draws, assertRestored } = recordCanvas()
    const transforms: number[][] = []
    ctx.translate = vi.fn()
    ctx.transform = (...matrix) => { transforms.push(matrix) }
    const region: Region = [434, 82, 44, 44]
    if (kind === 'flags') drawWaveRegion(ctx, art, region, 1.32, 7, 1.5, .085, 1.65)
    else drawCanopySway(ctx, art, region, 1.32, 6, .35)
    expect(transforms.length).toBeGreaterThan(2)
    for (let i = 1; i < transforms.length; i++) {
      const [, , shear, scale, dx, top] = transforms[i - 1]
      const [, , , , nextX, nextTop] = transforms[i]
      const sourceHeight = (draws[i].coords[1] - draws[i - 1].coords[1]) * camera.height / art.naturalHeight
      expect(sourceHeight).toBeGreaterThan(0)
      expect(dx + shear * sourceHeight).toBeCloseTo(nextX, 8)
      expect(top + scale * sourceHeight).toBeCloseTo(nextTop, 8)
    }
    assertRestored()
  })

  it('caches full source pixels and aligns fractional edges when moving a harbor boat', () => {
    const copy = vi.fn()
    const layer = {
      drawImage: copy, scale() {}, fillRect() {},
      createRadialGradient: () => ({ addColorStop() {} }),
    }
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => layer }) })
    const { ctx, draws } = recordCanvas()
    ctx.translate = vi.fn()
    for (const dx of [312, 312.5]) drawFeatheredPatch(ctx, art, 312, 344, 258, 66, dx, 344, 258, 66)
    expect(copy).toHaveBeenCalledTimes(1)
    const [, x, y, w, h] = copy.mock.calls[0]
    expect([x, y, w, h].every(Number.isInteger)).toBe(true)
    expect(copy).toHaveBeenCalledWith(art, x, y, w, h, 0, 0, w, h)
    const [left, top, width, height] = draws[0].coords
    expect(left + x).toBeCloseTo(312 * art.naturalWidth / camera.width)
    expect(top + y).toBeCloseTo(344 * art.naturalHeight / camera.height)
    expect(width).toBeCloseTo(258 * art.naturalWidth / camera.width)
    expect(height).toBeCloseTo(66 * art.naturalHeight / camera.height)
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

  it('reuses the cached offscreen sway patch within one throttle bucket before redrawing bands', () => {
    const layers = recordMaterialLayers()
    const { ctx, draws, assertRestored } = recordCanvas()
    const region: Region = [220, 300, 68, 36]
    drawMaterialSway(ctx, art, region, 1.0, 5, 1.4, .2, 'top')
    const firstBandCount = layers[0].length
    expect(firstBandCount).toBeGreaterThan(0)
    // A 60 Hz micro-step inside the same 30 Hz bucket blits the cached patch without offscreen redraws.
    drawMaterialSway(ctx, art, region, 1.004, 5, 1.4, .2, 'top')
    expect(layers[0]).toHaveLength(firstBandCount)
    expect(draws).toHaveLength(2)
    // Advancing past one 30 Hz step redraws the bands cleanly.
    drawMaterialSway(ctx, art, region, 1.05, 5, 1.4, .2, 'top')
    expect(layers[0].length).toBe(firstBandCount * 2)
    expect(draws).toHaveLength(3)
    assertRestored()
  })

  it('skips off-camera drawMaterialSway patches when a duel motion viewport is active', () => {
    const layers = recordMaterialLayers()
    const { ctx, draws, assertRestored } = recordCanvas()
    const offscreen: Region = [850, 20, 80, 60]
    const onscreen: Region = [320, 240, 80, 60]
    setMotionViewport([200, 140, 700, 560])
    try {
      drawMaterialSway(ctx, art, offscreen, 1.0, 4, 1.4, 0, 'top')
      expect(draws).toHaveLength(0)
      expect(layers).toHaveLength(0)
      drawMaterialSway(ctx, art, onscreen, 1.0, 4, 1.4, 0, 'top')
      expect(draws).toHaveLength(1)
    } finally {
      setMotionViewport(null)
    }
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

it('moves near particles in the opposite direction to distant scenery only while tracking', () => {
  const { ctx, assertRestored } = recordCanvas()
  ctx.translate = vi.fn()
  drawStageForeground(ctx, 'forge', 2)
  expect(ctx.translate).not.toHaveBeenCalled()
  for (const pan of [-260, 103]) {
    drawStageForeground(ctx, 'forge', 2, false, false, pan)
    const [dx, dy] = vi.mocked(ctx.translate).mock.lastCall!
    expect(dx * pan).toBeLessThan(0)
    expect(Math.abs(dx)).toBeLessThan(20)
    expect(dy).toBe(0)
    assertRestored()
  }
})

it.each(stageIds.filter(id => id !== 'harbor'))('escalates Huling Laban climax lighting and particles on %s', stage => {
  const calm = recordCanvas()
  const climax = recordCanvas()
  drawStageMotion(calm.ctx, stage, art, 3.2, false, false)
  drawStageMotion(climax.ctx, stage, art, 3.2, true, false)
  expect(climax.draws).not.toEqual(calm.draws)
  calm.assertRestored()
  climax.assertRestored()
})
