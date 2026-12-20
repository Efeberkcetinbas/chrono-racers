import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const job = process.argv[2] || 'gallery'
const dir = 'docs/screenshots/v1.4/'
await mkdir(dir, { recursive: true })
const server = await preview({
  ...(job === 'reference'
    ? {
        base: '/chrono-racers/',
        build: { outDir: 'docs/screenshots/v1.3.1/release/dist' },
      }
    : {}),
  preview: { host: '127.0.0.1', port: 4182, strictPort: true },
})
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
const p = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
})
const errors = [],
  results = []
p.on('pageerror', (e) => {
  console.log(e.message)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (job === 'reference' && m.location().url.endsWith('/favicon.ico')) return
  if (m.type() === 'error' || /GL_INVALID|WebGL: INVALID/.test(m.text())) {
    console.log(m.location().url, m.text().slice(0, 600))
    errors.push(m.text())
  }
})
await p.addInitScript(() => {
  const settings = {
    quality: 'MEDIUM',
    adaptiveQuality: false,
    cameraMode: 'RACE',
  }
  localStorage.setItem(
    'chrono-racers-lab-11',
    JSON.stringify({ version: 1, state: { profile: { settings } } }),
  )
})
// Audit the actual road buffer submitted to Chrome, not a second copy of the curve.
if (job === 'gallery')
  await p.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype,
      original = proto.bufferData
    proto.bufferData = function (...args) {
      const a = args[1],
        width = 13 * 3,
        rows = 32 * 25
      if (
        a instanceof Float32Array &&
        a.length === width * rows &&
        Math.abs(a[1] - 0.04) < 0.00001
      ) {
        let minWidth = Infinity,
          maxSeam = 0,
          minArea = Infinity
        for (let k = 0; k < rows; k++) {
          const start = k * width,
            end = start + width - 3
          minWidth = Math.min(
            minWidth,
            Math.hypot(a[start] - a[end], a[start + 2] - a[end + 2]),
          )
          if (k % 25 === 24) {
            for (let j = 0; j < width; j++)
              maxSeam = Math.max(
                maxSeam,
                Math.abs(a[start + j] - a[(start + width + j) % a.length]),
              )
          } else
            for (let j = 0; j < 12; j++) {
              const x = start + j * 3,
                y = x + 3,
                z = x + width
              if (a[x + 1] !== a[y + 1]) continue
              for (const [i, b, c] of [
                [x, y, z],
                [z, y, z + 3],
              ])
                minArea = Math.min(
                  minArea,
                  (a[b + 2] - a[i + 2]) * (a[c] - a[i]) -
                    (a[b] - a[i]) * (a[c + 2] - a[i + 2]),
                )
            }
        }
        window.roadCheck = { minWidth, minArea, maxSeam }
      }
      return original.apply(this, args)
    }
  })
