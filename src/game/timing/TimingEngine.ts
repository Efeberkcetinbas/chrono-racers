import {
  COUNTER_MS,
  CONTROL_WINDOW_BONUS,
  tuning,
} from '../../config/gameConfig'
import type { CounterSpeed, TimingResult } from '../../types/game'
export const profiles = {
  STANDARD: [1, 1, 1],
  FAST: [0.94, 0.94, 0.94],
  ACCELERATING: [1.04, 0.94, 0.86],
  TURBO: [0.84, 0.84, 0.84],
}
export type Rhythm = keyof typeof profiles
// Index 101 is the exclusive end of PERFECT. Each table serves input, UI and AI.
export function windows(
  speed: CounterSpeed,
  level = 1,
  car = 0,
  profile: Rhythm = 'STANDARD',
  onlineMs?: readonly number[],
) {
  const times = [0, 0]
  for (let i = 1; i <= 100; i++) {
    const band =
      i <= (onlineMs ? 70 : tuning.split1)
        ? 0
        : i <= (onlineMs ? 90 : tuning.split2)
          ? 1
          : 2
    times.push(
      times[i] +
        (onlineMs ?? COUNTER_MS[speed])[band] *
          profiles[profile][band] *
          (band === 2 ? 1 + CONTROL_WINDOW_BONUS[level] + car : 1),
    )
  }
  return times
}
export function valueAt(t: number[], ms: number) {
  let l = 1,
    h = 102
  while (l + 1 < h) {
    const mid = (l + h) >> 1
    if (ms >= t[mid]) l = mid
    else h = mid
  }
  return l
}
export function counterValueAt(ms: number, s: CounterSpeed, l = 1, c = 0) {
  return valueAt(windows(s, l, c), ms)
}
export function millisecondsToValueStart(
  v: number,
  s: CounterSpeed,
  l = 1,
  c = 0,
) {
  return windows(s, l, c)[v]
}
export function timingLabel(
  value: number,
  overloaded = value > 100,
): TimingResult['label'] {
  if (overloaded) return 'OVERLOAD'
  if (value === 100) return 'PERFECT'
  if (value >= 95) return 'INSANE'
  if (value >= 85) return 'EXCELLENT'
  if (value >= 70) return 'GREAT'
  if (value >= 40) return 'GOOD'
  return 'WEAK'
}

export function resolveTiming(
  elapsedMs: number,
  speed: CounterSpeed,
  controlLevel = 1,
  vehicleControl = 0,
): TimingResult {
  const rawValue = counterValueAt(
      elapsedMs,
      speed,
      controlLevel,
      vehicleControl,
    ),
    overloaded = rawValue > 100
  return {
    value: overloaded ? 100 : Math.max(1, rawValue),
    rawValue,
    overloaded,
    label: timingLabel(rawValue, overloaded),
    elapsedMs,
  }
}
