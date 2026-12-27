import { describe, expect, it } from 'vitest'
import { fighterEpilogues, getFighterEpilogue } from '../src/game/epilogues'
import { newcomers, expansion } from '../src/expansion/catalog'
import { roster } from '../src/game/moves'
import { homeStageFor } from '../src/game/stages'

describe('fighter arcade epilogues', () => {
  it('provides a unique 3-panel komiks epilogue for all fighters', () => {
    const titles = new Set<string>()
    const issues = new Set<string>()
    for (const fighter of roster) {
      const ep = getFighterEpilogue(fighter)
      expect(ep).toBe(fighterEpilogues[fighter])
      expect(ep.fighter).toBe(fighter)
      expect(ep.title.length).toBeGreaterThan(3)
      expect(ep.subtitle.length).toBeGreaterThan(3)
      expect(ep.homeStage).toBe(homeStageFor(fighter))
      expect(ep.panels).toHaveLength(3)
      for (const panel of ep.panels) {
        expect(panel.heading.length).toBeGreaterThan(2)
        expect(panel.caption.length).toBeGreaterThan(20)
      }
      expect(ep.panels[2].quote?.length ?? 0).toBeGreaterThan(10)
      titles.add(ep.title)
      issues.add(ep.issueNumber)
    }
    expect(titles.size).toBe(roster.length)
    expect(issues.size).toBe(roster.length)
  })
})

it.each(newcomers)('ends the story of %s at home with a signed issue number', name => {
  const issue = fighterEpilogues[name]
  expect(issue.homeStage).toBe(expansion[name].stage)
  expect(Number(issue.issueNumber)).toBe(16 + newcomers.indexOf(name))
  expect(issue.panels[2].quote).toBeTruthy()
})
