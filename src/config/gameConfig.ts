import type {
  BotPersonality,
  CounterSpeed,
  Difficulty,
  TrackId,
  UpgradeKey,
  VehicleId,
} from '../types/game'

export const COUNTER_MS: Record<CounterSpeed, number[]> = {
  BEGINNER: [50, 40, 35],
  NORMAL: [32, 25, 22],
  EXPERT: [26, 20, 18],
  EXTREME: [22, 17, 15],
}
export const tuning = {
  base: 13,
  duration: 1.55,
  loss: 0.36,
  penaltySeconds: 1.05,
  combo: 0,
  metres: 0.155,
  height: 14,
  fov: 44,
  particles: 12,
  split1: 70,
  split2: 90,
  curve: [0, 10, 20, 35, 50, 65, 85, 105, 125, 150],
}
export const anchors = [0, 20, 40, 60, 70, 80, 90, 95, 98, 100]
export const lab =
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('lab')
export const mix = {
  master: 0.65,
  music: 0.3,
  engine: 0.35,
  sfx: 0.55,
  ui: 0.3,
  ambience: 0.2,
}
export const CONTROL_WINDOW_BONUS = [0, 0, 0.05, 0.1, 0.15, 0.2] as const
export const ENGINE_MULTIPLIER = [0, 1, 1.03, 1.06, 1.09, 1.12] as const
export const TURBO_BONUS = [0, 0, 2, 4, 6, 8] as const
export const PROTECTION = [0, 0, 0.08, 0.16, 0.24, 0.32]
export const UPGRADE_COST = [0, 0, 300, 600, 1000, 1600] as const

export const TRACKS: Record<
  TrackId,
  {
    name: string
    subtitle: string
    length: number
    accent: string
    ground: string
    sky: string
    points: Array<[number, number]>
  }
