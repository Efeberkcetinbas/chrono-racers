import { weatherAt } from '../../../shared/weather'
import { RaceEngine } from '../core/RaceEngine'
import type { CameraMode, RaceEntrant } from '../../types/game'
import { Director } from './Director'

// 12.5 Hz ring. Neither video nor server packets are retained.
const capacity = 4096,
  stride = 9
export const reelDuration = 12000
export type Moment = { at: number; kind: string; car: number; score: number }
export type Shot = Moment & {
  camera: CameraMode
  start: number
  duration: number
}
export class Highlights {
  readonly data: Float32Array
  readonly events: Moment[] = []
  private width: number
  private last = -Infinity
  private fire: Float64Array
  private passes: Int16Array
  private passTime: Float64Array
  private gained: Uint8Array
  private leader = -1
  private battle = -Infinity
  private corner = false
  private finish = -1
  private cursor = 0
  count = 0
  constructor(private fx: Director) {
    const n = fx.cars.length
    this.width = 2 + n * stride
    this.data = new Float32Array(capacity * this.width)
    this.fire = new Float64Array(n).fill(-Infinity)
    this.passes = new Int16Array(n)
    this.passTime = new Float64Array(n).fill(-Infinity)
    this.gained = new Uint8Array(n)
  }
  private note(kind: string, car: number, score: number, at = this.last) {
    if (
      this.events.some((x) => x.kind === kind && at - x.at < 1800 && x.at <= at)
    )
      return
    const event = {
      at,
      kind,
      car,
      score: score + (this.fx.cars[car] === this.fx.player ? 1 : 0),
    }
    if (this.events.length === 96) {
      let low = 0
      for (let i = 1; i < 96; i++)
        if (this.events[i].score < this.events[low].score) low = i
      if (this.events[low].score > event.score) return
      this.events[low] = event
    } else this.events.push(event)
  }
  record(rank: RaceEntrant[]) {
    const f = this.fx,
      e = f.e,
      t = f.now
    if (
      !e.round ||
      t < 0 ||
      !Number.isFinite(t) ||
      (!e.finished && t - this.last < 80) ||
      t <= this.last
    )
      return
    this.last = t
    let j = (this.count++ % capacity) * this.width
    this.data[j++] = t
    this.data[j++] = e.time
    const lead = e.entrants.indexOf(rank[0])
    if (this.leader !== -1 && lead !== this.leader && e.round > 1)
      this.note('LEAD CHANGE', lead, 7)
    this.leader = lead
    if (
      !this.corner &&
      rank[0].visualDistance >= e.totalRaceDistance - e.trackLength * 0.075
    ) {
      this.corner = true
      this.note('FINAL CORNER', lead, 5)
    }
    if (rank[0].finished && this.finish < 0) this.finish = t
    for (let i = 0; i < f.cars.length; i++) {
      const c = f.cars[i],
        d = c.driver
      this.data[j++] = d.visualDistance
      this.data[j++] = d.currentSpeed
      this.data[j++] = d.acceleration
      this.data[j++] = d.boostEnergy
      this.data[j++] = d.overloadPenalty
      this.data[j++] = c.at
      this.data[j++] = c.power
      this.data[j++] = c.lane
      this.data[j++] = d.dnf ? -1 : d.finished ? 1 : 0
      if (this.fire[i] !== c.at) {
        this.fire[i] = c.at
        if (c.power === 1) this.note('PERFECT TURBO', i, 9)
        if (c.power < 0) this.note('ENGINE FAILURE', i, 6)
      }
      const change = d.stats.overtakes - this.passes[i]
      if (change > 0) {
        if (t - this.passTime[i] > 420) {
          this.passTime[i] = t
          this.gained[i] = 0
        }
        this.gained[i] += change
        if (this.gained[i] >= 2) this.note('MULTI PASS', i, 8)
      }
      this.passes[i] = d.stats.overtakes
    }
    if (f.battle > this.battle) {
      this.battle = f.battle
      this.note('WHEEL TO WHEEL', e.entrants.indexOf(e.player), 6)
    }
    if (e.finished && e.photo)
      this.note('PHOTO FINISH', lead, 20, this.finish >= 0 ? this.finish : t)
  }
  private offset(i: number) {
    return (i % capacity) * this.width
  }
  shots(): Shot[] {
    if (this.count < 3) return []
    const first = this.data[this.offset(Math.max(0, this.count - capacity))],
      end = this.last
    if (end - first < 800) return []
    if (this.fx.e.entrants.every((d) => d.dnf)) return []
    const picks: Moment[] = []
    const candidates = [
      ...this.events,
      {
        at: this.finish >= 0 ? this.finish : end,
        kind: 'CHEQUERED FLAG',
        score: 4,
        car: this.leader,
      },
    ].sort((a, b) => b.score - a.score || b.at - a.at)
    for (const m of candidates) {
      if (
        m.at < first ||
        picks.some((x) => x.kind === m.kind || Math.abs(m.at - x.at) < 2300)
      )
        continue
      picks.push(m)
      if (picks.length === 4) break
    }
    for (let i = 0; picks.length < 4 && i < 4; i++) {
      const at = first + ((end - first) * i) / 4
      if (!picks.some((m) => Math.abs(m.at - at) < 1900))
        picks.push({
          at,
          kind: i ? 'RACE PACE' : 'LIGHTS OUT',
          score: 1,
          car: i ? this.leader : 0,
        })
    }
    const cameras: CameraMode[] = [
      'HELICOPTER',
      'CHASE',
      'TV BROADCAST',
      'TRACKSIDE',
    ]
    return picks
      .sort((a, b) => a.at - b.at)
      .map((m, i) => {
        const duration = Math.min(
          end - first,
          m.kind === 'PHOTO FINISH' ? 1200 : 2550,
        )
        return {
          ...m,
          camera: m.kind === 'PHOTO FINISH' ? 'TRACKSIDE' : cameras[i],
          duration,
          start: Math.max(
            first,
            Math.min(end - duration, m.at - duration * 0.54),
          ),
        }
      })
  }
  playback() {
    const src = this.fx.e
    const engine = new RaceEngine(
      { ...src.settings, weatherPlan: this.fx.sky.plan },
      src.player.upgrades,
      0,
      src.online,
    )
    engine.go = 0
    engine.round = 1
    for (let i = 0; i < engine.entrants.length; i++) {
      const d = src.entrants[i]
      Object.assign(engine.entrants[i], {
        id: d.id,
        name: d.name,
        color: d.color,
        vehicleId: d.vehicleId,
        cosmetics: d.cosmetics,
        lane: d.lane,
      })
    }
    const f = new Director(engine, () => {})
    f.replay = true
    f.intensity = this.fx.intensity
    return f
  }
  seek(f: Director, shot: Shot, u: number, cut: boolean) {
    if (!f.replay) return
    const t = shot.start + u * shot.duration,
      a = this.data
    if (cut) {
      this.cursor = Math.max(0, this.count - capacity)
      f.focus = f.cars[shot.car]
      f.camera = shot.camera
      f.cut++
    }
    while (this.cursor + 1 < this.count && a[this.offset(this.cursor + 1)] <= t)
      this.cursor++
    const i = this.offset(this.cursor),
      j = this.offset(Math.min(this.count - 1, this.cursor + 1))
    const b = i === j ? 0 : Math.max(0, Math.min(1, (t - a[i]) / (a[j] - a[i])))
    f.now = t
    f.e.now = t
    f.e.firstFinish = (a[i + 1] + b * (a[j + 1] - a[i + 1])) * 1000
    weatherAt(f.sky, f.e.time)
    for (let n = 0; n < f.cars.length; n++) {
      const c = f.cars[n],
        d = c.driver,
        k = i + 2 + n * stride,
        h = j + 2 + n * stride
      d.totalDistance = d.visualDistance = a[k] + b * (a[h] - a[k])
      d.currentSpeed = a[k + 1] + b * (a[h + 1] - a[k + 1])
      d.acceleration = a[k + 2] + b * (a[h + 2] - a[k + 2])
      d.boostEnergy = a[k + 3] + b * (a[h + 3] - a[k + 3])
      d.overloadPenalty = a[k + 4] + b * (a[h + 4] - a[k + 4])
      c.at = a[k + 5]
      c.power = a[k + 6]
      c.lane = a[k + 7] + b * (a[h + 7] - a[k + 7])
      d.dnf = a[k + 8] < 0
      d.finished = a[k + 8] > 0
    }
  }
}
