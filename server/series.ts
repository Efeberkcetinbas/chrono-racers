import { SeededRandom } from '../src/game/core/SeededRandom'
import { GRAND_PRIX_POINTS } from '../src/config/gameConfig'
import { TRACK_IDS } from '../src/types/game'
import type { Options, Room, Series, Standing } from '../shared/protocol'

export function calendar(
  o: Options,
  n: number,
  random = false,
  seed = Date.now(),
): Series {
  const rng = new SeededRandom(seed),
    tracks = [o.trackId, ...TRACK_IDS.filter((t) => t !== o.trackId)]
  if (random) rng.shuffle(tracks)
  const schedule = tracks
    .slice(0, n)
    .map((trackId) =>
      random
        ? {
            ...o,
            trackId,
            laps: rng.int(1, 3),
            weather: rng.pick(['random', 'dynamic'] as const),
            speed: rng.pick(['NORMAL', 'EXPERT', 'FRIENDLY'] as const),
            difficulty: rng.pick(['NORMAL', 'HARD', 'EXPERT'] as const),
          }
        : { ...o, trackId },
    )
  return { schedule, index: 0, locked: false, table: [], scored: [] }
}
export function countback(a: Standing, b: Standing) {
  if (a.points !== b.points) return b.points - a.points
  for (let i = 1; i <= 10; i++) {
    const diff =
      b.places.filter((p) => p === i).length -
      a.places.filter((p) => p === i).length
    if (diff) return diff
  }
  return 0
}
export function score(r: Room) {
  const gp = r.series,
    res = r.result
  if (
    !gp ||
    !res ||
    !r.raceId ||
    gp.scored.includes(r.raceId) ||
    gp.scored.length !== gp.index
  )
    return
  gp.scored.push(r.raceId)
  for (const [i, row] of res.rows.entries()) {
    const slot = r.grid.find((x) => x.id === row.id)!
    let s = gp.table.find((x) => x.id === row.id)
    if (!s) {
      s = {
        ...slot,
        points: 0,
        places: Array<number>(gp.index).fill(0),
        perfect: 0,
        passes: 0,
        place: 0,
      }
      gp.table.push(s)
    }
    const place =
      row.dnf || row.time === null
        ? 0
        : res.winners.includes(row.id)
          ? 1
          : i + 1
    s.points += GRAND_PRIX_POINTS[place - 1] ?? 0
    s.perfect += row.perfect
    s.passes += row.passes
    s.places.push(place)
  }
  gp.table.sort(countback)
  for (const [i, s] of gp.table.entries()) {
    if (s.places.length <= gp.index) s.places.push(0)
    s.place =
      i && countback(gp.table[i - 1], s) === 0 ? gp.table[i - 1].place : i + 1
  }
  if (gp.scored.length === gp.schedule.length) {
    res.awards = res.awards.filter((a) => a.title !== 'Grand Champion')
    const ids = gp.table
      .filter((s) => s.points > 0 && s.place === 1)
      .map((s) => s.id)
    if (ids.length) res.awards.unshift({ title: 'Grand Champion', ids })
  }
}
