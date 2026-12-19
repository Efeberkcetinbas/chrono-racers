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
const scores = {
  gear: [96, 61],
  recovery: [83, 165, 247],
  battle: [93],
  leader: [165, 220, 330],
  tyres: [0],
  kerb: [64, 70, 63],
  crowd: [0],
  hover: [145],
  click: [168, 106],
  select: [247, 370],
  buy: [247, 311, 466],
  upgrade: [185, 277, 370],
  countdown: [165],
  go: [110, 220, 330],
  stop: [122, 76],
  weak: [86],
  good: [147, 220],
  great: [165, 247, 330],
  boost: [92, 185],
  insane: [73, 147, 294],
  perfect: [55, 220, 330, 440, 554],
  combo: [247, 330, 494],
  overload: [98, 69, 77],
  overtake: [116, 165],
  finish: [147, 220, 294, 370],
  coin: [392, 494],
  lose: [165, 123],
  final: [110, 165, 220, 294],
}
export type SoundKind = keyof typeof scores
export const effects = Object.keys(scores) as SoundKind[]
type Bus = keyof typeof mix
const sr = 22050,
  tau = Math.PI * 2
function sample(ctx: AudioContext, seconds: number) {
  return ctx.createBuffer(1, Math.round(sr * seconds), sr)
}
function track(ctx: AudioContext, samples: Float32Array) {
  const buffer = sample(ctx, samples.length / sr)
  buffer.getChannelData(0).set(samples)
  return buffer
}
// Three synchronized stems, each with its own load-dependent intake,
// exhaust pulses and valve orders. Integer frequencies close at one second.
const timbres = {
  rookie: [3, 0.42, 0.16, 0.02],
  storm: [4, 0.85, 0.31, 0.17],
  bull: [4, 1, 0.12, 0.06],
  apex: [5, 0.62, 0.24, 0.32],
  'phantom-gt': [6, 0.76, 0.2, 0.23],
  'nova-x': [3, 0.12, 0.09, 0.44],
}
function motor(ctx: AudioContext, id: VehicleId, band: number) {
  const buf = sample(ctx, 1),
    a = buf.getChannelData(0),
    f = Math.round(VEHICLES[id].engineTone * 63)
  const [order, body, air, spool] = timbres[id]
  let noise = 0,
    slow = 0
  for (let i = 0; i < a.length; i++) {
    const t = (tau * i) / sr,
      x = t * f + 0.072 * Math.sin(t * 7) + 0.04 * Math.sin(t * 19)
    noise += 0.28 * (2 * Math.random() - 1 - noise)
    slow += 0.075 * (noise - slow)
    const breath = 0.85 + 0.09 * Math.sin(t * 11) + 0.06 * Math.sin(t * 17)
    const exhaust = Math.tanh(
      1.6 * Math.sin(x) + 0.55 * Math.sin(2 * x) + 0.3 * Math.sin(3 * x),
    )
    const intake = air * (noise - slow) * (0.55 + 0.45 * Math.cos(2 * x))
    const valves =
      Math.sin(order * x + 0.32 * Math.sin(2 * x)) +
      0.37 * Math.sin((order + 1) * x)
    const turbo =
      spool * (0.18 * Math.sin(9 * x + 0.25 * Math.sin(3 * t)) + 0.45 * noise)
    const core =
      band === 0
        ? 0.32 * exhaust * body + 0.18 * Math.sin(x) + 0.06 * valves
        : band === 1
          ? 0.21 * body * exhaust +
            0.16 * Math.sin(2 * x) +
            0.117 * valves +
            turbo * 0.26
          : 0.15 * Math.sin(2 * x) + 0.08 * exhaust + 0.139 * valves + turbo
    a[i] = breath * (core + intake * (0.5 + 0.24 * band) + slow * body * 0.2)
  }
  return buf
}
function transient(ctx: AudioContext, kind: SoundKind) {
  const pass = kind === 'overtake' || kind === 'battle',
    fail = kind === 'overload',
    rub = kind === 'tyres',
    shift = kind === 'gear' || kind === 'kerb'
  const buf = sample(
    ctx,
    shift ? (kind === 'gear' ? 0.12 : 0.26) : fail ? 0.63 : pass ? 0.68 : 0.84,
  )
  const data = buf.getChannelData(0)
  let air = 0,
    rumble = 0
  for (let i = 0; i < data.length; i++) {
    const u = i / data.length,
      t = i / sr,
      x = t * tau
    air += 0.23 * (2 * Math.random() - 1 - air)
    rumble += 0.06 * (air - rumble)
    const env = Math.min(1, t * 170) * (1 - u) ** 2
    const hit = Math.sin(x * (88 - 38 * u))
    if (pass)
      data[i] =
        Math.sin(u * Math.PI) ** 3 *
        (rumble * 1.2 + 0.32 * air + 0.088 * Math.sin(x * (211 - 72 * u))) *
        (kind === 'battle' ? 0.6 : 1)
    else if (rub)
      data[i] =
        env * (0.45 * air + 0.091 * Math.sin(x * 612 + 6 * Math.sin(x * 12)))
    else if (fail || shift) {
      const chop =
        0.15 + 0.85 * Math.max(0, Math.cos(x * (shift ? 22 : 10 - 3 * u))) ** 2
      data[i] =
        env * chop * (hit * 0.36 + air * 0.72 + 0.11 * Math.sin(x * 173))
    } else {
      const hot = kind === 'perfect'
      const sweep =
        Math.sin(x * (119 + u * 210)) + 0.45 * Math.sin(x * (243 + u * 390))
      data[i] =
        env * (hit * (hot ? 0.45 : 0.19) + rumble * 0.68) +
        Math.sin(Math.PI * u) ** 2 *
          (0.135 * sweep + 0.43 * air) *
          (hot ? 1 : 0.66)
    }
  }
  return buf
}
function cue(ctx: AudioContext, kind: SoundKind) {
  if (
    [
      'gear',
      'kerb',
      'tyres',
      'overload',
      'battle',
      'overtake',
      'perfect',
      'insane',
      'recovery',
    ].includes(kind)
  )
    return transient(ctx, kind)
  const notes = scores[kind],
    mech = ['hover', 'click', 'stop', 'overload'].includes(kind),
    burst = ['insane', 'perfect', 'boost', 'overtake', 'finish'].includes(kind)
  const len = kind === 'crowd' ? 1.65 : mech ? 0.094 : burst ? 0.38 : 0.22,
    delay = kind === 'stop' ? 0.021 : mech ? 0.065 : 0.076
  const buf = sample(ctx, len + delay * notes.length),
    a = buf.getChannelData(0)
  notes.forEach((f, k) => {
    let noise = 0
    for (let i = 0; i < len * sr; i++) {
      const t = i / sr,
        u = t / len,
        p = t * tau * f * (mech ? 1 - 0.23 * u : 1),
        env = Math.min(1, t * 245) * (1 - u) ** 3
      noise = 0.8 * noise + 0.2 * (2 * Math.random() - 1)
      a[i + Math.floor(k * delay * sr)] +=
        env *
        ((k ? 0.103 : 0.185) * Math.sin(p) +
          (kind === 'crowd'
            ? 0.78 * (0.64 + 0.36 * Math.sin(10 * t))
            : burst
              ? 0.33
              : mech
                ? 0.25
                : 0.02) *
            noise)
    }
  })
  return buf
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
      voice = this.play('engine', 'rival', () => motor(ctx, 'storm', 1), true)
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
        loop = this.play('engine', key, () => motor(ctx, id, band), true)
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
  stopDrive() {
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
      () => cue(ctx, kind),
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
