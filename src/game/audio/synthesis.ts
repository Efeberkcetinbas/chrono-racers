import { VEHICLES } from '../../config/gameConfig'
import type { VehicleId } from '../../types/game'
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

export const sr = 22050
const tau = Math.PI * 2
function pcm(seconds: number) {
  return new Float32Array(Math.round(seconds * sr))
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
  'vortex-gp': [5, 0.54, 0.16, 0.39],
  'legend-88': [3, 0.88, 0.32, 0.18],
  stratos: [6, 0.46, 0.14, 0.4],
  'thunder-gp': [4, 0.81, 0.22, 0.24],
  leviathan: [4, 0.98, 0.11, 0.27],
  'eclipse-lmp': [3, 0.46, 0.15, 0.46],
  'raptor-gt': [4, 0.89, 0.21, 0.08],
  'kitsune-r': [6, 0.55, 0.26, 0.31],
  'venom-rs': [5, 0.8, 0.14, 0.28],
  'dust-wolf': [4, 0.86, 0.38, 0.14],
  'glacier-rx': [4, 0.7, 0.29, 0.3],
  'titan-x': [4, 1, 0.28, 0.03],
  'retro-v12': [6, 0.88, 0.32, 0.11],
  'orion-one': [3, 0.06, 0.045, 0.62],
}
export function motor(id: VehicleId, band: number) {
  const a = pcm(1),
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
  return a
}
function transient(kind: SoundKind) {
  const pass = kind === 'overtake' || kind === 'battle',
    fail = kind === 'overload',
    rub = kind === 'tyres',
    shift = kind === 'gear' || kind === 'kerb'
  const data = pcm(
    shift ? (kind === 'gear' ? 0.12 : 0.26) : fail ? 0.63 : pass ? 0.68 : 0.84,
  )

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
  return data
}
export function cue(kind: SoundKind) {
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
    return transient(kind)
  const notes = scores[kind],
    mech = ['hover', 'click', 'stop', 'overload'].includes(kind),
    burst = ['insane', 'perfect', 'boost', 'overtake', 'finish'].includes(kind)
  const len = kind === 'crowd' ? 1.65 : mech ? 0.094 : burst ? 0.38 : 0.22,
    delay = kind === 'stop' ? 0.021 : mech ? 0.065 : 0.076
  const a = pcm(len + delay * notes.length)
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
  return a
}
