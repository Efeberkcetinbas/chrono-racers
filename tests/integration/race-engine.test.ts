import { describe, expect, it } from 'vitest'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'

const settings = {
  trackId: 'sunset-circuit' as const,
  botCount: 9,
  difficulty: 'NORMAL' as const,
  counterSpeed: 'NORMAL' as const,
  laps: 1,
  equalPerformance: false,
  vehicleId: 'rookie' as const,
  mode: 'QUICK' as const,
  seed: 42,
}

describe('RaceEngine', () => {
  it('guards duplicate input and resolves a complete race', () => {
    const e = new RaceEngine(settings, DEFAULT_UPGRADES(), 0)
    let now = 2600,
      round = 0
    while (!e.finished && now < 180_000) {
      e.update(now)
      const s = e.snapshot()
      if (
        s.phase === 'TIMING_ACTIVE' &&
        !s.player.roundLocked &&
        s.round !== round &&
        s.counterValue >= 94
      ) {
        round = s.round
        expect(e.stop(now)).toBe(true)
        expect(e.stop(now)).toBe(false)
      }
      now += 16
    }
    expect(e.finished).toBe(true)
    expect(e.ranking).toHaveLength(10)
    expect(new Set(e.ranking.map((x) => x.id)).size).toBe(10)
  })
  it('is deterministic for the same seed', () => {
    const a = new RaceEngine(settings, DEFAULT_UPGRADES(), 0),
      b = new RaceEngine(settings, DEFAULT_UPGRADES(), 0)
    a.update(2600)
    b.update(2600)
    expect(
      a.entrants.slice(1).map((x) => [x.name, x.vehicleId, x.botLockAt]),
    ).toEqual(
      b.entrants.slice(1).map((x) => [x.name, x.vehicleId, x.botLockAt]),
    )
  })
  it('freezes and resumes monotonic time', () => {
    const e = new RaceEngine(settings, DEFAULT_UPGRADES(), 0)
    e.update(3000)
    e.pause(3100)
    const before = e.snapshot().counterValue
    e.update(9000)
    expect(e.snapshot().counterValue).toBe(before)
    e.resume(9000)
    e.update(9060)
    expect(e.snapshot().counterValue).toBeGreaterThanOrEqual(before)
  })
})
