import { DEFAULT_UPGRADES, VEHICLES, mix } from '../config/gameConfig'
import type { PlayerProfile, VehicleId } from '../types/game'

import { validStyle } from '../../shared/cosmetics'
const vehicleIds = Object.keys(VEHICLES) as VehicleId[]
export function defaultProfile(): PlayerProfile {
  return {
    version: 1,
    cosmetics: {},
    coins: 500,
    ownedVehicles: ['rookie'],
    selectedVehicle: 'rookie',
    upgrades: Object.fromEntries(
      vehicleIds.map((id) => [id, DEFAULT_UPGRADES()]),
    ) as PlayerProfile['upgrades'],
    career: { unlockedLeague: 0, completedEvents: [], firstWinClaimed: false },
    stats: {
      races: 0,
      wins: 0,
      podiums: 0,
      perfects: 0,
      overloads: 0,
      coinsEarned: 0,
      bestFinishes: {},
    },
    settings: {
      language: 'tr',
      quality: 'MEDIUM',
      adaptiveQuality: true,
      radio: 0,
      cameraMode: 'RACE',
      cameraShake: true,
      screenFlash: true,
      intensity: 1,
      fps: false,
      ...mix,
      reducedMotion: false,
      fovEffects: true,
      speedEffects: true,
      vibration: true,
    },
    rewardedRaceIds: [],
  }
}

export function sanitizeProfile(input: unknown): PlayerProfile {
  const base = defaultProfile()
  if (!input || typeof input !== 'object') return base
  const data = input as Partial<PlayerProfile>
  const owned = Array.isArray(data.ownedVehicles)
    ? data.ownedVehicles.filter((id): id is VehicleId =>
        vehicleIds.includes(id as VehicleId),
      )
    : base.ownedVehicles
  const selected =
    data.selectedVehicle && owned.includes(data.selectedVehicle)
      ? data.selectedVehicle
      : 'rookie'
  return {
    ...base,
    ...data,
    version: 1,
    coins: Math.max(
      0,
      Number.isFinite(data.coins) ? Number(data.coins) : base.coins,
    ),
    ownedVehicles: owned.includes('rookie') ? owned : ['rookie', ...owned],
    selectedVehicle: selected,
    cosmetics: Object.fromEntries(
      vehicleIds
        .filter((id) => validStyle(data.cosmetics?.[id]))
        .map((id) => [id, data.cosmetics![id]]),
    ),
    upgrades: Object.fromEntries(
      vehicleIds.map((id) => {
        const current = data.upgrades?.[id] ?? base.upgrades[id]
        return [
          id,
          Object.fromEntries(
            (['engine', 'turbo', 'control', 'transmission'] as const).map(
              (key) => [
                key,
                Math.max(1, Math.min(5, Math.round(Number(current[key])) || 1)),
              ],
            ),
          ),
        ]
      }),
    ) as unknown as PlayerProfile['upgrades'],
    career: { ...base.career, ...(data.career ?? {}) },
    stats: { ...base.stats, ...(data.stats ?? {}) },
    settings: {
      ...base.settings,
      ...(data.settings ?? {}),
      radio: Number.isFinite(data.settings?.radio)
        ? Math.max(0, Math.min(1, data.settings!.radio))
        : 0,
      intensity: Number.isFinite(data.settings?.intensity)
        ? Math.min(1.5, Math.max(0, data.settings!.intensity))
        : 1,
      screenFlash: data.settings?.screenFlash !== false,
    },
    rewardedRaceIds: Array.isArray(data.rewardedRaceIds)
      ? data.rewardedRaceIds.filter((x) => typeof x === 'string').slice(-40)
      : [],
  }
}
