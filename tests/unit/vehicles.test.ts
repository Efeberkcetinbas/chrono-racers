import { test, expect } from 'vitest'
import { VEHICLE_IDS } from '../../src/types/game'
import { VEHICLES, DEFAULT_UPGRADES } from '../../src/config/gameConfig'
import { RaceEngine } from '../../src/game/core/RaceEngine'
import { stock, validStyle, choices } from '../../shared/cosmetics'
import { schema } from '../../server/validate'
import { chassis, rigs, makeWheel } from '../../src/components/scene/Chassis'
import { motor } from '../../src/game/audio/synthesis'
import { defaultProfile, sanitizeProfile } from '../../src/persistence/profile'
import { purchaseUpgrade, purchaseVehicle } from '../../src/economy/economy'
import { Director } from '../../src/game/juice/Director'

test('old six-car profiles keep coins, history, settings, ownership and progression', () => {
  const p = defaultProfile()
  p.coins = 4381
  p.selectedVehicle = 'storm'
  p.ownedVehicles.push('storm')
  p.settings.engine = 0.19
  p.settings.quality = 'HIGH'
  p.stats.races = 123
  p.career.completedEvents = ['first']
  p.upgrades.storm.engine = 5
  const { cosmetics, upgrades, ...legacy } = p
  const v = sanitizeProfile({
    ...legacy,
    upgrades: Object.fromEntries(
      VEHICLE_IDS.slice(0, 6).map((k) => [k, upgrades[k]]),
    ),
  })
  expect(v).toEqual(p)
  const after = purchaseUpgrade(
    purchaseVehicle(v, 'dust-wolf'),
    'dust-wolf',
    'turbo',
  )
  expect(after.coins).toBe(4381 - 1800 - 300)
  expect(after.upgrades['dust-wolf'].turbo).toBe(2)
  expect(purchaseVehicle(after, 'dust-wolf')).toBe(after)
  const paint = stock('storm')
  expect(
    sanitizeProfile({
      ...after,
      cosmetics: { storm: paint, rookie: { ...paint, number: 103 } },
    }).cosmetics,
  ).toEqual({ storm: paint })
})
test('closed vehicle catalogue, rim variants and server appearance boundaries', () => {
  expect(Object.keys(VEHICLES)).toEqual([...VEHICLE_IDS])
  expect(VEHICLE_IDS).toHaveLength(20)
  const base = stock('apex')
  for (const [key, options] of Object.entries(choices))
    for (const option of options)
      expect(validStyle({ ...base, [key]: option })).toBe(true)
  const variants = new Set<number>()
  for (const kind of choices.wheels) {
    const g = makeWheel(kind)
    variants.add(g.attributes.position.count)
    g.dispose()
  }
  expect(variants.size).toBe(4)
  for (const bad of [
    { number: 0 },
    { number: 100 },
    { number: 1.1 },
    { primary: 'red' },
    { victory: '1' },
    { trail: 'bad' },
    { nitro: null },
    { rim: 3 },
    { power: 2 },
    { livery: '?' },
    { finish: 'gloss' },
    { wheels: 'stock' },
  ]) {
    const cosmetics = { ...base, ...bad }
    expect(validStyle(cosmetics)).toBe(false)
    expect(
      schema.safeParse({ kind: 'car', vehicleId: 'storm', cosmetics }).success,
    ).toBe(false)
  }
  expect(schema.safeParse({ kind: 'car', vehicleId: 'other' }).success).toBe(
    false,
  )
})
function race(vehicleId: (typeof VEHICLE_IDS)[number], custom: boolean) {
  const e = new RaceEngine(
    {
      trackId: 'neon-city',
      laps: 1,
      seed: 230,
      mode: 'QUICK',
      counterSpeed: 'NORMAL',
      difficulty: 'NORMAL',
      botCount: 9,
      vehicleId,
      equalPerformance: true,
    },
    DEFAULT_UPGRADES(),
    0,
  )
  if (custom)
    e.player.cosmetics = {
      ...stock(vehicleId),
      number: 91,
      nitro: 'Purple Plasma',
    }
  const fx = new Director(e, () => {})
  expect(new Set(e.entrants.map((d) => d.vehicleId)).size).toBe(10)
  for (let t = e.go; t < 75000 && !e.finished; t += 33) {
    e.update(t)
    if (e.phase === 'TIMING_ACTIVE' && e.counterValue >= 95) e.stop(t)
    fx.update(e.ranking)
  }
  expect(e.finished).toBe(true)
  return [e.firstFinish, e.player.results, e.ranking.map((d) => d.id)]
}
const reference = race('rookie', false)
for (const id of VEHICLE_IDS)
  test(id + ' geometry, mounts, audio and equal performance finish', () => {
    const style = stock(id),
      g = chassis(id, style),
      rig = rigs[id]
    expect(
      schema.safeParse({ kind: 'car', vehicleId: id, cosmetics: style })
        .success,
    ).toBe(true)
    expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
    g.computeBoundingBox()
    expect(g.boundingBox!.min.z).toBeLessThan(-rig.tail)
    expect(g.boundingBox!.max.z).toBeGreaterThanOrEqual(rig.nose - 0.001)
    expect(rig.track + rig.radius * 0.55).toBeLessThan(0.716)
    expect(rig.exhaustX).toBeLessThan(rig.track)
    expect(rig.axle + rig.radius).toBeLessThan(rig.nose + 0.06)
    const audio = motor(id, 1)
    expect(audio.every(Number.isFinite) && audio.some((v) => v > 0.05)).toBe(
      true,
    )
    expect(race(id, true)).toEqual(reference)
    g.dispose()
  })
