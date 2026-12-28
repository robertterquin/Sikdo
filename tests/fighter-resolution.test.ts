import { newcomer } from '../src/expansion/combatants'
import { illustration } from '../src/expansion/illustrations'
import { resolveInk, sampleStance } from '../src/render/ink-detail'
import { afterEach, expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import type { Pose } from '../src/render/art'
import { fighters, roster } from '../src/game/moves'
import { ZERO_RIG } from '../src/render/fighter-motion'
import { drawKomiksFighter, drawKomiksShowcase, getMultiFrameClip, preloadFighter, prewarmStageFighter, setLitSpriteBudget } from '../src/render/komiks'

afterEach(() => vi.unstubAllGlobals())

it.each(roster)('keeps native %s detail through showcase, footwork, defense and attacks under stage lighting', name => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    get naturalWidth() { return this.src.includes('showcase') ? 1100 : 4500 }
    get naturalHeight() { return this.src.includes('showcase') ? 1400 : 2200 }
  })
  const createElement = vi.fn(() => ({
    width: 0, height: 0,
    getContext: () => ({
      drawImage() {}, save() {}, restore() {}, clearRect() {}, fillRect() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }),
  }))
  vi.stubGlobal('document', { createElement })
  const drawImage = vi.fn()
  const ctx = { imageSmoothingQuality: 'medium', drawImage, save() {}, restore() {}, translate() {}, scale() {}, transform() {} } as unknown as CanvasRenderingContext2D
  const fighter = createRound(name).player
  const draw = (pose: Pose = fighter.walking ? 'step' : 'ready') => {
    drawKomiksFighter(ctx, fighter, pose, false, 1, 0, 1, 1, 0, 0, 0, 0, 0, false, ZERO_RIG, 'courier')
    return drawImage.mock.lastCall![0] as HTMLCanvasElement
  }

  prewarmStageFighter(name, 'courier', fighter.facing)
  createElement.mockClear()
  drawKomiksShowcase(ctx, fighter, 1, false, ZERO_RIG, 'courier')
  const showcase = drawImage.mock.lastCall![0] as HTMLCanvasElement
  expect([showcase.width, showcase.height]).toEqual([1100, 1400])
  expect(draw()).toBe(showcase)
  expect(createElement).not.toHaveBeenCalled()

  fighter.walking = true
  const walk = getMultiFrameClip(name, 'walk')!
  for (const [i, [, top, , bottom]] of walk.frames.entries()) {
    fighter.stride = (i + .5) * walk.rate / walk.frames.length
    const frame = draw()
    expect(frame).not.toBe(showcase)
    expect(frame.height).toBeGreaterThanOrEqual(bottom - top)
  }
  fighter.walking = false
  // Compare the lit canvas to the original crop, even when a long strike is wider than it is tall.
  const checkCrop = (pose: Pose) => {
    drawKomiksFighter(ctx, fighter, pose, false, 1, 0, 1, 1, 0)
    const [, , , width, height, ...bounds] = drawImage.mock.lastCall!
    const lit = draw(pose)
    expect([lit.width, lit.height]).toEqual([width, height])
    expect(drawImage.mock.lastCall!.slice(5)).toEqual(bounds)
    if (pose === 'strike' && fighter.attack?.move === fighters[name].moves.light) {
      if (newcomer(name)) {
        // Split sheets use smaller native cells. Check the actual contact crop including padding.
        const [, top, , bottom] = illustration(name).combat.frames['strike-mid']
        expect(lit.height).toEqual(bottom - top + 6)
      } else expect(lit.height).toBeGreaterThanOrEqual(570)
    }
    expect(draw(pose)).toBe(lit)
  }
  for (const pose of ['guard', 'crouch', 'hurt', 'jump'] as const) checkCrop(pose)
  for (const key of ['light', 'heavy', 'ability', 'special'] as const) {
    const move = fighters[name].moves[key]
    fighter.attack = { move, age: 0, x: fighter.x, facing: fighter.facing, contact: null, comboQueued: false }
    checkCrop('windup')
    fighter.attack.age = move.startup
    checkCrop('strike')
  }
  fighter.attack = null
  expect(draw()).toBe(showcase)
  expect(ctx.imageSmoothingQuality).toBe('medium')
})

