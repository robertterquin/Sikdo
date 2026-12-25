import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  DUEL_RHYTHM_STEPS,
  duelRhythmIntervalMs,
  duelRhythmStep,
  FightAudio,
  followSound,
  skillSoundState,
  isDecisiveRound,
  stageFootstepAcoustics,
  TENSION_PATTERN_STEPS,
  tensionPatternStep,
  tensionStepIntervalMs,
  weaponAudioProfiles,
} from '../src/audio/audio'
import { createRound, idleInput, stepRound } from '../src/game/combat'
import { createMatch } from '../src/game/match'
import { roster } from '../src/game/moves'
import { stageIds } from '../src/game/stages'

describe('per-fighter weapon audio profiles', () => {
  it('assigns a unique weapon timbre to every fighter on the roster', () => {
    const timbres = roster.map(name => weaponAudioProfiles[name].timbre)
    expect(new Set(timbres).size).toBe(roster.length)
    expect(weaponAudioProfiles.Lira.timbre).toBe('rattan')
    expect(weaponAudioProfiles.Dangal.timbre).toBe('staff')
    expect(weaponAudioProfiles.Sela.timbre).toBe('mallet')
    expect(weaponAudioProfiles.Simo.timbre).toBe('barehand')
    expect(weaponAudioProfiles.Ines.timbre).toBe('drum')
    expect(weaponAudioProfiles.Belen.timbre).toBe('hammer')
    expect(weaponAudioProfiles.Kiko.timbre).toBe('paddle')
    expect(weaponAudioProfiles.Mina.timbre).toBe('shuttle')
    expect(weaponAudioProfiles.Aris.timbre).toBe('baton')
    expect(weaponAudioProfiles.Tala.timbre).toBe('pole')
  })

  it('gives distinct acoustic characteristics matching each weapon', () => {
    // Rattan crack is higher-frequency and sharper Q than heavy staff thud
    expect(weaponAudioProfiles.Lira.lightHit.burstFreq).toBeGreaterThan(weaponAudioProfiles.Dangal.lightHit.burstFreq * 2)
    expect(weaponAudioProfiles.Lira.lightHit.burstQ).toBeGreaterThan(weaponAudioProfiles.Dangal.lightHit.burstQ)

    // Heavy staff and barehand drop deeper in pitch than rattan or mallet
    expect(weaponAudioProfiles.Dangal.heavyHit.toneTo).toBeLessThan(60)
    expect(weaponAudioProfiles.Simo.heavyHit.toneTo).toBeLessThan(50)

    // Ines's procession drum has the longest resonant heavy hit decay
    const heavyDurations = roster.map(name => weaponAudioProfiles[name].heavyHit.toneDuration)
    expect(weaponAudioProfiles.Ines.heavyHit.toneDuration).toBe(Math.max(...heavyDurations))

    // Heavy hits sustain longer and louder than light hits for every fighter
    for (const name of roster) {
      const profile = weaponAudioProfiles[name]
      expect(profile.heavyHit.toneDuration).toBeGreaterThan(profile.lightHit.toneDuration)
      expect(profile.heavyHit.toneVolume).toBeGreaterThan(profile.lightHit.toneVolume)
    }
  })
})

