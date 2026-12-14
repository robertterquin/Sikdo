import { expect, it, vi } from 'vitest'
import { createRound } from '../src/game/combat'
import { drawArena } from '../src/render/render'
import { drawKomiksFighter, drawKomiksShowcase } from '../src/render/komiks'
import { roster } from '../src/game/moves'
import {
  EXCHANGE_SECONDS, TITLE_SHOWCASE_STAGES,
  galleryShot, homeArt, menuArt, panelLayout, transitionOpacity,
} from '../src/render/exchange'

vi.mock('../src/render/stage-art', () => ({}))
vi.mock('../src/render/stage-motion', () => ({}))
vi.mock('../src/render/komiks', () => ({
  drawKomiksShowcase: vi.fn(() => true), drawKomiksFighter: vi.fn(() => true),
}))

it('keeps each full title illustration in view until the next stage', () => {
  const urls = new Set<string>()
  for (const stage of TITLE_SHOWCASE_STAGES) {
    const art = menuArt(stage)
    expect(art.stage).toBe(stage)
    expect(art.grid).toBeFalsy()
    urls.add(art.src)
    for (const t of [0, 1.6, 3.2, 5, 7.99, EXCHANGE_SECONDS]) {
      expect(galleryShot(art, t, false).panel).toBe(0)
    }
    expect(galleryShot(art, 0, false)).toEqual(galleryShot(art, EXCHANGE_SECONDS, false))
  }
  expect(urls.size).toBe(4)
})

it('gives every mode a painted preview, including the solo modes', () => {
  for (const art of Object.values(homeArt)) {
    expect(art.src).toBeTruthy()
    expect(galleryShot(art, 7, true)).toEqual(galleryShot(art, 0, true))
    expect(galleryShot(art, 4, true).zoom).toBe(1)
  }
  expect(menuArt('harbor', 'match').mirrored).toBe(true)
  expect(galleryShot(homeArt.dossier, 6, false).panel).toBe(0)
})

it('cycles mode sheets without gaps or a cut to live fighters', () => {
  for (const art of [homeArt.survival, homeArt.online, homeArt.versus]) {
    expect([0, 1.6, 2, 4, 5, 6, 7.99, EXCHANGE_SECONDS].map(t => galleryShot(art, t, false).panel))
      .toEqual([0, 0, 1, 2, 2, 3, 3, 0])
  }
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
      ctx, expect.objectContaining({ name, attack: null }), 2.9, false, expect.any(Object), 'courier',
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
