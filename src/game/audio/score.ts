import type { MusicState } from './AudioEngine'
const sr = 22050,
  tau = 2 * Math.PI
const hz = (note: number) => 440 * 2 ** ((note - 69) / 12)
// Original eight-bar syncopated loop. Render once per arrangement, never one oscillator per note.
export function renderScore(state: MusicState) {
  const race = ['RACE', 'HIGH', 'FINAL'].includes(state),
    hot = state === 'HIGH' || state === 'FINAL',
    soft = state === 'GARAGE' || state === 'RESULTS'
  const step = 15 / (race ? 128 : soft ? 94 : 112),
    out = new Float32Array(Math.round(sr * step * 128))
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
    if (state === 'VICTORY')
      for (const [i, n] of [12, 19, 24, 26].entries())
        note(b + 4 * i, hz(r + n), 5, 0.125)
    if (state === 'FINAL')
      for (const n of [1, 5, 9, 13]) note(b + n, hz(r + 7), 1.35, 0.119, 'bass')
  }
  return out
}
