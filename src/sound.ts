import type { Effect } from './mission.ts'

type Scene = 'menu' | 'game' | 'chase' | 'pause'
type Cue = Effect | 'radio' | 'buy'

// Native playback also works when the downloaded build is opened from disk.
function sample(name: string, loop = false) {
  const audio = new Audio('./audio/' + name)
  audio.preload = 'auto'
  audio.loop = loop
  audio.volume = 0
  return audio
}

class Track {
  private readonly audio: HTMLAudioElement
  private blocked = false

  constructor(name: string) {
    this.audio = sample(name, true)
  }

  allowPlayback() {
    this.blocked = false
  }

  pause() {
    this.audio.pause()
    this.audio.volume = 0
  }

  fade(target: number, elapsed: number) {
    const audio = this.audio
    if (target > 0 && audio.paused && !this.blocked && !audio.error) {
      audio.play().catch(error => {
        // Another user gesture can unblock playback after a browser policy denial.
        this.blocked = error.name === 'NotAllowedError'
      })
    }
    const amount = 1 - Math.exp(-elapsed / (target > audio.volume ? .22 : .36))
    const next = audio.volume + (target - audio.volume) * amount
    if (target === 0 && next < .002) {
      if (!audio.paused) {
        this.pause()
        audio.currentTime = 0
      }
    } else if (Math.abs(next - audio.volume) > .00001) {
      audio.volume = next
    }
  }
}

export class Sound {
  private readonly menu = new Track('darkest-child.mp3')
  private readonly station = new Track('qaraout-station.wav')
  private readonly chase = new Track('qaraout-pursuit-intense.wav')
  private readonly loops = [this.menu, this.station, this.chase]
  private readonly radio = sample('qaraout-radio.wav')
  private readonly grate = sample('qaraout-floor-creak.wav')
  private context?: AudioContext
  private effects?: GainNode
  private motor?: GainNode
  private rotors: OscillatorNode[] = []
  private unlocked = false
  private muted = false
  private lastTime = 0
  private scene: Scene = 'menu'
  private dialog = false
  private proximity = 0

  constructor() {
    document.addEventListener('visibilitychange', () => this.syncPlayback())
  }

  private get active() {
    return this.unlocked && !this.muted && !document.hidden
  }

  unlock(): void {
    if (!this.unlocked) {
      this.unlocked = true
      if (typeof AudioContext !== 'undefined') this.createSynth()
    }
    if (!this.active) return
    this.loops.forEach(track => track.allowPlayback())
    this.syncPlayback()
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.syncPlayback()
  }

  private syncPlayback() {
    if (!this.active) {
      this.loops.forEach(track => track.pause())
      this.grate.pause()
      this.radio.pause()
      if (this.effects) this.effects.gain.value = 0
      return
    }
    if (this.context?.state === 'suspended') void this.context.resume().catch(() => {})
    if (this.effects) this.effects.gain.value = 1
    this.update(this.scene, this.dialog, this.proximity)
  }

  update(scene: Scene, dialog: boolean, droneProximity: number): void {
    const previous = this.scene
    this.scene = scene
    this.dialog = dialog
    this.proximity = Math.min(1, Math.max(0, droneProximity))
    if (!this.active) return
    const now = performance.now() / 1000
    const elapsed = Math.min(.08, now - this.lastTime)
    this.lastTime = now
    if (scene === 'pause') {
      if (previous !== 'pause') this.loops.forEach(track => track.pause())
    } else {
      const duck = dialog ? .36 : 1
      this.menu.fade(scene === 'menu' ? .34 * duck : 0, elapsed)
      this.station.fade((scene === 'game' ? .47 : scene === 'chase' ? .1 : 0) * duck, elapsed)
      this.chase.fade(scene === 'chase' ? .55 * duck : 0, elapsed)
    }
    if (!this.context || !this.motor) return
    const distance = scene === 'game' || scene === 'chase' ? this.proximity : 0
    const speed = 69 + distance * 40 + (scene === 'chase' ? 27 : 0)
    const volume = distance * distance * (dialog ? .012 : .046)
    const time = this.context.currentTime
    this.motor.gain.setTargetAtTime(volume, time, .09)
    this.rotors.forEach((rotor, i) => rotor.frequency.setTargetAtTime(speed + 4.5*i, time, .13))
  }

  private createSynth() {
    const context = new AudioContext()
    this.context = context
    this.effects = context.createGain()
    this.effects.connect(context.destination)
    this.motor = context.createGain()
    this.motor.gain.value = 0
    this.motor.connect(this.effects)
    for (let i = 0; i < 2; i++) {
      const rotor = context.createOscillator()
      rotor.type = 'triangle'
      rotor.connect(this.motor)
      rotor.start()
      this.rotors.push(rotor)
    }
  }

  private tone(from: number, to: number, duration: number, volume: number,
               delay = 0, wave: OscillatorType = 'sine') {
    const context = this.context
    if (!context || !this.effects) return
    const start = context.currentTime + delay
    const stop = start + duration
    const osc = context.createOscillator()
    osc.type = wave
    osc.frequency.setValueAtTime(from, start)
    osc.frequency.exponentialRampToValueAtTime(to, stop)
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + .006)
    envelope.gain.exponentialRampToValueAtTime(.0001, stop)
    osc.connect(envelope).connect(this.effects)
    osc.start(start)
    osc.stop(stop)
  }

  play(effect: Cue): void {
    if (!this.active) return
    switch (effect) {
      case 'grate':
      case 'radio': {
        const clip = effect === 'grate' ? this.grate : this.radio
        clip.currentTime = 0
        clip.volume = effect === 'grate' ? .9 : .57
        void clip.play().catch(() => {})
        break
      }
      case 'step':
        this.tone(115 + Math.random()*30, 49, .095, .09, 0, 'triangle')
        this.tone(730, 280, .055, .013, .022)
        break
      case 'power':
        this.tone(72, 155, .55, .15, 0, 'triangle')
        this.tone(330, 660, .35, .1, .12)
        break
      case 'alarm':
        this.tone(375, 740, .31, .14, 0, 'triangle')
        this.tone(375, 740, .31, .14, .18, 'triangle')
        break
      case 'caught':
        this.tone(210, 37, 1.3, .29, 0, 'triangle')
        this.tone(230, 41, 1.1, .19)
        break
      case 'win':
        ;[294, 440, 554, 659].forEach((note, i) => this.tone(note, note, .9, .13, i*.14))
        break
      case 'buy':
        this.tone(587, 587, .14, .12)
        this.tone(880, 880, .3, .09, .085)
        break
      case 'lure':
        for (let i = 0; i < 3; i++) this.tone(930, 660, .15, .12, i*.18)
        break
      case 'lamp':
        this.tone(900, 230, .07, .075, 0, 'triangle')
        break
    }
  }
}
