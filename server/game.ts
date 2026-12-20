import { calendar, score } from './series'
import { forecast } from '../shared/weather'
import { createServer } from 'node:http'
import {
  randomBytes,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto'
import { Server, type Socket } from 'socket.io'
import { BOT_COLORS, BOT_NAMES, VEHICLES } from '../src/config/gameConfig'
import type { VehicleId } from '../src/types/game'
import {
  VERSION,
  defaults,
  REJOIN,
  GRACE,
  estimate,
  type Room,
  type Act,
  type Member,
  type Reply,
  type Sample,
} from '../shared/protocol'
import { schema, Limits } from './validate'
import { makeRace, result, snapshot } from './onlineRace'

type Secret = {
  socket?: Socket
  token: string
  expires: number
  seq: number
  locked: number
}
type Live = {
  room: Room
  secrets: Map<string, Secret>
  engine?: ReturnType<typeof makeRace>
  deadline: number
  seq: number
  sent: number
  idle: number
}
type Link = { game?: Live; id?: string; samples: Sample[]; lastSample: number }
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const colors = ['#ffd43b', ...BOT_COLORS]
const vehicles = Object.keys(VEHICLES) as VehicleId[]
const lobby = (r: Room) => r.phase === 'LOBBY' || r.phase === 'REMATCH_LOBBY'
const loading = (r: Room) => r.phase === 'LOADING' || r.phase === 'SYNCING'
const syncOK = (s: Socket) =>
  s.data.samples.length >= 3 && performance.now() - s.data.lastSample < 12000
const error = (error: string) => ({ error })
const token = () => randomBytes(32).toString('hex')
export type Config = {
  origins: string[]
  production?: boolean
  now?: () => number
  manual?: boolean
}
export function host(config: Config) {
  const now = config.now ?? (() => performance.now())
  const games = new Map<string, Live>(),
    limits = new Limits()
  let closing = false,
    tickCost = 0
  const allowed = (o?: string) => !!o && config.origins.includes(o)
  const http = createServer((req, res) => {
    if (allowed(req.headers.origin))
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin!)
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'GET' || req.url !== '/health') {
      res.writeHead(404).end()
      return
    }
    res.writeHead(closing ? 503 : 200, { 'Content-Type': 'application/json' })
    res.end(
      JSON.stringify({
        ok: !closing,
        protocol: VERSION,
        rooms: games.size,
        connections: io.engine.clientsCount,
      }),
    )
  })
  const io = new Server(http, {
    transports: ['websocket'],
    maxHttpBufferSize: 4096,
    perMessageDeflate: false,
    pingInterval: 5000,
    pingTimeout: 6000,
    cors: { origin: config.origins },
    allowRequest: (req, next) =>
      next(
        null,
        !closing && allowed(req.headers.origin) && io.engine.clientsCount < 140,
      ),
  })
  function roomCode() {
    let c = ''
    do {
      c = Array.from(
        { length: 6 },
        () => alphabet[randomInt(alphabet.length)],
      ).join('')
    } while (games.has(c))
    return c
  }
  function refreshGrid(r: Room) {
    if (!lobby(r)) return
    const free = colors.filter((c) => !r.members.some((m) => m.color === c))
    r.grid = [
      ...r.members.map(({ id, name, vehicleId, cosmetics }) => ({
        id,
        name,
        vehicleId,
        cosmetics,
        color: cosmetics?.primary ?? VEHICLES[vehicleId].primary,
        human: true,
      })),
      ...Array.from({ length: r.options.bots }, (_, i) => ({
        id: 'bot-' + i,
        name: BOT_NAMES[i],
        vehicleId: vehicles[(i + 1) % vehicles.length],
        color: free[i],
        human: false,
      })),
    ]
  }
  function publish(g: Live) {
    refreshGrid(g.room)
    io.to(g.room.code).emit('room', g.room)
  }
  function migrate(r: Room) {
    if (!r.members.some((m) => m.connected && m.id === r.host))
      r.host = r.members.find((m) => m.connected)?.id ?? ''
  }
  function reset(g: Live, notice = '', rematch = false) {
    const r = g.room
    r.phase = rematch ? 'REMATCH_LOBBY' : 'LOBBY'
    r.go = 0
    r.raceId = ''
    delete r.weatherPlan
    r.notice = notice
    delete r.result
    delete g.engine
    for (const m of r.members) {
      m.ready = false
      m.loaded = false
    }
  }
  function remove(g: Live, id: string, kicked = false) {
    const r = g.room,
      secret = g.secrets.get(id)
    if (!secret) return
    const s = secret.socket
    if (s) {
      s.data.game = undefined
      s.data.id = undefined
      s.leave(r.code)
      if (kicked) s.emit('removed', 'Oda sahibi sizi çıkardı.')
    }
    g.secrets.delete(id)
    r.members = r.members.filter((m) => m.id !== id)
    if (!r.members.length) {
      r.phase = 'CLOSED'
      games.delete(r.code)
      return
    }
    migrate(r)
    if (loading(r)) reset(g, 'Katılımcı ayrıldı. Tekrar hazır olun.')
    const d = g.engine?.entrants.find((x) => x.id === id)
    if (d && !d.finished) d.dnf = true
    publish(g)
  }
  function enter(s: Socket, g: Live, m: Member, secret: Secret): Reply {
    const r = g.room
    s.data.game = g
    s.data.id = m.id
    secret.socket = s
    secret.expires = Infinity
    m.connected = true
    g.idle = now()
    migrate(r)
    s.join(r.code)
    publish(g)
    return { ticket: { code: r.code, id: m.id, token: secret.token } }
  }
  function handle(s: Socket, a: Act): Reply {
    const link: Link = s.data
    const t = now()
    if (a.kind === 'create' || a.kind === 'join' || a.kind === 'resume') {
      if (link.game) return error('Önce mevcut odadan ayrılın.')
      let g: Live | undefined
      if (a.kind === 'create') {
        if (games.size >= 10)
          return error('Sunucu dolu. Lütfen daha sonra tekrar deneyin.')
        const code = roomCode()
        g = {
          room: {
            code,
            options: { ...defaults },
            host: '',
            phase: 'LOBBY',
            members: [],
            grid: [],
            go: 0,
            raceId: '',
          },
          secrets: new Map(),
          deadline: 0,
          seq: 0,
          sent: 0,
          idle: t,
        }
        games.set(code, g)
      } else g = games.get(a.code)
      if (!g)
        return error('Oda bulunamadı. Kodu kontrol edin veya yeni oda açın.')
      const r = g.room
      if (a.kind === 'resume') {
        const m = r.members.find((x) => x.id === a.id),
          secret = g.secrets.get(a.id)
        if (
          !m ||
          !secret ||
          secret.expires <= t ||
          !timingSafeEqual(Buffer.from(secret.token), Buffer.from(a.token))
        )
          return error('Oturum geçersiz veya yeniden bağlanma süresi doldu.')
        const old = secret.socket
        if (old) {
          old.data.game = undefined
          old.data.id = undefined
          old.leave(r.code)
          old.emit('removed', 'Oturum başka sekmeye taşındı.')
        }
        secret.token = token()
        secret.seq = 0
        return enter(s, g, m, secret)
      }
      if (r.series?.locked || !lobby(r))
        return error('Yarış başladı. Lobiye dönüşü bekleyin.')
      if (r.members.length >= r.options.max) return error('Oda dolu.')
      if (
        r.members.some(
          (m) =>
            m.name.toLocaleLowerCase('tr') === a.name.toLocaleLowerCase('tr'),
        )
      )
        return error('Bu isim odada kullanılıyor.')
      const m: Member = {
        id: randomUUID(),
        name: a.name,
        vehicleId: a.vehicleId ?? 'rookie',
        cosmetics: a.cosmetics,
        ready: false,
        loaded: false,
        connected: true,
        ping: -1,
        color: colors.find((c) => !r.members.some((x) => x.color === c))!,
      }
      r.members.push(m)
      if (r.options.bots + r.members.length > r.options.max) {
        r.options.bots--
        r.notice = 'Yeni pilot için bir bot çıkarıldı.'
        r.members.forEach((x) => (x.ready = false))
      }
      if (r.series) {
        for (const o of r.series.schedule)
          o.bots = Math.min(o.bots, o.max - r.members.length)
        r.options = r.series.schedule[0]
        r.members.forEach((x) => (x.ready = false))
      }
      const sec = { token: token(), expires: Infinity, seq: 0, locked: 0 }
      g.secrets.set(m.id, sec)
      return enter(s, g, m, sec)
    }
    const g = link.game,
      id = link.id
    if (!g || !id) return error('Oturum bulunamadı.')
    const r = g.room,
      m = r.members.find((x) => x.id === id),
      sec = g.secrets.get(id)
    if (!m || !sec || sec.socket !== s)
      return error('Oda üyeliği doğrulanamadı.')
    g.idle = t
    if (a.kind === 'leave') {
      remove(g, id)
      return {}
    }
    if (a.kind === 'retire') {
      const d = g.engine?.entrants.find((x) => x.id === id)
      if (
        !d ||
        d.finished ||
        d.dnf ||
        a.raceId !== r.raceId ||
        !['RACING', 'RACE_FINISHING'].includes(r.phase)
      )
        return error('Yarış geçersiz.')
      d.dnf = true
      return {}
    }
    if (a.kind === 'stop') {
      const e = g.engine
      if (
        !e ||
        r.raceId !== a.raceId ||
        !['RACING', 'RACE_FINISHING', 'COUNTDOWN'].includes(r.phase)
      )
        return error('Yarış geçersiz.')
      if (!syncOK(s)) return error('Saat eşitleniyor.')
      if (a.sequenceId <= sec.seq || a.roundId === sec.locked)
        return error('Bu giriş zaten alındı.')
      const { offset, ping, jitter } = estimate(link.samples)
      const at = a.clientMonotonicTime + offset,
        age = t - at
      const tolerance = Math.min(65, 30 + 3 * jitter)
      if (age < 0 || age > GRACE || Math.abs(age - ping / 2) > tolerance)
        return error('Giriş zamanı bağlantı sınırları dışında.')
      e.update(t)
      const accepted = e.acceptInput(id, a.roundId, at)
      if (!accepted) return error('Zamanlama penceresi kapandı.')
      sec.seq = a.sequenceId
      sec.locked = a.roundId
      return { result: accepted }
    }
    if (a.kind === 'loaded') {
      if (!loading(r) || r.raceId !== a.raceId)
        return error('Yükleme aşaması kapandı.')
      m.loaded = true
      publish(g)
      return {}
    }
    const gp = r.series
    if (a.kind === 'next' && r.phase !== 'RESULTS')
      return error('Geçersiz etap.')
    if (r.phase === 'RESULTS' && gp && gp.index + 1 < gp.schedule.length) {
      if (a.kind === 'ready') {
        m.ready = a.ready
        publish(g)
        return {}
      }
      if (
        a.kind !== 'next' ||
        a.raceId !== r.raceId ||
        id !== r.host ||
        !r.members.every((x) => x.connected && x.ready)
      )
        return error('Sonraki yarış için tüm pilotlar hazır olmalı.')
      r.options = gp.schedule[++gp.index]
      reset(g, '', true)
      refreshGrid(r)
      r.members.forEach((x) => (x.ready = true))
    }
    if (a.kind === 'lobby' || a.kind === 'rematch') {
      if (r.phase === 'RESULTS') {
        if (gp) {
          if (id !== r.host) return error('Oda sahibini bekleyin.')
          gp.locked = false
          gp.index = 0
          gp.scored = []
          gp.table = []
          r.options = gp.schedule[0]
        }
        reset(g, '', true)
      }
      if (!lobby(r)) return error('Yarış henüz bitmedi.')
      m.ready = a.kind === 'rematch'
      publish(g)
      return {}
    }
    if (!lobby(r)) return error('Yarış sırasında ayarlar değiştirilemez.')
    if (
      gp?.locked &&
      a.kind !== 'ready' &&
      a.kind !== 'start' &&
      a.kind !== 'next'
    )
      return error('Şampiyona kadrosu ve takvimi kilitli.')
    if (a.kind === 'ready') m.ready = a.ready
    else if (a.kind === 'car') {
      m.vehicleId = a.vehicleId
      m.cosmetics = a.cosmetics
      m.ready = false
    } else {
      if (id !== r.host) return error('Bu işlem yalnızca oda sahibine açık.')
      if (a.kind === 'format') {
        if (a.count === 1) delete r.series
        else {
          r.series = calendar(
            r.options,
            a.count,
            a.random,
            randomInt(0x1000000),
          )
          r.options = r.series.schedule[0]
        }
        r.members.forEach((x) => (x.ready = false))
      } else if (a.kind === 'settings') {
        const leg = a.leg ?? 0,
          src = gp ? gp.schedule[leg] : leg === 0 ? r.options : undefined
        if (!src) return error('Geçersiz yarış.')
        const o = { ...src, ...a.patch }
        if (
          o.max < r.members.length ||
          o.bots + r.members.length > o.max ||
          gp?.schedule.some(
            (x, i) => i !== leg && x.bots + r.members.length > o.max,
          )
        )
          return error('Pilot ve bot sayısı kapasiteyi aşıyor.')
        if (gp) {
          gp.schedule[leg] = o
          for (const x of gp.schedule) x.max = o.max
          r.options = gp.schedule[gp.index]
        } else r.options = o
        r.notice = 'Ayarlar değişti. Tekrar hazır olun.'
        r.members.forEach((x) => (x.ready = false))
      } else if (a.kind === 'kick') {
        if (a.id === id || !g.secrets.has(a.id)) return error('Geçersiz pilot.')
        remove(g, a.id, true)
        return {}
      } else if (a.kind === 'start' || (a.kind === 'next' && gp?.locked)) {
        if (
          !r.members.every((x) => x.connected && x.ready) ||
          (!gp?.locked &&
            (r.grid.length < 2 ||
              gp?.schedule.some((x) => x.bots + r.members.length < 2)))
        )
          return error(
            'En az iki araç ve tüm pilotların hazır olması gerekiyor.',
          )
        g.engine = makeRace(r)
        r.raceId = g.engine.raceId
        r.weatherPlan = forecast(
          r.options.trackId,
          r.options.weather,
          randomInt(0x1000000),
        )
        r.phase = 'LOADING'
        r.notice = ''
        g.deadline = t + 30000
        g.seq = 0
        g.sent = -Infinity
        for (const k of g.secrets.values()) {
          k.locked = 0
          k.seq = 0
        }
      }
    }
    publish(g)
    return {}
  }
  function step() {
    const begin = performance.now(),
      t = now()
    for (const g of games.values()) {
      const r = g.room
      for (const [id, k] of g.secrets) if (k.expires <= t) remove(g, id)
      if (r.phase === 'CLOSED') continue
      if (lobby(r) || r.phase === 'RESULTS') {
        if (t - g.idle > 1800000) {
          for (const id of g.secrets.keys()) remove(g, id, true)
        }
        continue
      }
      const e = g.engine!
      if (loading(r)) {
        if (t >= g.deadline) {
          reset(g, 'Yükleme zaman aşımına uğradı. Tekrar hazır olun.')
          publish(g)
          continue
        }
        if (!r.members.every((m) => m.loaded && m.connected)) continue
        if (r.phase === 'LOADING') {
          r.phase = 'SYNCING'
          publish(g)
          continue
        }
        if (![...g.secrets.values()].every((x) => x.socket && syncOK(x.socket)))
          continue
        if (r.series) r.series.locked = true
        r.phase = 'COUNTDOWN'
        r.go = t + 3500
        e.go = r.go
        e.now = t
        publish(g)
      }
      e.update(t)
      if (e.finished) {
        r.phase = 'RESULTS'
        r.result = result(e)
        score(r)
        if (r.series) for (const m of r.members) m.ready = m.connected
        g.idle = t
        io.to(r.code).emit(
          'frame',
          snapshot(e, ++g.seq, tickCost, games.size, io.engine.clientsCount),
        )
        publish(g)
        continue
      }
      const phase = Number.isFinite(e.firstFinish)
        ? 'RACE_FINISHING'
        : e.round
          ? 'RACING'
          : 'COUNTDOWN'
      if (phase !== r.phase) {
        r.phase = phase
        publish(g)
      }
      if (t - g.sent >= 49) {
        g.sent = t
        io.to(r.code).volatile.emit(
          'frame',
          snapshot(e, ++g.seq, tickCost, games.size, io.engine.clientsCount),
        )
      }
    }
    tickCost = Math.round((performance.now() - begin) * 1000) / 1000
  }
  io.use((s, next) =>
    s.handshake.auth?.version === VERSION
      ? next()
      : next(new Error('Sürüm uyuşmuyor. Sayfayı yenileyin.')),
  )
  io.on('connection', (s) => {
    const data: Link = (s.data = { samples: [], lastSample: 0 })
    const ip = config.production
      ? String(s.handshake.headers['x-forwarded-for'] ?? '')
          .split(',')
          .at(-1)!
          .trim() || s.handshake.address
      : s.handshake.address
    const local = new Limits()
    let timer: ReturnType<typeof setTimeout>
    function sync() {
      if (!s.connected) return
      const a = now()
      s.timeout(3500).emit('clock', (err: unknown, clientTime: unknown) => {
        if (
          !s.connected ||
          err ||
          typeof clientTime !== 'number' ||
          !Number.isFinite(clientTime)
        )
          return
        const b = now()
        if (b < a || b - a > 1200) return
        data.samples.push({ rtt: b - a, offset: (a + b) / 2 - clientTime })
        if (data.samples.length > 15) data.samples.shift()
        data.lastSample = performance.now()
        const sample = estimate(data.samples)
        s.emit('sync', { ...sample, count: data.samples.length })
        const r = data.game?.room,
          m = r?.members.find((x) => x.id === data.id)
        if (m && r) {
          const ping = Math.round(sample.ping)
          if (Math.abs(m.ping - ping) > 4 || m.ping < 0) {
            m.ping = ping
            if (lobby(r)) publish(data.game!)
          }
        }
      })
      timer = setTimeout(sync, data.samples.length < 6 ? 130 : 2000)
    }
    sync()
    s.on('act', (raw: unknown, reply: unknown) => {
      if (typeof reply !== 'function') return
      if (!local.allow('all', 40, 1000) || !limits.allow(ip + 'all', 400, 1000))
        return reply(error('Çok sık istek. Biraz bekleyin.'))
      const parsed = schema.safeParse(raw)
      if (!parsed.success) {
        const path = parsed.error.issues[0]?.path[0]
        return reply(
          error(
            path === 'name'
              ? 'İsim 2–20 karakter olmalı.'
              : path === 'code'
                ? 'Geçersiz oda kodu.'
                : 'Geçersiz istek.',
          ),
        )
      }
      const k = parsed.data.kind
      if (
        !local.allow(k, k === 'stop' ? 5 : k === 'settings' ? 10 : 15, 1000) ||
        (['join', 'create', 'resume'].includes(k) &&
          !limits.allow(ip + k, k === 'create' ? 15 : 55, 10000))
      )
        return reply(error('Çok sık istek. Biraz bekleyin.'))
      reply(handle(s, parsed.data))
    })
    s.on('disconnect', () => {
      clearTimeout(timer)
      const g = data.game,
        id = data.id
      if (!g || !id) return
      const r = g.room,
        m = r.members.find((x) => x.id === id),
        k = g.secrets.get(id)
      if (!m || !k || k.socket !== s) return
      delete k.socket
      k.expires = now() + REJOIN
      m.connected = false
      m.ready = false
      if (loading(r)) m.loaded = false
      migrate(r)
      publish(g)
    })
  })
  const ticker = config.manual ? undefined : setInterval(step, 1000 / 60)
  const sweep = setInterval(() => limits.sweep(performance.now()), 30000)
  async function close() {
    if (closing) return
    closing = true
    clearInterval(ticker)
    clearInterval(sweep)
    io.emit('shutdown', 'Sunucu yeniden başlatılıyor. Odalar sıfırlanacak.')
    await new Promise((resolve) => setTimeout(resolve, 80))
    await io.close()
  }
  return { http, io, step, games, close }
}
