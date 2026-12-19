import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdir, writeFile, appendFile, access } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { once } from 'node:events'
const [label = 'after', job = 'runs'] = process.argv.slice(2)
const dir = 'docs/screenshots/v1.3.1/' + label + '/'
await mkdir(dir, { recursive: true })
const outDir = process.env.STUDY_BUILD || 'dist'
await access(outDir + '/index.html')
const server = await preview({
  build: { outDir },
  preview: {
    port: ['online', 'network'].includes(job) ? 4182 : 4198,
    host: '127.0.0.1',
    strictPort: true,
  },
})
if (job === 'online') {
  process.env.FIXED_PROFILE = '1'
  process.env.QA_DIR = dir + 'online'
  process.env.GAME_URL = server.resolvedUrls.local[0]
  try {
    await import('./online.mjs')
  } finally {
    server.httpServer.close()
  }
}
const browser =
  job === 'online'
    ? null
    : await chromium.launch({
        channel: 'chrome',
        args: ['--enable-gpu', '--force_high_performance_gpu'],
      })
const errors = []
const base = server.resolvedUrls.local[0] + '?lab'
const sunset = 'sunset-circuit'
const raceSeed = 1234
const results = []
async function page(track = sunset, studio = false, trace = false) {
  const p = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|webgl|GL_INVALID/i.test(m.text()))
      errors.push(m.text())
  })
  await p.addInitScript(
    ({ track, trace, seed, laps }) => {
      const settings = {
        adaptiveQuality: false,
        quality: 'MEDIUM',
        cameraMode: 'RACE',
      }
      localStorage.setItem(
        'chrono-racers-lab-11',
        JSON.stringify({
          version: 1,
          state: {
            profile: { settings },
            raceSettings: { trackId: track, laps, botCount: 9, seed },
          },
        }),
      )
      window.commits = 0
      let renderers = 0
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
        supportsFiber: true,
        inject: () => ++renderers,
        onCommitFiberRoot: () => window.commits++,
        onCommitFiberUnmount() {},
        onPostCommitFiberRoot() {},
      }
      window.active = 0
      const proto = AudioContext.prototype
      const wrap = (o, k, mark) => {
        const orig = o[k]
        o[k] = function (...args) {
          const start = performance.now(),
            v = orig.apply(this, args)
          if (k === 'createBufferSource') {
            window.active++
            v.addEventListener('ended', () => window.active--)
          }
          if (mark) performance.measure(k, { start, end: performance.now() })
          return v
        }
      }
      wrap(proto, 'createBufferSource', trace)
      if (trace) {
        for (const name of ['createGain', 'createBuffer', 'createStereoPanner'])
          wrap(proto, name, true)
        for (const name of [
          'createShader',
          'compileShader',
          'linkProgram',
          'createBuffer',
          'bufferData',
          'texImage2D',
          'texSubImage2D',
          'createTexture',
          'getProgramParameter',
        ])
          wrap(WebGL2RenderingContext.prototype, name, true)
      }
    },
    {
      track,
      trace,
      seed: raceSeed,
      laps: job === 'series' || job === 'trace' ? 1 : 3,
    },
  )
  if (job === 'shots') {
    const t = new Date('2026-01-01T00:00:00Z')
    await p.clock.install({ time: t })
    await p.clock.pauseAt(new Date(t.getTime() + 1000))
  }
  await p.goto(base + (studio ? '&studio&track=' + track : ''))
  if (job === 'shots') return p
  if (studio) {
    await p.locator('summary').click()
  } else await p.locator('.mega').click()
  return p
}
async function start(p) {
  await p.evaluate((seed) => {
    const real = Date.now
    Date.now = () => seed
    document.querySelector('.start,.result-actions .primary').click()
    Date.now = real
  }, raceSeed)
  await p.waitForFunction(
    () => window.labRace?.round > 0 && !window.labRace.finished,
  )
}
function summarize(samples) {
  const ordered = [...samples].sort((a, b) => a - b),
    n = ordered.length
  const hz = (a) =>
    +((1000 * a.length) / a.reduce((s, x) => s + x, 0)).toFixed(2)
  return {
    n,
    fps: hz(ordered),
    low: hz(ordered.slice(-Math.ceil(n / 100))),
    p95: +ordered[Math.floor(n * 0.95)].toFixed(2),
    p99: +ordered[Math.floor(n * 0.99)].toFixed(2),
    max: +ordered.at(-1).toFixed(2),
    above33: ordered.filter((t) => t > 33.33).length,
  }
}