> = {
  'sunset-circuit': {
    name: 'SUNSET CIRCUIT',
    subtitle: 'MEDITERRANEAN GRAND PRIX',
    length: 430,
    accent: '#ff7043',
    ground: '#78b85a',
    sky: '#ffb36b',
    points: [
      [-18, -5],
      [-15, -17],
      [0, -21],
      [16, -16],
      [21, -4],
      [17, 10],
      [7, 18],
      [-7, 19],
      [-20, 12],
      [-23, 2],
    ],
  },
  'desert-canyon': {
    name: 'DESERT CANYON',
    subtitle: 'RED ROCK RALLY',
    length: 455,
    accent: '#ffb02e',
    ground: '#d69a55',
    sky: '#76c9e8',
    points: [
      [-21, -10],
      [-8, -20],
      [8, -18],
      [19, -8],
      [12, 2],
      [21, 13],
      [8, 20],
      [-5, 15],
      [-17, 20],
      [-22, 7],
      [-10, 1],
    ],
  },
  'neon-city': {
    name: 'NEON CITY',
    subtitle: 'MIDNIGHT STREET CUP',
    length: 480,
    accent: '#28d7ee',
    ground: '#171d2a',
    sky: '#071022',
    points: [
      [-20, -15],
      [0, -20],
      [18, -13],
      [13, -2],
      [22, 8],
      [9, 18],
      [-5, 14],
      [-18, 21],
      [-23, 7],
      [-12, -1],
    ],
  },
  'monaco-coast': {
    name: 'MONACO COAST',
    subtitle: 'RIVIERA HARBOUR',
    length: 469,
    accent: '#44deed',
    ground: '#148dba',
    sky: '#8cd5ff',
    points: [
      [-21, -13],
      [-4, -19],
      [17, -19],
      [23, -10],
      [14, -5],
      [0, -8],
      [-5, 1],
      [4, 7],
      [17, 9],
      [17, 19],
      [-4, 20],
      [-19, 11],
      [-22, 0],
    ],
  },
  'sakura-speedway': {
    name: 'SAKURA SPEEDWAY',
    subtitle: 'PETAL MOUNTAIN',
    length: 462,
    accent: '#ff75ab',
    ground: '#84b595',
    sky: '#ffc3bc',
    points: [
      [-21, 2],
      [-21, -10],
      [-10, -18],
      [1, -12],
      [12, -21],
      [22, -13],
      [20, 1],
      [9, 4],
      [10, 16],
      [-3, 21],
      [-14, 14],
    ],
  },
  'frozen-alps': {
    name: 'FROZEN ALPS',
    subtitle: 'GLACIER PASS',
    length: 486,
    accent: '#56ccff',
    ground: '#c3dbed',
    sky: '#a6cff5',
    points: [
      [-22, -12],
      [-14, -21],
      [0, -18],
      [6, -5],
      [15, -12],
      [22, -4],
      [20, 14],
      [9, 20],
      [-4, 12],
      [-14, 21],
      [-23, 13],
      [-16, -1],
    ],
  },
  'tropical-rush': {
    name: 'TROPICAL RUSH',
    subtitle: 'LAGOON RUN',
    length: 443,
    accent: '#27e8a8',
    ground: '#14bea9',
    sky: '#83e6ff',
    points: [
      [-19, -15],
      [-7, -20],
      [8, -17],
      [22, -4],
      [21, 10],
      [9, 19],
      [1, 10],
      [-5, 6],
      [-15, 18],
      [-24, 8],
      [-18, -3],
    ],
  },
  'volcano-circuit': {
    name: 'VOLCANO CIRCUIT',
    subtitle: 'CALDERA RIDGE',
    length: 494,
    accent: '#ff5522',
    ground: '#482738',
    sky: '#fd7750',
    points: [
      [-22, -7],
      [-8, -20],
      [6, -20],
      [20, -15],
      [14, -4],
      [23, 6],
      [17, 17],
      [1, 21],
      [-4, 8],
      [-17, 15],
      [-23, 7],
    ],
  },
  'orbital-gp': {
    name: 'ORBITAL GP',
    subtitle: 'KEPLER STATION',
    length: 478,
    accent: '#9984ff',
    ground: '#0a0d29',
    sky: '#201443',
    points: [
      [-22, -3],
      [-15, -15],
      [-4, -8],
      [12, -20],
      [22, -11],
      [13, 1],
      [20, 13],
      [7, 20],
      [-5, 9],
      [-16, 14],
      [-23, 7],
    ],
  },
  'grand-prix-stadium': {
    name: 'GRAND PRIX STADIUM',
    subtitle: 'CHAMPIONS ARENA',
    length: 455,
    accent: '#ffba26',
    ground: '#559665',
    sky: '#78c5fa',
    points: [
      [-21, -10],
      [-14, -19],
      [14, -19],
      [23, -10],
      [23, 9],
      [14, 18],
      [4, 17],
      [1, 3],
      [-7, 1],
      [-14, 15],
      [-22, 10],
    ],
  },
}

export const VEHICLES: Record<
  VehicleId,
  {
    name: string
    className: string
    price: number
    primary: string
    secondary: string
    power: number
    turbo: number
    control: number
    reliability: number
    engineTone: number
  }
