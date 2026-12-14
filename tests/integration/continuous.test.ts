import { it, expect } from 'vitest'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { boostPoints } from '../../src/economy/economy'
import { windows, valueAt } from '../../src/game/timing/TimingEngine'
import { defaultProfile, sanitizeProfile } from '../../src/persistence/profile'
import type { RaceSettings } from '../../src/types/game'
const race = (s: Partial<RaceSettings> = {}) =>
  new RaceEngine(
    {
      trackId: 'sunset-circuit',
      botCount: 9,
      difficulty: 'NORMAL',
      counterSpeed: 'NORMAL',
      laps: 3,
      equalPerformance: true,
      vehicleId: 'rookie',
      mode: 'QUICK',
      seed: 42,
      ...s,
    },
    DEFAULT_UPGRADES(),
    0,
  )
it('keeps moving while active, locked and across resolution with no early boost', () => {
  const a = race(),
    b = race()
  a.update(3000)
  const initial = a.entrants.map((e) => e.totalDistance)
  a.stop(3300)
  a.update(5500)
  b.update(5500)
  expect(
    a.entrants.every(
      (e, i) =>
        e.totalDistance > initial[i] &&
        e.totalDistance === b.entrants[i].totalDistance &&
        e.botLockAt === b.entrants[i].botLockAt,
    ),
  ).toBe(true)
  const end = a.resolveAt
  a.update(end)
  expect(a.round).toBe(2)
  expect(a.player.currentSpeed).toBe(13)
  a.update(end + 500)
  expect(a.player.currentSpeed).toBeGreaterThan(13)
})
it('uses exact timestamps, profiles, breakpoints and equal windows', () => {
  const w = windows('NORMAL')
  expect([w[71], w[91], w[101]]).toEqual([2240, 2740, 2960])
  for (const speed of ['NORMAL', 'BEGINNER', 'EXPERT', 'EXTREME'] as const) {
    const t = windows(speed, 5, 0.08)
    for (let i = 1; i <= 101; i++) expect(valueAt(t, t[i])).toBe(i)
  }
  const e = race({ turboRounds: true, variation: true })
  e.update(e.go)
  for (let i = 0; i < 4; i++) {
    const next = e.next
    e.update(e.resolveAt)
    expect(e.profile).toBe(next)
  }
  expect(e.profile).toBe('TURBO')
  expect(e.entrants.every((a) => a.window[101] === e.player.window[101])).toBe(
    true,
  )
  const t = e.roundStart + e.player.window[100]
  e.update(t + 19)
  expect(e.stop(t + 1)).toBe(true)
  expect(e.player.lastResult?.rawValue).toBe(100)
})
it('recovers from overload and bounds speed', () => {
  const e = race()
  e.update(e.go)
  e.update(e.resolveAt)
  e.update(e.now + 525)
  expect(e.player.currentSpeed).toBeCloseTo(13 * 0.64)
  e.update(e.now + 600)
  expect(e.player.currentSpeed).toBe(13)
  for (let i = 1; i <= 100; i++)
    expect(boostPoints(i)).toBeGreaterThan(boostPoints(i - 1))
})
it('integrates exact perfect budgets and finishes consistently at 30/60/144 Hz', () => {
  const times = [30, 60, 144].map((fps) => {
    const e = race()
    e.update(e.go)
    while (!e.finished) {
      const t = e.roundStart + 2939
      const end = e.resolveAt
      const from = e.player.totalDistance
      for (let n = e.now; n < end; n += 1000 / fps) {
        if (n >= t && !e.player.roundLocked) e.stop(t)
        e.update(n)
        expect(e.player.currentSpeed).toBeLessThan(44)
      }
      e.update(end)
      if (!e.finished && e.round > 2)
        expect(e.player.totalDistance - from).toBeCloseTo(13 * 3.08 + 23.25)
    }
    expect(e.lap).toBe(3)
    return e.time
  })
  expect(times[0]).toBeCloseTo(times[2], 7)
  expect(times[0]).toBeCloseTo(times[1], 7)
})
it('adjudicates photo and tied races by sub-frame crossings', () => {
  for (const gap of [0, 0.65, 4]) {
    const e = race({ botCount: 1 })
    e.update(e.go)
    e.player.anchor = e.totalRaceDistance - 3
    e.entrants[1].anchor = e.player.anchor - gap
    e.update(e.go + 1000)
    expect(e.time).toBeCloseTo(3 / 13)
    expect(e.photo).toBe(gap < 4)
    expect(e.winnerIds.length).toBe(gap ? 1 : 2)
  }
})
it('supports every grid size and all tracks', () => {
  for (let n = 1; n <= 9; n++) {
    const e = race({
      botCount: n,
      trackId: (['neon-city', 'desert-canyon', 'sunset-circuit'] as const)[
        n % 3
      ],
      laps: 5,
    })
    e.update(300000)
    expect(e.ranking).toHaveLength(n + 1)
    expect(e.finished).toBe(true)
    expect(e.leads).toBeGreaterThan(0)
  }
})
it('retains V1.0 profile and adds audio buses', () => {
  const p = defaultProfile()
  p.coins = 2345
  p.ownedVehicles.push('bull')
  p.selectedVehicle = 'bull'
  p.upgrades.bull.turbo = 4
  p.career.unlockedLeague = 1
  const old = { ...p, settings: { master: 0.43, quality: 'HIGH' } }
  expect(sanitizeProfile(old)).toEqual({
    ...p,
    settings: { ...p.settings, ...old.settings },
  })
})
