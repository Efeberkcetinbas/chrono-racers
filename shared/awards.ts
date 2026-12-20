import type { RaceEntrant } from '../src/types/game'
import type { Award } from './protocol'
export function awards(rank: RaceEntrant[], winners: string[]): Award[] {
  const list: Award[] = []
  if (rank.length < 2) return list
  const eligible = rank.filter(
    (d) =>
      !d.dnf &&
      d.results.length >= 3 &&
      d.results.filter((v) => v > 0).length >= 3,
  )
  function best(title: string, metric: (d: RaceEntrant) => number) {
    let top = -Infinity
    const ids: string[] = []
    for (const d of eligible) {
      const score = metric(d)
      if (!Number.isFinite(score)) continue
      if (score > top + 1e-7) {
        ids.length = 0
        top = score
      }
      if (Math.abs(score - top) < 1e-7) ids.push(d.id)
    }
    if (ids.length) list.push({ title, ids })
  }
  const mean = (d: RaceEntrant) => d.stats.totalValue / d.results.length
  best('Timing Master', mean)
  best('Turbo King', (d) => d.stats.perfects || NaN)
  best('Clean Driver', (d) => (d.finished && !d.stats.overloads ? 1 : NaN))
  best('Overtake Master', (d) => d.stats.overtakes || NaN)
  best(
    'Comeback King',
    (d) => Math.max(0, (d.worstPlace ?? 1) - 1 - rank.indexOf(d)) || NaN,
  )
  best('Consistency King', (d) => {
    const avg = mean(d)
    return -d.results.reduce((s, v) => s + (v - avg) ** 2, 0) / d.results.length
  })
  const ids = eligible.filter((d) => winners.includes(d.id)).map((d) => d.id)
  if (ids.length) list.unshift({ title: 'Grand Champion', ids })
  return list
}
