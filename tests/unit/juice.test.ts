import { expect, test } from 'vitest'
import { Director, strength } from '../../src/game/juice/Director'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import type { OnlineView } from '../../src/multiplayer/OnlineView'
function setup() {
  const e = new RaceEngine(
    {
      mode: 'QUICK',
      trackId: 'sunset-circuit',
      seed: 188,
      laps: 2,
      vehicleId: 'rookie',
      botCount: 9,
      equalPerformance: true,
      counterSpeed: 'NORMAL',
      difficulty: 'NORMAL',
    },
    DEFAULT_UPGRADES(),
    0,
  )
  const sounds: string[] = []
  const director = new Director(e, (k) => sounds.push(k))
  e.update(e.go)
  return { e, sounds, director }
}
test('no preview, frame sampling or juice can affect race inputs, finish or ranking', () => {
  const { e, director } = setup(),
    control = setup().e
  for (let now = e.go; !e.finished && now < 90000; now += 33) {
    for (const race of [e, control]) {
      race.update(now)
      if (race.counterValue >= 94 && !race.finished) race.stop(now)
    }
    director.preview('overload', true)
    director.update(e.ranking)
  }
  expect(e.finished).toBe(true)
  expect(e.snapshot()).toEqual(control.snapshot())
  expect(e.winnerIds).toEqual(control.winnerIds)
  expect(strength(100)).toBeGreaterThan(strength(99))
})
test('one confirmed burst, no duplicate frame, reload or reconnection replay', () => {
  const { e, director, sounds } = setup()
  const f = { seq: 1, at: e.now },
    link = { connected: true, frames: [f] }
  const net = { link, confirmedRound: 1 }
  const tick = () => director.update(e.ranking, net as unknown as OnlineView)
  tick()
  e.stop(e.go + e.player.window[100] + 1)
  e.update(e.resolveAt)
  f.at = e.now
  f.seq++
  tick()
  expect(sounds).not.toContain('perfect')
  net.confirmedRound = 2
  f.seq++
  tick()
  tick()
  link.connected = false
  tick()
  link.connected = true
  f.seq++
  tick()
  new Director(e, (k) => sounds.push(k)).update(
    e.ranking,
    net as unknown as OnlineView,
  )
  expect(sounds.filter((x) => x === 'perfect')).toHaveLength(1)
})
test('overload recovery uses the penalty clock and fires once', () => {
  const { e, director, sounds } = setup()
  e.update(e.resolveAt)
  director.update(e.ranking)
  expect(sounds).toContain('overload')
  e.update(e.roundStart + 1049)
  director.update(e.ranking)
  expect(sounds).not.toContain('recovery')
  e.update(e.roundStart + 1050)
  director.update(e.ranking)
  director.update(e.ranking)
  expect(sounds.filter((x) => x === 'recovery')).toHaveLength(1)
})
test('grid ties and DNF are not passes, two real crossings coalesce', () => {
  const { e, director, sounds } = setup()
  const [p, a, b, c] = e.entrants
  e.round = 2
  director.update(e.ranking)
  a.totalDistance = b.totalDistance = c.totalDistance = 1
  director.update(e.ranking)
  p.totalDistance = 2
  c.dnf = true
  director.update(e.ranking)
  e.now += 300
  director.update(e.ranking)
  expect(director.group).toContain('DOUBLE OVERTAKE')
  expect(sounds.filter((x) => x === 'overtake')).toHaveLength(1)
})
