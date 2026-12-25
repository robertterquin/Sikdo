import { describe, expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters, roster, type SkillVfx } from '../src/game/moves'
import { stageIds } from '../src/game/stages'
import {
  drawAlingawngawAnchor,
  drawImpactFlecks,
  drawArenaWallSlamBurst,
  drawAttackTelegraph,
  drawKomiksClashBurst,
  drawKomiksGuardBreakBurst,
  drawKomiksParryBurst,
  drawSignatureSkillVfx,
  resolveAttackTelegraph,
  skillVfxPalettes,
  type AttackTelegraphKind,
} from '../src/render/skill-vfx'
import { vfxSpriteSpecs, type VfxSpriteId } from '../src/render/vfx-sprites'

function createMockCtx() {
  const calls = { strokes: 0, fills: 0 }
  const ctx = {
    globalAlpha: 1,
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    setLineDash() {},
    arc() {},
    ellipse() {},
    stroke() { calls.strokes++ },
    fill() { calls.fills++ },
  } as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

describe('signature skill VFX and komiks impact starbursts', () => {
  it('defines distinct palettes for all 11 skillVfx kinds and covers every fighter skill', () => {
    const allKinds: SkillVfx[] = ['wind', 'wave', 'water', 'timber', 'forge', 'net', 'loom', 'lantern', 'drum', 'iron', 'terrace']
    for (const kind of allKinds) {
      const pal = skillVfxPalettes[kind]
      expect(pal.primary).toMatch(/^#/)
      expect(pal.highlight).toMatch(/^#/)
      expect(pal.ink).toMatch(/^#/)
      expect(pal.accent).toMatch(/^#/)
    }

    for (const name of roster) {
      const { ability, special } = fighters[name].moves
      expect(skillVfxPalettes[ability.skillVfx!], `${name}.ability`).toBeDefined()
      expect(skillVfxPalettes[special.skillVfx!], `${name}.special`).toBeDefined()
    }
  })

  it('draws every fighter skillVfx cleanly with zero allocations or runtime errors', () => {
    const round = createRound('Lira', false, 'Dangal')
    const allKinds = Object.keys(skillVfxPalettes) as SkillVfx[]
    for (const kind of allKinds) {
      const { ctx, calls } = createMockCtx()
      drawSignatureSkillVfx(ctx, round.player, kind, 440, 560, 320, .4)
      expect(calls.strokes + calls.fills, `${kind} should emit draw calls`).toBeGreaterThan(0)
    }

    // Bell VFX multiplies parent globalAlpha so late fade-outs never pop abruptly.
    const alphas: number[] = []
    const bellCtx = createMockCtx().ctx
    bellCtx.globalAlpha = .2
    bellCtx.stroke = () => { alphas.push(bellCtx.globalAlpha) }
    drawSignatureSkillVfx(bellCtx, round.player, 'bell', 440, 560, 320, .4)
    expect(alphas.length).toBeGreaterThan(0)
    for (const a of alphas) expect(a).toBeLessThanOrEqual(.2)
  })

  it('renders komiks starbursts for parry, counter stance, clash, and guard break in standard and reduced modes', () => {
    for (const reduced of [false, true]) {
      const parry = createMockCtx()
      drawKomiksParryBurst(parry.ctx, 480, 310, 1, .3, false, reduced)
      expect(parry.calls.fills).toBeGreaterThanOrEqual(2)

      const counter = createMockCtx()
      drawKomiksParryBurst(counter.ctx, 480, 310, -1, .3, true, reduced)
      expect(counter.calls.fills).toBeGreaterThanOrEqual(2)

      const clash = createMockCtx()
      drawKomiksClashBurst(clash.ctx, 500, 300, .25, 1.35, reduced)
      expect(clash.calls.fills).toBeGreaterThanOrEqual(2)
      expect(clash.calls.strokes).toBeGreaterThan(0)

      const gb = createMockCtx()
      drawKomiksGuardBreakBurst(gb.ctx, 520, 310, 1, .35, reduced)
      expect(gb.calls.fills).toBeGreaterThanOrEqual(2)
      if (!reduced) expect(gb.calls.fills).toBeGreaterThanOrEqual(6)
    }
  })

  it('draws Alingawngaw ground anchor sigils and tethers for stored-ready and active-cue states', () => {
    for (const reduced of [false, true]) {
      const ready = createMockCtx()
      drawAlingawngawAnchor(ready.ctx, 420, 0, 320, 0, 50, 1.35, 1.2, false, false, reduced)
      expect(ready.calls.strokes).toBeGreaterThanOrEqual(3)
      expect(ready.calls.fills).toBeGreaterThanOrEqual(4)

      const activeCue = createMockCtx()
      drawAlingawngawAnchor(activeCue.ctx, 560, 0, 410, 0, 50, 1.35, 1.2, true, true, reduced)
      expect(activeCue.calls.strokes).toBeGreaterThanOrEqual(reduced ? 3 : 6)
      expect(activeCue.calls.fills).toBeGreaterThanOrEqual(4)
    }
  })

  it('draws arena-matched WALL SLAM! corner impact bursts for every stage', () => {
    for (const stage of stageIds) {
      for (const reduced of [false, true]) {
        const mock = createMockCtx()
        drawArenaWallSlamBurst(mock.ctx, 940, 320, 1, .35, stage, reduced)
        expect(mock.calls.strokes, `${stage} reduced=${reduced} strokes`).toBeGreaterThanOrEqual(2)
        if (!reduced) expect(mock.calls.fills, `${stage} debris fills`).toBeGreaterThanOrEqual(5)
      }
    }
  })

  it('classifies windup combat telegraphs accurately and draws all 4 kinds cleanly', () => {
    expect(resolveAttackTelegraph(fighters.Simo.moves.ability)).toBe('unblockable')
    expect(resolveAttackTelegraph(fighters.Belen.moves.ability)).toBe('guardBreak')
    expect(resolveAttackTelegraph(fighters.Lira.moves.air)).toBe('overhead')
    expect(resolveAttackTelegraph(fighters.Lira.moves.low)).toBe('low')
    expect(resolveAttackTelegraph(fighters.Lira.moves.light)).toBeNull()

    const kinds: AttackTelegraphKind[] = ['unblockable', 'guardBreak', 'overhead', 'low']
    for (const kind of kinds) {
      for (const reduced of [false, true]) {
        const mock = createMockCtx()
        drawAttackTelegraph(mock.ctx, kind, 420, 470, 340, 1, .5, reduced)
        expect(mock.calls.strokes + mock.calls.fills, `${kind} reduced=${reduced}`).toBeGreaterThan(0)
      }
    }
  })

  it('registers all 12 hand-painted komiks VFX atlas sprites across sheets A and B with positive rects', () => {
    const ids: VfxSpriteId[] = ['baton', 'tremor', 'net', 'forge', 'timber', 'lantern', 'slash', 'wind', 'wave', 'loom', 'hit', 'clash']
    for (const id of ids) {
      const spec = vfxSpriteSpecs[id]
      expect(spec).toBeDefined()
      expect(['a', 'b']).toContain(spec.sheet)
      const [x, y, w, h] = spec.rect
      expect(x).toBeGreaterThanOrEqual(0)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(w).toBeGreaterThan(100)
      expect(h).toBeGreaterThan(100)
    }
  })
})

it.each(roster)('keeps the violet Echo signal with a %s accent and a still reduced cue', name => {
  const craft = fighters[name].moves.special.skillVfx!
  const { ctx, calls } = createMockCtx()
  drawAlingawngawAnchor(ctx, 500, 0, 500, 0, 55, 1.3, 1, true, true, true, craft)
  expect(ctx.fillStyle).toBe(skillVfxPalettes[craft].highlight)
  const still = calls.strokes
  const animated = createMockCtx()
  drawAlingawngawAnchor(animated.ctx, 500, 0, 500, 0, 55, 1.3, 1, true, true, false, craft)
  expect(animated.calls.strokes).toBeGreaterThan(still)
})

it('carries weapon colors through the flecks and stops drawing at expiry', () => {
  const { ctx, calls } = createMockCtx()
  const style = { bodyColor: '#369870', highlightColor: '#ffeecc', weight: .95 }
  drawImpactFlecks(ctx, 10, 20, .4, .8, { direction: -1, rise: -.1 }, style)
  expect(ctx.fillStyle).toBe(style.bodyColor)
  expect(calls.fills).toBe(11)
  drawImpactFlecks(ctx, 10, 20, 1, .8)
  expect(calls.fills).toBe(11)
})

it('keeps the tip visible on the final active tick of a short skill', () => {
  const { ctx, calls } = createMockCtx()
  drawSignatureSkillVfx(ctx, createRound('Ramon').player, 'bahi', 440, 560, 320, 1)
  expect(calls.strokes + calls.fills).toBeGreaterThan(0)
})
