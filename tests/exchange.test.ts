import { expect, it } from 'vitest'
import { attackPhase } from '../src/game/combat'
import { roster } from '../src/game/moves'
import {
  CONTACT, COUNTER, EXCHANGE_SECONDS, PARRY, TITLE_SHOWCASE_STAGES,
  exchangeFighter, galleryShot, homeArt, menuArt, panelLayout, transitionOpacity,
} from '../src/render/exchange'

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

it.each(roster)('times %s to the same contact, dodge and parry cues regardless of startup', name => {
  const sample = (t: number, facing: 1 | -1) => exchangeFighter(name, facing, t, 680, 139)
  expect(attackPhase(sample(CONTACT, 1).attack)).toBe('active')
  expect(sample(COUNTER, 1).crouching).toBe(true)
  expect(attackPhase(sample(COUNTER, -1).attack)).toBe('active')
  expect(attackPhase(sample(PARRY, 1).attack)).toBe('active')
  expect(sample(PARRY, -1).feedback?.kind).toBe('parry')
  expect(sample(6.35, 1).x).toBeCloseTo(sample(0, 1).x)
  expect(sample(6.35, 1).attack).toBeNull()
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
