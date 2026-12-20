import type { Weather, Sky } from '../../shared/weather'
export const TRACK_IDS = [
  'sunset-circuit',
  'desert-canyon',
  'neon-city',
  'monaco-coast',
  'sakura-speedway',
  'frozen-alps',
  'tropical-rush',
  'volcano-circuit',
  'orbital-gp',
  'grand-prix-stadium',
] as const
export type TrackId = (typeof TRACK_IDS)[number]
export const VEHICLE_IDS = [
  'rookie',
  'storm',
  'bull',
  'apex',
  'phantom-gt',
  'nova-x',
  'vortex-gp',
  'legend-88',
  'stratos',
  'thunder-gp',
  'leviathan',
  'eclipse-lmp',
  'raptor-gt',
  'kitsune-r',
  'venom-rs',
  'dust-wolf',
  'glacier-rx',
  'titan-x',
  'retro-v12',
  'orion-one',
] as const
export type VehicleId = (typeof VEHICLE_IDS)[number]
export type CounterSpeed = 'BEGINNER' | 'NORMAL' | 'EXPERT' | 'EXTREME'
export type Difficulty = 'EASY' | 'NORMAL' | 'HARD' | 'EXPERT'
export type BotPersonality = 'SAFE' | 'AGGRESSIVE' | 'BALANCED' | 'COMEBACK'
export type UpgradeKey = 'engine' | 'turbo' | 'control' | 'transmission'
export type RaceMode = 'QUICK' | 'CAREER' | 'PRACTICE'
export type RacePhase =
  'COUNTDOWN' | 'TIMING_ACTIVE' | 'RESULT_LOCKED' | 'RACE_FINISHED' | 'PAUSED'
export const CAMERAS = [
  'RACE',
  'OVERVIEW',
  'HELICOPTER',
  'TRACKSIDE',
  'TV BROADCAST',
  'CHASE',
] as const
export type CameraMode = (typeof CAMERAS)[number]
export type Quality = 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA'

export interface UpgradeLevels {
  engine: number
  turbo: number
  control: number
  transmission: number
}
export interface TimingResult {
  value: number
  rawValue: number
  overloaded: boolean
  label:
    'WEAK' | 'GOOD' | 'GREAT' | 'EXCELLENT' | 'INSANE' | 'PERFECT' | 'OVERLOAD'
  elapsedMs: number
}
export interface RoundResult extends TimingResult {
  points: number
  penalty: number
  baseDistance: number
  engineBonus: number
  turboBonus: number
  recoveryDistance: number
  totalDistance: number
}
export interface RaceEntrant {
  id: string
  name: string
  cosmetics?: import('../../shared/cosmetics').Cosmetics
  human: boolean
  vehicleId: VehicleId
  color: string
  personality: BotPersonality
  upgrades: UpgradeLevels
  totalDistance: number
  visualDistance: number
  anchor: number
  lane: number
  baseSpeed: number
  currentSpeed: number
  targetSpeed: number
  acceleration: number
  boostEnergy: number
  boostDuration: number
  overloadPenalty: number
  pulse: number
  window: number[]
  combo: number
  streak: number
  applied?: RoundResult
  inputs: number
  worstPlace?: number
  results: number[]
  boostMeters: number
  lastResult?: RoundResult
  roundLocked: boolean
  botLockAt: number
  dnf?: boolean
  finishAt?: number
  finished: boolean
  stats: {
    attempts: number
    totalValue: number
    highest: number
    perfects: number
    overloads: number
    overtakes: number
    upgradeBonusDistance: number
  }
}
export interface RaceSettings {
  weather?: Weather
  weatherPlan?: Sky[]
  variation?: boolean
  turboRounds?: boolean
  trackId: TrackId
  botCount: number
  difficulty: Difficulty
  counterSpeed: CounterSpeed
  laps: number
  equalPerformance: boolean
  vehicleId: VehicleId
  mode: RaceMode
  seed?: number
  careerEventId?: string
}
export interface RaceSnapshot {
  phase: RacePhase
  time: number
  round: number
  countdown: number
  counterValue: number
  overloaded: boolean
  entrants: RaceEntrant[]
  ranking: RaceEntrant[]
  player: RaceEntrant
  trackLength: number
  totalRaceDistance: number
  lap: number
  finalLap: boolean
  moveProgress: number
  winnerIds: string[]
  finished: boolean
  lastEvent?: string
}
export interface UserSettings {
  radio: number
  ui: number
  ambience: number
  reducedMotion: boolean
  fovEffects: boolean
  speedEffects: boolean
  language: 'tr' | 'en'
  quality: Quality
  adaptiveQuality: boolean
  cameraMode: CameraMode
  screenFlash: boolean
  intensity: number
  cameraShake: boolean
  fps: boolean
  master: number
  music: number
  sfx: number
  engine: number
  vibration: boolean
}
export interface CareerProgress {
  unlockedLeague: number
  completedEvents: string[]
  firstWinClaimed: boolean
}
export interface LifetimeStats {
  races: number
  wins: number
  podiums: number
  perfects: number
  overloads: number
  coinsEarned: number
  bestFinishes: Partial<Record<TrackId, number>>
}
export interface PlayerProfile {
  version: 1
  coins: number
  cosmetics: Partial<
    Record<VehicleId, import('../../shared/cosmetics').Cosmetics>
  >
  ownedVehicles: VehicleId[]
  selectedVehicle: VehicleId
  upgrades: Record<VehicleId, UpgradeLevels>
  career: CareerProgress
  stats: LifetimeStats
  settings: UserSettings
  rewardedRaceIds: string[]
}
