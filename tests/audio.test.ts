import { describe, expect, it } from 'vitest'
import {
  DUEL_RHYTHM_STEPS,
  duelRhythmIntervalMs,
  duelRhythmStep,
  isDecisiveRound,
  stageFootstepAcoustics,
  TENSION_PATTERN_STEPS,
  tensionPatternStep,
  tensionStepIntervalMs,
  weaponAudioProfiles,
} from '../src/audio/audio'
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

  it('defines stage-matched footstep acoustics across all 5 arenas (wet stone vs earth/timber/cobble)', () => {
    for (const id of stageIds) {
      const ac = stageFootstepAcoustics[id]
      expect(ac.freqScale).toBeGreaterThan(0.5)
    }
    expect(stageFootstepAcoustics.harbor.surface).toBe('wetStone')
    expect(stageFootstepAcoustics.harbor.splashFreq).toBeGreaterThan(2000)
    expect(stageFootstepAcoustics.market.surface).toBe('wetStone')
    expect(stageFootstepAcoustics.terraces.surface).toBe('earth')
    expect(stageFootstepAcoustics.terraces.splashFreq).toBeUndefined()
  })
})
