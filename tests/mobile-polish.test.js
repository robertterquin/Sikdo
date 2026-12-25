import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { stageIds } from '../src/game/stages'
import { drawStageForeground } from '../src/render/stage-motion'

vi.hoisted(() => {
  vi.stubGlobal('Path2D', class { ellipse() {} })
})
vi.mock('../src/render/motion-helpers', async (importOriginal) => {
  const helpers = await importOriginal()
  const sprite = () => ({})
  return { ...helpers, mistDawn: sprite, mistLight: sprite }
})

const css = readFileSync('src/styles/style.css', 'utf8')
const html = readFileSync('index.html', 'utf8')
const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
const sw = readFileSync('public/sw.js', 'utf8')

function countingContext() {
  let ops = 0
  const noop = () => { ops += 1 }
  const ctx = {
    save() {},
    restore() {},
    beginPath() {},
    moveTo: noop,
    lineTo: noop,
    stroke() {},
    arc: noop,
    ellipse: noop,
    fill() {},
    drawImage: noop,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
  }
  return { ctx, count: () => ops }
}

describe('mobile polish and performance guards', () => {
  it('avoids :has() selectors in style.css so live mobile HUD updates skip ancestor invalidation', () => {
    expect(css.length).toBeGreaterThan(1000)
    expect(css).not.toMatch(/:has\s*\(/)
    expect(css).toMatch(/--body:\s*[^;]+;/)
  })

  it('marks every select-bearing settings-row explicitly without relying on :has()', () => {
    const selectRowMatches = html.match(/class="[^"]*settings-row[^"]*"[^>]*>[\s\S]*?<select\b/g) ?? []
    expect(selectRowMatches.length).toBeGreaterThanOrEqual(8)
    for (const block of selectRowMatches) {
      expect(block).toContain('settings-row--select')
    }
  })

  it('enforces 44px minimum touch targets on mobile title, select, settings, and replay controls', () => {
    expect(css).toMatch(/\.title-stages button\s*\{[^}]*min-block-size:\s*44px/)
    expect(css).toMatch(/\.preview-moves-toggle\s*\{[^}]*min-block-size:\s*44px/)
    expect(css).toMatch(/\.preview-home button\s*\{[^}]*min-block-size:\s*44px/)
    expect(css).toMatch(/\[data-screen="title"\] \.round-actions > button \+ button\s*\{[^}]*min-height:\s*44px/)
    expect(css).toMatch(/\.settings-nav button\s*\{[^}]*min-block-size:\s*44px/)
    expect(css).toMatch(/\.replay-bar button\s*\{[^}]*min-block-size:\s*44px/)
  })

  it('keeps landscape pause menu, trials, countdown pads, and HUD clearance compact', () => {
    expect(css).toMatch(/\.touch-controls\[data-standby="true"\]\s*\{[^}]*opacity:/)
    expect(css).toMatch(/\.touch-stick-zone\s*\{[^}]*pointer-events:\s*auto/)
    expect(css).toMatch(/\.touch-stick\s*\{[^}]*border-radius:\s*50%/)
    expect(css).toMatch(/\.touch-btn\s*\{[^}]*border-radius:\s*50%/)
    expect(css).toMatch(/\.touch-btn::after\s*\{[^}]*inset:\s*-7px/)
    expect(css).toMatch(/\[data-screen="paused"\] \.round-actions\s*\{[^}]*grid-template-columns:\s*repeat\(2,/)
    expect(css).toMatch(/\[data-screen="paused"\]\[data-practice="true"\]\[data-touch-ui="true"\] #touch-trials\s*\{[^}]*grid-column:\s*2/)
    expect(css).toMatch(/\[data-screen="matchResult"\] \.round-card\s*\{[^}]*width:\s*min\(58vw,\s*440px\)/)
    expect(css).not.toMatch(/height:\s*100lvh/)
    expect(css).toMatch(/@media \(display-mode:\s*standalone\),\s*\(display-mode:\s*fullscreen\)\s*\{[\s\S]*?height:\s*100vh/)
    expect(css).toMatch(/\[data-touch-ui="true"\] \.scoreboard\s*\{[^}]*calc\(var\(--cutout\) \+ 64px\)/)
    expect(css).toMatch(/\[data-touch-ui="true"\] \.practice-quickbar #pq-echo,\s*\[data-touch-ui="true"\] \.practice-quickbar #pq-reset\s*\{[^}]*min-block-size:\s*44px/)
    expect(css).toMatch(/\[data-touch-ui="true"\]\[data-has-drill="true"\] \.practice-quickbar\s*\{\s*display:\s*none;\s*\}/)
    expect(html).toContain('id="touch-sukdulan"')
    expect(html).toContain('id="touch-confirm-fighter"')
    expect(html).toContain('aria-describedby="controls-hint"')
    expect(css).toMatch(/\.touch-sukdulan\s*\{[^}]*animation:\s*sukdulan-ready-pulse/)
    expect(css).toMatch(/summary:focus-visible/)
    expect(css).toMatch(/\.combat-callout\[data-kind="clash"\]/)
    expect(css).toMatch(/\.combat-callout\[data-kind="throwTech"\]/)
    expect(css).toMatch(/\.combat-callout\[data-kind="wallBounce"\]/)
    expect(css).toMatch(/\.preview-mastery\[data-mastered="true"\]::before/)
  })

  it('uses viewport-fit=cover, disables mobile dead-space zoom, and enables iOS PWA fullscreen', () => {
    expect(html.length).toBeGreaterThan(1000)
    expect(html).toContain('viewport-fit=cover')
    expect(html).toContain('maximum-scale=1.0')
    expect(html).toContain('user-scalable=no')
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"')
    expect(html).toContain('name="apple-mobile-web-app-status-bar-style" content="black-translucent"')
    expect(html).not.toMatch(/Pick one of 10 fighters/i)
    expect(manifest.display).toBe('fullscreen')
    expect(manifest.display_override).toEqual(['fullscreen', 'standalone'])
    expect(manifest.orientation).toBe('landscape')
    expect(manifest.icons.some(icon => icon.purpose === 'maskable')).toBe(true)
    expect(sw).toContain("request.mode === 'navigate'")
    expect(sw).toContain("'/assets/'")
    expect(sw).toContain("'/arena-thumbs/'")
    expect(sw).toContain('precacheAppShell')
    expect(sw).toContain('MAX_ASSET_ENTRIES')
    expect(sw).toContain('status: 504')
    expect(sw).not.toContain('cached || refreshed')
    expect(css).toMatch(/html,\s*body\s*\{[^}]*touch-action:\s*manipulation/)
    expect(css).toMatch(/#game-view\s*\{[^}]*position:\s*fixed/)
    expect(css).toMatch(/@media \(orientation:\s*landscape\) and \(max-height:\s*360px\)/)
  })

  it('reduces foreground weather draw operations in compact mobile mode across animated weather stages', () => {
    for (const stage of stageIds) {
      const desktop = countingContext()
      const mobile = countingContext()
      drawStageForeground(desktop.ctx, stage, 1.25, true, false)
      drawStageForeground(mobile.ctx, stage, 1.25, true, true)
      expect(mobile.count()).toBeGreaterThan(0)
      expect(mobile.count()).toBeLessThan(desktop.count())
    }
  })
})

it('uses the full replay toolbar width on desktop and groups six actions into two phone rows', () => {
  expect(css).toMatch(/\.replay-bar\s*\{[^}]*width: max-content/)
  expect(css).toMatch(/\.replay-bar\s*\{[^}]*display: grid;[^}]*grid-template-columns: 1fr 1fr 1\.3fr/)
})

it('keeps the landscape replay toolbar on one row outside the playfield', () => {
  expect(css).toMatch(/\[data-screen="replay"\] \.stage canvas\s*\{[^}]*height: calc\(100% - 58px - var\(--replay-bottom\)\)/)
  expect(css).toMatch(/\[data-screen="replay"\] \.replay-bar\s*\{[^}]*flex-wrap: nowrap/)
})
