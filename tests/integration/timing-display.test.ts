import { it, expect } from 'vitest'
import { RaceEngine, comboName } from '../../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { calculateRoundDistance } from '../../src/economy/economy'
import {
  resolveTiming,
  windows,
  valueAt,
} from '../../src/game/timing/TimingEngine'
const race = () =>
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
      seed: 11,
    },
    DEFAULT_UPGRADES(),
    0,
  )
it('keeps the dial and number in sync when a display cannot draw every value', () => {
  for (const hz of [30, 60, 144]) {
    const e = race()
    e.update(e.go)
    const displayed = new Set<number>()
    for (let frame = 0; (frame * 1000) / hz < 2960; frame++) {
      e.update(e.go + (frame * 1000) / hz)
      displayed.add(e.counterValue)
      expect(100 * e.progress).toBeGreaterThanOrEqual(e.counterValue - 1 - 1e-7)
      expect(100 * e.progress).toBeLessThan(e.counterValue + 1e-7)
    }
    expect(displayed.size).toBe(hz === 30 ? 89 : 100)
  }
  // Sweep initial display phase over one frame interval.
  for (const hz of [30, 60, 144]) {
    const w = windows('NORMAL')
    let visible = 0
    for (let i = 0; i < 100; i++) {
      const step = 1000 / hz,
        phase = (i * step) / 100
      const t = phase + Math.ceil((w[100] - phase) / step) * step
      if (valueAt(w, t) === 100) visible++
    }
    expect(visible).toBe(hz === 30 ? 66 : 100)
  }
})
it('resets combo on a weak result or overload and never compounds boost', () => {
  const e = race()
  e.update(e.go)
  for (const [v, expected] of [
    [90, ''],
    [95, 'DOUBLE BOOST'],
    [99, 'TRIPLE BOOST'],
    [90, 'ON FIRE'],
    [100, 'UNSTOPPABLE'],
    [100, 'PERFECT STREAK'],
    [89, ''],
    [90, ''],
    [90, 'DOUBLE BOOST'],
    [101, ''],
  ] as const) {
    if (v <= 100) e.stop(e.roundStart + e.player.window[v] + 1)
    e.update(e.resolveAt)
    expect(comboName(e.player)).toBe(expected)
    if (v === 100) expect(e.player.pulse).toBeCloseTo(23.25)
  }
})
it('neutralises every garage bonus for equal performance including penalty reduction', () => {
  const upgrades = { engine: 5, control: 5, turbo: 5, transmission: 5 }
  for (const t of [2900, 2950, 3000]) {
    const timing = resolveTiming(t, 'NORMAL')
    const base = calculateRoundDistance(
      timing,
      'rookie',
      DEFAULT_UPGRADES(),
      true,
    )
    expect(calculateRoundDistance(timing, 'nova-x', upgrades, true)).toEqual(
      base,
    )
    const improved = calculateRoundDistance(timing, 'nova-x', upgrades, false)
    if (timing.overloaded) expect(improved.penalty).toBeLessThan(base.penalty)
    else expect(improved.totalDistance).toBeGreaterThan(base.totalDistance)
  }
})
