import { awards } from '../shared/awards'
import { RaceEngine } from '../src/game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../src/config/gameConfig'
import {
  GRACE,
  ONLINE_MS,
  settings,
  type Room,
  type Result,
  type Frame,
  type CarFrame,
} from '../shared/protocol'
const round = (x: number) => Math.round(x * 1000) / 1000
export function makeRace(room: Room) {
  const cfg = settings(room.options, room.grid)
  return new RaceEngine(cfg, DEFAULT_UPGRADES(), 0, {
    slots: room.grid,
    ms: ONLINE_MS[room.options.speed],
    grace: GRACE,
  })
}
export function snapshot(
  e: RaceEngine,
  seq: number,
  tick: number,
  rooms: number,
  users: number,
): Frame {
  const rank = e.ranking
  return {
    raceId: e.raceId,
    seq,
    at: e.now,
    round: e.round,
    start: e.roundStart,
    end: e.resolveAt,
    profile: e.profile,
    next: e.next,
    tick,
    rooms,
    users,
    cars: e.entrants.map((d): CarFrame => [
      round(d.totalDistance),
      round(d.currentSpeed),
      round(d.acceleration),
      d.lane,
      Math.min(
        e.settings.laps,
        1 + Math.floor(d.totalDistance / e.trackLength),
      ),
      rank.indexOf(d),
      round(d.boostEnergy),
      round(d.overloadPenalty),
      d.applied?.rawValue ?? 0,
      d.combo,
      d.streak,
      d.stats.overtakes,
      d.dnf ? -1 : d.finished ? 1 : 0,
      d.roundLocked && !d.lastResult?.overloaded ? d.lastResult!.rawValue : 0,
      round(d.pulse),
    ]),
  }
}
export function result(e: RaceEngine): Result {
  return {
    awards: awards(e.ranking, e.winnerIds),
    winners: e.winnerIds,
    photo: e.photo,
    rows: e.ranking.map((d) => ({
      id: d.id,
      time: d.finishAt == null ? null : round(d.finishAt - e.go),
      gap: d.finishAt == null ? null : round(d.finishAt - e.firstFinish),
      best: d.stats.highest,
      perfect: d.stats.perfects,
      overload: d.stats.overloads,
      passes: d.stats.overtakes,
      dnf: !!d.dnf,
    })),
  }
}
