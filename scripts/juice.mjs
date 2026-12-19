import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdir, writeFile, rename } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'docs/screenshots/v1.3/'
await mkdir(dir, { recursive: true })
const server = await preview({
  preview: { port: 4197, host: '127.0.0.1', strictPort: true },
})
const url = server.resolvedUrls.local[0] + '?lab'
const b = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
const errors = []
function observe(p) {
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && /shader|webgl|GL_INVALID/i.test(m.text()))
      errors.push(m.text())
  })
}
async function studio(p, track = 'sunset-circuit') {
  await p.goto(url + '&studio&track=' + track)
  await p.waitForFunction(() => window.motorsportLab?.now > 20)
  await p.locator('summary').click()
  await p.waitForFunction(() => window.motorsportLab.stats.voices >= 4)
}
async function gallery() {
  const viewport = { width: 1440, height: 810 }
  const p = await b.newPage({ viewport })
  observe(p)
  const shot = async (name) => {
    await p.screenshot({ path: dir + name + '.png' })
    console.log(name)
  }
  for (const id of ['sunset-circuit', 'desert-canyon', 'neon-city']) {
    await studio(p, id)
    await p.evaluate(() => {
      window.motorsportLab.height = 7
    })
    await p.waitForTimeout(670)
    await shot(id + '-low')
    await p.evaluate(() => {
      window.motorsportLab.height = 38
    })
    await p.waitForTimeout(850)
    await shot(id + '-high')
  }
  await p.evaluate(() => {
    window.motorsportLab.height = 10
  })
  await p.waitForTimeout(700)
  for (const [kind, age] of [
    ['perfect', 192],
    ['overload', 315],
    ['recovery', 110],
    ['overtake', 145],
    ['final', 220],
    ['perfect-grid', 275],
    ['overload-grid', 430],
  ]) {
    const stats = await p.evaluate(
      async ([kind, age]) => {
        const f = window.motorsportLab,
          e = f.e
        e.resume()
        const start = f.now
        f.preview(kind.split('-')[0], kind.includes('-grid'))
        while (f.now - start < age) await new Promise(requestAnimationFrame)
        e.pause()
        return { ...f.stats }
      },
      [kind, age],
    )
    console.log(stats)
    await shot(kind)
    await p.evaluate(() => window.labRace.resume())
    await p.waitForTimeout(990)
  }
  await p.reload()
  await p.waitForFunction(() => window.motorsportLab?.now > 300)
  await shot('motorsport-lab')
  await p.goto(url)
  await p.locator('.mega').click()
  await p.locator('.start').click()
  await p.waitForFunction(() => window.labRace?.round > 0)
  const shift = await p.evaluate(async () => {
    const e = window.labRace,
      f = window.motorsportLab
    while (e.round < 8 && f.player.power !== 1) {
      if (e.counterValue === 100 && e.phase === 'TIMING_ACTIVE')
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))
      await new Promise(requestAnimationFrame)
    }
    while (f.now - f.player.at < 225) await new Promise(requestAnimationFrame)
    const state = [
      e.player.applied?.rawValue,
      document.querySelector('.call-title').textContent,
      document.querySelector('.stop-button').disabled,
    ]
    e.pause()
    return state
  })
  assert.deepEqual(shift, [100, 'PERFECT SHIFT', false])
  await shot('perfect-race')
  await p.close()
  const ctx = await b.newContext({
    viewport,
    recordVideo: { dir, size: { width: 1280, height: 720 } },
  })
  const v = await ctx.newPage()
  observe(v)
  await v.addInitScript(() => {
    const original = AudioContext.prototype.createAnalyser
    AudioContext.prototype.createAnalyser = function () {
      const node = original.call(this)
      window.captureBus = this.createMediaStreamDestination()
      node.connect(window.captureBus)
      return node
    }
  })
  await studio(v, 'desert-canyon')
  await v.evaluate(() => {
    window.motorsportLab.height = 9
    const stream = document.querySelector('canvas').captureStream(30)
    stream.addTrack(window.captureBus.stream.getAudioTracks()[0])
    const recorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp8,opus',
      videoBitsPerSecond: 4200000,
    })
    const chunks = []
    recorder.ondataavailable = (e) => chunks.push(e.data)
    window.finishClip = () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          const reader = new FileReader()
          reader.onload = () => resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        recorder.stop()
      })
    recorder.start()
  })
  for (const k of [
    'perfect',
    'overload',
    'battle',
    'overtake',
    'final',
    'perfect',
    'overload',
  ]) {
    await v.waitForTimeout(1470)
    await v.evaluate((k) => window.motorsportLab.preview(k, true), k)
  }
  await v.waitForTimeout(1850)
  const clip = await v.evaluate(() => window.finishClip())
  await writeFile(dir + 'track-audio.webm', Buffer.from(clip, 'base64'))
  await ctx.close()
  await rename(await v.video().path(), dir + 'effects.webm')
}
async function measure() {
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  observe(p)
  await p.addInitScript(() => {
    window.sources = 0
    window.peak = 0
    const proto = AudioContext.prototype,
      create = proto.createBufferSource,
      analyser = proto.createAnalyser
    proto.createBufferSource = function () {
      const src = create.call(this)
      window.sources++
      src.addEventListener('ended', () => window.sources--)
      return src
    }
    proto.createAnalyser = function () {
      const a = analyser.call(this),
        data = new Float32Array(a.fftSize)
      setInterval(() => {
        a.getFloatTimeDomainData(data)
        for (const n of data) window.peak = Math.max(window.peak, Math.abs(n))
      }, 32)
      return a
    }
  })
  const runs = [],
    retries = []
  await p.goto(url)
  await p.locator('.mega').click()
  await p.locator('.start').click()
  await p.waitForFunction(() => window.motorsportLab?.now > 1400)
  const sample = async (mode) => {
    const data = await p.evaluate(async (mode) => {
      const f = window.motorsportLab,
        e = f.e
      const c = document.querySelector('canvas'),
        gl = c.getContext('webgl2')
      const renderer = gl.getParameter(
        gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
      )
      const stalls = []
      const observer = new PerformanceObserver((l) => {
        for (const x of l.getEntries()) stalls.push(Math.round(x.duration))
      })
      observer.observe({ type: 'longtask' })
      const intervals = [],
        res = new Set(),
        max = { voices: 0, draws: 0, particles: 0 },
        start = performance.now()
      let before = 0,
        frame = 0,
        next = 0,
        count = 0,
        burst = 0
      window.peak = 0
      await new Promise((resolve) => {
        function tick(t) {
          if (f.stats.frame !== frame) {
            if (before) intervals.push(t - before)
            frame = f.stats.frame
            before = t
            res.add(c.width + 'x' + c.height)
            for (const key in max)
              max[key] = Math.max(
                max[key],
                key === 'voices' ? window.sources : f.stats[key],
              )
          }
          if (mode === 'race') {
            if (e.counterValue >= 95 && e.phase === 'TIMING_ACTIVE')
              window.dispatchEvent(
                new KeyboardEvent('keydown', { code: 'Space' }),
              )
          } else if (t > next) {
            f.preview(mode, true)
            count++
            next = t + 1700
            burst = f.cars.filter((x) => x.at === f.now && x.visible).length
          }
          if (t - start < 16000) requestAnimationFrame(tick)
          else resolve()
        }
        requestAnimationFrame(tick)
      })
      observer.disconnect()
      intervals.sort((a, b) => a - b)
      const avg = (a) => a.reduce((sum, n) => sum + n, 0) / a.length
      return {
        mode,
        stalls,
        renderer,
        res: [...res],
        cars: e.entrants.length,
        frames: intervals.length,
        bursts: count,
        burstCars: burst,
        fps: 1000 / avg(intervals),
        low1: 1000 / avg(intervals.slice(-Math.ceil(intervals.length * 0.01))),
        p95: intervals[Math.floor(intervals.length * 0.95)],
        max,
        peak: window.peak,
      }
    }, mode)
    console.log(data)
    runs.push(data)
    assert.equal(data.cars, 10)
    if (mode !== 'race') assert.equal(data.burstCars, 10)
    assert(
      data.max.particles > 0 &&
        data.max.draws > 0 &&
        data.max.voices <= 16 &&
        data.peak > 0 &&
        data.peak < 0.99,
    )
  }
  await sample('race')
  for (let i = 0; i < 3; i++) {
    // Advance only the unmeasured remainder in this isolated profile.
    await p.evaluate(() => window.labRace.update(window.labRace.go + 250000))
    const retry = p.getByRole('button', { name: 'RETRY' })
    await retry.waitFor()
    await p.waitForTimeout(1100)
    const settled = await p.evaluate(() => window.sources)
    await retry.click()
    await p.waitForFunction(() => window.motorsportLab?.now > 1600)
    const snapshot = await p.evaluate(() => ({
      ...window.motorsportLab.stats,
      active: window.sources,
    }))
    retries.push({ settled, ...snapshot })
    console.log('retry', i, retries.at(-1))
  }
  await studio(p)
  await p.waitForTimeout(1450)
  await sample('perfect')
  await sample('overload')
  await writeFile(
    dir + 'metrics.json',
    JSON.stringify({ browser: b.version(), runs, retries, errors }, null, 2),
  )
}
try {
  if (process.argv.includes('--gallery')) await gallery()
  else await measure()
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  server.httpServer.close()
}
