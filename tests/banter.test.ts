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

  it('formats standard and decisive round-start Filipino komiks callouts', () => {
    const r1 = formatRoundCallout(1, false)
    expect(r1.title).toBe('UNANG YUGTO')
    expect(r1.subtitle).toContain('Handa')

    const r2 = formatRoundCallout(2, false)
    expect(r2.title).toBe('IKALAWANG YUGTO')

    const final = formatRoundCallout(3, true)
    expect(final.title).toBe('HULING LABAN')
  })
})
