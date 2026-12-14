// Opt-in production smoke test against this game's own public origin.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as sleep } from 'node:timers/promises'
import { chromium } from '@playwright/test'
import { io } from 'socket.io-client'
import { writeFile, mkdir } from 'node:fs/promises'
const site = 'https://efeberkcetinbas.github.io/chrono-racers/'
const server = 'https://chrono-racers-friends.onrender.com'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
const sockets = []
const errors = []
const send = (s, a) => s.timeout(6000).emitWithAck('act', a)
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('pageerror', (e) => errors.push(e.message))
  let opened = false
  p.on('websocket', (w) => {
    if (w.url().includes('socket.io')) opened = true
  })
  await p.goto(site)
  await p.locator('.mega').click()
  await p.locator('.start').click()
  await p.locator('.stop-button:enabled').waitFor()
  await p.keyboard.press('Space')
  await p.getByText('LOCKED', { exact: true }).waitFor()
  await p.getByLabel('Exit race').click()
  assert.equal(opened, false)
  await p.locator('.friends-entry').click()
  await p.locator('.hub input').first().fill('Ada')
  await p.locator('.create').click({ timeout: 90000 })
  const code = await p.locator('.invite b').innerText()
  await p.getByLabel('Tur', { exact: true }).selectOption('1')
  const participants = await Promise.all(
    Array.from({ length: 9 }, async (_, i) => {
      const s = io(server, {
        transports: ['websocket'],
        extraHeaders: { Origin: new URL(site).origin },
        auth: { version: '1.2.0' },
        forceNew: true,
        reconnection: false,
      })
      sockets.push(s)
      const player = {
        last: 0,
        rtt: 0,
        offset: 0,
        values: [],
        stats: [],
        seq: 0,
      }
      s.on('clock', (reply) => reply(performance.now()))
      s.on('sync', (v) => {
        player.offset = v.offset
        player.rtt = v.ping
      })
      s.on('room', (r) => {
        if (r.phase === 'LOADING' && !player.loaded) {
          player.loaded = true
          void send(s, { kind: 'loaded', raceId: r.raceId })
        }
        if (r.result) player.result = r.result
      })
      s.on('frame', (frame) => {
        player.stats.push([
          performance.now(),
          Buffer.byteLength(JSON.stringify(frame)),
          frame.tick,
        ])
        if (
          frame.round > 0 &&
          frame.round !== player.last &&
          frame.start + 2950 < frame.end &&
          frame.profile === 'STANDARD'
        ) {
          player.last = frame.round
          const when = frame.start + 2949 - player.offset
          setTimeout(
            async () => {
              if (!s.connected || player.result) return
              const input = performance.now()
              const response = await send(s, {
                kind: 'stop',
                raceId: frame.raceId,
                roundId: frame.round,
                sequenceId: ++player.seq,
                clientMonotonicTime: input,
              }).catch(() => null)
              player.values.push(response?.result?.rawValue ?? 0)
            },
            Math.max(0, when - performance.now()),
          )
        }
      })
      await once(s, 'connect')
      const reply = await send(s, { kind: 'join', name: 'QA ' + (i + 1), code })
      assert.ok(reply.ticket, reply.error)
      await send(s, { kind: 'ready', ready: true })
      return player
    }),
  )
  await p.locator('.pilot').nth(9).waitFor()
  await p.locator('.ready-btn').click()
  await p.locator('.pit-actions .primary').click()
  await p.locator('.stop-button:enabled').waitFor()
  const metrics = await p.evaluate(
    () =>
      new Promise((resolve) => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        const renderer = gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
        )
        let last = 0,
          previous = 0
        const intervals = [],
          res = new Set()
        function tick(t) {
          if (
            !document.querySelector('.race-screen') ||
            !document.querySelector('.flag').hidden
          ) {
            intervals.sort((a, b) => a - b)
            resolve({
              renderer,
              res: [...res],
              fps:
                (intervals.length * 1000) /
                intervals.reduce((n, x) => n + x, 0),
              p95: intervals[Math.floor(intervals.length * 0.95)],
              frames: intervals.length,
            })
            return
          }
          res.add(gl.drawingBufferWidth + 'x' + gl.drawingBufferHeight)
          if (previous) intervals.push(t - previous)
          previous = t
          const round = Number(
            document.querySelector('.race-screen').dataset.round,
          )
          if (
            Number(document.querySelector('.power-num').textContent) >= 90 &&
            round !== last
          ) {
            window.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space' }),
            )
            last = round
          }
          requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
  await p.locator('tbody tr').nth(9).waitFor()
  await sleep(250)
  const result = participants[0].result
  assert.ok(result)
  for (const x of participants) assert.deepEqual(x.result, result)
  assert.equal(result.rows.length, 10)
  const stats = participants[0].stats
  const first = participants.map((p) => p.values[0])
  const summary = {
    metrics,
    first,
    photo: result.photo,
    finishers: result.rows.filter((r) => !r.dnf).length,
    errors,
    serverHz: ((stats.length - 1) * 1000) / (stats.at(-1)[0] - stats[0][0]),
    maxBytes: Math.max(...stats.map((s) => s[1])),
    tick95: stats.map((s) => s[2]).sort((x, y) => x - y)[
      Math.floor(stats.length * 0.95)
    ],
    rtt: participants.map((x) => Math.round(x.rtt)),
  }
  console.log(summary)
  await mkdir('docs/multiplayer/live', { recursive: true })
  await writeFile(
    'docs/multiplayer/live/grid.json',
    JSON.stringify(summary, null, 2),
  )
  await p.screenshot({
    path: 'docs/multiplayer/live/grid-results.png',
    animations: 'disabled',
  })
  assert.equal(errors.length, 0)
  await p.getByRole('button', { name: 'LEAVE ROOM' }).click()
} finally {
  await Promise.all(
    sockets
      .filter((s) => s.connected)
      .map((s) => send(s, { kind: 'leave' }).catch(() => {})),
  )
  sockets.forEach((s) => s.disconnect())
  await browser.close()
}