const shot = (name) => p.screenshot({ path: dir + name + '.png' })
async function enter(id, sky = 'local') {
  await p.goto(url + '?lab&studio&track=' + id + '&weather=' + sky)
  await p.waitForFunction(
    () =>
      window.motorsportLab?.stats.frame > 3 && window.motorsportLab.now > 350,
  )
  await p.locator('summary').click()
  const info = await p.evaluate(() => {
    const f = window.motorsportLab,
      c = document.querySelector('canvas'),
      gl = c.getContext('webgl2')
    return {
      id: f.e.settings.trackId,
      weather: f.sky?.from ?? 'legacy',
      plan: f.sky?.plan,
      grid: f.cars.length,
      geometry: window.roadCheck,
      stats: f.stats,
      renderer: gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      ),
      size: [c.width, c.height],
      adaptive: JSON.parse(localStorage.getItem('chrono-racers-lab-11')).state
        .profile.settings.adaptiveQuality,
    }
  })
  assert.equal(info.id, id)
  assert.equal(info.grid, 10)
  if (job === 'gallery') {
    assert.ok(
      info.geometry?.minWidth > 10.75 &&
        info.geometry.minArea > 0.001 &&
        info.geometry.maxSeam < 0.00001,
      JSON.stringify(info.geometry),
    )
  }
  assert.ok(info.stats.geometries >= 20 && info.stats.draws > 12)
  assert.deepEqual(info.size, [1920, 1080])
  assert.equal(info.adaptive, false)
  if (sky !== 'local' && sky !== 'dynamic') assert.equal(info.weather, sky)
  return info
}
async function gallery() {
  await p.goto(url + '?lab')
  await p.locator('.mega').click()
  const cards = p.locator('.track-card')
  assert.equal(await cards.count(), 10)
  await p.waitForTimeout(510)
  await shot('setup')
  await p.goto(url + '?lab&studio')
  const ids = await p
    .getByLabel('Circuit')
    .locator('option')
    .evaluateAll((nodes) => nodes.map((n) => n.value))
  assert.equal(ids.length, 10)
  for (const id of ids) {
    const info = await enter(id)
    await p.waitForFunction(() => window.motorsportLab.now > 1550)
    await shot(id)
    await p.evaluate(() => {
      window.motorsportLab.height = 32
    })
    await p.waitForTimeout(780)
    await shot(id + '-overview')
    assert.equal(await p.locator('.runner').count(), 10)
    results.push(info)
    console.log(id, info.weather, info.stats.draws, info.stats.geometries)
    assert.deepEqual(errors, [])
  }
  for (const sky of ['sunny', 'sunset', 'night', 'rain', 'fog', 'snow']) {
    const info = await enter('grand-prix-stadium', sky)
    await p.waitForFunction(() => window.motorsportLab.now > 1700)
    await shot('weather-' + sky)
    results.push(info)
    console.log('weather', sky)
  }
}
async function perf(id, sky, mode) {
  const info = await enter(id, sky)
  await p.waitForFunction(() => window.motorsportLab.now > 1450)
  const data = await p.evaluate(async (mode) => {
    const f = window.motorsportLab,
      c = document.querySelector('canvas'),
      samples = [],
      weather = new Set()
    let time = 0,
      last = -1,
      bursts = 0,
      peak = 0,
      draws = 0,
      changed = 0,
      next = 0
    const start = performance.now()
    await new Promise((resolve) => {
      function frame(t) {
        if (last !== f.stats.frame) {
          if (time) samples.push(t - time)
          last = f.stats.frame
          time = t
          if (c.width !== 1920 || c.height !== 1080) changed++
          peak = Math.max(peak, f.stats.particles)
          draws = Math.max(draws, f.stats.draws)
          weather.add(f.sky?.from ?? 'legacy')
        }
        if (t >= next) {
          f.preview(
            mode === 'mixed' ? (bursts % 2 ? 'perfect' : 'overload') : mode,
            true,
          )
          if (f.cars.filter((d) => d.at === f.now && d.visible).length === 10)
            bursts++
          next = t + 1700
        }
        if (t - start < 16000) requestAnimationFrame(frame)
        else resolve()
      }
      requestAnimationFrame(frame)
    })
    return { samples, weather: [...weather], peak, draws, bursts, changed }
  }, mode)
  assert.equal(data.changed, 0)
  assert.equal(data.bursts, 10)
  const arr = data.samples.slice().sort((a, b) => a - b),
    n = arr.length,
    hz = (x) => +((1000 * x.length) / x.reduce((s, t) => s + t, 0)).toFixed(2)
  const stats = {
    id,
    sky,
    mode,
    n,
    fps: hz(arr),
    low: hz(arr.slice(-Math.ceil(n / 100))),
    p95: +arr[Math.floor(n * 0.95)].toFixed(2),
    p99: +arr[Math.floor(n * 0.99)].toFixed(2),
    max: +arr.at(-1).toFixed(2),
    over33: arr.filter((v) => v > 33.33).length,
    peak: data.peak,
    draws: data.draws,
  }
  console.log(stats)
  results.push({ info, data, stats })
}
try {
  if (job === 'gallery') await gallery()
  else if (job === 'reference') {
    await perf('sunset-circuit', 'local', 'perfect')
    await perf('sunset-circuit', 'local', 'overload')
  } else if (job === 'perf') {
    await perf('sunset-circuit', 'local', 'perfect')
    await perf('sunset-circuit', 'local', 'overload')
    await perf('monaco-coast', 'rain', 'mixed')
    await perf('frozen-alps', 'snow', 'mixed')
    await perf('grand-prix-stadium', 'dynamic', 'mixed')
  } else {
    const info = await enter(job, process.argv[3])
    console.log(info)
    await shot(job + '-check')
  }
  assert.deepEqual(errors, [])
} finally {
  await writeFile(
    dir + job + '.json',
    JSON.stringify({ chrome: browser.version(), results, errors }),
  )
  await browser.close()
  server.httpServer.close()
}