it('prepares both native skill crops during faceoff without allocating again on the first cast', async () => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    naturalWidth = 4500
    naturalHeight = 2200
  })
  const createElement = vi.fn(() => ({
    width: 0, height: 0,
    getContext: () => ({
      drawImage() {}, save() {}, restore() {}, clearRect() {}, fillRect() {},
      createLinearGradient: () => ({ addColorStop() {} }),
    }),
  }))
  vi.stubGlobal('document', { createElement })
  const fighter = createRound('Dangal').player
  await preloadFighter(fighter.name)
  for (let i = 0; i < 12; i++) prewarmStageFighter(fighter.name, 'harbor', fighter.facing)
  createElement.mockClear()
  const ctx = {
    drawImage() {}, save() {}, restore() {}, translate() {}, scale() {}, transform() {},
  } as unknown as CanvasRenderingContext2D
  const move = fighters.Dangal.moves.ability
  for (const pose of ['windup', 'strike'] as const) {
    const age = pose === 'windup' ? 9 : move.startup
    fighter.attack = { move, age, x: fighter.x, facing: fighter.facing, contact: null, comboQueued: false }
    drawKomiksFighter(ctx, fighter, pose, false, 1, 0, 1, 1, 0, 0, 0, 0, 0, false, ZERO_RIG, 'harbor')
  }
  expect(createElement).not.toHaveBeenCalled()
})

it('resolves ink without touching paper tone, transparent edges, or the alpha mask', () => {
  const flat = new Uint8ClampedArray(5 * 5 * 4)
  for (let i = 0; i < flat.length; i += 4) flat.set([170, 155, 130, 255], i)
  const center = 12 * 4
  const pixels = flat.slice()
  resolveInk(pixels, 5, 5)
  expect(pixels).toEqual(flat)
  pixels.set([80, 65, 40, 255], center)
  const edged = pixels.slice()
  edged[center - 1] = 120
  resolveInk(edged, 5, 5)
  expect(edged.slice(center, center + 4)).toEqual(pixels.slice(center, center + 4))
  resolveInk(pixels, 5, 5)
  expect([...pixels.slice(center, center + 4)]).toEqual([66, 51, 26, 255])
  expect(pixels.filter((_, i) => i % 4 === 3)).toEqual(flat.filter((_, i) => i % 4 === 3))
  // Higher gain for soft Wave 3 strokes deepens interior ink cleanly up to maxDelta without touching flat tone.
  const boosted = flat.slice()
  boosted.set([80, 65, 40, 255], center)
  resolveInk(boosted, 5, 5, .75, 18)
  expect([...boosted.slice(center, center + 4)]).toEqual([62, 47, 22, 255])
  expect(boosted.slice(0, 4)).toEqual(flat.slice(0, 4))
})

it.each(roster)('keeps %s hip travel in body units when the drawing changes', name => {
  vi.stubGlobal('Path2D', class { rect() {} lineTo() {} closePath() {} addPath() {} })
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    naturalWidth = 4600
    naturalHeight = 2500
  })
  const fighter = createRound(name).player
  const translate = vi.fn()
  const ctx = {
    save() {}, restore() {}, transform() {}, scale() {}, clip() {}, drawImage() {}, translate,
  } as unknown as CanvasRenderingContext2D
  const rig = { ...ZERO_RIG, hipShiftX: 8 }
  for (const pose of ['ready', 'guard', 'crouch', 'windup', 'strike', 'hurt'] as const) {
    translate.mockClear()
    drawKomiksFighter(ctx, fighter, pose, false, 1.48, 0, 1, 1, 0, 0, 0, 0, 0, false, rig)
    expect(translate.mock.lastCall![0]).toBeCloseTo(fighters[name].height * 1.48 * 8 / 640)
  }
})

