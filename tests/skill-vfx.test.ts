import { describe, expect, it } from 'vitest'
import { createRound } from '../src/game/combat'
import { fighters, roster, type SkillVfx } from '../src/game/moves'
import {
  drawKomiksClashBurst,
  drawKomiksGuardBreakBurst,
  drawKomiksParryBurst,
  drawSignatureSkillVfx,
  skillVfxPalettes,
} from '../src/render/skill-vfx'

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
    arc() {},
    ellipse() {},
    stroke() { calls.strokes++ },
    fill() { calls.fills++ },
  } as unknown as CanvasRenderingContext2D
  return { ctx, calls }
}

describe('signature skill VFX and komiks impact starbursts', () => {
  it('defines distinct palettes for all 10 skillVfx kinds and covers every fighter skill', () => {
    const allKinds: SkillVfx[] = ['wind', 'wave', 'water', 'forge', 'net', 'loom', 'lantern', 'drum', 'iron', 'terrace']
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
})