describe('decisive final-round tension percussion', () => {
  it('triggers only on 1-1 decisive rounds in normal matches or match point in Arcade Final Bout', () => {
    expect(isDecisiveRound(null)).toBe(false)

    const match = createMatch('Lira', 'Dangal')
    expect(isDecisiveRound(match, false)).toBe(false)
    expect(isDecisiveRound(match, true)).toBe(false)

    match.wins.Lira = 1
    expect(isDecisiveRound(match, false)).toBe(false)
    expect(isDecisiveRound(match, true)).toBe(true)

    match.wins.Dangal = 1
    expect(isDecisiveRound(match, false)).toBe(true)
    expect(isDecisiveRound(match, true)).toBe(true)

    match.status = 'betweenRounds'
    expect(isDecisiveRound(match, false)).toBe(false)
  })

  it('builds a restrained 8-step drum-and-stick cycle that quickens when urgent', () => {
    expect(tensionStepIntervalMs(true)).toBeLessThan(tensionStepIntervalMs(false))

    const baseBeats = Array.from({ length: TENSION_PATTERN_STEPS }, (_, i) => tensionPatternStep(i, false))
    const urgentBeats = Array.from({ length: TENSION_PATTERN_STEPS }, (_, i) => tensionPatternStep(i, true))

    // Downbeat is a low drum pulse; urgent mode adds the step-7 anticipation tap
    expect(baseBeats[0][0]?.kind).toBe('drum')
    expect(baseBeats[7]).toHaveLength(0)
    expect(urgentBeats[7][0]?.kind).toBe('stick')

    // All tension beats stay subtle so they never overpower weapon impacts
    for (const beat of urgentBeats.flat()) {
      expect(beat.volume).toBeLessThan(0.08)
    }
  })

  it('builds a subtle 16-step kulintang, agong, and dabakan duel rhythm per arena', () => {
    for (const id of stageIds) {
      expect(duelRhythmIntervalMs(id, true)).toBeLessThan(duelRhythmIntervalMs(id, false))
      const notes = Array.from({ length: DUEL_RHYTHM_STEPS }, (_, i) => duelRhythmStep(id, i, true)).flat()
      expect(notes.some(n => n.kind === 'gong')).toBe(true)
      expect(notes.some(n => n.kind === 'agong')).toBe(true)
      expect(notes.some(n => n.kind === 'dabakan')).toBe(true)
      for (const note of notes) {
        expect(note.volume).toBeLessThan(0.05)
      }
    }
  })

  it('defines stage-matched footstep acoustics across all arenas', () => {
    for (const id of stageIds) {
      const ac = stageFootstepAcoustics[id]
      expect(ac.freqScale).toBeGreaterThan(0.5)
    }
    expect(stageFootstepAcoustics.canyon.surface).toBe('timber')
    expect(stageFootstepAcoustics.beacon.splashFreq).toBeGreaterThan(2000)
    expect(stageFootstepAcoustics.harbor.surface).toBe('wetStone')
    expect(stageFootstepAcoustics.harbor.splashFreq).toBeGreaterThan(2000)
    expect(stageFootstepAcoustics.market.surface).toBe('wetStone')
    expect(stageFootstepAcoustics.terraces.surface).toBe('earth')
    expect(stageFootstepAcoustics.terraces.splashFreq).toBeUndefined()
  })
})

