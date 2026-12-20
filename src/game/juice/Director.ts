import {
  forecast,
  weatherAt,
  weatherState,
  type Conditions,
} from '../../../shared/weather'
import { Vector3 } from 'three'
import { lab, tuning } from '../../config/gameConfig'
import type { RaceEngine } from '../core/RaceEngine'
import type { OnlineView } from '../../multiplayer/OnlineView'
import type { RaceEntrant } from '../../types/game'
import type { SoundKind } from '../audio/AudioEngine'

export const previews = [
  'perfect',
  'insane',
  'overload',
  'recovery',
  'overtake',
  'battle',
  'leader',
  'combo',
  'final',
  'gear',
  'camera',
  'tyres',
  'nitro',
] as const
export type Preview = (typeof previews)[number]
export const studio = lab && new URLSearchParams(location.search).has('studio')

export class CarFX {
  at = -Infinity
  power = 0
  recovery = Infinity
  tyres = -Infinity
  pos = new Vector3()
  yaw = 0
  drift = 0
  visible = true
  turn = 0
  kerb = 0
  lane = 0
  constructor(public driver: RaceEntrant) {
    this.lane = driver.lane
  }
  fire(now: number, power: number) {
    this.at = now
    this.power = power
    this.recovery = power < 0 ? now + tuning.penaltySeconds * 1000 : Infinity
  }
}
export function strength(value: number) {
  return value === 100 ? 1 : 0.72 * (value / 99) ** 2
}

