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
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
function sample(ctx: AudioContext, seconds: number) {
  return ctx.createBuffer(1, Math.round(sr * seconds), sr)
}
// Original eight-bar syncopated loop. Render once per arrangement, never one oscillator per note.
function groove(ctx: AudioContext, state: MusicState) {
  const race = ['RACE', 'HIGH', 'FINAL'].includes(state),
    hot = state === 'HIGH' || state === 'FINAL',
    soft = state === 'GARAGE' || state === 'RESULTS'
  const step = 15 / (race ? 128 : soft ? 94 : 112),
    buffer = sample(ctx, step * 128),
    out = buffer.getChannelData(0)
  const roots =
    state === 'VICTORY'
      ? [38, 38, 43, 45, 38, 42, 43, 45]
      : [35, 31, 38, 33, 35, 31, 38, 33]
  function note(n: number, f: number, len: number, g: number, kind = 'key') {
    const start = Math.round(n * step * sr),
      dur = len * step
    let noise = 0
    for (let j = 0; j < dur * sr; j++) {
      const t = j / sr,
        u = t / dur,
        x = t * tau * f
      const env = Math.min(1, t * 210) * (1 - u) ** 2
      noise = 0.7 * noise + 0.3 * (2 * Math.random() - 1)
      const y =
        kind === 'kick'
          ? Math.sin(310 * t + 5 * (1 - Math.exp(-52 * t)))
          : kind === 'hat'
            ? noise
            : kind === 'snap'
              ? noise + 0.19 * Math.sin(x)
              : kind === 'bass'
                ? Math.sin(x + 0.42 * Math.sin(x * 2)) + 0.23 * Math.sin(2 * x)
                : Math.sin(x + 0.23 * Math.sin(x * 3)) + 0.16 * Math.sin(x * 2)
      out[(start + j) % out.length] += g * env * y
    }
  }
  for (let bar = 0; bar < 8; bar++) {
    const b = bar * 16,
      r = roots[bar],
      third = r === 35 ? 3 : 4
    for (const n of soft ? [0, 7, 10] : race ? [0, 4, 8, 12] : [0, 6, 8, 11])
      note(b + n, 50, 1.8, 0.32, 'kick')
    for (const n of [4, 12]) note(b + n, 176, 1.2, 0.22, 'snap')
    for (const n of hot ? [1, 2, 3, 6, 7, 9, 10, 11, 14, 15] : [2, 6, 10, 14])
      note(b + n + 0.085, 0, 0.46, 0.126, 'hat')
    const bass = soft ? [0, 6, 10] : [0, 3, 6, 8, 11, 14]
    bass.forEach((n, i) =>
      note(
        b + n,
        hz(r + [0, 12, 7, 0, 12, 7][i]),
        i % 2 ? 1.5 : 2.95,
        0.224,
        'bass',
      ),
    )
    for (const n of [2.12, 7, 10.12, 14])
      for (const a of [12, 12 + third, 19, 26])
        note(b + n, hz(r + a), soft ? 4 : 2.2, 0.058)
    if (!soft && (bar % 2 === 0 || hot || state === 'VICTORY'))
      [7, 12, 14, 12, 7, 3].forEach((a, i) =>
        note(
          b + [0, 3, 5, 8, 11, 14][i],
          hz(r + 12 + (a === 3 ? third : a)),
          2.85,
          0.085,
        ),
      )
    if (state === 'FINAL')
      for (const n of [1, 5, 9, 13]) note(b + n, hz(r + 7), 1.35, 0.119, 'bass')
  }
  return buffer
}
function motor(ctx: AudioContext, id: VehicleId) {
  const buf = sample(ctx, 1),
    a = buf.getChannelData(0),
    f = Math.round(VEHICLES[id].engineTone * 52)
  let air = 0
  for (let i = 0; i < a.length; i++) {
    const t = i / sr,
      x = tau * f * t
    air = 0.86 * air + 0.14 * (Math.random() * 2 - 1)
    const valve =
      Math.sin(x * 2 + 0.22 * Math.sin(17 * tau * t)) * 0.14 +
      Math.sin(x * 3) * 0.075
    const colour = {
      rookie: Math.sin(5 * x) * 0.052,
      storm: air * 0.29,
      bull: Math.sin(x) * 0.105,
      apex: Math.sin(x * 4) * 0.091,
      'phantom-gt': air * 0.21 + 0.034 * Math.sin(6 * x),
      'nova-x': Math.sin(2 * x + 0.6 * Math.sin(x)) * 0.084,
    }[id]
    a[i] =
      (0.21 * Math.sin(x) + valve + colour + air * 0.22) *
      (0.76 + 0.14 * Math.sin(tau * t * 9) + 0.09 * Math.sin(tau * t * 13))
  }
  return buf
}
function cue(ctx: AudioContext, kind: SoundKind) {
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
    { src: AudioBufferSourceNode; g: GainNode; key: string }
  >()
  private last = new Map<string, number>()
  private since = -5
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
    return { src, g, key }
  }
  private fade(bus: Bus) {
    const old = this.loops.get(bus)
    if (!old) return
    const t = this.ctx!.currentTime
    old.g.gain.cancelScheduledValues(t)
    old.g.gain.setTargetAtTime(0, t, 0.08)
    old.src.stop(t + 0.48)
    this.loops.delete(bus)
  }
  setMusic(state: MusicState) {
    this.state = state
    if (!this.ctx || this.loops.get('music')?.key === state) return
    this.fade('music')
    this.since = this.ctx.currentTime
    this.loops.set(
      'music',
      this.play('music', state, () => groove(this.ctx!, state), true),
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
    let loop = this.loops.get('engine')
    if (loop?.key !== id) {
      this.fade('engine')
      loop = this.play('engine', id, () => motor(ctx, id), true)
      this.loops.set('engine', loop)
    }
    const t = ctx.currentTime
    loop.src.playbackRate.setTargetAtTime(
      0.71 + v * 0.041 - penalty * 0.48,
      t,
      0.078,
    )
    loop.g.gain.setTargetAtTime(
      (0.32 + v * 0.008) * (1 - penalty * (1 + Math.sin(t * 47))),
      t,
      0.046,
    )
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
    this.fade('engine')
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
    this.last.set(kind, t)
    const ui = ['hover', 'click', 'select', 'buy', 'upgrade', 'coin'].includes(
      kind,
    )
    const { src, g } = this.play(
      kind === 'crowd' ? 'ambience' : ui ? 'ui' : 'sfx',
      kind,
      () => cue(ctx, kind),
      false,
      kind === 'overtake' ? -0.44 : 0,
    )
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
