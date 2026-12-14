import type { RaceEngine } from './RaceEngine'
export function distribution(values: number[]) {
  const n = values.length || 1
  const rate = (min: number) =>
    (100 * values.filter((x) => x >= min).length) / n
  return {
    n: values.length,
    mean: values.reduce((a, b) => a + b, 0) / n,
    high: rate(90),
    insane: rate(95),
    perfect: rate(100),
    overload: 100 - rate(1),
  }
}
export function report(e: RaceEngine, fps = 0, voices = 0) {
  const p = e.player,
    r = e.ranking
  return {
    ...distribution(p.results),
    histogram: p.results.reduce<Record<number, number>>((h, v) => {
      h[v] = (h[v] || 0) + 1
      return h
    }, {}),
    seconds: e.time,
    inputs: p.inputs,
    boost: p.boostMeters / (p.results.length || 1),
    firstPass: e.firstPass,
    firstBoost: e.firstBoost,
    passes: p.stats.overtakes,
    changes: e.changes,
    leads: e.leads,
    gapMeters: r[0].totalDistance - r[1].totalDistance,
    photoMs: e.photo ? e.gap : null,
    fps,
    frameMs: fps ? 1000 / fps : 0,
    voices,
  }
}
export const history: ReturnType<typeof report>[] = []
