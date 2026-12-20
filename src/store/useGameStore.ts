import { validStyle, type Cosmetics } from '../../shared/cosmetics'
import { TRACK_IDS } from '../types/game'
import { WEATHER } from '../../shared/weather'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CAREER_EVENTS, VEHICLES, lab } from '../config/gameConfig'
import {
  rewardForFinish,
  applyRaceReward,
  purchaseUpgrade,
  purchaseVehicle,
} from '../economy/economy'
import { defaultProfile, sanitizeProfile } from '../persistence/profile'
import type {
  Difficulty,
  PlayerProfile,
  RaceEntrant,
  RaceSettings,
  TrackId,
  UpgradeKey,
  VehicleId,
} from '../types/game'

export type AppView =
  | 'menu'
  | 'online'
  | 'garage'
  | 'career'
  | 'setup'
  | 'practice'
  | 'settings'
  | 'statistics'
  | 'howto'
  | 'race'
  | 'results'
const defaultRace: RaceSettings = {
  trackId: 'sunset-circuit',
  weather: 'local',
  variation: true,
  turboRounds: false,
  botCount: 9,
  difficulty: 'NORMAL',
  counterSpeed: 'NORMAL',
  laps: 3,
  equalPerformance: false,
  vehicleId: 'rookie',
  mode: 'QUICK',
}

interface GameStore {
  view: AppView
  profile: PlayerProfile
  raceSettings: RaceSettings
  lastRace?: {
    raceId: string
    ranking: RaceEntrant[]
    player: RaceEntrant
    time: number
    reward: number
    rank: number
  }
  setView: (view: AppView) => void
  updateSettings: (next: Partial<PlayerProfile['settings']>) => void
  updateRace: (next: Partial<RaceSettings>) => void
  paintVehicle: (id: VehicleId, style: Cosmetics) => void
  buyVehicle: (id: VehicleId) => boolean
  selectVehicle: (id: VehicleId) => void
  buyUpgrade: (id: VehicleId, key: UpgradeKey) => boolean
  finishRace: (raceId: string, ranking: RaceEntrant[], time: number) => void
  startCareerEvent: (eventId: string) => void
  resetProgress: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      view:
        typeof location !== 'undefined' &&
        new URLSearchParams(location.search).has('room')
          ? 'online'
          : 'menu',
      profile: defaultProfile(),
      raceSettings: defaultRace,
      setView: (view) => set({ view }),
      updateSettings: (next) =>
        set((state) => ({
          profile: {
            ...state.profile,
            settings: { ...state.profile.settings, ...next },
          },
        })),
      updateRace: (next) =>
        set((state) => ({ raceSettings: { ...state.raceSettings, ...next } })),
      paintVehicle: (id, style) => {
        const p = get().profile
        if (!validStyle(style) || !p.ownedVehicles.includes(id)) return
        set({ profile: { ...p, cosmetics: { ...p.cosmetics, [id]: style } } })
      },
      buyVehicle: (id) => {
        const before = get().profile,
          after = purchaseVehicle(before, id)
        if (after === before) return false
        set({ profile: after })
        return true
      },
      selectVehicle: (id) => {
        const p = get().profile
        if (!p.ownedVehicles.includes(id)) return
        set({
          profile: { ...p, selectedVehicle: id },
          raceSettings: { ...get().raceSettings, vehicleId: id },
        })
      },
      buyUpgrade: (id, key) => {
        const before = get().profile,
          after = purchaseUpgrade(before, id, key)
        if (after === before) return false
        set({ profile: after })
        return true
      },
      finishRace: (raceId, ranking, time) =>
        set((state) => {
          const player = ranking.find((e) => e.human)!,
            rank =
              player.finishAt != null &&
              player.finishAt - ranking[0].finishAt! < 1
                ? 1
                : ranking.indexOf(player) + 1,
            career = state.raceSettings.mode === 'CAREER',
            firstCareerWin =
              career && rank === 1 && !state.profile.career.firstWinClaimed
          const base = rewardForFinish(rank, player, firstCareerWin)
          let profile = applyRaceReward(
            state.profile,
            raceId,
            base,
            rank,
            player,
          )
          if (career && state.raceSettings.careerEventId && rank <= 3) {
            const completed = [
              ...new Set([
                ...profile.career.completedEvents,
                state.raceSettings.careerEventId,
              ]),
            ]
            const event = CAREER_EVENTS.find(
              (e) => e.id === state.raceSettings.careerEventId,
            )
            const unlocked = Math.max(
              profile.career.unlockedLeague,
              event && rank === 1
                ? Math.min(2, event.league + 1)
                : profile.career.unlockedLeague,
            )
            profile = {
              ...profile,
              career: {
                ...profile.career,
                completedEvents: completed,
                unlockedLeague: unlocked,
                firstWinClaimed:
                  profile.career.firstWinClaimed || firstCareerWin,
              },
            }
          }
          return {
            profile,
            lastRace: { raceId, ranking, player, time, reward: base, rank },
            view: 'results',
          }
        }),
      startCareerEvent: (eventId) => {
        const e = CAREER_EVENTS.find((x) => x.id === eventId),
          p = get().profile
        if (!e || e.league > p.career.unlockedLeague) return
        set({
          raceSettings: {
            ...defaultRace,
            trackId: e.trackId,
            difficulty: e.difficulty,
            laps: e.laps,
            vehicleId: p.selectedVehicle,
            mode: 'CAREER',
            careerEventId: eventId,
          },
          view: 'race',
        })
      },
      resetProgress: () =>
        set({
          profile: defaultProfile(),
          raceSettings: defaultRace,
          view: 'menu',
          lastRace: undefined,
        }),
    }),
    {
      name: lab ? 'chrono-racers-lab-11' : 'chrono-racers-profile-v1',
      version: 1,
      merge: (persisted, current) => {
        const data = persisted as Partial<GameStore>
        return {
          ...current,
          ...data,
          profile: sanitizeProfile(data.profile),
          raceSettings: {
            ...defaultRace,
            ...(data.raceSettings ?? {}),
            trackId: TRACK_IDS.includes(data.raceSettings?.trackId!)
              ? data.raceSettings!.trackId
              : defaultRace.trackId,
            weather: WEATHER.includes(data.raceSettings?.weather!)
              ? data.raceSettings!.weather
              : 'local',
            weatherPlan: undefined,
            vehicleId: sanitizeProfile(data.profile).selectedVehicle,
          },
        }
      },
      partialize: (state) => ({
        profile: state.profile,
        raceSettings: state.raceSettings,
      }),
    },
  ),
)

export const unlockedTracks = (profile: PlayerProfile): TrackId[] =>
  profile.career.unlockedLeague >= 2
    ? ['sunset-circuit', 'desert-canyon', 'neon-city']
    : profile.career.unlockedLeague >= 1
      ? ['sunset-circuit', 'desert-canyon']
      : ['sunset-circuit']
export const vehicleOwned = (profile: PlayerProfile, id: VehicleId) =>
  profile.ownedVehicles.includes(id)
export const difficultyLabel = (difficulty: Difficulty) => difficulty
export const vehiclePrice = (id: VehicleId) => VEHICLES[id].price
