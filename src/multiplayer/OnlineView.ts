import { RaceEngine } from '../game/core/RaceEngine'
import { DEFAULT_UPGRADES } from '../config/gameConfig'
import { windows, timingLabel, type Rhythm } from '../game/timing/TimingEngine'
import { calculateRoundDistance } from '../economy/economy'
import { settings, GRACE, ONLINE_MS, type Room } from '../../shared/protocol'
import type { Connection } from './connection'
import type { RaceEntrant, RoundResult } from '../types/game'

// The scene consumes the same vehicle records offline and online. No local race tick runs here.
export class OnlineView extends RaceEngine {
  private index: number
  private sorted: RaceEntrant[] = []
  private seen = 0
  private previous = 0

  private passes = 0
  private sequence = 0
  private results = new Map<number, RoundResult>()
  private tables = new Map<Rhythm, number[]>()
  pending = false
  frozen = 1
  bufferMs = 95
  message = ''
  until = 0
  confirmedRound = 0
  leaderName = ''
  constructor(
    public link: Connection,
    public initial: Room,
    id: string,
  ) {
    super(
      {
        ...settings(initial.options, initial.grid),
        weatherPlan: initial.weatherPlan,
      },
      DEFAULT_UPGRADES(),
      0,
      {
        slots: initial.grid,
        ms: ONLINE_MS[initial.options.speed],
        grace: GRACE,
      },
    )
    this.index = initial.grid.findIndex((x) => x.id === id)
    this.sorted = [...this.entrants]
    this.go = Infinity
    for (const profile of [
      'STANDARD',
      'FAST',
      'TURBO',
      'ACCELERATING',
    ] as const)
      this.tables.set(
        profile,
        windows(this.settings.counterSpeed, 1, 0, profile, this.online!.ms),
      )
  }
  override get player() {
    return this.entrants[this.index]
  }
  override get ranking() {
    return this.sorted
  }
  override get counterValue() {
    return this.pending ? this.frozen : super.counterValue
  }
  override get progress() {
    return this.pending ? this.frozen / 100 : super.progress
  }
  private decoded(n: number) {
    if (!n) return undefined
    if (!this.results.has(n))
      this.results.set(
        n,
        calculateRoundDistance(
          {
            rawValue: n,
            value: Math.min(n, 100),
            elapsedMs: 0,
            label: timingLabel(n),
            overloaded: n > 100,
          },
          'rookie',
          DEFAULT_UPGRADES(),
          true,
        ),
      )
    return this.results.get(n)
  }
  override stop(stamp = performance.now()) {
    const l = this.link,
      p = this.player
    if (
      !l.connected ||
      !this.round ||
      this.pending ||
      this.finished ||
      p.roundLocked ||
      p.finished ||
      p.dnf ||
      this.phase !== 'TIMING_ACTIVE'
    )
      return false
    const round = this.round,
      seq = ++this.sequence
    this.frozen = Math.min(100, this.counterValue)
    this.pending = true
    void l
      .act({
        kind: 'stop',
        raceId: this.initial.raceId,
        roundId: round,
        sequenceId: seq,
        clientMonotonicTime: stamp,
      })
      .then((r) => {
        if (this.round !== round || this.finished) return
        this.pending = false
        if (r.result) {
          p.roundLocked = true
          p.lastResult = r.result
          this.lockedAt = this.now
        } else if (!p.roundLocked) {
          this.message = r.error ?? ''
          this.until = this.now + 1050
        }
      })
    return true
  }
  override update(t = performance.now()) {
    const l = this.link,
      r = l.room
    if (!l.sync || !r || this.finished || r.raceId !== this.initial.raceId)
      return
    const now = (this.now = Math.max(this.now, l.time(t)))
    const dt = Math.min(100, Math.max(0, t - this.previous))
    this.previous = t
    const p = this.player
    this.go = r.go || Infinity
    this.countdown = Math.min(3, Math.max(0, Math.ceil((this.go - now) / 1000)))
    const a = l.frames,
      f = a.at(-1)
    if (!f || !r.go) return
    // The next common window is already announced, independent of the delayed pose buffer.
    let round = f.round,
      start = f.start,
      end = f.end,
      profile = f.profile
    if ((!round && now >= r.go) || (round && now >= end)) {
      start = round ? end : r.go
      profile = f.next
      round++
      end = start + this.tables.get(profile)![101] + GRACE
    }
    if (round > this.round) {
      this.pending = false
      p.roundLocked = false
      this.lockedAt = -Infinity
    }
    if (round >= this.round) {
      this.round = round
      this.roundStart = start
      this.resolveAt = end
      this.profile = profile
      this.next = f.next
      p.window = this.tables.get(profile)!
    }
    if (f.seq > this.seen) {
      const old = this.sorted[0].id
      f.cars.forEach((c, i) => {
        const d = this.entrants[i]
        this.sorted[c[5]] = d
        d.lane = c[3]
        d.finished = c[12] === 1
        d.dnf = c[12] === -1
        d.combo = c[9]
        d.streak = c[10]
        d.stats.overtakes = c[11]
        d.applied = this.decoded(c[8])
        d.pulse = c[14]
        if (d !== p) {
          d.roundLocked = !!c[13]
          d.lastResult = this.decoded(c[13])
        }
        if (d === p && f.round === this.round && c[13] && !p.roundLocked) {
          p.lastResult = this.decoded(c[13])
          p.roundLocked = true
          this.pending = false
          this.lockedAt = now
        }
      })
      if (this.seen && this.sorted[0].id !== old) {
        this.leaderAt = now
        this.leaderName = this.sorted[0].name
      }
      if (
        this.seen &&
        p.stats.overtakes > this.passes &&
        now - this.passAt > 1300
      )
        this.passAt = now
      this.passes = p.stats.overtakes
      this.seen = f.seq

      this.confirmedRound = f.round
    }
    this.phase =
      round &&
      !p.roundLocked &&
      !p.finished &&
      !p.dnf &&
      !this.pending &&
      now < start + p.window[101] &&
      l.connected &&
      now - f.at < 1000
        ? 'TIMING_ACTIVE'
        : round
          ? 'RESULT_LOCKED'
          : 'COUNTDOWN'
    const target = Math.max(85, Math.min(190, 70 + l.ping / 2 + l.jitter * 2))
    this.bufferMs += Math.max(
      -dt * 0.04,
      Math.min(dt * 0.04, target - this.bufferMs),
    )
    const render = now - this.bufferMs
    let i = a.length - 1
    while (i > 0 && a[i].at > render) i--
    const left = a[i],
      right = a[i + 1] ?? left
    const u =
      right === left
        ? 0
        : Math.min(1, Math.max(0, (render - left.at) / (right.at - left.at)))
    const extra = Math.max(0, Math.min(95, render - right.at)) / 1000
    const decay = Math.exp(-dt / 42)
    for (let k = 0; k < this.entrants.length; k++) {
      const d = this.entrants[k],
        c = left.cars[k],
        b = right.cars[k]
      const goal = c[0] + (b[0] - c[0]) * u + extra * b[1]
      const gap = goal - d.visualDistance
      d.totalDistance = f.cars[k][0]
      d.visualDistance =
        gap > 6 || !this.previous
          ? goal
          : Math.max(
              d.visualDistance,
              goal - Math.max(0, gap - (d.currentSpeed * dt) / 1000) * decay,
            )
      d.currentSpeed = c[1] + (b[1] - c[1]) * u
      d.acceleration = c[2] + (b[2] - c[2]) * u
      d.boostEnergy = c[6] + (b[6] - c[6]) * u
      d.overloadPenalty = c[7] + (b[7] - c[7]) * u
    }
    if (r.result) {
      for (const d of this.entrants)
        if (d.finished) d.visualDistance = d.totalDistance
      this.finished = true
      this.phase = 'RACE_FINISHED'
      this.winnerIds = r.result.winners
      this.gap = r.result.rows[1]?.gap ?? Infinity
      this.firstFinish = this.go + (r.result.rows[0].time ?? 0)
    }
  }
  quality() {
    const l = this.link
    if (!l.connected) return 'Bağlanıyor…'
    const n = l.ping + 2 * l.jitter
    return (
      Math.round(l.ping) +
      ' ms · ' +
      (n > 180 || l.lost / Math.max(1, l.total) > 0.1
        ? 'ZAYIF'
        : n > 120
          ? 'YÜKSEK'
          : n > 60
            ? 'ORTA'
            : 'İYİ')
    )
  }
  debug() {
    const l = this.link,
      f = l.frames.at(-1)
    return [
      'RTT ' + l.ping.toFixed(1) + ' ms  Jitter ' + l.jitter.toFixed(1) + ' ms',
      'Offset ' + l.offset.toFixed(1) + ' ms  ACK ' + l.ack.toFixed(1) + ' ms',
      'Snapshots ' + l.rate.toFixed(1) + '/s  Loss ' + l.lost + '/' + l.total,
      'Buffer ' +
        this.bufferMs.toFixed(0) +
        ' ms · ' +
        l.frames.length +
        ' frames',
      'Tick ' +
        (f?.tick ?? 0) +
        ' ms  Rooms ' +
        (f?.rooms ?? 0) +
        '  Players ' +
        (f?.users ?? 0),
    ].join('\n')
  }
}
