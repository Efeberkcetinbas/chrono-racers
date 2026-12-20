import type { Cosmetics } from './cosmetics'
import type { Weather, Sky } from './weather'
import type { GridSlot } from '../src/game/core/RaceEngine'
import type { Rhythm } from '../src/game/timing/TimingEngine'
import type { RaceSettings, RoundResult, VehicleId } from '../src/types/game'
export const VERSION = '1.5.0'
export const ONLINE_MS = {
  BEGINNER: [50, 40, 35],
  NORMAL: [32, 25, 22],
  FRIENDLY: [35, 28, 30],
  EXPERT: [26, 20, 18],
  EXTREME: [22, 17, 15],
} as const
export const GRACE = 160,
  REJOIN = 30000
export type Phase =
  | 'LOBBY'
  | 'LOADING'
  | 'SYNCING'
  | 'COUNTDOWN'
  | 'RACING'
  | 'RACE_FINISHING'
  | 'RESULTS'
  | 'REMATCH_LOBBY'
  | 'CLOSED'
export type Options = {
  weather: Weather
  trackId: RaceSettings['trackId']
  laps: number
  speed: keyof typeof ONLINE_MS
  max: number
  bots: number
  difficulty: RaceSettings['difficulty']
  turboRounds: boolean
}
export const defaults: Options = {
  weather: 'local',
  trackId: 'sunset-circuit',
  laps: 3,
  speed: 'NORMAL',
  max: 10,
  bots: 0,
  difficulty: 'NORMAL',
  turboRounds: false,
}
export type Member = {
  id: string
  name: string
  cosmetics?: Cosmetics
  vehicleId: VehicleId
  ready: boolean
  connected: boolean
  ping: number
  color: string
  loaded: boolean
}
export type Ticket = { code: string; id: string; token: string }
export type Award = { title: string; ids: string[] }
export type Standing = GridSlot & {
  points: number
  places: number[]
  perfect: number
  passes: number
  place: number
}
export type Series = {
  schedule: Options[]
  index: number
  locked: boolean
  table: Standing[]
  scored: string[]
}
export type Result = {
  awards: Award[]
  winners: string[]
  photo: boolean
  rows: {
    id: string
    time: number | null
    gap: number | null
    best: number
    perfect: number
    overload: number
    passes: number
    dnf: boolean
  }[]
}
export type Room = {
  series?: Series
  code: string
  host: string
  phase: Phase
  weatherPlan?: Sky[]
  options: Options
  members: Member[]
  grid: GridSlot[]
  go: number
  raceId: string
  result?: Result
  notice?: string
}
export type StopInput = {
  raceId: string
  roundId: number
  sequenceId: number
  clientMonotonicTime: number
}
export type Reply = { error?: string; ticket?: Ticket; result?: RoundResult }
export type Act =
  | {
      kind: 'create'
      name: string
      vehicleId?: VehicleId
      cosmetics?: Cosmetics
    }
  | {
      kind: 'join'
      code: string
      name: string
      vehicleId?: VehicleId
      cosmetics?: Cosmetics
    }
  | ({ kind: 'resume' } & Ticket)
  | { kind: 'ready'; ready: boolean }
  | { kind: 'car'; vehicleId: VehicleId; cosmetics?: Cosmetics }
  | { kind: 'format'; count: 1 | 3 | 5 | 10; random?: boolean }
  | { kind: 'retire' | 'next'; raceId: string }
  | { kind: 'settings'; patch: Partial<Options>; leg?: number }
  | { kind: 'kick'; id: string }
  | { kind: 'loaded'; raceId: string }
  | { kind: 'start' | 'leave' | 'lobby' | 'rematch' }
  | ({ kind: 'stop' } & StopInput)
// Order of these tuples follows the immutable slots of the race grid.
export type CarFrame = [
  metres: number,
  speed: number,
  acceleration: number,
  lane: number,
  lap: number,
  place: number,
  energy: number,
  loss: number,
  applied: number,
  combo: number,
  streak: number,
  passes: number,
  done: number,
  lock: number,
  pulse: number,
]
export type Frame = {
  raceId: string
  seq: number
  at: number
  round: number
  start: number
  end: number
  profile: Rhythm
  next: Rhythm
  cars: CarFrame[]
  tick: number
  rooms: number
  users: number
}
export function settings(o: Options, grid: GridSlot[]): RaceSettings {
  return {
    trackId: o.trackId,
    weather: o.weather,
    laps: o.laps,
    counterSpeed: o.speed === 'FRIENDLY' ? 'NORMAL' : o.speed,
    difficulty: o.difficulty,
    variation: true,
    turboRounds: o.turboRounds,
    equalPerformance: true,
    botCount: grid.length - 1,
    vehicleId: grid[0].vehicleId,
    mode: 'QUICK',
  }
}
export const median = (v: number[]) =>
  [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0
export type Sample = { rtt: number; offset: number }
export function estimate(samples: Sample[]) {
  const best = [...samples].sort((a, b) => a.rtt - b.rtt).slice(0, 5)
  const ping = median(samples.map((x) => x.rtt))
  return {
    ping,
    offset: median(best.map((x) => x.offset)),
    jitter: median(samples.map((x) => Math.abs(x.rtt - ping))),
  }
}
