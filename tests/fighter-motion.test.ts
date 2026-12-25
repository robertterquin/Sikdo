import { describe, expect, it, vi } from 'vitest'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { fighters, roster, type FighterName } from '../src/game/moves'
import { stageIds } from '../src/game/stages'
import { combatPose, computeFighterMotion, finishPose, impactCameraEmphasis, impactCameraShake, resetMotionSprings, selectKomiksImpactWord, stageFloorPaletteFor, stepSpring, updateAndDrawKomiksImpacts, weaponArcStyleFor } from '../src/render/fighter-motion'
import { techniqueFrameFor } from '../src/render/technique-frames'
import { drawKomiksFighter, drawKomiksShowcase, getMultiFrameClip, selectClipFrameIndex, signatureEffectPosition, signatureFrameFor, skillRig, spriteFor } from '../src/render/komiks'
import { computeMenuStance, ZERO_RIG } from '../src/render/fighter-motion'
import { refreshedSprites } from '../src/render/fighter-sprite-data'

describe('natural fighter kinematics & multi-frame clip playback', () => {
  it.each(roster)('plants %s in a ready stance and staggers the two menu feints', name => {
    for (const facing of [1, -1] as const) {
      const start = facing === 1 ? 0 : 2.4
      const stance = (time: number) => computeMenuStance(name, time, facing, false, true)
      const load = stance(start + .66)
      const advance = stance(start + .88)
      expect(advance.hipShiftX).toBeGreaterThan(load.hipShiftX)
      expect(advance.upperPitch).toBeGreaterThan(load.upperPitch)
      expect(advance.legSwing).toBe(0)
      const responseTime = start + 1.02
      const rival = facing === 1 ? -1 : 1
      const response = computeMenuStance(name, responseTime, rival, false, true)
      const solo = computeMenuStance(name, responseTime, rival, false, false)
      expect(response.hipShiftX).toBeLessThan(solo.hipShiftX)
      expect(response.kneeDrop).toBeGreaterThan(solo.kneeDrop)
    }
    const still = computeMenuStance(name, 0, 1, true, true)
    expect(still.kneeDrop).toBeGreaterThan(0)
    expect(still.upperPitch).toBeGreaterThan(0)
    expect(computeMenuStance(name, 3.28, -1, true, true)).toEqual(still)
  })

  it('keeps refreshed walk frames within their sheets at a consistent scale', () => {
    for (const name of ['Lira', 'Tala'] as const) {
      const walk = refreshedSprites.walk[name]
      expect(walk.frames).toHaveLength(6)
      for (const [left, top, right, bottom, pivot] of walk.frames) {
        expect(left).toBeGreaterThanOrEqual(0)
        expect(top).toBeGreaterThanOrEqual(0)
        expect(right).toBeLessThanOrEqual(walk.size[0])
        expect(bottom).toBeLessThanOrEqual(walk.size[1])
        expect(pivot).toBeGreaterThan(left)
        expect(pivot).toBeLessThan(right)
        expect((bottom - top) / walk.scaleHeight).toBeGreaterThan(.97)
        expect((bottom - top) / walk.scaleHeight).toBeLessThan(1.03)
      }
    }
    expect(refreshedSprites.walk.Tala.scaleHeight).toBeGreaterThan(800)
  })

  it.each(roster)('gives %s at least one dedicated signature windup and contact drawing', name => {
    const round = createRound(name)
    const id = fighters[name].moves.ability.signaturePose ? 'ability' : 'special'
    const move = fighters[name].moves[id]
    expect(move.signaturePose).toBeTruthy()
    stepRound(round, { ...idleInput, attack: 'ability', crouch: id === 'special' })
    if (move.vault) round.player.lift = move.vault.lift
    const windup = signatureFrameFor(round.player, 'windup')
    const contact = signatureFrameFor(round.player, 'strike')
    expect(windup).toBeDefined()
    expect(contact).toBeDefined()
    expect(contact?.frame).not.toBe(windup?.frame)
    expect(contact?.clip.url).toContain('signature')
  })

  it('renders Lira with a distinct low horizontal-baton guard', () => {
    vi.stubGlobal('Image', class {
      src = ''
      complete = true
      naturalWidth = 2172
      naturalHeight = 1024
    })
    const drawImage = vi.fn()
    const ctx = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, transform() {}, drawImage } as unknown as CanvasRenderingContext2D
    try {
      drawKomiksFighter(ctx, createRound('Lira').player, 'guard', false, 1, 0, 1, 1, 0)
      expect(drawImage.mock.calls[0][0].src).toContain('lira-signature-v2.webp')
      const [, left, top] = drawImage.mock.calls[0]
      const guard = refreshedSprites.signature.Lira.frames[2]
      expect(Math.abs(left - guard[0])).toBeLessThanOrEqual(3)
      expect(Math.abs(top - guard[1])).toBeLessThanOrEqual(3)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('keeps Lira walking at her standing body scale', () => {
    const walk = getMultiFrameClip('Lira', 'walk')!
    const meanHeight = walk.frames.reduce((sum, frame) => sum + frame[3] - frame[1], 0) / walk.frames.length
    expect(meanHeight / walk.scaleHeight!).toBeGreaterThan(.98)
    expect(meanHeight / walk.scaleHeight!).toBeLessThan(1.02)
    expect(Math.min(...walk.frames.map(frame => (frame[3] - frame[1]) / walk.scaleHeight!))).toBeGreaterThan(.93)
  })

  it('renders Lira standing from her high-resolution showcase', () => {
    vi.stubGlobal('Image', class {
      src = ''
      complete = true
      naturalWidth = 1000
      naturalHeight = 1400
    })
    const drawImage = vi.fn()
    const ctx = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, transform() {}, drawImage } as unknown as CanvasRenderingContext2D
    try {
      drawKomiksFighter(ctx, createRound('Lira').player, 'ready', false, 1, 0, 1, 1, 0)
      expect(drawImage).toHaveBeenCalled()
      expect(drawImage.mock.calls[0][0].src).toContain('lira-showcase.webp')
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.each([-.3, -.05, 0, .05, .3])('clips the torso at the leg boundary for pitch %s', pitch => {
    vi.stubGlobal('Image', class {
      src = ''
      complete = true
      naturalWidth = 1000
      naturalHeight = 1400
    })
    const rect = vi.fn()
    vi.stubGlobal('Path2D', class { rect = rect })
    const drawImage = vi.fn()
    const clip = vi.fn()
    const ctx = { save() {}, restore() {}, translate() {}, scale() {}, rotate() {}, drawImage, clip } as unknown as CanvasRenderingContext2D
    try {
      drawKomiksShowcase(ctx, createRound('Sela').player, 1, false, {
        ...ZERO_RIG, upperPitch: pitch, kneeDrop: 2, breathY: .5,
      })
      expect(clip).toHaveBeenCalledOnce()
      const [, top, , height] = rect.mock.calls[0]
      const firstLegTop = drawImage.mock.calls[0][6]
      expect(top + height).toBeCloseTo(firstLegTop, 8)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it.each(roster)('gives %s natural planted-foot knee flex and front-to-back weight transfer while standing', name => {
    const round = createRound(name)
    const a = computeFighterMotion(round.player, .05, 1, false, 0)
    const b = computeFighterMotion(round.player, .42, 1, false, 0)

    expect(a.pose).toBe('ready')
    // Upper body stays rigid (no accordion vertical scaling); legs flex cleanly over planted feet.
    expect(a.height).toBe(1)
    expect(a.width).toBe(1)
    expect(a.rig.kneeDrop).not.toBeCloseTo(b.rig.kneeDrop, 2)
    expect(a.rig.hipShiftX).not.toBeCloseTo(b.rig.hipShiftX, 2)
  })

  it('coils back on windup, snaps forward on active strike, and carries follow-through into recovery', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy

    for (let i = 0; i < Math.floor(move.startup * .5); i++) stepRound(round, idleInput)
    const windup = computeFighterMotion(round.player, 1, .5, false, 0)
    expect(windup.pose).toBe('windup')
    expect(windup.rig.hipShiftX).toBeLessThan(0)
    expect(windup.rig.upperPitch).toBeLessThan(0)

    while (round.player.attack && round.player.attack.age < move.startup) stepRound(round, idleInput)
    const active = computeFighterMotion(round.player, 1.2, .1, false, 0)
    expect(active.pose).toBe('strike')
    expect(active.rig.hipShiftX).toBeGreaterThan(0)
    expect(active.rig.upperPitch).toBeGreaterThan(0)

    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    const recover = computeFighterMotion(round.player, 1.4, .1, false, 0)
    expect(recover.pose).toBe('recover')
    expect(recover.rig.hipShiftX).toBeGreaterThan(0)
  })

  it('adds hitstop micro-vibration and torso snap-back on landed heavy hits', () => {
    const round = createRound('Simo')
    round.opponent.feedback = { kind: 'hit', ticks: 11, heavy: true }
    round.hitstop = 4

    const full = computeFighterMotion(round.opponent, 1, 1, false, round.hitstop)
    expect(full.pose).toBe('hurt')
    expect(Math.abs(full.hitShakeX)).toBeGreaterThan(2)
    expect(full.rig.upperPitch).toBeLessThan(-.05)

    const reduced = computeFighterMotion(round.opponent, 1, 1, true, round.hitstop)
    expect(reduced.hitShakeX).toBe(0)
    expect(Math.abs(reduced.rig.upperPitch)).toBeLessThan(Math.abs(full.rig.upperPitch))
  })

  it('distinguishes block brace recoil from parry forward deflection and triggers damped camera shake', () => {
    const round = createRound('Lira')
    round.player.guarding = true
    round.player.feedback = { kind: 'block', ticks: 10, heavy: true }
    const blocked = computeFighterMotion(round.player, 1, 1, false, 0)
    expect(blocked.pose).toBe('guard')
    expect(blocked.rig.hipShiftX).toBeLessThan(0)

    round.player.feedback = { kind: 'parry', ticks: 11, heavy: true }
    round.hitstop = 4
    const parried = computeFighterMotion(round.player, 1, 1, false, round.hitstop)
    expect(parried.pose).toBe('guard')
    expect(parried.rig.hipShiftX).toBeGreaterThan(0)

    const shake = impactCameraShake(round, false)
    expect(Math.hypot(shake.x, shake.y)).toBeGreaterThan(1)
    expect(impactCameraShake(round, true)).toEqual({ x: 0, y: 0 })
  })

  it('steps through time-driven idle loops and stride-synced forward/backward walk clips', () => {
    expect(selectClipFrameIndex(6, 'time', 8, 0, 0)).toBe(0)
    expect(selectClipFrameIndex(6, 'time', 8, .13, 0)).toBe(1)
    expect(selectClipFrameIndex(6, 'time', 8, .75, 0)).toBe(0)

    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, false)).toBe(0)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 48, 0, false)).toBe(3)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 0, 0, true)).toBe(0)
    expect(selectClipFrameIndex(6, 'stride', 96, 0, 16, 0, true)).toBe(5)
  })

  it('smooths rapid state transitions via critically-damped inertia springs without overshoot', () => {
    const ch = { value: 0, velocity: 0 }
    let prev = 0
    for (let i = 0; i < 30; i++) {
      const next = stepSpring(ch, 10, 20, 1 / 60)
      expect(next).toBeGreaterThanOrEqual(prev)
      expect(next).toBeLessThanOrEqual(10.001)
      prev = next
    }
    expect(ch.value).toBeGreaterThan(9.5)

    // Continuous 60 Hz facing flip triggers smooth turn-pivot foreshortening then recovers cleanly
    resetMotionSprings()
    const round = createRound('Lira')
    const beforeTurn = computeFighterMotion(round.player, 1.0, 1, false, 0, 0, 'turn-test', 1 / 60)
    expect(beforeTurn.rig.turnScaleX).toBe(1)

    round.player.facing = -1
    const midTurn = computeFighterMotion(round.player, 1.0 + 3 / 60, 1, false, 0, 0, 'turn-test', 3 / 60)
    expect(midTurn.rig.turnScaleX).toBeLessThan(.95)

    const settled = computeFighterMotion(round.player, 1.0 + 12 / 60, 1, false, 0, 0, 'turn-test', 9 / 60)
    expect(settled.rig.turnScaleX).toBeCloseTo(1, 2)
  })

  it('holds strike follow-through during early recovery and shows guard/jump poses for counter-stance & vaults', () => {
    const round = createRound('Dangal')
    stepRound(round, { ...idleInput, attack: 'heavy' })
    const move = fighters.Dangal.moves.heavy
    while (round.player.attack && round.player.attack.age < move.startup + move.active) stepRound(round, idleInput)
    expect(spriteFor(round.player, 'recover')).toBe('strike-overhead')
    for (let i = 0; i < Math.ceil(move.recovery * .35); i++) stepRound(round, idleInput)
    expect(spriteFor(round.player, 'recover')).toBe('guard')
    for (let i = 0; i < Math.ceil(move.recovery * .28); i++) stepRound(round, idleInput)
    expect(spriteFor(round.player, 'recover')).toBe('ready')

    // Mina's counter stance displays guard pose during active counter window
    const minaRound = createRound('Mina')
    stepRound(minaRound, { ...idleInput, attack: 'ability' })
    stepRound(minaRound, idleInput)
    expect(spriteFor(minaRound.player, 'windup')).toBe('guard')

    // Tala's vaulting Laktaw-Hagdan shows jump pose while soaring in mid-air
    const talaRound = createRound('Tala')
    stepRound(talaRound, { ...idleInput, attack: 'ability' })
    for (let i = 0; i < 6; i++) stepRound(talaRound, idleInput)
    expect(talaRound.player.lift).toBeGreaterThan(22)
    expect(spriteFor(talaRound.player, 'windup')).toBe('jump')
  })

  it.each(roster)('brings %s through a planted crouch after a low strike', name => {
    const round = createRound(name)
    const move = fighters[name].moves.low
    stepRound(round, { ...idleInput, crouch: true, attack: 'light' })
    for (let tick = 0; tick < move.startup + move.active; tick++) stepRound(round, idleInput)
    expect(spriteFor(round.player, 'recover')).toBe('strike-low')
    for (let tick = 0; tick < Math.ceil(move.recovery * .35); tick++) stepRound(round, idleInput)
    expect(spriteFor(round.player, 'recover')).toBe('crouch')
  })

  it.each(['ability', 'special'] as const)('draws Tala’s %s airborne preparation, contact, and planted landing', id => {
    const round = createRound('Tala')
    const move = fighters.Tala.moves[id]
    stepRound(round, { ...idleInput, attack: 'ability', crouch: id === 'special' })
    expect(signatureFrameFor(round.player, 'windup')).toBeUndefined()

    for (let tick = 0; tick < 6; tick++) stepRound(round, idleInput)
    const prepare = signatureFrameFor(round.player, 'windup')
    expect(prepare?.frame).toBe(prepare?.clip.windup)
    expect(prepare).toBeDefined()

    for (let tick = 6; tick < move.startup; tick++) stepRound(round, idleInput)
    const contact = signatureFrameFor(round.player, 'strike')
    expect(contact?.frame).toBe(prepare?.clip.contact)
    expect(contact?.frame).not.toBe(prepare?.frame)

    for (let tick = 0; tick < move.active; tick++) stepRound(round, idleInput)
    expect(round.player.lift).toBe(0)
    expect(signatureFrameFor(round.player, 'recover')).toBeUndefined()
    expect(spriteFor(round.player, 'recover')).toBe('crouch')
  })

  it('keeps the dive contact cel when Tala uses the faster airborne variant', () => {
    const round = createRound('Tala')
    stepRound(round, { ...idleInput, jump: true })
    for (let tick = 0; tick < 12; tick++) stepRound(round, idleInput)
    stepRound(round, { ...idleInput, attack: 'ability' })
    const prepare = signatureFrameFor(round.player, 'windup')
    for (let tick = 0; tick < fighters.Tala.moves.ability.airStartup!; tick++) stepRound(round, idleInput)
    expect(prepare).toBeDefined()
    expect(signatureFrameFor(round.player, 'strike')?.frame).toBe(prepare?.clip.contact)
  })

  it.each([
    ['Aris', 'special'],
    ['Kiko', 'ability'],
  ] as const)('gives %s’s %s dedicated preparation and contact cels', (name, id) => {
    const round = createRound(name)
    const move = fighters[name].moves[id]
    stepRound(round, { ...idleInput, attack: 'ability', crouch: id === 'special' })
    const prepare = signatureFrameFor(round.player, 'windup')
    expect(prepare).toBeDefined()

    for (let tick = 0; tick < move.startup; tick++) stepRound(round, idleInput)
    expect(signatureFrameFor(round.player, 'strike')?.frame).toBe(prepare?.clip.contact)
    expect(prepare?.clip.contact).not.toBe(prepare?.frame)

    for (let tick = 0; tick < move.active; tick++) stepRound(round, idleInput)
    expect(signatureFrameFor(round.player, 'recover')?.frame).toBe(prepare?.clip.contact)
    for (let tick = 0; tick < Math.ceil(move.recovery * .35); tick++) stepRound(round, idleInput)
    expect(signatureFrameFor(round.player, 'recover')).toBeUndefined()
  })

  it('mirrors the lantern glow around Aris without changing its height', () => {
    const round = createRound('Aris')
    stepRound(round, { ...idleInput, attack: 'ability', crouch: true })
    const right = signatureEffectPosition(round.player, 1.35)!
    const left = signatureEffectPosition({ ...round.player, facing: -1 }, 1.35)!
    expect(right.x).toBeGreaterThan(round.player.x)
    expect(left.x).toBeCloseTo(2 * round.player.x - right.x)
    expect(left.y).toBe(right.y)
  })

  it.each([...roster.map(name => [name, false] as const), ['Aris', true] as const])(
    'shows %s a separate contact pose for anti-air (special: %s)', (name, special) => {
      const round = createRound(name)
      const move = fighters[name].moves[special ? 'special' : 'antiAir']
      stepRound(round, { ...idleInput, crouch: true, attack: special ? 'ability' : 'heavy' })
      expect(spriteFor(round.player, 'windup')).toBe('windup-overhead')
      for (let tick = 0; tick < move.startup; tick++) stepRound(round, idleInput)
      const contact = spriteFor(round.player, 'strike')
      expect(contact).toMatch(/^strike-/)
      expect(computeFighterMotion(round.player, 1, 1, false, 0).liftOffset).toBe(0)
      for (let tick = 0; tick < move.active; tick++) stepRound(round, idleInput)
      expect(spriteFor(round.player, 'recover')).toBe(contact)
    },
  )

  it('articulates grounded skill cels with clamped body drive while keeping vaults and throws unbent', () => {
    const sampleRig = { hipShiftX: 10, kneeDrop: 8, upperPitch: .08, legSwing: 5, breathY: 1, turnScaleX: .9 }
    const grounded = createRound('Dangal')
    stepRound(grounded, { ...idleInput, attack: 'ability' })
    const gRig = skillRig(grounded.player, sampleRig)
    expect(gRig.hipShiftX).toBeCloseTo(5.2)
    expect(gRig.kneeDrop).toBeCloseTo(3.84)
    expect(gRig.upperPitch).toBeCloseTo(.044)
    expect(gRig.legSwing).toBe(0)
    expect(gRig.turnScaleX).toBe(.9)

    const vault = createRound('Tala')
    stepRound(vault, { ...idleInput, attack: 'ability' })
    expect(skillRig(vault.player, sampleRig)).toEqual({ ...ZERO_RIG, turnScaleX: .9 })

    const throwMove = createRound('Simo')
    stepRound(throwMove, { ...idleInput, attack: 'ability' })
    expect(skillRig(throwMove.player, sampleRig)).toEqual({ ...ZERO_RIG, turnScaleX: .9 })
  })

  it('articulates continuous lower-leg stride swing while walking and locks feet when standing still', () => {
    resetMotionSprings()
    const round = createRound('Sela')
    const standing = computeFighterMotion(round.player, 2.0, 1, false, 0, 0, 'walk-test', 1 / 60)
    expect(standing.rig.legSwing).toBe(0)

    for (let i = 0; i < 12; i++) stepRound(round, { ...idleInput, move: 1 })
    const walking = computeFighterMotion(round.player, 2.5, 1, false, 0, 0, 'walk-test', 1 / 60)
    expect(Math.abs(walking.rig.legSwing ?? 0)).toBeGreaterThan(0.5)
  })

  it('uses unified spring-damped standing idle and valid walk strips across the full roster', () => {
    for (const name of roster) {
      expect(getMultiFrameClip(name, 'idle'), `${name} should use unified spring stance idle`).toBeUndefined()
    }

    const walkFighters: Array<[FighterName, number]> = [
      ['Lira', 6],
      ['Dangal', 6],
      ['Sela', 6],
      ['Simo', 6],
      ['Ines', 6],
      ['Belen', 6],
      ['Kiko', 6],
      ['Mina', 6],
      ['Aris', 6],
      ['Tala', 6],
      ['Tomas', 6],
      ['Dalisay', 6],
      ['Nardo', 6],
      ['Pilar', 6],
      ['Ramon', 6],
    ]
    for (const [name, expectedFrames] of walkFighters) {
      const walk = getMultiFrameClip(name, 'walk')
      expect(walk, `${name} walk clip`).toBeDefined()
      expect(walk!.url).toBeTruthy()
      expect(walk!.mode).toBe('stride')
      expect(walk!.rate).toBe(fighters[name].strideLength * 2)
      expect(walk!.frames.length).toBe(expectedFrames)
      expect(walk!.scaleHeight).toBeGreaterThan(300)
      for (const [x, y, right, bottom, footCenter] of walk!.frames) {
        expect(right).toBeGreaterThan(x)
        expect(bottom).toBeGreaterThan(y)
        expect(footCenter).toBeGreaterThan(x)
        expect(footCenter).toBeLessThan(right)
      }
    }
  })

  it('selects authentic Filipino komiks onomatopoeia words for impactful combat events', () => {
    expect(selectKomiksImpactWord('block', 'clash', true, 'Lira')?.text).toBe('PINGKIAN!')
    expect(selectKomiksImpactWord('block', 'throwTech', true, 'Simo')?.text).toBe('KAWALA!')
    expect(selectKomiksImpactWord('hit', 'wallBounce', true, 'Simo')?.text).toBe('BLAG!')
    expect(selectKomiksImpactWord('block', 'guardBreak', true, 'Belen')?.text).toBe('BASAG!')
    expect(selectKomiksImpactWord('parry', undefined, true, 'Lira')?.text).toBe('KLANG!')
    expect(selectKomiksImpactWord('block', 'armor', true, 'Dangal')?.text).toBe('TIGAS!')
    expect(selectKomiksImpactWord('hit', undefined, true, 'Lira')?.text).toBe('PAK!')
    expect(selectKomiksImpactWord('hit', undefined, true, 'Dangal')?.text).toBe('TUG!')
    // Quiet light pokes and normal blocks stay clutter-free
    expect(selectKomiksImpactWord('hit', undefined, false, 'Lira')).toBeNull()
    expect(selectKomiksImpactWord('block', undefined, false, 'Lira')).toBeNull()
  })

  it('assigns weapon-material strike arc palettes and weights across the full roster', () => {
    for (const name of roster) {
      const style = weaponArcStyleFor(name)
      expect(style.bodyColor).toMatch(/^#[0-9a-f]{6}$/i)
      expect(style.highlightColor).toMatch(/^#[0-9a-f]{6}$/i)
      expect(style.weight).toBeGreaterThanOrEqual(.8)
      expect(style.weight).toBeLessThanOrEqual(1.3)
    }
    expect(weaponArcStyleFor('Belen').weight).toBeGreaterThan(weaponArcStyleFor('Mina').weight)
  })

  it('defines stage-matched floor dust and scuff palettes for every arena', () => {
    for (const id of stageIds) {
      const palette = stageFloorPaletteFor(id)
      expect(palette.dustPrimary).toMatch(/^\d+,\d+,\d+$/)
      expect(palette.dustSecondary).toMatch(/^\d+,\d+,\d+$/)
      expect(palette.scuffRgb).toMatch(/^\d+,\d+,\d+$/)
    }
    expect(stageFloorPaletteFor('harbor').scuffRgb).not.toBe(stageFloorPaletteFor('mill').scuffRgb)
  })

  it('produces mid-fight camera emphasis and shake on clash, parry, guard break, and echo cue', () => {
    const round = createRound('Lira', false, 'Dangal')
    expect(impactCameraEmphasis(round, false)).toBeNull()

    // Clash (Pingkian)
    round.clash = { x: 500, y: 260, ticks: 14 }
    const clashEm = impactCameraEmphasis(round, false)
    expect(clashEm?.kind).toBe('clash')
    expect(clashEm!.zoomBoost).toBeGreaterThan(.03)
    expect(impactCameraEmphasis(round, true)).toBeNull()
    const clashShake = impactCameraShake(round, false)
    expect(Math.hypot(clashShake.x, clashShake.y)).toBeGreaterThan(0)
    round.clash = null

    // Perfect Parry (Salag)
    round.player.feedback = { kind: 'parry', ticks: 12, heavy: true }
    expect(impactCameraEmphasis(round, false)?.kind).toBe('parry')
    round.player.feedback = null

    // Guard Break
    round.opponent.feedback = { kind: 'block', ticks: 14, heavy: true, trait: 'guardBreak' }
    expect(impactCameraEmphasis(round, false)?.kind).toBe('guardBreak')
    round.opponent.feedback = null

    // Alingawngaw Echo summon cue
    round.player.echo = {
      move: fighters.Lira.moves.heavy,
      x: 420,
      facing: 1,
      age: -4,
      contact: null,
      comboQueued: false,
    }
    const echoEm = impactCameraEmphasis(round, false)
    expect(echoEm?.kind).toBe('echo')
    expect(echoEm!.zoomBoost).toBeGreaterThan(0)
  })
})

it('prints a single impact word for a close counter in either direction', () => {
  const round = createRound('Aris', false, 'Lira')
  const strokeText = vi.fn()
  const ctx = {
    save() {}, restore() {}, scale() {}, rotate() {}, fillText() {}, strokeText, translate() {},
  } as unknown as CanvasRenderingContext2D
  for (const [guard, target] of [[round.player, round.opponent], [round.opponent, round.player]]) {
    guard.feedback = { kind: 'parry', trait: 'counterStance', heavy: true, ticks: 14 }
    target.feedback = { kind: 'hit', trait: 'counterHit', heavy: true, ticks: 14 }
    updateAndDrawKomiksImpacts(ctx, round, .016, false)
    expect(strokeText.mock.calls.map(call => call[0])).toEqual(['PAK!'])
    updateAndDrawKomiksImpacts(ctx, round, .016, true)
    strokeText.mockClear()
  }
})

it('keeps knockout lettering clear of the final hit and cornered faces', () => {
  const round = createRound('Lira')
  round.player.x = 810
  round.opponent.x = 925
  round.opponent.health = 0
  round.opponent.feedback = { kind: 'hit', heavy: true, ticks: 12 }
  round.result = { winner: 'Lira', reason: 'knockout' }
  const strokeText = vi.fn()
  const translate = vi.fn()
  const ctx = {
    save() {}, restore() {}, scale() {}, rotate() {}, fillText() {}, strokeText, translate,
  } as unknown as CanvasRenderingContext2D
  updateAndDrawKomiksImpacts(ctx, round, .016, false)
  expect(strokeText.mock.calls.map(call => call[0])).toEqual(['BAGSAK!'])
  expect(translate.mock.calls[0][0]).toBeLessThan(round.player.x - 70)
  updateAndDrawKomiksImpacts(ctx, round, .016, true)
})

it('keeps guard-broken, late-hitstun, and armor-KO fighters in hurt pose rather than calm ready', () => {
  const round = createRound('Belen', false, 'Simo')
  // Guard break stagger
  round.opponent.stun = 24
  round.opponent.guardStun = false
  round.opponent.feedback = { kind: 'block', ticks: 14, heavy: true, trait: 'guardBreak' }
  expect(combatPose(round.opponent)).toBe('hurt')
  // Late hitstun after 12-tick feedback has expired
  round.opponent.feedback = null
  round.opponent.stun = 6
  expect(combatPose(round.opponent)).toBe('hurt')
  // Super Armor KO collapses cleanly into hurt pose
  round.opponent.health = 0
  round.opponent.stun = 0
  round.opponent.attack = { move: fighters.Simo.moves.special, x: 500, facing: -1, age: 12, contact: null, comboQueued: false }
  round.opponent.feedback = { kind: 'block', ticks: 12, heavy: true, trait: 'armor' }
  expect(combatPose(round.opponent)).toBe('hurt')
  expect(finishPose(round.opponent, .5).attack).toBeNull()
})

it('keeps Dangal anti-air rising and eliminates frame gaps on Belen, Aris, Pilar, Simo, and Sela skills', () => {
  const dangal = createRound('Dangal').player
  dangal.attack = { move: fighters.Dangal.moves.antiAir, x: 400, facing: 1, age: fighters.Dangal.moves.antiAir.startup, contact: null, comboQueued: false }
  expect(spriteFor(dangal, 'strike')).toBe('strike-mid')

  const belen = createRound('Belen').player
  const slam = fighters.Belen.moves.ability
  belen.attack = { move: slam, x: 400, facing: 1, age: slam.startup + slam.active + 6, contact: 'hit', comboQueued: false }
  expect(techniqueFrameFor(belen, 'recover')).toBeDefined()

  const aris = createRound('Aris').player
  const ronda = fighters.Aris.moves.ability
  aris.attack = { move: ronda, x: 400, facing: 1, age: ronda.startup - 2, contact: null, comboQueued: false }
  expect(techniqueFrameFor(aris, 'windup')).toBeDefined()

  const simo = createRound('Simo').player
  const grab = fighters.Simo.moves.ability
  simo.attack = { move: grab, x: 400, facing: 1, age: grab.startup + grab.active + 2, contact: null, comboQueued: false }
  expect(spriteFor(simo, 'recover')).toBe('guard')

  const sela = createRound('Sela').player
  const slide = fighters.Sela.moves.ability
  sela.attack = { move: slide, x: 400, facing: 1, age: slide.startup + slide.active + 12, contact: 'hit', comboQueued: false }
  expect(techniqueFrameFor(sela, 'recover')).toBeDefined()

  const thrown = createRound('Simo').opponent
  thrown.thrown = { speed: 12, ticks: 6, arc: 82 }
  thrown.feedback = { kind: 'hit', ticks: 10, heavy: true }
  const thrownMotion = computeFighterMotion(thrown, 1, 0, false, 0)
  expect(thrownMotion.rig.hipShiftX).toBe(0)
  expect(thrownMotion.rig.kneeDrop).toBe(0)
  expect(thrownMotion.rig.upperPitch).toBe(0)
})
