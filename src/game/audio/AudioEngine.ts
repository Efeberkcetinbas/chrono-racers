import type { Conditions, Sky } from '../../../shared/weather'
const atmosphereTone: Record<Sky, [number, number, number]> = {
  sunny: [2450, 0.85, 0.085],
  sunset: [960, 2, 0.128],
  night: [3650, 5, 0.11],
  rain: [5400, 0.48, 0.67],
  fog: [285, 3.2, 0.21],
  snow: [720, 1.7, 0.29],
}
import { cue, motor, sr, type SoundKind } from './synthesis'
export { effects, type SoundKind } from './synthesis'
import { renderScore } from './score'
import { mix, VEHICLES } from '../../config/gameConfig'
import type { VehicleId } from '../../types/game'
export const musicStates = [
  'MENU',
  'GARAGE',
  'RACE',
  'HIGH',
  'FINAL',
  'VICTORY',
  'RESULTS',
] as const
export type MusicState = (typeof musicStates)[number]
type Bus = keyof typeof mix

function sample(ctx: AudioContext, seconds: number) {
  return ctx.createBuffer(1, Math.round(sr * seconds), sr)
}
function track(ctx: AudioContext, samples: Float32Array) {
  const buffer = sample(ctx, samples.length / sr)
  buffer.getChannelData(0).set(samples)
  return buffer
}
class AudioEngine {
  ctx?: AudioContext
  levels = { ...mix }
  state: MusicState = 'MENU'
  private channels = {} as Record<Bus, GainNode>
  private cache = new Map<string, AudioBuffer>()
  private voices = new Set<AudioBufferSourceNode>()
  private loops = new Map<
    string,
    {
      src: AudioBufferSourceNode
      g: GainNode
      key: string
      stereo: StereoPannerNode
    }
  >()
  private last = new Map<string, number>()
  private since = -5
  private prepared = false
  private paused = false
  analyser?: AnalyserNode
  get activeSources() {
    return this.voices.size
  }
  async unlock() {
    if (typeof AudioContext === 'undefined') return
    if (!this.ctx) {
      const ctx = (this.ctx = new AudioContext())
      const comp = ctx.createDynamicsCompressor(),
        filter = ctx.createBiquadFilter(),
        head = ctx.createGain()
      comp.threshold.value = -12
      comp.knee.value = 10
      comp.ratio.value = 6
      comp.attack.value = 0.004
      comp.release.value = 0.18
      filter.frequency.value = 5200
      filter.Q.value = 0.45
      head.gain.value = 0.67
      this.analyser = ctx.createAnalyser()
      for (const name of Object.keys(mix) as Bus[]) {
        const g = ctx.createGain()
        this.channels[name] = g
        g.gain.value = this.levels[name]
        g.connect(name === 'master' ? filter : this.channels.master)
      }
      filter
        .connect(comp)
        .connect(head)
        .connect(this.analyser)
        .connect(ctx.destination)
      this.setMusic(this.state)
    }
    if (!this.paused && this.ctx.state === 'suspended') await this.ctx.resume()
  }
  configure(next: Partial<typeof mix>) {
    for (const k of Object.keys(mix) as Bus[]) {
      if (!Number.isFinite(next[k])) continue
      this.levels[k] = Math.min(1, Math.max(0, next[k]!))
      if (this.ctx)
        this.channels[k].gain.setTargetAtTime(
          this.levels[k],
          this.ctx.currentTime,
          0.04,
        )
    }
  }
  private play(
    bus: Bus,
    key: string,
    gen: () => AudioBuffer,
    loop = false,
    pan = 0,
  ) {
    if (this.voices.size >= 16) {
      const oldest = [...this.voices].find(
        (x) => ![...this.loops.values()].some((l) => l.src === x),
      )
      if (oldest) {
        oldest.stop()
        this.voices.delete(oldest)
      }
    }
    const ctx = this.ctx!,
      src = ctx.createBufferSource(),
      g = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    if (!this.cache.has(key)) this.cache.set(key, gen())
    src.buffer = this.cache.get(key)!
    src.loop = loop
    stereo.pan.value = pan
    src.connect(g).connect(stereo).connect(this.channels[bus])
    this.voices.add(src)
    src.onended = () => {
      src.disconnect()
      g.disconnect()
      stereo.disconnect()
      this.voices.delete(src)
    }
    if (loop) {
      g.gain.value = 0
      g.gain.setTargetAtTime(1, ctx.currentTime, 0.15)
    }
    src.start(
      0,
      loop && bus === 'music' ? ctx.currentTime % src.buffer.duration : 0,
    )
    return { src, g, key, stereo }
  }
  private fade(bus: string) {
    const old = this.loops.get(bus)
    if (!old) return
    const t = this.ctx!.currentTime
    old.g.gain.cancelScheduledValues(t)
    old.g.gain.setTargetAtTime(0, t, bus === 'music' ? 0.06 : 0.017)
    old.src.stop(t + (bus === 'music' ? 0.34 : 0.092))
    this.loops.delete(bus)
  }
  setMusic(state: MusicState) {
    this.state = state
    if (!this.ctx || this.loops.get('music')?.key === state) return
    if (state === 'RACE' && !this.prepared && typeof Worker !== 'undefined') {
      this.prepared = true
      // Keep score changes off the timing frame. A synchronous fallback is
      // retained for environments where a worker cannot be started.
      try {
        const worker = new Worker(
          new URL('./score.worker.ts', import.meta.url),
          { type: 'module' },
        )
        worker.onmessage = ({ data }) => {
          if (!this.cache.has(data.state))
            this.cache.set(data.state, track(this.ctx!, data.samples))
        }
      } catch {
        /* cache miss is handled by play */
      }
    }
    this.fade('music')
    this.since = this.ctx.currentTime
    this.loops.set(
      'music',
      this.play(
        'music',
        state,
        () => track(this.ctx!, renderScore(state)),
        true,
      ),
    )
  }
  private gear = 0
  private shifted = -2
  private surge = -2
  private failure = -2
  private rivalId?: string
  nearby(
    d?: { id: string; vehicleId: VehicleId; currentSpeed: number },
    distance = 0,
    pan = 0,
    closing = 0,
  ) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    let voice = this.loops.get('rival')
    if (!d) {
      if (voice) voice.g.gain.setTargetAtTime(0, t, 0.12)
      this.rivalId = undefined
      return
    }
    if (!voice && this.voices.size < 12) {
      voice = this.play(
        'engine',
        'rival',
        () => track(ctx, motor('storm', 1)),
        true,
      )
      this.loops.set('rival', voice)
    }
    if (!voice) return
    const k = d.id === this.rivalId ? 0.057 : 0.14
    this.rivalId = d.id
    voice.stereo.pan.setTargetAtTime(Math.tanh(pan * 0.64) * 0.78, t, k)
    voice.g.gain.setTargetAtTime(0.31 / (1 + distance * distance * 0.065), t, k)
    voice.src.playbackRate.setTargetAtTime(
      (0.83 + d.currentSpeed * 0.027) *
        VEHICLES[d.vehicleId].engineTone *
        (1 + Math.tanh(closing * 0.04) * 0.126),
      t,
      k,
    )
  }
  preview(id: VehicleId) {
    const ctx = this.ctx
    if (!ctx) return
    this.stopPreview()
    const t = ctx.currentTime
    for (let band = 0; band < 3; band++) {
      const name = 'preview' + band,
        voice = this.play(
          'engine',
          'stem' + band + id,
          () => track(ctx, motor(id, band)),
          true,
        )
      const { src, g } = voice
      this.loops.set(name, voice)
      src.playbackRate.setValueAtTime(0.76, t)
      src.playbackRate.linearRampToValueAtTime(2.12, t + 0.8)
      src.playbackRate.linearRampToValueAtTime(0.81, t + 1.71)
      g.gain.cancelScheduledValues(t)
      g.gain.setValueAtTime(0, t)
      for (const [at, load] of [
        [0.09, 0],
        [0.43, 1],
        [0.8, 2],
        [1.22, 1],
        [1.65, 0],
        [1.8, -1],
      ])
        g.gain.linearRampToValueAtTime(load === band ? 0.61 : 0, t + at)
      src.stop(t + 1.85)
    }
  }
  stopPreview() {
    for (let i = 0; i < 3; i++) this.fade('preview' + i)
  }
  drive(
    id: VehicleId,
    v: number,
    penalty = 0,
    close = false,
    final = false,
    auto = true,
  ) {
    const ctx = this.ctx
    if (!ctx) return
    if (auto) {
      if (final) this.setMusic('FINAL')
      else if (ctx.currentTime - this.since > 4)
        this.setMusic(close ? 'HIGH' : 'RACE')
    }
    const t = ctx.currentTime
    const gear = Math.min(6, 1 + Math.floor(Math.max(0, v - 5) / 7))
    if (this.gear && gear > this.gear && t - this.shifted > 0.23)
      this.tone('gear')
    this.gear = gear
    const shift = Math.exp(-(t - this.shifted) * 12)
    const surge = Math.exp(-(t - this.surge) * 3)
    const fault = Math.max(
      penalty,
      Math.max(0, 1 - (t - this.failure) * 1.6) * 0.65,
    )
    const load = Math.min(1, Math.max(0, v / 43 + 0.23 * surge - 0.62 * fault))
    const rpm = Math.max(
      0.52,
      0.74 +
        load * 1.19 +
        Math.max(0, v - 5 - (gear - 1) * 7) * 0.033 -
        shift * 0.25 -
        0.33 * fault,
    )
    for (let band = 0; band < 3; band++) {
      const name = 'stem' + band,
        key = name + id
      let loop = this.loops.get(name)
      if (loop?.key !== key) {
        if (this.voices.size >= 13) continue
        this.fade(name)
        loop = this.play('engine', key, () => track(ctx, motor(id, band)), true)
        this.loops.set(name, loop)
      }
      const weight = Math.max(0, 1 - Math.abs(2 * load - band))
      loop.src.playbackRate.setTargetAtTime(rpm, t, shift > 0.3 ? 0.025 : 0.061)
      loop.g.gain.setTargetAtTime(
        (0.44 + 0.3 * load) *
          weight *
          (1 - 0.36 * shift) *
          (1 - fault * (0.7 + 0.54 * Math.sin(t * 57))),
        t,
        0.034,
      )
    }
    if (!this.loops.has('ambience'))
      this.loops.set(
        'ambience',
        this.play(
          'ambience',
          'wind',
          () => {
            const buf = sample(ctx, 2),
              a = buf.getChannelData(0)
            let wind = 0
            for (let i = 0; i < a.length; i++) {
              wind = 0.94 * wind + 0.06 * (Math.random() * 2 - 1)
              a[i] = wind
            }
            return buf
          },
          true,
        ),
      )
    this.loops.get('ambience')!.g.gain.setTargetAtTime(0.08 + v * 0.017, t, 0.2)
  }
  private breeze?: { filter: BiquadFilterNode; gain: GainNode }
  // Reuse the continuous wind buffer. A parallel band adds soft surf, wind or rain
  // without spending a voice or touching the engine and music paths.
  weather(s: Conditions) {
    const src = this.loops.get('ambience')?.src,
      ctx = this.ctx
    if (!src || !ctx) return
    if (!this.breeze) {
      const filter = ctx.createBiquadFilter(),
        gain = ctx.createGain()
      filter.type = 'bandpass'
      gain.gain.value = 0
      src.connect(filter).connect(gain).connect(this.channels.ambience)
      this.breeze = { filter, gain }
    }
    const { filter, gain } = this.breeze,
      a = atmosphereTone[s.from],
      b = atmosphereTone[s.to],
      t = ctx.currentTime
    filter.frequency.setTargetAtTime(a[0] + (b[0] - a[0]) * s.mix, t, 0.16)
    filter.Q.setTargetAtTime(a[1] + (b[1] - a[1]) * s.mix, t, 0.16)
    gain.gain.setTargetAtTime(
      (a[2] + (b[2] - a[2]) * s.mix) * (0.92 + 0.08 * Math.sin(t * 2.4)),
      t,
      0.13,
    )
  }
  stopDrive() {
    this.breeze?.filter.disconnect()
    this.breeze?.gain.disconnect()
    this.breeze = undefined
    for (const key of ['stem0', 'stem1', 'stem2', 'rival']) this.fade(key)
    this.gear = 0
    this.failure = this.shifted = this.surge = -2
    this.fade('ambience')
  }
  pause(on: boolean) {
    this.paused = on
    if (this.ctx) void (on ? this.ctx.suspend() : this.ctx.resume())
  }
  tone(kind: SoundKind) {
    const ctx = this.ctx
    if (!ctx || this.paused || this.voices.size >= 14) return
    const t = ctx.currentTime
    if (
      t - (this.last.get(kind) ?? -10) <
      (kind === 'overtake' ? 1.8 : kind === 'hover' ? 0.24 : 0.075)
    )
      return
    if (
      t - (this.last.get(kind) ?? -10) <
      (kind === 'kerb' ? 0.65 : kind === 'tyres' ? 1.3 : 0)
    )
      return
    this.last.set(kind, t)
    if (kind === 'gear') this.shifted = t
    if (kind === 'perfect' || kind === 'insane' || kind === 'recovery') {
      this.surge = t
      this.failure = -2
    }
    if (kind === 'overload') {
      this.failure = t
      this.surge = -2
    }
    const ui = ['hover', 'click', 'select', 'buy', 'upgrade', 'coin'].includes(
      kind,
    )
    const { src, g, stereo } = this.play(
      kind === 'crowd' ? 'ambience' : ui ? 'ui' : 'sfx',
      kind,
      () => track(ctx, cue(kind)),
      false,
      kind === 'overtake' ? -0.44 : 0,
    )
    if (kind === 'overtake') stereo.pan.linearRampToValueAtTime(0.55, t + 0.6)
    src.playbackRate.value = 0.976 + Math.random() * 0.048
    g.gain.value = kind === 'hover' ? 0.18 : 0.85 + Math.random() * 0.11
    if (kind === 'perfect' || kind === 'finish') {
      const gain = this.loops.get('music')?.g.gain
      gain?.cancelScheduledValues(t)
      gain?.setTargetAtTime(0.55, t, 0.025)
      gain?.setTargetAtTime(1, t + 0.25, 0.15)
    }
  }
}
export const audio = new AudioEngine()
