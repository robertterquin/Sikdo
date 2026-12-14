import { expect, it } from 'vitest'
import { attackPhase } from '../src/game/combat'
import { roster } from '../src/game/moves'
import { stageRivals } from '../src/game/stages'
import {
  CONTACT, COUNTER, EXCHANGE_SECONDS, PARRY, TITLE_SHOWCASE_STAGES,
  exchangeFighter, exchangeShot, menuDuel, panelLayout, transitionOpacity,
} from '../src/render/exchange'

it('matches every title illustration to its arena and label order', () => {
  const urls = new Set<string>()
  for (const stage of TITLE_SHOWCASE_STAGES) {
    const duel = menuDuel(stage)!
    expect([duel.left, duel.right]).toEqual(stageRivals[stage])
    expect(duel.mirrored).toBe(false)
    expect(duel.sheet?.src).toBeTruthy()
    urls.add(duel.sheet!.src)
  }
  expect(urls.size).toBe(4)
})

it('uses the mode-specific pair and mirrors Quick Match through both camera shots', () => {
  const harbor = menuDuel('harbor', { hero: 'Dangal', rival: 'Lira', mode: 'vs' })!
  expect(harbor).toMatchObject({ left: 'Lira', right: 'Dangal', mirrored: true })
  expect(exchangeFighter(harbor.left, 1, PARRY, 500, 130, harbor.mirrored).feedback?.kind).toBe('parry')
  expect(menuDuel('forge', { hero: 'Belen', rival: 'Simo', mode: 'gauntlet' })?.sheet?.src).toContain('survival')
  expect(menuDuel('watchtower', { hero: 'Aris', rival: 'Tala', mode: 'vs' })?.sheet?.src).toContain('versus')
  expect(menuDuel('market', { hero: 'Kiko', rival: 'Ines', mode: 'vs' })?.sheet?.src).toContain('online')
  expect(menuDuel('plaza', { hero: 'Lira', mode: 'echo' })).toBeNull()
})

it('plays both wide shots between painted beats and holds the impact in reduced effects', () => {
  expect([0, 1.6, CONTACT, COUNTER, PARRY, 7, EXCHANGE_SECONDS].map(t => exchangeShot(t, false).panel))
    .toEqual([0, null, 1, 2, null, 3, 0])
  expect(exchangeShot(7, true)).toEqual(exchangeShot(.5, true))
  expect(exchangeShot(0, true)).toMatchObject({ zoom: 1, panel: 1 })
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

it('holds the full painting before both animated contacts and loops smoothly', () => {
  expect(exchangeShot(0, false, true).panel).toBe(1)
  for (const cue of [CONTACT, COUNTER, PARRY]) {
    const shot = exchangeShot(cue + 2, false, true)
    expect(shot.panel).toBeNull()
    expect(shot.t).toBeCloseTo(cue)
  }
  expect(exchangeShot(EXCHANGE_SECONDS, false, true)).toEqual(exchangeShot(0, false, true))
  expect(exchangeShot(7, true, true)).toEqual(exchangeShot(0, true, true))
  expect([0, .2, .4, .5].map(t => transitionOpacity(t, .4))).toEqual([1, .5, 0, 0])
})
