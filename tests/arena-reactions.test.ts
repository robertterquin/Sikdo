import { describe, expect, it, vi } from 'vitest'
import { createRound, type Round } from '../src/game/combat'
import type { StageId } from '../src/game/stages'
import { updateAndDrawFighterDust } from '../src/render/fighter-motion'
import { updateAndDrawReactiveStageProps } from '../src/render/stage-motion'
import { stageReactionStyles } from '../src/render/stage-lighting'

vi.hoisted(() => vi.stubGlobal('Path2D', class { ellipse() {} }))

function render(round: Round, stage: StageId, dt = 1 / 60, reduced = false) {
  const marks = {
    save() {}, restore() {}, beginPath() {}, translate() {}, rotate() {},
    moveTo() {}, lineTo() {}, ellipse: vi.fn(), arc: vi.fn(), stroke: vi.fn(), fill: vi.fn(),
  }
  const ctx = marks as unknown as CanvasRenderingContext2D
  updateAndDrawReactiveStageProps(ctx, round, stage, dt, reduced)
  return marks
}

describe('arena surface reactions', () => {
  it.each([
    ['beacon', 'droplet'], ['saltpans', 'grain'], ['banyan', 'petal'],
    ['canyon', 'chaff'], ['canefield', 'chaff'],
  ] as const)('waits for touchdown before disturbing the %s floor', (stage, kind) => {
    const round = createRound('Ramon')
    round.player.lift = 2
    round.player.feedback = { kind: 'hit', heavy: true, ticks: 14 }
    expect(render(round, stage).fill).not.toHaveBeenCalled()
    round.player.lift = 0
    const landing = render(round, stage)
    expect(stageReactionStyles[stage].kind).toBe(kind)
    expect(landing.fill).toHaveBeenCalled()
    expect(landing.stroke).toHaveBeenCalledTimes(stage === 'beacon' ? 1 : 0)
    const paused = render(round, stage, 0)
    expect(paused.arc.mock.calls).toEqual(landing.arc.mock.calls)
    expect(paused.ellipse.mock.calls).toEqual(landing.ellipse.mock.calls)
    for (let i = 0; i < 24; i++) render(round, stage, .05)
    expect(render(round, stage).fill).not.toHaveBeenCalled()
  })

  it('clears a splash on stage change, restart, rewind and reduced effects', () => {
    const round = createRound('Nardo')
    round.elapsed = 18
    const splash = () => {
      round.player.feedback = { kind: 'hit', heavy: true, ticks: 12 }
      expect(render(round, 'beacon').stroke).toHaveBeenCalledOnce()
      round.player.feedback = null
    }
    splash()
    expect(render(round, 'canyon').fill).not.toHaveBeenCalled()
    splash()
    expect(render(createRound('Nardo'), 'beacon').stroke).not.toHaveBeenCalled()
    splash()
    round.elapsed = 0
    expect(render(round, 'beacon').stroke).not.toHaveBeenCalled()
    splash()
    expect(render(round, 'beacon', 0, true).fill).not.toHaveBeenCalled()
    expect(render(round, 'beacon').stroke).not.toHaveBeenCalled()
  })

  it('keeps dry scuffs off the wet terrace', () => {
    const round = createRound('Nardo')
    const ctx = render(round, 'beacon') as unknown as CanvasRenderingContext2D
    for (const stage of ['beacon', 'saltpans'] as const) {
      round.player.lift = 2
      updateAndDrawFighterDust(ctx, round, 0, false, stage)
      round.player.lift = 0
      updateAndDrawFighterDust(ctx, round, 1 / 60, false, stage)
      expect(ctx.stroke).toHaveBeenCalledTimes(stage === 'beacon' ? 0 : 1)
    }
  })
})
