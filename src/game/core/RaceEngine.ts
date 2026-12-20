import {
  BOT_COLORS,
  BOT_NAMES,
  BOT_PERSONALITIES,
  DIFFICULTY,
  TRACKS,
  VEHICLES,
  tuning,
} from '../../config/gameConfig'
import { calculateRoundDistance } from '../../economy/economy'
import type {
  RaceEntrant,
  RacePhase,
  RaceSettings,
  UpgradeLevels,
  VehicleId,
} from '../../types/game'
import {
  timingLabel,
  valueAt,
  windows,
  type Rhythm,
} from '../timing/TimingEngine'
import { SeededRandom } from './SeededRandom'

// Primitive of 1 - cos(2πu). One pulse integrates to exactly its signed budget.
const tau = Math.PI * 2
export function fraction(u: number) {
  return u >= 1 ? 1 : u <= 0 ? 0 : u - Math.sin(tau * u) / tau
}
function distance(e: RaceEntrant, s: number) {
  return e.anchor + e.baseSpeed * s + e.pulse * fraction(s / e.boostDuration)
}
export const PHOTO_MS = 180
export function comboName(e: RaceEntrant) {
  return e.streak >= 2
    ? 'PERFECT STREAK'
    : e.combo >= 5
      ? 'UNSTOPPABLE'
      : e.combo === 4
        ? 'ON FIRE'
        : e.combo === 3
          ? 'TRIPLE BOOST'
          : e.combo === 2
            ? 'DOUBLE BOOST'
            : ''
}
export type GridSlot = Pick<
  RaceEntrant,
  'id' | 'name' | 'color' | 'vehicleId' | 'human' | 'cosmetics'