> = {
  rookie: {
    name: 'ROOKIE',
    className: 'ROOKIE KART',
    price: 0,
    primary: '#ffd43b',
    secondary: '#f5f7fa',
    power: 1,
    turbo: 0,
    control: 0.08,
    reliability: 0,
    engineTone: 1.15,
  },
  storm: {
    name: 'STORM',
    className: 'RALLY SPORT',
    price: 1500,
    primary: '#2f80ed',
    secondary: '#f5f7fa',
    power: 1.015,
    turbo: 1,
    control: 0.05,
    reliability: 1,
    engineTone: 0.92,
  },
  bull: {
    name: 'BULL',
    className: 'MUSCLE GT',
    price: 3000,
    primary: '#ff7a21',
    secondary: '#202630',
    power: 1.035,
    turbo: 1,
    control: 0.02,
    reliability: 2,
    engineTone: 0.68,
  },
  apex: {
    name: 'APEX',
    className: 'OPEN WHEEL',
    price: 5000,
    primary: '#ff4545',
    secondary: '#f5f7fa',
    power: 1.025,
    turbo: 4,
    control: 0,
    reliability: 0,
    engineTone: 1.38,
  },
  'phantom-gt': {
    name: 'PHANTOM GT',
    className: 'TURBO GT',
    price: 7500,
    primary: '#8b5cf6',
    secondary: '#15121f',
    power: 1.04,
    turbo: 5,
    control: 0.04,
    reliability: 3,
    engineTone: 1.02,
  },
  'nova-x': {
    name: 'NOVA X',
    className: 'HYPERCAR',
    price: 12000,
    primary: '#f5f7fa',
    secondary: '#28d7ee',
    power: 1.055,
    turbo: 6,
    control: 0.06,
    reliability: 4,
    engineTone: 1.24,
  },
}

export const BOT_NAMES = [
  'MILA',
  'DASH',
  'RICO',
  'SKYE',
  'AXEL',
  'TARA',
  'NITRO',
  'LUCA',
  'ZOE',
]
export const BOT_COLORS = [
  '#ff4545',
  '#28d7ee',
  '#38e58c',
  '#8b5cf6',
  '#ff9f43',
  '#f368e0',
  '#54a0ff',
  '#feca57',
  '#1dd1a1',
]
export const BOT_PERSONALITIES: BotPersonality[] = [
  'SAFE',
  'AGGRESSIVE',
  'BALANCED',
  'COMEBACK',
]
export const DIFFICULTY: Record<
  Difficulty,
  { error: number; overloadChance: number; ambition: number }
> = {
  EASY: { error: 12, overloadChance: 0.07, ambition: -9 },
  NORMAL: { error: 9, overloadChance: 0.05, ambition: 0 },
  HARD: { error: 6, overloadChance: 0.04, ambition: 4 },
  EXPERT: { error: 4, overloadChance: 0.025, ambition: 7 },
}

export const REWARDS = {
  ranks: [500, 350, 250, 175, 175, 100, 100, 100, 100, 100],
  perfect: 25,
  cleanRace: 75,
  firstCareerWin: 200,
}
export const CAREER_EVENTS = [
  {
    id: 'rookie-1',
    league: 0,
    name: 'SUNSET WARM-UP',
    trackId: 'sunset-circuit' as TrackId,
    difficulty: 'EASY' as Difficulty,
    laps: 2,
    reward: 150,
  },
  {
    id: 'rookie-2',
    league: 0,
    name: 'COAST CUP',
    trackId: 'sunset-circuit' as TrackId,
    difficulty: 'NORMAL' as Difficulty,
    laps: 3,
    reward: 250,
  },
  {
    id: 'pro-1',
    league: 1,
    name: 'CANYON CHARGE',
    trackId: 'desert-canyon' as TrackId,
    difficulty: 'HARD' as Difficulty,
    laps: 3,
    reward: 450,
  },
  {
    id: 'pro-2',
    league: 1,
    name: 'DUST & GLORY',
    trackId: 'desert-canyon' as TrackId,
    difficulty: 'HARD' as Difficulty,
    laps: 4,
    reward: 600,
  },
  {
    id: 'elite-1',
    league: 2,
    name: 'NEON ASCENT',
    trackId: 'neon-city' as TrackId,
    difficulty: 'EXPERT' as Difficulty,
    laps: 3,
    reward: 800,
  },
  {
    id: 'elite-2',
    league: 2,
    name: 'MILLENNIUM FINAL',
    trackId: 'neon-city' as TrackId,
    difficulty: 'EXPERT' as Difficulty,
    laps: 5,
    reward: 1200,
  },
]
export const DEFAULT_UPGRADES = (): Record<UpgradeKey, number> => ({
  engine: 1,
  turbo: 1,
  control: 1,
  transmission: 1,
})
