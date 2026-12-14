import { it, expect } from 'vitest'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { report, distribution } from '../../src/game/core/telemetry'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { rewardForFinish } from '../../src/economy/economy'
import { SeededRandom } from '../../src/game/core/SeededRandom'
import type { Difficulty } from '../../src/types/game'
function sim(
  seed: number,
  difficulty: Difficulty,
  variation = true,
  legacy = false,
) {
  const e = new RaceEngine(
    {
      trackId: 'sunset-circuit',
      botCount: 9,
      difficulty,
      counterSpeed: 'NORMAL',
      laps: 3,
      equalPerformance: false,
      vehicleId: 'rookie',
      mode: 'QUICK',
      seed,
      variation,
    },
    DEFAULT_UPGRADES(),
    0,
  )
  const rng = new SeededRandom(seed)
  let target = 0,
    last = 0
  for (let now = 0; now < 150000 && !e.finished; now += 50) {
    e.update(now)
    if (e.round !== last) {
      last = e.round
      target =
        e.roundStart +
        (legacy
          ? e.player.window[[88, 93, 97, 100, 82][(seed + last) % 5]] + 1
          : e.player.window[92] + (rng.next() + rng.next() - 1) * 300)
    }
    if (last && target <= now && target > now - 50) e.stop(target)
  }
  expect(e.finished).toBe(true)
  const rank = e.ranking.indexOf(e.player) + 1
  return {
    ...report(e),
    rank,
    reward: rewardForFinish(rank, e.player),
    bots: e.entrants.slice(1).flatMap((x) => x.results),
  }
}
it('benchmarks intensity, variation and legacy targets', () => {
  for (const d of [
    'NORMAL',
    'EASY',
    'HARD',
    'EXPERT',
    'FIXED',
    'LEGACY',
  ] as const) {
    const rows = Array.from({ length: d === 'NORMAL' ? 60 : 20 }, (_, i) =>
      sim(
        1000 + i,
        d === 'FIXED' || d === 'LEGACY' ? 'NORMAL' : d,
        d !== 'FIXED',
        d === 'LEGACY',
      ),
    )
    const avg = Object.fromEntries(
      Object.keys(rows[0])
        .filter(
          (k) =>
            !['photoMs', 'firstPass', 'fps', 'frameMs', 'voices'].includes(k) &&
            typeof rows[0][k as keyof (typeof rows)[0]] === 'number',
        )
        .map((k) => [
          k,
          +(
            rows.reduce((s, r) => s + Number(r[k as keyof typeof r]), 0) /
            rows.length
          ).toFixed(2),
        ]),
    )
    const passing = rows.filter((r) => r.firstPass >= 0)
    console.log(
      d,
      JSON.stringify({
        avg,
        firstPass: passing.length
          ? +(
              passing.reduce((s, r) => s + r.firstPass, 0) / passing.length
            ).toFixed(2)
          : null,
        noPass: rows.length - passing.length,
        bots: distribution(rows.flatMap((r) => r.bots)),
        photos: rows.filter((r) => r.photoMs !== null).length,
      }),
    )
    expect(avg.seconds).toBeGreaterThan(60)
    expect(avg.seconds).toBeLessThan(90)
  }
})