it.each(['Belen', 'Kiko', 'Mina', 'Aris', 'Tala'] as const)(
  'returns %s directly to the high-resolution stance during a jab reset', name => {
    vi.stubGlobal('Image', class {
      src = ''
      complete = true
      naturalWidth = 1400
      naturalHeight = 1400
    })
    const fighter = createRound(name).player
    const move = fighters[name].moves.light
    const age = move.startup + move.active + Math.floor(move.recovery * .68)
    fighter.attack = { age, move, x: fighter.x, facing: fighter.facing, contact: null, comboQueued: false }
    const drawImage = vi.fn()
    const ctx = { drawImage, save() {}, restore() {}, scale() {}, translate() {}, transform() {} } as unknown as CanvasRenderingContext2D
    drawKomiksFighter(ctx, fighter, 'recover', false, 1, 0, 1, 1, 0)
    expect(drawImage.mock.lastCall![0].src).toContain(name.toLowerCase() + '-showcase.webp')
  },
)

it('filters fine portrait ink at small sizes and returns to the original at closer zoom', () => {
  const portrait = { width: 681, height: 1320 } as HTMLCanvasElement
  const drawImage = vi.fn()
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage }) }) })
  expect(sampleStance(portrait, 600)).toBe(portrait)
  const sample = sampleStance(portrait, 260)
  expect([sample.width, sample.height]).toEqual([341, 660])
  expect(sampleStance(portrait, 300)).toBe(sample)
  expect(drawImage).toHaveBeenCalledOnce()
  expect(sampleStance(portrait, 800)).toBe(portrait)
})

it('converges mobile two-facing prewarm without thrashing, zeroes evicted canvases, and warms Lira signature guard', async () => {
  vi.stubGlobal('Image', class {
    src = ''
    complete = true
    get naturalWidth() { return this.src.includes('showcase') ? 1208 : 3400 }
    get naturalHeight() { return this.src.includes('showcase') ? 1347 : 2300 }
  })
  const created: Array<{ width: number; height: number }> = []
  const createElement = vi.fn(() => {
    const canvas = {
      width: 0, height: 0,
      getContext: () => ({
        drawImage() {}, save() {}, restore() {}, clearRect() {}, fillRect() {},
        createLinearGradient: () => ({ addColorStop() {} }),
      }),
    }
    created.push(canvas)
    return canvas
  })
  vi.stubGlobal('document', { createElement })
  setLitSpriteBudget(true)
  try {
    await preloadFighter('Lira')
    await preloadFighter('Dangal')
    let work = true
    for (let i = 0; i < 60 && work; i++) {
      const p1 = prewarmStageFighter('Lira', 'courier', 1, false) || prewarmStageFighter('Lira', 'courier', -1, false, true)
      const p2 = prewarmStageFighter('Dangal', 'courier', -1, false) || prewarmStageFighter('Dangal', 'courier', 1, false, true)
      work = p1 || p2
    }
    expect(work).toBe(false)
    // Lira's signature guard is warmed so first block allocates nothing.
    createElement.mockClear()
    const lira = createRound('Lira').player
    const ctx = {
      drawImage() {}, save() {}, restore() {}, translate() {}, scale() {}, transform() {},
    } as unknown as CanvasRenderingContext2D
    drawKomiksFighter(ctx, lira, 'guard', false, 1, 0, 1, 1, 0, 0, 0, 0, 0, false, ZERO_RIG, 'courier')
    expect(createElement).not.toHaveBeenCalled()
    // Switching stage zeroes previous cached canvases for GPU memory release.
    const before = created.filter(c => c.width > 0)
    expect(before.length).toBeGreaterThan(0)
    prewarmStageFighter('Lira', 'harbor', 1, false)
    expect(before.every(c => c.width === 0 && c.height === 0)).toBe(true)
  } finally {
    setLitSpriteBudget(false)
  }
})
