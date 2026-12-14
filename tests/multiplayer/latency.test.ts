import { expect, it } from 'vitest'
import { once } from 'node:events'
import { setTimeout as delay } from 'node:timers/promises'
import { io } from 'socket.io-client'
import { host } from '../../server/game'
import {
  VERSION,
  type Room,
  type Frame,
  type Reply,
  type Act,
} from '../../shared/protocol'

it('compensates real delayed Socket.IO traffic at five RTTs and variable jitter', async () => {
  const origin = 'http://localhost:5173',
    g = host({ origins: [origin] })
  g.http.listen(0, '127.0.0.1')
  await once(g.http, 'listening')
  const url = 'http://127.0.0.1:' + (g.http.address() as { port: number }).port
  const clients = [30, 60, 100, 150, 200, 120].map((rtt, i) => {
    const s = io(url, {
      forceNew: true,
      transports: ['websocket'],
      extraHeaders: { Origin: origin },
      auth: { version: VERSION },
    })
    const clockOrigin = i * 100000 + 10000
    const p = {
      s,
      rtt,
      room: undefined as Room | undefined,
      offset: 0,
      count: 0,
      measured: 0,
      frames: [] as Frame[],
      jitter: 0,
    }
    let n = 0
    s.on('clock', async (ack) => {
      const half = rtt / 2 + (i === 5 ? [9, -8, 4, -4, 7][n++ % 5] : 0)
      await delay(half)
      const clientTime = performance.now() + clockOrigin
      await delay(half)
      if (s.connected) ack(clientTime)
    })
    s.on('sync', (data) => {
      p.offset = data.offset
      p.count = data.count
      p.measured = data.ping
      p.jitter = data.jitter
    })
    s.on('room', (data) => (p.room = data))
    s.on('frame', (f) => p.frames.push(f))
    return p
  })
  const send = (i: number, a: Act): Promise<Reply> =>
    clients[i].s.timeout(2000).emitWithAck('act', a)
  const wait = async (fn: () => boolean) => {
    const start = performance.now()
    while (!fn()) {
      if (performance.now() - start > 4000) throw Error('sync timeout')
      await delay(10)
    }
  }
  try {
    await wait(() => clients.every((p) => p.count >= 5))
    const code = (await send(0, { kind: 'create', name: 'Host' })).ticket!.code
    for (let i = 1; i < clients.length; i++)
      await send(i, { kind: 'join', name: 'Pilot ' + i, code })
    await send(0, { kind: 'settings', patch: { bots: 4 } })
    for (let i = 0; i < clients.length; i++)
      await send(i, { kind: 'ready', ready: true })
    await send(0, { kind: 'start' })
    await wait(() => clients.every((c) => !!c.room?.raceId))
    const raceId = clients[0].room!.raceId
    await Promise.all(
      clients.map((_, i) => send(i, { kind: 'loaded', raceId })),
    )
    await wait(() => clients.every((c) => !!c.room?.go))
    const target = clients[0].room!.go + 2949
    const scores = await Promise.all(
      clients.map(async (p, i) => {
        await delay(
          Math.max(
            0,
            target + p.rtt / 2 - performance.now() + (i === 5 ? 8 : 0),
          ),
        )
        const reply = await send(i, {
          kind: 'stop',
          raceId,
          roundId: 1,
          sequenceId: 1,
          clientMonotonicTime: target + i * 100000 + 10000,
        })
        return {
          target: p.rtt,
          rtt: +p.measured.toFixed(1),
          jitter: +p.jitter.toFixed(1),
          offsetError: +(p.offset + i * 100000 + 10000).toFixed(1),
          score: reply.result?.rawValue,
          error: reply.error,
        }
      }),
    )
    const frames = clients[0].frames
    const sizes = frames.map((f) => Buffer.byteLength(JSON.stringify(f)))
    console.log(
      'latency',
      JSON.stringify(scores),
      'frames',
      frames.length,
      'max bytes',
      Math.max(...sizes),
      'average bytes',
      Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length),
      'tick p95',
      frames.map((x) => x.tick).sort((a, b) => a - b)[
        Math.floor(0.95 * frames.length)
      ],
    )
    expect(scores.map((x) => x.score)).toEqual([100, 100, 100, 100, 100, 100])
    expect(Math.max(...sizes)).toBeLessThan(2048)
  } finally {
    clients.forEach((c) => c.s.close())
    await g.close()
  }
}, 20000)