>
export interface OnlineGrid {
  slots: GridSlot[]
  ms: readonly number[]
  grace: number
}
export class RaceEngine {
  readonly settings: RaceSettings
  readonly entrants: RaceEntrant[]
  readonly raceId: string
  readonly trackLength: number
  readonly totalRaceDistance: number
  phase: RacePhase = 'COUNTDOWN'
  round = 0
  showNames = false
  countdown = 3
  winnerIds: string[] = []
  finished = false
  profile: Rhythm = 'STANDARD'
  next: Rhythm = 'STANDARD'
  roundStart = 0
  resolveAt = 0
  now = 0
  go: number
  firstFinish = Infinity
  gap = Infinity
  passAt = -Infinity
  leaderAt = -Infinity
  firstPass = -1
  firstBoost = -1
  changes = 0
  leads = 0
  lockedAt = -Infinity
  private rng: SeededRandom
  private before: RacePhase = 'COUNTDOWN'
  private pausedAt = 0
  private rankingIds: string[]
  private seed: number
  constructor(
    settings: RaceSettings,
    levels: UpgradeLevels,
    now = performance.now(),
    readonly online?: OnlineGrid,
  ) {
    this.settings = {
      ...settings,
      botCount: Math.max(online ? 0 : 1, Math.min(9, settings.botCount)),
      laps: Math.max(1, Math.min(5, settings.laps)),
    }
    this.seed = settings.seed ?? Date.now()
    this.rng = new SeededRandom(this.seed)
    this.raceId = crypto.randomUUID?.() ?? Date.now() + '-' + performance.now()
    this.trackLength = TRACKS[settings.trackId].length
    this.totalRaceDistance = this.trackLength * this.settings.laps
    this.now = now
    this.go = now + 2550
    // Keep the original six-slot gameplay RNG consumption independent of catalogue size.
    for (let i = 0; i < 5; i++) this.rng.next()
    const cars = new SeededRandom(this.seed).shuffle(
      (Object.keys(VEHICLES) as VehicleId[]).filter(
        (id) => id !== settings.vehicleId,
      ),
    )
    const l =
      1 + ['EASY', 'NORMAL', 'HARD', 'EXPERT'].indexOf(settings.difficulty)
    this.entrants = Array.from(
      { length: this.settings.botCount + 1 },
      (_, i) => {
        const d = -Math.floor(i / 2) * 3.7 - (i % 2) * 0.6
        return {
          id: i ? 'bot-' + (i - 1) : 'player',
          name: i ? BOT_NAMES[i - 1] : 'YOU',
          human: !i,
          vehicleId: i ? cars[(i - 1) % cars.length] : settings.vehicleId,
          color: i ? BOT_COLORS[i - 1] : VEHICLES[settings.vehicleId].primary,
          personality: i ? BOT_PERSONALITIES[(i - 1) % 4] : 'BALANCED',
          upgrades: i
            ? { engine: l, turbo: l, control: l, transmission: l }
            : { ...levels },
          totalDistance: d,
          visualDistance: d,
          anchor: d,
          lane: [-0.4, 0.4, -1.2, 1.2, -2, 2, -2.8, 2.8, -3.6, 3.6][i],
          baseSpeed: tuning.base,
          currentSpeed: 0,
          targetSpeed: 0,
          acceleration: 0,
          boostEnergy: 0,
          boostDuration: 1,
          overloadPenalty: 0,
          pulse: 0,
          combo: 0,
          streak: 0,
          inputs: 0,
          results: [],
          boostMeters: 0,
          window: [],
          roundLocked: false,
          botLockAt: Infinity,
          finished: false,
          stats: {
            attempts: 0,
            totalValue: 0,
            highest: 0,
            perfects: 0,
            overloads: 0,
            overtakes: 0,
            upgradeBonusDistance: 0,
          },
        }
      },
    )
    // Everyone starts level online. A car choice has no effect on the clock or grid.
    if (online) {
      this.settings.equalPerformance = true
      let bot = 0
      this.entrants.forEach((e, i) => {
        Object.assign(e, online.slots[i], {
          totalDistance: 0,
          visualDistance: 0,
          anchor: 0,
        })
        if (!e.human) e.personality = BOT_PERSONALITIES[bot++ % 4]
      })
    }
    this.rankingIds = this.entrants.map((e) => e.id)
  }
  get player() {
    return this.entrants[0]
  }
  get time() {
    return Math.max(0, (Math.min(this.now, this.firstFinish) - this.go) / 1000)
  }
  get lap() {
    return Math.min(
      this.settings.laps,
      1 + Math.floor(this.player.totalDistance / this.trackLength),
    )
  }
  get ranking() {
    return [...this.entrants].sort(
      (a, b) =>
        Number(!!a.dnf) - Number(!!b.dnf) ||
        (a.finishAt ?? Infinity) - (b.finishAt ?? Infinity) ||
        b.totalDistance - a.totalDistance,
    )
  }
  get photo() {
    return this.gap <= PHOTO_MS
  }
  get elapsed() {
    return this.now - this.roundStart
  }
  get counterValue() {
    return this.player.roundLocked
      ? this.player.lastResult!.rawValue
      : this.round
        ? valueAt(this.player.window, this.elapsed)
        : 1
  }
  get progress() {
    const v = this.counterValue,
      w = this.player.window
    return this.round && !this.player.roundLocked && v < 101
      ? (v - 1 + (this.elapsed - w[v]) / (w[v + 1] - w[v])) / 100
      : Math.min(1, v / 100)
  }
  private rhythm(n: number): Rhythm {
    if (this.settings.turboRounds && n % 5 === 0) return 'TURBO'
    return !this.settings.variation || n === 1
      ? 'STANDARD'
      : new SeededRandom(this.seed + n * 7919).pick([
          'STANDARD',
          'FAST',
          'ACCELERATING',
        ] as const)
  }
  private start(at: number) {
    this.round++
    this.phase = 'TIMING_ACTIVE'
    this.roundStart = at
    this.profile = this.next
    this.next = this.rhythm(this.round + 1)
    const { equalPerformance: eq, counterSpeed, difficulty } = this.settings
    const order = this.ranking.filter((e) => !e.human)
    for (const e of this.entrants) {
      e.roundLocked = false
      e.anchor = e.totalDistance
      e.window = windows(
        counterSpeed,
        eq ? 1 : e.upgrades.control,
        eq ? 0 : VEHICLES[e.vehicleId].control,
        this.profile,
        this.online?.ms,
      )
      if (e.human) continue
      const d = DIFFICULTY[difficulty],
        safe = e.personality === 'SAFE',
        attack =
          e.personality === 'AGGRESSIVE' ||
          (e.personality === 'COMEBACK' && order.indexOf(e) >= order.length / 2)
      const aim = (safe ? 76 : attack ? 91 : 84) + d.ambition
      const miss =
        this.rng.next() < d.overloadChance * (safe ? 0.25 : attack ? 1.8 : 0.7)
      const target = Math.min(
        100,
        Math.max(1, Math.round(aim + d.error * (this.rng.next() * 2 - 1))),
      )
      e.botLockAt = miss
        ? e.window[101]
        : e.window[target] +
          (e.window[target + 1] - e.window[target]) * this.rng.next()
    }
    // Short shared guard also leaves room for queued input timestamps on slower devices.
    this.resolveAt =
      at +
      Math.max(...this.entrants.map((e) => e.window[101])) +
      (this.online?.grace ?? 120)
  }
  private lock(e: RaceEntrant, ms: number) {
    const rawValue = valueAt(e.window, ms),
      overloaded = rawValue > 100,
      value = Math.min(100, rawValue)
    e.lastResult = calculateRoundDistance(
      {
        rawValue,
        value,
        overloaded,
        elapsedMs: ms,
        label: timingLabel(rawValue),
      },
      e.vehicleId,
      e.upgrades,
      this.settings.equalPerformance,
    )
    e.roundLocked = true
    if (e.human && !this.online) {
      this.phase = 'RESULT_LOCKED'
      this.lockedAt = this.roundStart + ms
    }
  }
  private resolve() {
    for (const e of this.entrants) {
      if (this.online && (e.dnf || e.finished)) continue
      const r = e.lastResult!,
        v = r.overloaded ? 0 : r.value,
        s = e.stats
      s.attempts++
      s.totalValue += v
      s.highest = Math.max(s.highest, v)
      s.overloads += +r.overloaded
      s.perfects += +(v === 100)
      s.upgradeBonusDistance += r.engineBonus + r.turboBonus
      e.results.push(v)
      e.combo = v >= 90 ? e.combo + 1 : 0
      e.streak = v === 100 ? e.streak + 1 : 0
      if (e.pulse > 0) e.boostMeters += e.pulse
      e.applied = r
      e.boostDuration = r.overloaded ? tuning.penaltySeconds : tuning.duration
      e.pulse = r.overloaded
        ? (-e.baseSpeed * r.penalty * e.boostDuration) / 2
        : r.totalDistance * (1 + (e.combo >= 2 ? tuning.combo : 0))
      if (e.human && v && this.firstBoost < 0) this.firstBoost = this.time
    }
    this.start(this.resolveAt)
    // Even the shortest possible next window fully consumes its pulse. No stacking.
    for (const e of this.entrants)
      e.boostDuration = Math.min(
        e.boostDuration,
        (this.resolveAt - this.roundStart) / 1000,
      )
  }
  private move(at: number) {
    let s = (at - this.roundStart) / 1000
    for (const e of this.entrants) {
      if (
        e.dnf ||
        e.finishAt != null ||
        distance(e, s) < this.totalRaceDistance
      )
        continue
      let lo = 0,
        hi = s
      for (let i = 0; i < 35; i++) {
        const mid = (lo + hi) / 2
        if (distance(e, mid) < this.totalRaceDistance) lo = mid
        else hi = mid
      }
      e.finishAt = this.roundStart + hi * 1000
      this.firstFinish = Math.min(this.firstFinish, e.finishAt)
    }
    this.now = this.online ? at : Math.min(at, this.firstFinish + PHOTO_MS)
    s = (this.now - this.roundStart) / 1000
    for (const e of this.entrants) {
      if (this.online && (e.dnf || e.finishAt != null)) {
        e.finished = e.finishAt != null
        if (e.finished)
          e.totalDistance = e.visualDistance = this.totalRaceDistance
        e.currentSpeed = e.boostEnergy = e.acceleration = e.overloadPenalty = 0
        continue
      }
      if (e.finishAt != null && e.finishAt > this.now) e.finishAt = undefined
      e.finished = e.finishAt != null
      const u = Math.min(1, s / e.boostDuration),
        w = tau * u
      e.totalDistance = e.visualDistance = distance(e, s)
      e.boostEnergy = Math.max(0, e.pulse) * (1 - fraction(u))
      e.currentSpeed =
        e.baseSpeed + (e.pulse * (1 - Math.cos(w))) / e.boostDuration
      e.acceleration = (e.pulse * tau * Math.sin(w)) / e.boostDuration ** 2
      e.targetSpeed =
        e.baseSpeed + (u < 0.5 ? (2 * e.pulse) / e.boostDuration : 0)
      e.overloadPenalty = Math.max(0, 1 - e.currentSpeed / e.baseSpeed)
    }
    const rank = this.ranking,
      ids = rank.map((e) => e.id),
      old = this.rankingIds
    for (let i = 0; i < rank.length; i++) {
      const car = rank[i]
      if (car.dnf) continue
      if (this.round > 1 && !car.finished && i + 1 > (car.worstPlace ?? 1))
        car.worstPlace = i + 1
      if (this.online || !car.human) {
        const before = old.indexOf(car.id)
        if (before > i) {
          let gain = before - i
          for (const other of rank)
            if (other.dnf && old.indexOf(other.id) < before) gain--
          car.stats.overtakes += Math.max(0, gain)
        }
      }
    }
    const gain = old.indexOf('player') - ids.indexOf('player')
    if (gain !== 0) this.changes++
    if (gain > 0) {
      this.player.stats.overtakes += gain
      if (this.firstPass < 0) this.firstPass = this.time
      if (this.now - this.passAt > 1800) this.passAt = this.now
    }
    if (old[0] !== ids[0]) {
      this.leads++
      if (ids[0] === 'player') this.leaderAt = this.now
    }
    this.rankingIds = ids
    if (
      this.online
        ? this.entrants.every((e) => e.finished || e.dnf)
        : this.now >= this.firstFinish + PHOTO_MS
    ) {
      for (const e of this.entrants)
        e.boostMeters += Math.max(0, e.pulse) * fraction(s / e.boostDuration)
      this.gap = (rank[1]?.finishAt ?? Infinity) - this.firstFinish
      this.winnerIds = rank
        .filter((e) => (e.finishAt ?? Infinity) - this.firstFinish < 1)
        .map((e) => e.id)
      this.finished = true
      this.phase = 'RACE_FINISHED'
    }
  }
  update(now = performance.now()) {
    if (this.finished || this.phase === 'PAUSED') return
    now = Math.max(this.now, now)
    if (!this.round) {
      this.countdown = Math.max(0, Math.ceil((this.go - now) / 850))
      if (now < this.go) {
        this.now = now
        return
      }
      this.start(this.go)
    }
    while (!this.finished) {
      const at = Math.min(now, this.resolveAt)
      this.move(at)
      if (this.finished) return
      for (const e of this.entrants) {
        const ms = Math.min(e.botLockAt, e.window[101])
        if (!e.roundLocked && at >= this.roundStart + ms) this.lock(e, ms)
      }
      if (at < this.resolveAt) return
      this.resolve()
    }
  }
  // Online automatic misses remain provisional until the shared resolution boundary.
  acceptInput(id: string, round: number, at: number) {
    const e = this.entrants.find((x) => x.id === id)
    if (
      !this.online ||
      !e?.human ||
      e.finished ||
      e.dnf ||
      !round ||
      this.finished ||
      round !== this.round ||
      (e.roundLocked && !e.lastResult?.overloaded) ||
      at < this.roundStart ||
      at >= this.roundStart + e.window[101]
    )
      return
    this.lock(e, at - this.roundStart)
    e.inputs++
    return e.lastResult
  }
  stop(timestamp = performance.now()) {
    if (this.phase === 'PAUSED' || this.finished) return false
    this.update(timestamp)
    const ms = timestamp - this.roundStart
    if (
      !this.round ||
      this.finished ||
      ms < 0 ||
      ms >= this.player.window[101] ||
      (this.player.roundLocked && !this.player.lastResult?.overloaded)
    )
      return false
    this.player.inputs++
    this.lock(this.player, ms)
    return true
  }
  pause(at = performance.now()) {
    if (this.phase === 'PAUSED' || this.finished) return
    this.update(at)
    if (this.finished) return
    this.before = this.phase
    this.pausedAt = this.now
    this.phase = 'PAUSED'
  }
  resume(at = performance.now()) {
    if (this.phase !== 'PAUSED') return
    const dt = Math.max(0, at - this.pausedAt)
    this.now += dt
    this.go += dt
    this.roundStart += dt
    this.resolveAt += dt
    this.passAt += dt
    this.leaderAt += dt
    this.lockedAt += dt
    this.firstFinish += dt
    for (const e of this.entrants) if (e.finishAt != null) e.finishAt += dt
    this.phase = this.before
  }
  snapshot() {
    return {
      phase: this.phase,
      player: this.player,
      entrants: this.entrants,
      round: this.round,
      counterValue: this.counterValue,
      ranking: this.ranking,
      lap: this.lap,
      time: this.time,
      finished: this.finished,
    }
  }
}
