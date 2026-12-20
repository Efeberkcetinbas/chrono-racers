import { validStyle } from '../../shared/cosmetics'
import { TRACK_IDS, VEHICLE_IDS } from '../types/game'
import { WEATHER, SKIES } from '../../shared/weather'
import { io, type Socket } from 'socket.io-client'
import {
  VERSION,
  type Act,
  type Frame,
  type Reply,
  type Room,
  type Ticket,
} from '../../shared/protocol'
const env = (
  import.meta as ImportMeta & { env: { VITE_MULTIPLAYER_URL?: string } }
).env
const local = ['localhost', '127.0.0.1'].includes(location.hostname)
export const endpoint = (
  env.VITE_MULTIPLAYER_URL || (local ? 'http://127.0.0.1:3001' : '')
).replace(/\/$/, '')
const ticketKey = 'chrono-friends-session'
export function saved(): Ticket | undefined {
  try {
    const x = JSON.parse(sessionStorage.getItem(ticketKey) ?? 'null')
    if (x?.token && x?.id && x?.code)
      return { id: x.id, code: x.code, token: x.token }
  } catch {}
}
export function invite(code: string) {
  const url = new URL(location.pathname, location.origin)
  url.searchParams.set('room', code)
  return url.href
}
export class Connection {
  socket?: Socket
  room?: Room
  ticket?: Ticket
  status = 'Multiplayer sunucusu başlatılıyor…'
  error = ''
  sync = false
  online = false
  ping = 0
  jitter = 0
  offset = 0
  target = 0
  ack = 0
  lastSync = 0
  frames: Frame[] = []
  rate = 0
  count = 0
  since = 0
  lost = 0
  total = 0
  private last = 0
  private watchdog?: number
  private backoff?: number
  private version = 0
  private observers = new Set<() => void>()
  subscribe = (fn: () => void) => {
    this.observers.add(fn)
    return () => {
      this.observers.delete(fn)
    }
  }
  value = () => this.version
  notify = () => {
    this.version++
    for (const fn of this.observers) fn()
  }
  get connected() {
    return this.online && this.sync && performance.now() - this.lastSync < 11500
  }
  open() {
    this.close()
    this.status = 'Multiplayer sunucusu başlatılıyor…'
    this.error = ''
    if (!endpoint || (!local && !endpoint.startsWith('https://'))) {
      this.status = ''
      this.error = 'Online sunucu henüz yapılandırılmadı. Botlu yarışlar açık.'
      this.notify()
      return
    }
    const s = (this.socket = io(endpoint, {
      transports: ['websocket'],
      auth: { version: VERSION },
      timeout: 9000,
      reconnectionDelay: 700,
      reconnectionDelayMax: 3200,
      forceNew: true,
      autoConnect: false,
    }))
    s.on('clock', (reply: (t: number) => void) => reply(performance.now()))
    s.on('sync', (data) => {
      this.ping = data.ping
      this.jitter = data.jitter
      this.target = data.offset
      this.lastSync = performance.now()
      if (!this.sync) this.offset = this.target
      if (data.count >= 3 && !this.sync) {
        this.sync = true
        this.status = ''
        if (
          !this.error.includes('Oturum') &&
          !this.error.includes('Oda bulunamadı')
        )
          this.error = ''
        clearTimeout(this.watchdog)
        this.notify()
      }
    })
    s.on('connect', () => {
      this.online = true
      this.status = 'Saatler eşitleniyor…'
      this.error = ''
      this.notify()
      if (this.ticket) void this.act({ kind: 'resume', ...this.ticket })
    })
    s.on('connect_error', (err) => {
      if (!s.active) {
        this.error = err.message
        this.status = ''
        clearTimeout(this.watchdog)
      } else if (!this.ticket)
        this.status = 'Sunucu bekleniyor. Bağlantı yeniden deneniyor…'
      this.notify()
    })
    s.on('disconnect', () => {
      this.online = this.sync = false
      this.status = 'Yeniden bağlanılıyor…'
      this.notify()
      clearTimeout(this.backoff)
      this.backoff = window.setTimeout(() => {
        if (!s.connected) {
          this.room = undefined
          this.ticket = undefined
          this.error = 'Bağlantı zaman aşımına uğradı.'
          this.notify()
        }
      }, 30000)
    })
    s.on('shutdown', (reason: string) => {
      this.forget(reason)
      this.status = ''
    })
    s.on('removed', (reason: string) => this.forget(reason))
    s.on('room', (r: Room) => {
      if (
        !TRACK_IDS.includes(r?.options?.trackId) ||
        !Array.isArray(r.grid) ||
        !r.grid.every(
          (s) =>
            VEHICLE_IDS.includes(s.vehicleId) &&
            (s.cosmetics === undefined || validStyle(s.cosmetics)),
        ) ||
        !WEATHER.includes(r?.options?.weather) ||
        (r.raceId &&
          (!Array.isArray(r.weatherPlan) ||
            !r.weatherPlan.length ||
            r.weatherPlan.length > 6 ||
            !r.weatherPlan.every((w) => SKIES.includes(w))))
      ) {
        this.error = 'Pist, hava veya araç verisi geçersiz.'
        this.notify()
        return
      }
      if (this.room?.raceId !== r.raceId) {
        this.frames = []
        this.count = this.total = this.lost = 0
        this.since = performance.now()
      }
      this.room = r
      this.notify()
    })
    s.on('frame', (f: Frame) => {
      if (this.room?.raceId !== f.raceId) return
      const last = this.frames.at(-1)
      if (last && last.seq >= f.seq) return
      if (last) {
        this.lost += f.seq - last.seq - 1
        this.total += f.seq - last.seq
      }
      this.frames.push(f)
      if (this.frames.length > 14) this.frames.shift()
      this.count++
      const t = performance.now()
      if (t - this.since > 1000) {
        this.rate = (this.count * 1000) / (t - this.since)
        this.since = t
        this.count = 0
      }
    })
    s.connect()
    this.watchdog = window.setTimeout(() => {
      if (!this.connected) {
        this.status = ''
        this.error = 'Sunucuya ulaşılamadı. Yeniden deneyin.'
        this.notify()
      }
    }, 70000)
    this.notify()
  }
  time(t: number) {
    const dt = Math.max(0, t - this.last)
    this.last = t
    this.offset += Math.max(
      -dt * 0.003,
      Math.min(dt * 0.003, this.target - this.offset),
    )
    return t + this.offset
  }
  async act(a: Act): Promise<Reply> {
    const s = this.socket
    if (!s?.connected) return { error: 'Bağlantı kesildi.' }
    const start = performance.now()
    let ret: Reply
    try {
      ret = await s
        .timeout(a.kind === 'stop' ? 1500 : 6000)
        .emitWithAck('act', a)
    } catch {
      ret = { error: 'Sunucu yanıt vermedi. Tekrar deneyin.' }
    }
    if (this.socket !== s) return ret
    if (a.kind === 'stop') {
      this.ack = performance.now() - start
      return ret
    }
    if (a.kind === 'resume' && ret.error) {
      this.forget(ret.error)
      return ret
    }
    if (ret.ticket) {
      this.ticket = ret.ticket
      sessionStorage.setItem(ticketKey, JSON.stringify(ret.ticket))
    }
    if (a.kind === 'leave') this.forget('')
    this.error = ret.error ?? ''
    this.notify()
    return ret
  }
  forget(message: string) {
    this.room = undefined
    this.ticket = undefined
    this.frames = []
    sessionStorage.removeItem(ticketKey)
    this.error = message
    this.notify()
  }
  close() {
    clearTimeout(this.watchdog)
    clearTimeout(this.backoff)
    this.socket?.removeAllListeners()
    this.socket?.disconnect()
    this.socket = undefined
    this.online = this.sync = false
  }
}
