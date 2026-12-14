import {
  ENGINE_MULTIPLIER,
  REWARDS,
  PROTECTION,
  anchors,
  tuning,
  TURBO_BONUS,
  UPGRADE_COST,
  VEHICLES,
} from '../config/gameConfig'
import type {
  PlayerProfile,
  RaceEntrant,
  RoundResult,
  TimingResult,
  UpgradeKey,
  UpgradeLevels,
  VehicleId,
} from '../types/game'

export function boostPoints(v: number) {
  const i = anchors.findIndex((n) => n >= v)
  if (i <= 0) return 0
  return (
    tuning.curve[i - 1] +
    ((v - anchors[i - 1]) * (tuning.curve[i] - tuning.curve[i - 1])) /
      (anchors[i] - anchors[i - 1])
  )
}
export function calculateRoundDistance(
  result: TimingResult,
  vehicleId: VehicleId,
  upgrades: UpgradeLevels,
  equal = false,
): RoundResult {
  const vehicle = VEHICLES[vehicleId],
    points = result.overloaded ? 0 : boostPoints(result.value)
  const baseDistance = points * tuning.metres
  const engineBonus = equal
    ? 0
    : baseDistance * (ENGINE_MULTIPLIER[upgrades.engine] * vehicle.power - 1)
  const turboBonus =
    !equal && result.value >= 95 && points
      ? (TURBO_BONUS[upgrades.turbo] + vehicle.turbo) * tuning.metres
      : 0
  const penalty = result.overloaded
    ? tuning.loss *
      (equal
        ? 1
        : 1 - PROTECTION[upgrades.transmission] - vehicle.reliability * 0.015)
    : 0
  return {
    ...result,
    points,
    baseDistance,
    engineBonus,
    turboBonus,
    recoveryDistance: 0,
    penalty,
    totalDistance: baseDistance + engineBonus + turboBonus,
  }
}
export function rewardForFinish(
  rank: number,
  entrant: RaceEntrant,
  firstCareerWin = false,
) {
  return (
    (REWARDS.ranks[rank - 1] ?? 100) +
    entrant.stats.perfects * REWARDS.perfect +
    (entrant.stats.overloads === 0 ? REWARDS.cleanRace : 0) +
    (firstCareerWin && rank === 1 ? REWARDS.firstCareerWin : 0)
  )
}

export function purchaseVehicle(
  profile: PlayerProfile,
  vehicleId: VehicleId,
): PlayerProfile {
  const price = VEHICLES[vehicleId].price
  if (profile.ownedVehicles.includes(vehicleId) || profile.coins < price)
    return profile
  return {
    ...profile,
    coins: profile.coins - price,
    ownedVehicles: [...profile.ownedVehicles, vehicleId],
  }
}

export function purchaseUpgrade(
  profile: PlayerProfile,
  vehicleId: VehicleId,
  key: UpgradeKey,
): PlayerProfile {
  if (!profile.ownedVehicles.includes(vehicleId)) return profile
  const current = profile.upgrades[vehicleId][key]
  if (current >= 5) return profile
  const cost = UPGRADE_COST[current + 1]
  if (profile.coins < cost) return profile
  return {
    ...profile,
    coins: profile.coins - cost,
    upgrades: {
      ...profile.upgrades,
      [vehicleId]: { ...profile.upgrades[vehicleId], [key]: current + 1 },
    },
  }
}

export function applyRaceReward(
  profile: PlayerProfile,
  raceId: string,
  coins: number,
  rank: number,
  player: RaceEntrant,
): PlayerProfile {
  if (profile.rewardedRaceIds.includes(raceId)) return profile
  return {
    ...profile,
    coins: profile.coins + coins,
    rewardedRaceIds: [...profile.rewardedRaceIds.slice(-39), raceId],
    stats: {
      ...profile.stats,
      races: profile.stats.races + 1,
      wins: profile.stats.wins + Number(rank === 1),
      podiums: profile.stats.podiums + Number(rank <= 3),
      perfects: profile.stats.perfects + player.stats.perfects,
      overloads: profile.stats.overloads + player.stats.overloads,
      coinsEarned: profile.stats.coinsEarned + coins,
    },
  }
}
