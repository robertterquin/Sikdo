import type { FighterName } from './moves'

type Cue = 'wind' | 'ability' | 'hit' | 'block' | 'parry' | 'echo' | 'count' | 'fight' | 'finish' | 'step'

export class FightAudio {
  effects = true
  ambience = true
  private context: AudioContext | null = null
  private shore: GainNode | null = null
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

      const water = context.createBufferSource()
      water.buffer = this.noise
      water.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 720
      this.shore = context.createGain()
      this.shore.gain.value = 0
      water.connect(filter).connect(this.shore).connect(context.destination)
      water.start()
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    this.levels()
  }

  setActive(active: boolean) {
    this.active = active
    this.levels()
  }

  levels() {
    const context = this.context
    if (!context || !this.shore) return
    this.shore.gain.setTargetAtTime(this.ambience && this.active ? .11 : 0, context.currentTime, .12)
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
    else this.burst(fighter === 'Dangal' ? 460 : 620, .07, .1)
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
