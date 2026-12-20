import { stock } from '../../shared/cosmetics'
import { beforeEach, afterEach, it, expect } from 'vitest'
import { io, type Socket } from 'socket.io-client'
import { host } from '../../server/game'
import {
  VERSION,
  type Act,
  type Reply,
  type Room,
  type Frame,
  type Ticket,
} from '../../shared/protocol'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { score } from '../../server/series'
const origin = 'http://127.0.0.1:4174'
let game: ReturnType<typeof host>,
  url: string,
  t = 0
const clients: Socket[] = []
async function until(predicate: () => boolean) {
  const end = performance.now() + 4000
  while (!predicate()) {
    if (performance.now() > end) throw Error('socket wait timeout')
    await sleep(8)
  }
}
function send(s: Socket, act: Act | object): Promise<Reply> {
  return s.timeout(2500).emitWithAck('act', act)
}
function connect(version = VERSION, allowed = origin) {
  const s = io(url, {
    forceNew: true,
    autoConnect: false,
    transports: ['websocket'],
    auth: { version },
    extraHeaders: { Origin: allowed },
    reconnection: false,
  })
  const client = {
    s,
    count: 0,
    room: undefined as Room | undefined,
    frame: undefined as Frame | undefined,
    ticket: undefined as Ticket | undefined,
  }
  clients.push(s)
  s.on('clock', (ack: (ms: number) => void) => ack(t + 35000))
  s.on('sync', (data) => (client.count = data.count))
  s.on('room', (r) => (client.room = r))
  s.on('frame', (f) => (client.frame = f))
  s.connect()
  return client
}
beforeEach(async () => {
  t = 10000
  game = host({ origins: [origin], now: () => t, manual: true })
  game.http.listen(0, '127.0.0.1')
  await once(game.http, 'listening')
  url = 'http://127.0.0.1:' + (game.http.address() as { port: number }).port
})
afterEach(async () => {
  for (const s of clients.splice(0)) s.disconnect()
  await game.close()
})
async function players(n: number, bots = 0) {
  const group = Array.from({ length: n }, () => connect())
  await until(() => group.every((c) => c.count >= 3))
  const first = group[0]
  first.ticket = (
    await send(first.s, { kind: 'create', name: 'Efe Çetinbaş' })
  ).ticket!
  expect(first.ticket.code).toMatch(/^[A-Z2-9]{6}$/)
  await send(first.s, { kind: 'settings', patch: { laps: 1, bots } })
  for (const [i, p] of group.entries())
    if (i)
      p.ticket = (
        await send(p.s, {
          kind: 'join',
          code: first.ticket.code.toLowerCase(),
          name: 'Pilot ' + i,
        })
      ).ticket!
  await until(() => group.every((c) => c.room?.members.length === n))
  return group
}
type Client = ReturnType<typeof connect>
async function start(group: Client[]) {
  const [a] = group
  for (const p of group)
    expect(await send(p.s, { kind: 'ready', ready: true })).toEqual({})
  expect(await send(a.s, { kind: 'start' })).toEqual({})
  await until(() => group.every((p) => p.room?.phase === 'LOADING'))
  const id = a.room!.raceId
  for (const p of group) await send(p.s, { kind: 'loaded', raceId: id })
  game.step()
  game.step()
  await until(() => group.every((p) => p.room?.phase === 'COUNTDOWN'))
  const go = a.room!.go
  expect(group.every((c) => c.room?.go === go)).toBe(true)
  t = go
  game.step()
  await sleep(12)
  t += 65
  game.step()
  await until(() =>
    group.every(
      (c) =>
        c.frame?.round === 1 &&
        c.frame?.start === go &&
        c.frame?.profile === 'STANDARD',
    ),
  )
  return { id, go }
}
const stop = (raceId: string, stamp = t, roundId = 1, sequenceId = 1) => ({
  kind: 'stop',
  raceId,
  roundId,
  sequenceId,
  clientMonotonicTime: stamp + 35000,
})
it.each([
  [2, 0],
  [5, 0],
  [10, 0],
  [5, 5],
])(
  'runs %i distinct sockets and %i bots to a common finish and rematch',
  async (n, bots) => {
    const group = await players(n, bots),
      a = group[0]
    const { id, go } = await start(group)
    const state = game.games.get(a.ticket!.code)!,
      e = state.engine!
    expect(e.entrants.length).toBe(n + bots)
    t = go + 2942
    game.step()
    for (const c of group)
      expect((await send(c.s, stop(id))).result?.label).toBe('PERFECT')
    const d = e.player.totalDistance
    t += 80
    game.step()
    expect(e.player.totalDistance).toBeGreaterThan(d)
    t = go + 3800
    game.step()
    expect(e.player.currentSpeed).toBeGreaterThan(30)
    expect(e.player.combo).toBe(1)
    expect((await send(a.s, stop(id))).error).toBeTruthy()
    t = e.resolveAt
    game.step()
    expect(e.player.applied?.overloaded).toBe(true)
    for (let i = 0; i < 80 && !e.finished; i++) {
      t += 1000
      game.step()
    }
    await until(() => group.every((c) => c.room?.phase === 'RESULTS'))
    const result = a.room!.result!
    for (const p of group) expect(p.room!.result).toEqual(result)
    if (!bots) {
      expect(result.winners).toHaveLength(n)
      expect(result.photo).toBe(true)
    }
    expect(result.rows).toHaveLength(n + bots)
    await send(a.s, { kind: 'rematch' })
    expect(state.room.phase).toBe('REMATCH_LOBBY')
    await until(() => group.every((c) => !c.room?.raceId))
    const next = await start(group)
    expect(next.id).not.toBe(id)
    expect(state.engine!.player.combo).toBe(0)
    expect((await send(a.s, stop(id))).error).toBeTruthy()
  },
  12000,
)
it.each([3, 5, 10] as const)(
  'completes %i races in one locked room, only scores once',
  async (n) => {
    const group = await players(2, 1),
      [a, b] = group,
      room = game.games.get(a.ticket!.code)!.room
    expect((await send(b.s, { kind: 'format', count: n })).error).toBeTruthy()
    expect((await send(a.s, { kind: 'format', count: 4 })).error).toBeTruthy()
    expect(await send(a.s, { kind: 'format', count: n, random: true })).toEqual(
      {},
    )
    expect(new Set(room.series!.schedule.map((x) => x.trackId)).size).toBe(n)
    await send(a.s, {
      kind: 'settings',
      leg: 1,
      patch: { laps: 1, bots: 2, weather: 'snow', speed: 'FRIENDLY' },
    })
    await start(group)
    const outsider = connect()
    for (let i = 0; i < n; i++) {
      const id = room.raceId
      if (i === 0) {
        expect(
          (
            await send(outsider.s, {
              kind: 'join',
              name: 'Guest',
              code: room.code,
            })
          ).error,
        ).toBeTruthy()
        expect(await send(b.s, { kind: 'retire', raceId: id })).toEqual({})
        expect((await send(b.s, stop(id))).error).toBeTruthy()
      }
      if (i === 1)
        expect(room.options).toMatchObject({
          weather: 'snow',
          bots: 2,
          speed: 'FRIENDLY',
        })
      t += 500000
      game.step()
      await until(() =>
        group.every(
          (p) => p.room?.phase === 'RESULTS' && p.room?.raceId === id,
        ),
      )
      expect(a.room!.series).toEqual(b.room!.series)
      const gp = room.series!
      expect(gp.scored.length).toBe(i + 1)
      const points = JSON.stringify(gp.table)
      score(room)
      game.step()
      expect(JSON.stringify(gp.table)).toBe(points)
      expect(gp.table.find((x) => x.id === b.ticket!.id)!.places[0]).toBe(0)
      expect((await send(b.s, { kind: 'next', raceId: id })).error).toBeTruthy()
      if (i + 1 === n) break
      expect((await send(a.s, { kind: 'rematch' })).error).toBeTruthy()
      expect(await send(a.s, { kind: 'next', raceId: id })).toEqual({})
      expect(room.raceId).not.toBe(id)
      for (const c of group)
        await send(c.s, { kind: 'loaded', raceId: room.raceId })
      game.step()
      game.step()
      t = room.go + 200
      game.step()
      if (i === 4) await sleep(1050)
    }
    expect(room.series!.table.every((x) => x.places.length === n)).toBe(true)
    expect(await send(a.s, { kind: 'rematch' })).toEqual({})
    expect(room.series!.table).toEqual([])
    expect(room.series!.locked).toBe(false)
  },
  15000,
)
it('validates host, grid capacity, names, membership, bot displacement and cleanup', async () => {
  const [a, b] = await players(2, 9),
    s = a.s,
    r = a.room!,
    c = connect()
  expect(r.grid).toHaveLength(10)
  expect(r.options.bots).toBe(8)
  expect(JSON.stringify(r)).not.toContain('token')
  expect(
    (await send(b.s, { kind: 'settings', patch: { laps: 3 } })).error,
  ).toBeTruthy()
  expect(
    (await send(b.s, { kind: 'kick', id: a.ticket!.id })).error,
  ).toBeTruthy()
  expect((await send(s, { kind: 'start' })).error).toBeTruthy()
  await send(b.s, { kind: 'ready', ready: true })
  await send(s, { kind: 'settings', patch: { max: 2, bots: 0 } })
  await until(() => b.room?.options.max === 2)
  expect(b.room!.members[1].ready).toBe(false)
  expect(
    (await send(c.s, { kind: 'join', name: 'Test', code: r.code })).error,
  ).toContain('dolu')
  expect(
    (await send(c.s, { kind: 'join', name: 'Test', code: '!' })).error,
  ).toBeTruthy()
  expect(
    (await send(c.s, { kind: 'create', name: '<b>hi</b>' })).error,
  ).toBeTruthy()
  expect(
    (await send(c.s, { kind: 'create', name: 'QA' })).ticket?.code,
  ).not.toBe(r.code)
  expect(
    (await send(s, { kind: 'settings', patch: { max: 11 } })).error,
  ).toBeTruthy()
  await send(s, { kind: 'leave' })
  await until(() => b.room?.host === b.ticket!.id)
  await send(b.s, { kind: 'leave' })
  expect(game.games.has(r.code)).toBe(false)
  const health = await (await fetch(url + '/health')).json()
  expect(Object.keys(health).sort()).toEqual([
    'connections',
    'ok',
    'protocol',
    'rooms',
  ])
})
it('rejects false identity, scores, duplicate input, timestamps and floods', async () => {
  const group = await players(2),
    { id, go } = await start(group),
    s = group[0].s
  t = go + 2000
  for (const bad of [
    { ...stop(id), score: 100 },
    { ...stop(id), playerId: 'player' },
    { ...stop(id), boost: 50 },
    null,
    stop(id, t + 5),
    stop(id, t - 300),
    stop(id, t, 2),
  ])
    expect((await send(s, bad as object)).error).toBeTruthy()
  expect((await send(s, stop(id))).result?.value).toBe(63)
  expect((await send(s, stop(id, t, 1, 2))).error).toBeTruthy()
  expect((await send(s, stop(id))).error).toContain('sık')
})
it('keeps points through a GP host handover and rotates the returning ticket', async () => {
  const pair = await players(2, 1),
    [a, b] = pair
  await send(a.s, { kind: 'format', count: 3 })
  const { id } = await start(pair)
  t += 80000
  game.step()
  await until(() => !!b.room?.result)
  const table = b.room!.series!.table
  a.s.disconnect()
  await until(() => b.room!.host === b.ticket!.id)
  const c = connect()
  await until(() => c.count >= 3)
  const reply = await send(c.s, { kind: 'resume', ...a.ticket! })
  expect(reply.ticket!.token).not.toEqual(a.ticket!.token)
  await until(() => !!c.room?.result)
  expect(c.room!.series!.table).toEqual(table)
  expect((await send(c.s, { kind: 'next', raceId: id })).error).toBeTruthy()
  await send(c.s, { kind: 'ready', ready: true })
  expect(await send(b.s, { kind: 'next', raceId: id })).toEqual({})
  await until(() => c.room?.phase === 'LOADING')
  expect(c.room!.series!.table).toEqual(table)
  expect((await send(b.s, { kind: 'next', raceId: id })).error).toBeTruthy()
})
it('migrates host, rejects bad credentials, restores driver, expires stale sessions as DNF', async () => {
  const group = await players(2),
    [a, b] = group
  const { id } = await start(group)
  a.s.disconnect()
  await until(() => b.room?.host === b.ticket!.id)
  const c = connect()
  await until(() => c.count >= 3)
  expect(
    (await send(c.s, { kind: 'resume', ...a.ticket!, token: '0'.repeat(64) }))
      .error,
  ).toBeTruthy()
  const resumed = await send(c.s, { kind: 'resume', ...a.ticket! })
  expect(resumed.ticket?.id).toBe(a.ticket!.id)
  expect(resumed.ticket!.token).not.toBe(a.ticket!.token)
  t += 2300
  game.step()
  expect((await send(c.s, stop(id))).result).toBeDefined()
  c.s.disconnect()
  await until(() => b.room!.members[0].connected === false)
  t += 30001
  game.step()
  t += 9000
  game.step()
  await until(() => !!b.room?.result)
  expect(b.room?.result?.rows.at(-1)?.dnf).toBe(true)
})
it('rejects incompatible versions and origins, and times out loading', async () => {
  const bad = connect('old'),
    other = connect(VERSION, 'http://invalid.example')
  await Promise.all(
    [bad, other].map(
      (c) => new Promise((resolve) => c.s.once('connect_error', resolve)),
    ),
  )
  const [c] = await players(1, 1)
  await send(c.s, { kind: 'ready', ready: true })
  await send(c.s, { kind: 'start' })
  t += 31000
  game.step()
  await until(() => !!c.room?.notice?.includes('zaman'))
  const message = new Promise<string>((resolve) =>
    c.s.once('shutdown', resolve),
  )
  await game.close()
  expect(await message).toContain('yeniden')
})
it('retains the authoritative weather sequence across a mid-transition reconnect', async () => {
  const group = await players(2, 8),
    [host, guest] = group
  for (const patch of [
    { trackId: 'missing' },
    { weather: 'hail' },
    { weatherPlan: ['night'] },
  ]) {
    expect((await send(host.s, { kind: 'settings', patch })).error).toBeTruthy()
  }
  expect(
    (await send(guest.s, { kind: 'settings', patch: { weather: 'snow' } }))
      .error,
  ).toBeTruthy()
  expect(
    await send(host.s, {
      kind: 'settings',
      patch: { trackId: 'tropical-rush', weather: 'dynamic' },
    }),
  ).toEqual({})
  const cosmetics = {
    ...stock('orion-one'),
    number: 93,
    nitro: 'Purple Plasma' as const,
    secondary: '#cafe00',
  }
  expect(
    (
      await send(guest.s, {
        kind: 'car',
        vehicleId: 'orion-one',
        cosmetics: { ...cosmetics, number: 109 },
      })
    ).error,
  ).toBeTruthy()
  expect(
    await send(guest.s, { kind: 'car', vehicleId: 'orion-one', cosmetics }),
  ).toEqual({})
  const { go } = await start(group)
  for (const p of group) {
    expect(p.room!.grid[1]).toMatchObject({ vehicleId: 'orion-one', cosmetics })
    expect(JSON.stringify(p.frame)).not.toContain('cosmetics')
  }
  expect(host.room!.weatherPlan).toEqual(['sunny', 'rain', 'sunset'])
  expect(guest.room!.weatherPlan).toEqual(host.room!.weatherPlan)
  guest.s.disconnect()
  await until(() => !host.room!.members[1].connected)
  t = go + 11000
  game.step()
  const rejoin = connect()
  await until(() => rejoin.count >= 3)
  expect(
    (await send(rejoin.s, { kind: 'resume', ...guest.ticket! })).ticket?.id,
  ).toBe(guest.ticket!.id)
  await until(() => !!rejoin.room?.go)
  expect(rejoin.room!.go).toBe(go)
  expect(rejoin.room!.weatherPlan).toEqual(host.room!.weatherPlan)
  expect(rejoin.room!.grid[1].cosmetics).toEqual(cosmetics)
  expect(rejoin.room!.options.trackId).toBe('tropical-rush')
})
