import type { TrackId } from '../src/types/game'
export const SKIES = [
  'sunny',
  'sunset',
  'night',
  'rain',
  'fog',
  'snow',
] as const
export type Sky = (typeof SKIES)[number]
export const WEATHER = ['local', 'random', 'dynamic', ...SKIES] as const
export type Weather = (typeof WEATHER)[number]
export const labels: Record<Weather, string> = {
  local: 'Circuit default',
  random: 'Random',
  dynamic: 'Dynamic',
  sunny: 'Sunny',
  sunset: 'Golden Sunset',
  night: 'Night Race',
  rain: 'Heavy Rain',
  fog: 'Foggy Morning',
  snow: 'Snow',
}
// Fixed conditions are available everywhere. Automatic choices follow the local climate.
const seasons: Record<TrackId, Sky[]> = {
  'sunset-circuit': ['sunset', 'night', 'fog', 'sunny'],
  'desert-canyon': ['sunny', 'sunset', 'night'],
  'neon-city': ['night', 'rain', 'fog'],
  'monaco-coast': ['sunny', 'sunset', 'rain', 'night'],
  'sakura-speedway': ['fog', 'sunny', 'sunset', 'rain'],
  'frozen-alps': ['snow', 'fog', 'sunny', 'sunset'],
  'tropical-rush': ['sunny', 'rain', 'sunset'],
  'volcano-circuit': ['sunset', 'night', 'fog'],
  'orbital-gp': ['night', 'sunset', 'sunny'],
  'grand-prix-stadium': ['sunny', 'sunset', 'night', 'rain'],
}
export function forecast(
  track: TrackId,
  mode: Weather = 'local',
  seed = 0,
): Sky[] {
  const picks = seasons[track]
  if (mode === 'local') return [picks[0]]
  if (mode === 'random') return [picks[(seed >>> 0) % picks.length]]
  if (mode === 'dynamic') return picks.slice()
  return [mode]
}
export function weatherState(plan: Sky[]) {
  return {
    plan,
    from: plan[0],
    to: plan[0],
    mix: 0,
    wet: 0,
    snow: 0,
    dark: 0,
    mist: 0,
  }
}
export type Conditions = ReturnType<typeof weatherState>
export function blend(s: Conditions, sky: Sky) {
  return (s.from === sky ? 1 - s.mix : 0) + (s.to === sky ? s.mix : 0)
}
// No accumulated delta or random draws. A late joiner samples the same segment from server GO.
export function weatherAt(s: Conditions, seconds: number) {
  const t = Math.max(0, seconds),
    i = Math.floor(t / 14),
    n = s.plan.length
  const x = Math.max(0, ((t % 14) - 8) / 6)
  s.from = s.plan[i % n]
  s.to = s.plan[(i + 1) % n]
  s.mix = n === 1 ? 0 : x * x * (3 - 2 * x)
  s.wet = blend(s, 'rain')
  s.snow = blend(s, 'snow')
  s.dark = blend(s, 'night')
  s.mist = blend(s, 'fog')
  return s
}