describe('FightAudio iOS WebKit resume lifecycle', () => {
  const originalWindow = globalThis.window

  afterEach(() => {
    vi.restoreAllMocks()
    if (originalWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window
    } else {
      Object.defineProperty(globalThis, 'window', { value: originalWindow, configurable: true, writable: true })
    }
  })

  function installMockAudioContext(initialState = 'suspended', rate = 48000) {
    const instances: Array<{ state: string; resume: ReturnType<typeof vi.fn> }> = []
    class MockAudioContext {
      state = initialState
      sampleRate = rate
      currentTime = 0
      destination = {}
      resume = vi.fn(async () => {
        this.state = 'running'
      })
      constructor() {
        instances.push(this)
      }
      createBuffer(_channels: number, length: number, sampleRate: number) {
        if (length < 1 || sampleRate <= 0) throw new RangeError('Invalid audio buffer')
        const data = new Float32Array(length)
        return { getChannelData: () => data }
      }
      createBufferSource() {
        const node = {
          buffer: null as unknown,
          loop: false,
          connect: (target: unknown) => target,
          start: () => {},
        }
        return node
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { value: 0, setTargetAtTime: () => {} },
          connect: (target: unknown) => target,
        }
      }
      createGain() {
        return {
          gain: { value: 0, setTargetAtTime: () => {} },
          connect: (target: unknown) => target,
        }
      }
    }
    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: MockAudioContext,
        setInterval: globalThis.setInterval.bind(globalThis),
        clearInterval: globalThis.clearInterval.bind(globalThis),
      },
      configurable: true,
      writable: true,
    })
    return instances
  }

  it('can unlock effects even if the output sample rate is initially zero', () => {
    const instances = installMockAudioContext('suspended', 0)
    const audio = new FightAudio()
    audio.ensureRunning()
    expect(instances[0].resume).toHaveBeenCalledOnce()
  })

  it('recovers from suspended, iOS interrupted, and closed states without redundant resumes', () => {
    const instances = installMockAudioContext('suspended')
    const fightAudio = new FightAudio()

    // Before the first user gesture, foreground recovery does not construct a context.
    fightAudio.resumeIfCreated()
    expect(instances).toHaveLength(0)

    // First gesture unlocks and resumes suspended context.
    fightAudio.ensureRunning()
    expect(instances).toHaveLength(1)
    expect(instances[0].resume).toHaveBeenCalledTimes(1)

    // Already running: ensureRunning is a fast no-op.
    instances[0].state = 'running'
    fightAudio.ensureRunning()
    expect(instances[0].resume).toHaveBeenCalledTimes(1)

    // iOS Safari puts AudioContext into "interrupted" after screen lock or app switch.
    instances[0].state = 'interrupted'
    fightAudio.resumeIfCreated()
    expect(instances[0].resume).toHaveBeenCalledTimes(2)

    // Closed context is recreated on the next gesture.
    instances[0].state = 'closed'
    fightAudio.ensureRunning()
    expect(instances).toHaveLength(2)
    expect(instances[1].resume).toHaveBeenCalledTimes(1)
  })

  it('routes through a master limiter, decorrelates noise offsets, flushes first-tap SFX, and layers live tension percussion', async () => {
    const startOffsets: number[] = []
    let compressorCreated = false
    let tensionTarget = 0
    let gainCount = 0
    class RichMockAudioContext {
      state = 'suspended'
      sampleRate = 48000
      currentTime = 0
      destination = {}
      resume = vi.fn(async () => {
        this.state = 'running'
      })
      createDynamicsCompressor() {
        compressorCreated = true
        return {
          threshold: { value: 0 }, knee: { value: 0 }, ratio: { value: 0 },
          attack: { value: 0 }, release: { value: 0 },
          connect: (target: unknown) => target,
        }
      }
      createBuffer(_ch: number, length: number, rate: number) {
        return { duration: length / rate, getChannelData: () => new Float32Array(length) }
      }
      createBufferSource() {
        return {
          buffer: null as unknown,
          loop: false,
          connect: (target: unknown) => target,
          start: (_when?: number, offset?: number) => {
            if (typeof offset === 'number') startOffsets.push(offset)
          },
        }
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
          connect: (target: unknown) => target,
          start: () => {},
          stop: () => {},
        }
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { value: 0, setTargetAtTime: () => {} },
          Q: { value: 1 },
          connect: (target: unknown) => target,
        }
      }
      createGain() {
        const idx = gainCount++
        return {
          gain: {
            value: 0,
            setValueAtTime: () => {},
            exponentialRampToValueAtTime: () => {},
            setTargetAtTime: (v: number) => { if (idx === 1) tensionTarget = v },
          },
          connect: (target: unknown) => target,
        }
      }
    }
    Object.defineProperty(globalThis, 'window', {
      value: {
        AudioContext: RichMockAudioContext,
        setInterval: globalThis.setInterval.bind(globalThis),
        clearInterval: globalThis.clearInterval.bind(globalThis),
      },
      configurable: true,
      writable: true,
    })

    const audio = new FightAudio()
    audio.unlock()
    expect(compressorCreated).toBe(true)
    // First-gesture cue queued while suspended flushes once resume() settles.
    audio.play('uiMove')
    await Promise.resolve()
    audio.play('dash', 'Lira')
    audio.play('jump', 'Tala')
    expect(startOffsets.length).toBeGreaterThanOrEqual(3)
    expect(new Set(startOffsets).size).toBeGreaterThanOrEqual(3)

    // Decisive-round tension percussion stays audible alongside live kulintang duel music.
    audio.setActive(true, 'harbor', true)
    audio.setTension(true, true)
    expect(tensionTarget).toBeGreaterThan(0)
    audio.setActive(false)
  })
})

it.each([['Lira', 'returnWind'], ['Dangal', 'secondTremor'], ['Nardo', 'toll']] as const)(
  'sounds the delayed %s release just once across hitstop', (name, expected) => {
    const round = createRound(name)
    const sounds = []
    for (let t = 0; t < 100; t++) {
      const before = skillSoundState(round.player)
      const running = !round.hitstop
      stepRound(round, t ? idleInput : { ...idleInput, attack: 'ability' })
      const sound = running && followSound(before, round.player)
      if (sound) sounds.push(sound)
    }
    expect(sounds).toEqual([expected])
  },
)

it('keeps the new release layers silent before unlock and when muted', () => {
  const audio = new FightAudio()
  const round = createRound('Belen')
  stepRound(round, { ...idleInput, attack: 'ability' })
  const play = vi.spyOn(audio, 'play')
  audio.playRelease(round.player)
  audio.effects = false
  audio.playRelease(round.player)
  expect(play).not.toHaveBeenCalled()
})