// Single rendering client, nine server-controlled drivers. Measure separately
// from the three-browser reconnect/rematch stress test in online.mjs.
async function network() {
  const p = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  })
  const sockets = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('websocket', (ws) => sockets.push(new URL(ws.url()).hostname))
  await p.addInitScript(() => {
    const settings = {
      adaptiveQuality: false,
      quality: 'MEDIUM',
      cameraMode: 'RACE',
    }
    localStorage.setItem(
      'chrono-racers-profile-v1',
      JSON.stringify({ version: 1, state: { profile: { settings } } }),
    )
  })
  await p.goto(server.resolvedUrls.local[0])
  await p.locator('.friends-entry').click()
  await p.locator('.hub input').first().fill('Pilot')
  await p.locator('.server-line.ok').waitFor()
  await p.locator('.create').click()
  await p.locator('.invite b').waitFor()
  assert.ok(
    sockets.length &&
      sockets.every((s) => ['127.0.0.1', 'localhost'].includes(s)),
  )
  for (const [name, v] of [
    ['Tur', '1'],
    ['Kapasite', '10'],
    ['Bot sayısı', '9'],
    ['Pist', 'neon-city'],
  ])
    await p.getByLabel(name, { exact: true }).selectOption(v)
  await p.locator('.pilot').nth(9).waitFor()
  await p.locator('.ready-btn').click()
  await p.locator('.pit-actions .primary').click()
  await p.locator('.stop-button:enabled').waitFor()
  const { samples, inputs, sizes, settings } = await p.evaluate(
    () =>
      new Promise((resolve) => {
        let last = 0,
          prev = 0,
          inputs = 0
        const sizes = new Set(),
          samples = []
        const screen = document.querySelector('.race-screen')
        function tick(t) {
          if (!screen.isConnected) {
            const settings = JSON.parse(
              localStorage.getItem('chrono-racers-profile-v1'),
            ).state.profile.settings
            resolve({ samples, inputs, sizes: [...sizes], settings })
            return
          }
          const c = screen.querySelector('canvas')
          if (c) sizes.add(c.width + 'x' + c.height)
          if (prev) samples.push(t - prev)
          prev = t
          const r = Number(screen.dataset.round)
          if (
            r &&
            r !== last &&
            Number(screen.querySelector('.power-num').textContent) >= 88 &&
            !screen.querySelector('.stop-button').disabled
          ) {
            last = r
            window.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space', bubbles: true }),
            )
            inputs++
          }
          requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
  await p.locator('.standings tbody').waitFor()
  assert.equal(await p.locator('tbody tr').count(), 10)
  assert.ok(inputs > 0)
  assert.deepEqual(sizes, ['1920x1080'])
  assert.equal(settings.adaptiveQuality, false)
  assert.equal(settings.quality, 'MEDIUM')
  const stats = summarize(samples)
  console.log(stats)
  await writeFile(
    dir + 'network.json',
    JSON.stringify({ stats, samples, inputs, sizes }),
  )
  await p.close()
}

async function measure(p, mode, ms = 16000, trace = false) {
  const record = await p.evaluate(
    async ({ mode, ms, trace }) => {
      const f = window.motorsportLab,
        e = f.e,
        c = document.querySelector('canvas'),
        gl = c.getContext('webgl2')
      const renderer = gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      )
      const settings = JSON.parse(localStorage.getItem('chrono-racers-lab-11'))
        .state.profile.settings
      const samples = [],
        stalls = [],
        res = new Set(),
        spikes = [],
        peak = { draw: 0, particles: 0, sources: 0 },
        start = e.now
      const obs = new PerformanceObserver((l) => {
        for (const x of l.getEntries()) stalls.push([x.startTime, x.duration])
      })
      obs.observe({ type: 'longtask' })
      const commits = window.commits
      let previous = 0,
        prevWall = 0,
        frame = -1,
        next = 0,
        burst = 0,
        passes = 0,
        last = 0,
        minGrid = 10
      const initial = performance.now()
      await new Promise((resolve) => {
        function monitor(t) {
          const wall = performance.now()
          if (frame !== f.stats.frame) {
            frame = f.stats.frame
            if (previous) {
              const dt = t - previous
              samples.push(dt)
              if (dt > 20) {
                spikes.push([
                  Math.round(e.time * 1000),
                  +dt.toFixed(2),
                  +(wall - prevWall).toFixed(2),
                  e.round,
                  Math.floor(e.elapsed),
                  f.stats.particles,
                ])
                if (trace) performance.mark('late:' + dt.toFixed(1))
              }
            }
            previous = t
            prevWall = wall
            if (trace) performance.mark('study-frame')
            if (c.width !== 1920 || c.height !== 1080)
              res.add(c.width + 'x' + c.height)
            peak.draw = Math.max(peak.draw, f.stats.draws)
            peak.sources = Math.max(peak.sources, window.active)
            peak.particles = Math.max(peak.particles, f.stats.particles)
          }
          if (mode === 'perfect' || mode === 'overload') {
            if (t >= next) {
              f.preview(mode, true)
              next = t + 1700
              burst++
              minGrid = Math.min(
                minGrid,
                f.cars.filter((car) => car.at === f.now && car.visible).length,
              )
            }
          } else {
            const score =
              mode === 'passes'
                ? [5, 100, 100, 10, 100, 100, 5, 100][(e.round - 1) % 8]
                : 95
            if (
              e.phase === 'TIMING_ACTIVE' &&
              e.counterValue >= score &&
              last !== e.round
            ) {
              const key = new KeyboardEvent('keydown', { code: 'Space' })
              Object.defineProperty(key, 'timeStamp', {
                value: e.roundStart + e.player.window[score] + 1,
              })
              window.dispatchEvent(key)
              last = e.round
            }
            passes = e.player.stats.overtakes
          }
          if (!e.finished && t - initial < ms) requestAnimationFrame(monitor)
          else resolve()
        }
        requestAnimationFrame(monitor)
      })
      obs.disconnect()
      return {
        mode,
        track: e.settings.trackId,
        seed: e.settings.seed,
        renderer,
        settings,
        ms: e.now - start,
        count: e.entrants.length,
        samples,
        spikes,
        stalls,
        peak,
        res: [...res],
        burst,
        minGrid,
        passes,
        commits: window.commits - commits,
        scores: e.player.results,
        finish: e.finished ? e.firstFinish - e.go : null,
        rank: e.ranking.map((d) => d.id),
      }
    },
    { mode, ms, trace },
  )
  assert.equal(record.count, 10)
  assert.deepEqual(record.res, [])
  assert.equal(record.settings.adaptiveQuality, false)
  assert.equal(record.settings.quality, 'MEDIUM')
  assert.equal(record.minGrid, 10)
  assert.equal(record.seed, raceSeed)
  const stats = {
    mode,
    track: record.track,
    ...summarize(record.samples),
    passes: record.passes,
    burst: record.burst,
    react: record.commits,
    long: record.stalls.length,
  }
  console.log(JSON.stringify(stats))
  results.push({ stats, record })
  await writeFile(
    dir + job + '.json',
    JSON.stringify({ chrome: browser.version(), results, errors }),
  )
}
async function profile() {
  const p = await page(sunset, false, true),
    cdp = await p.context().newCDPSession(p)
  await cdp.send('Tracing.start', {
    categories:
      'devtools.timeline,disabled-by-default-devtools.timeline,blink.user_timing,v8,disabled-by-default-v8.gc,gpu,cc,blink,disabled-by-default-v8.cpu_profiler',
    transferMode: 'ReturnAsStream',
  })
  await start(p)
  await measure(p, 'race', 16500, true)
  const done = once(cdp, 'Tracing.tracingComplete')
  await cdp.send('Tracing.end')
  const [{ stream }] = await done
  const file = dir + 'chrome-trace.json'
  await writeFile(file, '')
  for (;;) {
    const r = await cdp.send('IO.read', { handle: stream, size: 1048576 })
    await appendFile(
      file,
      r.base64Encoded ? Buffer.from(r.data, 'base64') : r.data,
    )
    if (r.eof) break
  }
  await cdp.send('IO.close', { handle: stream })
}
async function runs() {
  for (const track of [sunset, 'desert-canyon', 'neon-city']) {
    const p = await page(track)
    await start(p)
    await p.waitForFunction(() => window.motorsportLab.now >= 1400)
    await measure(p, 'race')
    await p.close()
  }
  const p = await page(sunset, true)
  await p.waitForFunction(() => window.motorsportLab.now >= 1450)
  await measure(p, 'perfect')
  await measure(p, 'overload')
  await p.close()
  const q = await page()
  await start(q)
  await measure(q, 'passes', 24500)
  await q.close()
}
// Freeze the browser clock for visual comparisons only. No virtual time
// or seeded Math.random is installed on the measured performance pages.
async function shots() {
  const records = []
  for (const [track, kind] of [
    [sunset, 'perfect'],
    ['desert-canyon', 'overload'],
    ['neon-city', 'overtake'],
  ]) {
    const p = await page(track, true)
    await p.locator('summary').waitFor({ state: 'attached' })
    await p.evaluate(async () => {
      document.querySelector('summary').click()
      await document.fonts.ready
    })
    // Wait for the canvas ResizeObserver and R3F commit before advancing to GO.
    await p.waitForTimeout(450)
    for (let step = 0; step < 14; step++) {
      await p.clock.runFor(64)
      await p.waitForTimeout(70)
      if (await p.evaluate(() => window.motorsportLab?.stats.frame > 2)) break
    }
    // Position GO on an exact 16 ms frame boundary. Shots only.
    await p.evaluate(() => {
      window.labRace.go = window.labRace.now + 1600
    })
    await p.clock.runFor(3136)
    await p.evaluate((kind) => {
      let seed = 135
      Math.random = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      window.motorsportLab.preview(kind, kind !== 'overtake')
    }, kind)
    await p.clock.runFor(240)
    const info = await p.evaluate(() => {
      const f = window.motorsportLab,
        e = f.e
      for (const a of document.getAnimations()) {
        a.pause()
        a.currentTime = 224
      }
      return {
        time: e.time,
        track: e.settings.trackId,
        seed: e.settings.seed,
        stats: f.stats,
        pos: f.player.pos,
        yaw: f.player.yaw,
        height: f.height,
        fov: f.fov,
        settings: JSON.parse(localStorage.getItem('chrono-racers-lab-11')).state
          .profile.settings,
      }
    })
    console.log(info.stats, info.time)
    assert(info.stats.draws > 0 && info.stats.particles > 0)
    console.log(track, info.time, info.pos, info.stats.particles)
    await p.screenshot({ path: dir + kind + '.png' })
    records.push(info)
    await p.close()
  }
  await writeFile(dir + 'shots.json', JSON.stringify(records, null, 2))
}
async function series() {
  const p = await page()
  for (let i = 0; i < 10; i++) {
    await start(p)
    await measure(p, 'run' + (i + 1), 65000)
    await p.locator('.result-actions .primary').waitFor()
    await p.waitForTimeout(800)
    results.at(-1).settled = await p.evaluate(() => ({
      sources: window.active,
      canvas: document.querySelectorAll('canvas').length,
    }))
    await writeFile(
      dir + job + '.json',
      JSON.stringify({ chrome: browser.version(), results, errors }),
    )
  }
}
try {
  if (job === 'online') {
    /* ran in its own browser */
  } else if (job === 'trace') await profile()
  else if (job === 'network') await network()
  else if (job === 'repeat') {
    for (let i = 0; i < 3; i++) {
      const p = await page(sunset, true)
      await p.waitForFunction(() => window.motorsportLab.now >= 1450)
      await measure(p, 'perfect')
      await p.close()
    }
  } else if (job === 'shots') await shots()
  else if (job === 'series') await series()
  else await runs()
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  if (browser) server.httpServer.close()
}
