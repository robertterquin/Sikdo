import { describe, expect, it } from 'vitest'
import { formatRoundCallout, getFaceoffBanter, getVictoryQuote } from '../src/game/banter'
import { roster } from '../src/game/moves'

describe('rival banter, victory quotes, and komiks round callouts', () => {
  it('provides distinct rival exchanges, mirror-match dialogue, and fallback lines across all 10 fighters', () => {
    const rival = getFaceoffBanter('Lira', 'Dangal')
    expect(rival[0]).toContain('Dangal')
    expect(rival[1]).toContain('pantalan')

    for (const name of roster) {
      const mirror = getFaceoffBanter(name, name)
      expect(mirror[0].length).toBeGreaterThan(8)
      expect(mirror[1].length).toBeGreaterThan(8)
      expect(mirror[0]).not.toBe(mirror[1])

      const quote = getVictoryQuote(name)
      expect(quote.length).toBeGreaterThan(12)
    }
  })

  it('formats English round numbers with HULING LABAN on decisive rounds', () => {
    const r1 = formatRoundCallout(1, false)
    expect(r1.title).toBe('ROUND 1')
    expect(r1.subtitle).toContain('Ready')

    const r2 = formatRoundCallout(2, false)
    expect(r2.title).toBe('ROUND 2')

    const final = formatRoundCallout(3, true)
    expect(final.title).toBe('HULING LABAN')
    expect(final.subtitle).toContain('Final round')
  })
})
