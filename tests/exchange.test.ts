import { expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { drawArena } from '../src/render/render'
import { drawKomiksFighter, drawKomiksShowcase } from '../src/render/komiks'
import { roster } from '../src/game/moves'
import {
  EXCHANGE_SECONDS, TITLE_SHOWCASE_STAGES,
  drawExchangePanel, exchangeImage, galleryZoom, homeArt, menuArt, panelLayout, transitionOpacity,
} from '../src/render/exchange'

vi.mock('../src/render/stage-art', () => ({}))
vi.mock('../src/render/stage-motion', () => ({}))
vi.mock('../src/render/komiks', () => ({
  drawKomiksShowcase: vi.fn(() => true), drawKomiksFighter: vi.fn(() => true),
}))

it('keeps distinct full paintings for the title scenes and mode previews', () => {
  const titles = TITLE_SHOWCASE_STAGES.map(stage => menuArt(stage).src)
  expect(new Set(titles).size).toBe(4)
  const modes = [homeArt.survival, homeArt.versus, homeArt.online, homeArt.dossier]
  expect(new Set([...titles, ...modes.map(art => art.src)]).size).toBe(8)
  expect(menuArt('harbor', 'match').mirrored).toBe(true)
})

it('draws the entire illustration for every mode through a full preview cycle', () => {
  const drawImage = vi.fn()
  const ctx = {
    drawImage, save() {}, restore() {}, fillRect() {}, translate() {}, scale() {},
    createLinearGradient: () => ({ addColorStop() {} }),
  } as unknown as CanvasRenderingContext2D
  const image = { width: 1536, height: 1024 } as HTMLCanvasElement
  for (const art of Object.values(homeArt)) {
    expect(art.src).toBeTruthy()
    for (const t of [0, 2, 4, 6, EXCHANGE_SECONDS]) {
      drawImage.mockClear()
      drawExchangePanel(ctx, image, art, galleryZoom(t, false), false, 1)
      expect(drawImage).toHaveBeenCalledExactlyOnceWith(image, -360, -240, 720, 480)
    }
  }
})

it('loops the slow zoom and respects reduced motion', () => {
  expect(galleryZoom(EXCHANGE_SECONDS, false)).toBe(galleryZoom(0, false))
  expect(galleryZoom(4, false)).toBeCloseTo(1.024)
  expect(galleryZoom(4, true)).toBe(1)
})

it.each(roster)('keeps %s on the painted showcase through the entire picker feint', name => {
  const ctx = {
    save() {}, restore() {}, translate() {}, fillRect() {}, beginPath() {}, ellipse() {}, fill() {},
    createRadialGradient: () => ({ addColorStop() {} }),
  } as unknown as CanvasRenderingContext2D
  const round = createRound(name)
  vi.clearAllMocks()
  for (const weatherTime of [0, .66, .88, 2.05, 3.16, 5.04, 7.99]) {
    drawArena(ctx, round, {
      scene: 'select', stage: 'courier', hitboxes: false, stageReveal: 1,
      randomArenaPreview: true, reduced: false, weatherTime, featured: name,
    })
    expect(drawKomiksShowcase).toHaveBeenLastCalledWith(
      ctx, expect.objectContaining({ name, attack: null }), 2.9, false, expect.any(Object), 'courier', weatherTime, false,
    )
  }
  expect(drawKomiksShowcase).toHaveBeenCalledTimes(7)
  const calls = vi.mocked(drawKomiksShowcase).mock.calls
  expect(calls[1][4]?.upperPitch).not.toEqual(calls[2][4]?.upperPitch)
  expect(drawKomiksFighter).not.toHaveBeenCalled()
})

it('preserves the art aspect ratio and centers portrait layouts above their controls', () => {
  for (const visible of [.24, .4, .675, .8, 1]) {
    const { center, w, h, stacked } = panelLayout(visible, true)
    expect(w / h).toBeCloseTo(1.5)
    if (stacked) expect(center).toBe(500)
    for (const face of [-.25, .25]) expect(Math.abs(center + w * face - 500)).toBeLessThan(500 * visible)
  }
})

it('eases the outgoing illustration away completely', () => {
  expect([0, .2, .4, .5].map(t => transitionOpacity(t, .4))).toEqual([1, .5, 0, 0])
})

it('defers the next title download until the visible painting is ready', async () => {
  const requested: string[] = []
  let finish!: () => void
  const pending = new Promise<void>(resolve => { finish = resolve })
  vi.stubGlobal('Image', class {
    set src(url: string) { requested.push(url) }
    decode() { return pending }
  })
  try {
    exchangeImage('visible', 'next')
    expect(requested).toEqual(['visible'])
    finish()
    await vi.waitFor(() => expect(requested).toEqual(['visible', 'next']))
  } finally {
    vi.unstubAllGlobals()
  }
})
