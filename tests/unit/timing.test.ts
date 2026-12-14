import { describe, expect, it } from 'vitest'
import {
  counterValueAt,
  millisecondsToValueStart,
  resolveTiming,
  timingLabel,
} from '../../src/game/timing/TimingEngine'

describe('monotonic timing engine', () => {
  it('keeps the complete 100 window valid and overloads only after it', () => {
    const start = millisecondsToValueStart(100, 'NORMAL')
    expect(resolveTiming(start, 'NORMAL').label).toBe('PERFECT')
    expect(resolveTiming(start + 21.99, 'NORMAL').overloaded).toBe(false)
    expect(resolveTiming(start + 22, 'NORMAL').label).toBe('OVERLOAD')
  })
  it('maps result bands exactly', () => {
    expect(
      [1, 39, 40, 69, 70, 84, 85, 94, 95, 99, 100, 101].map((v) =>
        timingLabel(v),
      ),
    ).toEqual([
      'WEAK',
      'WEAK',
      'GOOD',
      'GOOD',
      'GREAT',
      'GREAT',
      'EXCELLENT',
      'EXCELLENT',
      'INSANE',
      'INSANE',
      'PERFECT',
      'OVERLOAD',
    ])
  })
  it('applies Control Unit only to the 91–100 zone', () => {
    expect(counterValueAt(50 * 32, 'NORMAL', 1)).toBe(
      counterValueAt(50 * 32, 'NORMAL', 5),
    )
    expect(millisecondsToValueStart(100, 'NORMAL', 5)).toBeGreaterThan(
      millisecondsToValueStart(100, 'NORMAL', 1),
    )
  })
})
