import { describe, expect, it } from 'vitest'
import {
  calculateRoundDistance,
  purchaseUpgrade,
  purchaseVehicle,
} from '../../src/economy/economy'
import { defaultProfile } from '../../src/persistence/profile'

describe('economy and upgrades', () => {
  it('gives turbo only at 95–100 and transmission recovery on overload', () => {
    const levels = { engine: 5, turbo: 5, control: 5, transmission: 5 }
    expect(
      calculateRoundDistance(
        {
          value: 94,
          rawValue: 94,
          overloaded: false,
          label: 'EXCELLENT',
          elapsedMs: 0,
        },
        'rookie',
        levels,
      ).turboBonus,
    ).toBe(0)
    expect(
      calculateRoundDistance(
        {
          value: 95,
          rawValue: 95,
          overloaded: false,
          label: 'INSANE',
          elapsedMs: 0,
        },
        'rookie',
        levels,
      ).turboBonus,
    ).toBe(1.24)
    expect(
      calculateRoundDistance(
        {
          value: 100,
          rawValue: 101,
          overloaded: true,
          label: 'OVERLOAD',
          elapsedMs: 0,
        },
        'rookie',
        levels,
      ).penalty,
    ).toBeCloseTo(0.2448)
  })
  it('prevents unaffordable purchases and charges exact upgrade cost', () => {
    const base = defaultProfile()
    expect(purchaseVehicle(base, 'storm')).toBe(base)
    const rich = { ...base, coins: 2000 }
    const withStorm = purchaseVehicle(rich, 'storm')
    expect(withStorm.coins).toBe(500)
    const upgraded = purchaseUpgrade(
      { ...withStorm, coins: 500 },
      'rookie',
      'engine',
    )
    expect(upgraded.coins).toBe(200)
    expect(upgraded.upgrades.rookie.engine).toBe(2)
  })
})