// Read-only observer. Round transitions, never optimistic STOP or interpolated poses,
// trigger drivetrain cues. All times are relative to GO so offline pause is free.
export class Director {
  now = 0
  cars: CarFX[]
  pack = false
  camera?: import('../../types/game').CameraMode
  focus?: CarFX
  cut = 0
  replay = false
  player: CarFX
  banner = ''
  bannerUntil = 0
  group = ''
  groupUntil = 0
  pass = -Infinity
  battle = -Infinity
  pulse = -Infinity
  final = -Infinity
  combo = -Infinity
  leader = -Infinity
  recovered = -Infinity
  intensity = 1
  height = tuning.height
  fov = tuning.fov
  stats = {
    draws: 0,
    particles: 0,
    geometries: 0,
    textures: 0,
    voices: 0,
    frame: 0,
  }
  private round = 0
  private seq = -1
  private previousLeader?: RaceEntrant
  private seenFinal = false
  private nearSince = Infinity
  private behind = new Set<RaceEntrant>()
  private pending = new Set<RaceEntrant>()
  private due = Infinity
  private pausedLink = false
  readonly sky: Conditions
  constructor(
    public e: RaceEngine,
    private sound: (kind: SoundKind) => void,
  ) {
    const cfg = e.settings
    this.sky = weatherAt(
      weatherState(
        cfg.weatherPlan ??
          forecast(cfg.trackId, cfg.weather, cfg.seed ?? Date.now()),
      ),
      e.time,
    )
    this.cars = e.entrants.map((d) => new CarFX(d))
    this.player = this.cars[e.entrants.indexOf(e.player)]
  }
  private announce(kind: Preview, title: string, ms = 980) {
    this.group = title
    this.groupUntil = this.now + ms
    this.sound(kind === 'camera' || kind === 'nitro' ? 'boost' : kind)
  }
  private result(value: number) {
    const p = this.player
    const power = value > 100 ? -1 : strength(value)
    p.fire(this.now, power)
    this.sound(
      value > 100
        ? 'overload'
        : value === 100
          ? 'perfect'
          : value >= 95
            ? 'insane'
            : value >= 85
              ? 'boost'
              : value >= 70
                ? 'great'
                : value >= 40
                  ? 'good'
                  : 'weak',
    )
    if (value >= 95) {
      this.banner =
        value > 100
          ? 'ENGINE FAILURE'
          : value === 100
            ? 'PERFECT SHIFT'
            : 'INSANE BOOST'
      this.bannerUntil = this.now + 820
    }
  }
  private event(k: Preview, n = 1, name = '') {
    switch (k) {
      case 'perfect':
      case 'insane':
      case 'overload':
        this.result(k === 'perfect' ? 100 : k === 'insane' ? 98 : 101)
        break
      case 'recovery':
        this.player.recovery = Infinity
        this.player.power = 0
        this.recovered = this.now
        this.announce(k, 'ENGINE RECOVERED', 750)
        break
      case 'overtake':
        this.pass = this.now
        this.announce(
          k,
          (n === 2 ? 'DOUBLE ' : n === 3 ? 'TRIPLE ' : '') +
            'OVERTAKE  /  +' +
            n +
            (n > 1 ? ' POSITIONS' : ' POSITION') +
            (this.now - this.leader < 600 && this.e.ranking[0] === this.e.player
              ? ' · NEW LEADER'
              : ''),
        )
        break
      case 'battle':
        this.battle = this.now
        this.announce(k, name || 'WHEEL TO WHEEL')
        break
      case 'leader':
        this.leader = this.now
        this.announce(k, 'NEW LEADER' + (name ? ' · ' + name : ''))
        break
      case 'combo':
        this.combo = this.now
        this.sound(k)
        break
      case 'final':
        this.final = this.now
        this.announce(k, 'FINAL LAP', 1250)
        break
      case 'gear':
        this.sound(k)
        break
      case 'camera':
        this.pulse = this.now
        break
      case 'tyres':
        this.player.tyres = this.now
        this.sound(k)
        break
      case 'nitro':
        this.player.fire(this.now, 0.85)
        break
    }
  }
  preview(k: Preview, grid = false) {
    if (!studio || this.e.online) return
    this.pack = grid
    this.event(k)
    if (grid && (k === 'perfect' || k === 'overload'))
      for (const c of this.cars) c.fire(this.now, k === 'perfect' ? 1 : -1)
  }
  update(rank: RaceEntrant[], net?: OnlineView) {
    const e = this.e,
      p = e.player
    weatherAt(this.sky, e.time)
    this.now = Number.isFinite(e.go) ? e.now - e.go : -1
    if (!Number.isFinite(this.now) || this.now < 0) return
    if (this.now >= this.player.recovery) this.event('recovery')
    if (studio && !net) return
    const frame = net?.link.frames.at(-1)
    if (net && (!frame || !net.link.connected || e.now - frame.at > 650)) {
      this.pausedLink = true
      this.pending.clear()
      this.behind.clear()
      this.due = Infinity
      this.nearSince = Infinity
      return
    }
    if (frame && frame.seq <= this.seq) return
    const round = net?.confirmedRound ?? e.round
    if (!round) return
    // Joining an ongoing race (including a reload) establishes a silent baseline.
    const baseline =
      !!net &&
      (this.pausedLink || (this.seq < 0 && (round > 1 || this.now > 550)))
    this.pausedLink = false
    if (frame) this.seq = frame.seq
    if (round > this.round) {
      this.round = round
      if (!baseline && round === e.round && e.elapsed < 620) {
        for (const car of this.cars) {
          const d = car.driver,
            r = d.applied
          if (!r || d.finished || d.dnf) continue
          if (d === p) {
            this.result(r.rawValue)
            if (p.combo >= 2) this.event('combo')
          } else car.fire(this.now, r.overloaded ? -1 : strength(r.value))
          car.at = this.now - e.elapsed
          if (r.overloaded) car.recovery = car.at + tuning.penaltySeconds * 1000
        }
      }
    }
    if (p.dnf || p.finished) return
    if (e.lap === e.settings.laps && !this.seenFinal) {
      this.seenFinal = true
      if (!baseline) this.event('final')
    }
    const first = rank[0]
    if (
      !baseline &&
      this.previousLeader &&
      first !== this.previousLeader &&
      !this.previousLeader.dnf &&
      round > 1 &&
      this.now - this.leader > 1450 &&
      first.totalDistance > this.previousLeader.totalDistance
    )
      this.event('leader', 1, first.name)
    this.previousLeader = first
    let battle = false,
      lead = false
    for (const d of rank) {
      if (d === p) continue
      const delta = d.totalDistance - p.totalDistance
      if (d.dnf || d.finished) {
        this.behind.delete(d)
        this.pending.delete(d)
        continue
      }
      if (delta > 0.35) this.behind.add(d)
      else if (
        delta < -0.12 &&
        this.behind.delete(d) &&
        !baseline &&
        this.now - this.pass > 1300
      ) {
        this.pending.add(d)
        this.due = Math.min(this.due, this.now + 285)
      }
      if (
        round > 1 &&
        Math.abs(delta) < 2.2 &&
        Math.abs(d.lane - p.lane) < 1.85
      ) {
        battle = true
        lead ||= first === d || first === p
      }
    }
    if (this.now >= this.due) {
      const n = [...this.pending].filter(
        (d) => !d.dnf && d.totalDistance < p.totalDistance,
      ).length
      if (n) this.event('overtake', n)
      this.pending.clear()
      this.due = Infinity
    }
    this.nearSince = battle ? Math.min(this.nearSince, this.now) : Infinity
    if (
      this.now - this.nearSince > 380 &&
      this.now - this.battle > 6800 &&
      this.now > this.groupUntil + 450 &&
      this.now >= this.bannerUntil &&
      this.pending.size === 0
    ) {
      this.event('battle', 1, lead ? 'BATTLE FOR THE LEAD' : 'WHEEL TO WHEEL')
      this.nearSince = Infinity
    }
  }
}
