import type { FighterName } from '../game/moves'
import { footworkProfiles } from '../game/footwork'
import { DEFAULT_STAGE, type StageId } from '../game/stages'

const ambienceProfiles = {
  harbor: { cutoff: 720, volume: .11 },
  market: { cutoff: 1680, volume: .074 },
  terraces: { cutoff: 460, volume: .048 },
  mill: { cutoff: 180, volume: .089 },
  plaza: { cutoff: 950, volume: .041 },
} satisfies Record<StageId, { cutoff: number; volume: number }>

type Cue = 'wind' | 'ability' | 'hit' | 'block' | 'parry' | 'echo' | 'count' | 'fight' | 'finish' | 'step' | 'land'

export class FightAudio {
  effects = true
  ambience = true
  private context: AudioContext | null = null
  private ambienceGain: GainNode | null = null
  private ambienceFilter: BiquadFilterNode | null = null
  private stage: StageId = DEFAULT_STAGE
  private noise: AudioBuffer | null = null
  private active = false

  unlock() {
    if (!this.effects && !this.ambience) return
    if (!this.context) {
      if (!window.AudioContext) return
      const context = new AudioContext()
      this.context = context
      this.noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
      const samples = this.noise.getChannelData(0)
      let seed = 0x31d92b
      for (let i = 0; i < samples.length; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        samples[i] = seed / 2147483648 - 1
      }

      const atmosphere = context.createBufferSource()
      atmosphere.buffer = this.noise
      atmosphere.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = ambienceProfiles[this.stage].cutoff
      this.ambienceFilter = filter
      this.ambienceGain = context.createGain()
      this.ambienceGain.gain.value = 0
      atmosphere.connect(filter).connect(this.ambienceGain).connect(context.destination)
      atmosphere.start()
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    this.levels()
  }

  setActive(active: boolean, stage: StageId = DEFAULT_STAGE) {
    this.active = active
    this.stage = stage
    this.levels()
  }

  levels() {
    const context = this.context
    if (!context || !this.ambienceGain) return
    const profile = ambienceProfiles[this.stage]
    this.ambienceFilter?.frequency.setTargetAtTime(profile.cutoff, context.currentTime, .12)
    this.ambienceGain.gain.setTargetAtTime(this.ambience && this.active ? profile.volume : 0, context.currentTime, .12)
  }

  play(cue: Cue, fighter?: FighterName, heavyHit = false) {
    if (!this.effects || this.context?.state !== 'running') return
    if (cue === 'wind') this.burst(fighter === 'Dangal' ? 720 : 1350, .13, .17)
    else if (cue === 'ability') {
      const heavy = fighter === 'Dangal'
      this.burst(heavy ? 510 : 2050, heavy ? .32 : .18, .2)
      this.tone(heavy ? 150 : 420, heavy ? 55 : 240, .21, .13, 'triangle')
    } else if (cue === 'hit') {
      this.burst(heavyHit ? 620 : 1080, heavyHit ? .14 : .08, .21)
      this.tone(heavyHit ? 112 : 175, heavyHit ? 47 : 95, heavyHit ? .18 : .1, .2, 'triangle')
    } else if (cue === 'block') {
      this.burst(1820, .07, .16)
      this.tone(320, 210, .09, .11, 'triangle')
    } else if (cue === 'parry') {
      this.tone(1110, 940, .2, .19, 'triangle')
      this.tone(1665, 1410, .3, .08, 'sine')
    } else if (cue === 'echo') {
      this.tone(205, 480, .29, .16, 'sine')
      this.tone(310, 620, .27, .07, 'triangle')
    } else if (cue === 'count') this.tone(395, 360, .18, .11, 'triangle')
    else if (cue === 'fight') this.tone(610, 520, .25, .11, 'triangle')
    else if (cue === 'finish') this.tone(225, 123, .25, .17, 'triangle')
    else if (fighter) {
      const weight = footworkProfiles[fighter].landing.compression
      if (cue === 'land') {
        this.burst(720 - weight * 1650, .11, weight * .79)
        this.tone(110 - weight * 120, 49, .11, weight * .40, 'triangle')
      } else this.burst(845 - weight * 2100, .065, weight * .55)
    }
  }

  private tone(from: number, to: number, duration: number, volume: number, shape: OscillatorType) {
    const context = this.context!
    const now = context.currentTime
    const oscillator = context.createOscillator()
    oscillator.type = shape
    oscillator.frequency.setValueAtTime(from, now)
    oscillator.frequency.exponentialRampToValueAtTime(to, now + duration)
    const envelope = this.envelope(context, now, volume, duration)
    oscillator.connect(envelope)
    oscillator.start(now)
    oscillator.stop(now + duration)
  }

  private burst(frequency: number, duration: number, volume: number) {
    const context = this.context!
    const now = context.currentTime
    const source = context.createBufferSource()
    source.buffer = this.noise
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = .65
    source.connect(filter).connect(this.envelope(context, now, volume, duration))
    source.start(now, 0, duration)
  }

  private envelope(context: AudioContext, now: number, volume: number, duration: number) {
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(.0001, now)
    envelope.gain.exponentialRampToValueAtTime(volume, now + .009)
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration)
    envelope.connect(context.destination)
    return envelope
  }
}
