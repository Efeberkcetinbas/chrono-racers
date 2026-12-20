import { it, expect } from 'vitest'
import { countback, calendar, score } from '../../server/series'
import { awards } from '../../shared/awards'
import { defaults, type Room, type Standing } from '../../shared/protocol'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { Director } from '../../src/game/juice/Director'
import { Highlights } from '../../src/game/juice/Highlights'
import { stock } from '../../shared/cosmetics'
import { Radio } from '../../src/game/audio/Radio'

const engine = () =>
  new RaceEngine(
    {
      mode: 'QUICK',
      equalPerformance: true,
      trackId: 'tropical-rush',
      weather: 'dynamic',
      laps: 2,
      botCount: 9,
      seed: 50,
      counterSpeed: 'NORMAL',
      vehicleId: 'orion-one',
      difficulty: 'NORMAL',
    },
    DEFAULT_UPGRADES(),
    0,
  )
it('scores each place once, zeroes a retirement and uses countback through tenth', () => {
  const e = engine(),
    series = calendar(defaults, 3)
  const r: Room = {
    code: 'TEST',
    host: 'player',
    grid: e.entrants,
    members: [],
    options: defaults,
    series,
    raceId: 'a',
    phase: 'RESULTS',
    go: 0,
    result: {
      awards: [],
      photo: false,
      winners: ['player'],
      rows: e.entrants.map((d, i) => ({
        id: d.id,
        time: 100 + i,
        gap: i,
        best: 0,
        perfect: 0,
        passes: 0,
        overload: 0,
        dnf: false,
      })),
    },
  }
  score(r)
  score(r)
  expect(series.table.map((x) => x.points)).toEqual([
    25, 18, 15, 12, 10, 8, 6, 4, 2, 1,
  ])
  series.index++
  r.raceId = 'b'
  r.result!.rows[3].dnf = true
  score(r)
  expect(series.table.find((x) => x.id === 'bot-2')?.points).toBe(12)
  const line = (places: number[]) => ({ points: 50, places }) as Standing
  expect(countback(line([1, 8]), line([2, 3]))).toBeLessThan(0)
  expect(countback(line([1, 4, 5]), line([4, 1, 6]))).toBeLessThan(0)
  expect(countback(line([7, 6]), line([6, 7]))).toBe(0)
})
it('awards all equal drivers, ignores no-shows and DNF, and checks real attempts', () => {
  const e = engine(),
    [a, b, c] = e.entrants
  for (const d of [a, b, c]) {
    d.results = [100, 95, 90]
    d.finished = true
    d.worstPlace = 5
    Object.assign(d.stats, {
      attempts: 3,
      totalValue: 285,
      perfects: 1,
      overtakes: 3,
    })
  }
  c.dnf = true
  const items = awards(e.entrants, [a.id, b.id])
  expect(items.length).toBe(7)
  for (const x of items)
    expect(x.ids).toEqual(x.title === 'Comeback King' ? [a.id] : [a.id, b.id])
  a.results = [100, 100]
  b.results = [0, 0, 0]
  expect(awards(e.entrants, [a.id])).toEqual([])
})
it('records bounded highlights without changing the race, weather, model or paint', () => {
  const e = engine()
  e.player.cosmetics = { ...stock('orion-one'), number: 81 }
  const f = new Director(e, () => {}),
    film = new Highlights(f)
  for (let t = e.go; !e.finished; t += 25) {
    e.update(t)
    if (e.round % 2 && e.counterValue === 100) e.stop(t)
    f.update(e.ranking)
    film.record(e.ranking)
  }
  const before = JSON.stringify(e.snapshot())
  expect(film.events.some((x) => x.kind === 'ENGINE FAILURE')).toBe(true)
  expect(film.events.some((x) => x.kind === 'PERFECT TURBO')).toBe(true)
  const shots = film.shots(),
    clone = film.playback()
  expect(shots).toHaveLength(4)
  for (const s of shots) {
    film.seek(clone, s, 0, true)
    const start = clone.e.player.visualDistance
    film.seek(clone, s, 0.9, false)
    expect(clone.e.player.visualDistance).toBeGreaterThanOrEqual(start)
    expect(clone.e.player.cosmetics?.number).toBe(81)
    expect(clone.sky.plan).toEqual(f.sky.plan)
  }
  expect(JSON.stringify(e.snapshot())).toBe(before)
  for (let i = 0; i < 5000; i++) {
    f.now += 100
    f.player.fire(f.now, 1)
    film.record(e.entrants)
  }
  expect(film.events.length).toBeLessThanOrEqual(96)
  expect(film.data.byteLength).toBeLessThan(1510000)
  expect(film.shots().every((s) => s.start > f.now - 410000)).toBe(true)
})
it('prioritises engineer messages, suppresses repeats and stays silent at volume zero', () => {
  const f = new Director(engine(), () => {}),
    label = { hidden: true, textContent: '' } as HTMLElement
  f.now = f.final = f.battle = 100
  new Radio(0, label).update(f, false)
  expect(label.hidden).toBe(true)
  const radio = new Radio(0.5, label)
  radio.update(f, false)
  expect(label.textContent).toContain('Final lap!')
  f.now = 2900
  f.final = f.now
  radio.update(f, false)
  expect(label.hidden).toBe(true)
  f.e.finished = true
  radio.update(f, false)
  expect(label.textContent).toContain('What a finish!')
})
