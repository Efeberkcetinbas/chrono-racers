import { expect, test } from 'vitest'
import {
  TRACK_IDS,
  type TrackId,
  type RaceSettings,
} from '../../src/types/game'
import { TRACKS, DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { Director } from '../../src/game/juice/Director'
import {
  forecast,
  weatherAt,
  weatherState,
  SKIES,
  WEATHER,
} from '../../shared/weather'
import { trackPolyline, trackPose, sample } from '../../src/game/racing/tracks'
import { Vector3 } from 'three'
import { schema } from '../../server/validate'
test('ten unique course outlines and closed weather choices', () => {
  expect(TRACK_IDS.length).toBe(10)
  expect(new Set(TRACK_IDS.map(trackPolyline)).size).toBe(10)
  for (const trackId of TRACK_IDS)
    for (const weather of WEATHER) {
      expect(
        schema.safeParse({ kind: 'settings', patch: { trackId, weather } })
          .success,
      ).toBe(true)
      expect(
        forecast(trackId, weather, 81).every((x) => SKIES.includes(x)),
      ).toBe(true)
    }
  for (const patch of [
    { weather: 'typhoon' },
    { trackId: 'unknown' },
    { weatherPlan: ['rain'] },
  ]) {
    expect(schema.safeParse({ kind: 'settings', patch }).success).toBe(false)
  }
})
test('smooth deterministic weather timeline including late joins and fixed profiles', () => {
  for (const id of TRACK_IDS) {
    const plan = forecast(id, 'dynamic'),
      s = weatherState(plan)
    expect(new Set(plan).size).toBeGreaterThanOrEqual(3)
    expect(weatherAt(s, 8).mix).toBe(0)
    expect(weatherAt(s, 11).mix).toBe(0.5)
    expect(weatherAt(s, 13.99).mix).toBeGreaterThan(0.9999)
    expect(weatherAt(s, 14).from).toBe(plan[1])
    expect(weatherAt(s, 41.31)).toEqual(weatherAt(weatherState(plan), 41.31))
    for (const sky of SKIES)
      expect(weatherAt(weatherState(forecast(id, sky)), 94).from).toBe(sky)
    expect(forecast(id, 'random', 1)).not.toEqual(forecast(id, 'random', 2))
  }
})
function run(trackId: TrackId, weather: RaceSettings['weather']) {
  const e = new RaceEngine(
    {
      trackId,
      weather,
      seed: 5432,
      laps: 1,
      difficulty: 'NORMAL',
      botCount: 9,
      vehicleId: 'rookie',
      equalPerformance: true,
      counterSpeed: 'NORMAL',
      mode: 'QUICK',
    },
    DEFAULT_UPGRADES(),
    0,
  )
  const fx = new Director(e, () => {})
  let last = 0
  for (let t = e.go; !e.finished && t < 75000; t += 33) {
    e.update(t)
    if (
      last !== e.round &&
      e.counterValue >= 95 &&
      e.phase === 'TIMING_ACTIVE'
    ) {
      e.stop(t)
      last = e.round
    }
    fx.update(e.ranking)
  }
  expect(e.finished).toBe(true)
  expect(e.entrants).toHaveLength(10)
  expect(e.trackLength).toBe(TRACKS[trackId].length)
  return {
    rank: e.ranking.map((d) => d.id),
    time: e.firstFinish,
    values: e.player.results,
    passes: e.player.stats.overtakes,
  }
}
for (const id of TRACK_IDS)
  test(id + ' ten-car timing parity, lane and minimap alignment', () => {
    const reference = run(id, 'sunny')
    expect(run(id, 'dynamic')).toEqual(reference)
    expect(run(id, 'rain')).toEqual(reference)
    const v = new Vector3()
    let max = 0
    for (let j = 0; j < 1024; j++) {
      const t = (j + 0.5) / 1024,
        center = trackPose(id, t).point
      for (const side of [-1, 1]) {
        sample(id, t, 3.6 * 1.07 * side, v)
        max = Math.max(max, center.distanceTo(v))
      }
    }
    expect(max + 0.55).toBeLessThan(4.5)
    const line = trackPolyline(id).split(' ')
    expect(line[0]).toEqual(line.at(-1))
  })
