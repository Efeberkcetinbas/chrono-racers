import { chromium, devices } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const url = process.env.VEHICLE_QA_URL || 'http://127.0.0.1:4174/'
if (!url.startsWith('http://127.0.0.1:')) throw Error('Local QA only')
const mode = process.argv[2] || 'garage'
const dir = 'docs/screenshots/v1.4.1/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
const errors = []
const results = []
async function open(mobile = false) {
  const p = await browser.newPage(
    mobile
      ? { ...devices['Pixel 5 landscape'], deviceScaleFactor: 1.25 }
      : { viewport: { width: 1600, height: 900 } },
  )
  p.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) {
      console.log(m.text().slice(0, 420))
      errors.push(m.text())
    }
  })
  return p
}
async function frames(p, n = 6) {
  await p.evaluate(
    (n) =>
      new Promise((done) => {
        function run() {
          if (--n <= 0) done(0)
          else requestAnimationFrame(run)
        }
        requestAnimationFrame(run)
      }),
    n,
  )
}
async function shot(p, name) {
  await frames(p)
  await p.screenshot({ path: dir + name + '.png' })
}
async function garage(p) {
  await p.goto(url + '?lab')
  await p.getByRole('button', { name: 'GARAGE', exact: true }).click()
  await p.locator('.bay canvas').waitFor()
  await p.evaluate(() => document.fonts.ready)
  await p.locator('.gbottom button').first().click()
  await frames(p, 20)
}
try {
  const p = await open()
  if (mode === 'garage' || mode === 'look') {
    await garage(p)
    const ids = await p
      .locator('.collection button')
      .evaluateAll((ns) => ns.map((n) => n.dataset.id))
    assert.equal(ids.length, 20)
    for (const id of mode === 'look'
      ? ['vortex-gp', 'titan-x', 'raptor-gt', 'retro-v12', 'orion-one']
      : ids) {
      await p.locator('[data-id="' + id + '"]').click()
      await p.locator('[data-vehicle="' + id + '"]').waitFor()
      await shot(p, 'garage-' + id)
      results.push(id)
      console.log(id)
      assert.deepEqual(errors, [])
    }
    await p.getByRole('button', { name: 'Design', exact: true }).click()
    await shot(p, 'design')
    await p.getByRole('button', { name: 'Effects', exact: true }).click()
    await shot(p, 'effects')
    await p.close()
    const m = await open(true)
    await garage(m)
    await m.locator('[data-id="leviathan"]').tap()
    await shot(m, 'mobile')
    await m.getByRole('button', { name: 'Design', exact: true }).tap()
    await shot(m, 'mobile-design')
  }
  if (mode === 'motion') {
    await p.addInitScript(() => {
      window.__THREE_DEVTOOLS__ = new EventTarget()
      window.__THREE_DEVTOOLS__.addEventListener('observe', (ev) => {
        if (ev.detail.isScene) window.vehicleScene = ev.detail
      })
    })
    for (const id of ['titan-x', 'stratos']) {
      await p.goto(url + '?lab&studio&weather=rain&car=' + id)
      await p.waitForFunction(
        () =>
          window.motorsportLab?.now > 500 &&
          window.vehicleScene?.children.length > 3,
      )
      const report = await p.evaluate(async () => {
        const f = window.motorsportLab,
          hulls = [],
          rims = []
        let smoke
        window.vehicleScene.traverse((m) => {
          if (m.isMesh && m.castShadow && m.parent.scale.x === 0.592)
            hulls.push(m)
          if (m.isInstancedMesh && m.geometry.attributes.rim) rims.push(m)
          if (
            m.isInstancedMesh &&
            m.geometry.attributes.style &&
            m.instanceMatrix.count === 900
          )
            smoke = m
        })
        const wait = (n) =>
          new Promise((done) => {
            function loop() {
              if (--n <= 0) done(0)
              else requestAnimationFrame(loop)
            }
            requestAnimationFrame(loop)
          })
        const wheelPose = () =>
          rims.flatMap((m) =>
            Array.from(
              { length: m.count },
              (_, i) => m.instanceMatrix.array[i * 16 + 5],
            ),
          )
        // Move the full grid into view before recording the two poses.
        f.preview('camera', true)
        await wait(5)
        const first = wheelPose(),
          pos = hulls.map((m) => m.position.y)
        f.preview('perfect', true)
        await wait(5)
        const after = wheelPose(),
          mounts = []
        for (let i = 0; i < smoke.count; i++) {
          if (smoke.geometry.attributes.style.getX(i) !== 2) continue
          const a = smoke.instanceMatrix.array,
            k = 16 * i
          const x = a[k + 12] - a[k + 4] * 0.5,
            y = a[k + 13],
            z = a[k + 14] - a[k + 6] * 0.5
          let best = Infinity
          for (const m of hulls) {
            const point = m.position.clone().set(x, y, z)
            m.parent.worldToLocal(point)
            if (Math.abs(point.x) > 0.55 || point.z > -0.86 || point.z < -1.37)
              continue
            const v = m.geometry.attributes.position
            for (let i = 0; i < v.count; i++) {
              const d = Math.hypot(
                v.getX(i) - point.x,
                v.getY(i) - point.y,
                v.getZ(i) - point.z,
              )
              if (d < best) best = d
            }
          }
          mounts.push(best)
        }
        const spring = hulls.filter(
          (m, i) => Math.abs(m.position.y - pos[i]) > 0.00001,
        ).length
        const before = hulls.map((m) => m.rotation.z)
        f.preview('overload', true)
        await wait(6)
        return {
          id: f.player.driver.vehicleId,
          wheels: first.length,
          rolling: after.filter((x, i) => Math.abs(x - first[i]) > 0.0001)
            .length,
          spring,
          shake: hulls.filter(
            (m, i) => Math.abs(m.rotation.z - before[i]) > 0.00001,
          ).length,
          flames: mounts.length,
          furthest: Math.max(...mounts),
        }
      })
      console.log(report)
      results.push(report)
      assert.equal(report.wheels, 40)
      assert.equal(report.rolling, 40)
      assert.equal(report.spring, 10)
      assert.equal(report.shake, 10)
      assert.equal(report.flames, 40)
      assert(report.furthest < 0.1)
    }
  }
  if (mode === 'race' || mode === 'perf') {
    await p.setViewportSize({ width: 1920, height: 1080 })
    await p.addInitScript(() => {
      const key = 'chrono-racers-lab-11'
      if (!localStorage.getItem(key))
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            state: {
              profile: {
                settings: {
                  quality: 'MEDIUM',
                  adaptiveQuality: false,
                  cameraMode: 'RACE',
                },
              },
            },
          }),
        )
    })
    await p.goto(url + '?lab&studio')

    const cars = await p
      .getByLabel('Engine', { exact: true })
      .locator('option')
      .evaluateAll((ns) => ns.map((n) => n.value))
    assert.equal(cars.length, 20)
    for (const [i, id] of (mode === 'race'
      ? cars
      : ['vortex-gp', 'glacier-rx', 'orion-one']
    ).entries()) {
      const sky = ['rain', 'snow', 'night'][i % 3]
      await p.goto(
        url +
          '?lab&studio&car=' +
          id +
          '&track=grand-prix-stadium&weather=' +
          sky,
      )
      await p.waitForFunction(
        () =>
          window.motorsportLab?.now > 410 &&
          window.motorsportLab.stats.frame > 4,
      )
      await p.locator('summary').click()
      const info = await p.evaluate(() => {
        const f = window.motorsportLab,
          c = document.querySelector('canvas'),
          gl = c.getContext('webgl2')
        return {
          renderer: gl.getParameter(
            gl.getExtension('WEBGL_debug_renderer_info')
              .UNMASKED_RENDERER_WEBGL,
          ),
          size: [c.width, c.height],
          sky: f.sky.from,
          ids: f.cars.map((x) => x.driver.vehicleId),
          d: f.player.driver.visualDistance,
          geos: f.stats.geometries,
          quality: JSON.parse(localStorage.getItem('chrono-racers-lab-11'))
            .state.profile.settings.quality,
        }
      })
      assert.equal(info.ids[0], id)
      assert.equal(info.sky, sky)
      assert.equal(new Set(info.ids).size, 10)
      assert.deepEqual(info.size, [1920, 1080])
      assert.equal(info.quality, 'MEDIUM')
      if (mode === 'race') {
        await p.evaluate(() => window.motorsportLab.preview('perfect', true))
        await p.waitForFunction(() => window.motorsportLab.stats.particles > 20)
        await shot(p, 'race-' + id)
        const check = await p.evaluate(() => {
          const f = window.motorsportLab
          const moved = f.player.driver.visualDistance,
            fire = f.cars.every(
              (c) => c.power === 1 && Number.isFinite(c.yaw + c.turn + c.pos.x),
            )
          f.preview('overload', true)
          return { moved, fire, overload: f.cars.every((c) => c.power === -1) }
        })
        assert(check.fire && check.overload && check.moved > info.d)
        if (i % 7 === 0) await shot(p, 'failure-' + id)
        results.push({ ...info, ...check })
        console.log(id, sky, 'PASS')
      } else {
        await p.waitForFunction(() => window.motorsportLab.now > 1450)
        const data = await p.evaluate(async () => {
          const f = window.motorsportLab,
            canvas = document.querySelector('canvas')
          const times = [],
            start = performance.now()
          let prev = 0,
            frame = -1,
            bursts = 0,
            next = 0,
            peak = 0,
            draws = 0,
            changed = 0
          await new Promise((done) => {
            function sample(t) {
              if (frame !== f.stats.frame) {
                if (prev) times.push(t - prev)
                prev = t
                frame = f.stats.frame
                if (canvas.width !== 1920 || canvas.height !== 1080) changed++
                peak = Math.max(f.stats.particles, peak)
                draws = Math.max(f.stats.draws, draws)
              }
              if (t >= next) {
                f.preview(bursts % 2 ? 'perfect' : 'overload', true)
                if (f.cars.every((c) => c.visible && c.at === f.now)) bursts++
                next = t + 1700
              }
              if (t - start < 16000) requestAnimationFrame(sample)
              else done(0)
            }
            requestAnimationFrame(sample)
          })
          return { times, peak, draws, changed, bursts }
        })
        assert.equal(data.changed, 0)
        assert.equal(data.bursts, 10)
        const sorted = [...data.times].sort((a, b) => a - b),
          n = sorted.length
        const hz = (a) =>
          +((1000 * a.length) / a.reduce((x, y) => x + y, 0)).toFixed(2)
        const stats = {
          id,
          sky,
          fps: hz(sorted),
          low: hz(sorted.slice(-Math.ceil(n * 0.01))),
          p95: +sorted[Math.floor(0.95 * n)].toFixed(2),
          p99: +sorted[Math.floor(0.99 * n)].toFixed(2),
          max: +sorted.at(-1).toFixed(2),
          peak: data.peak,
          draws: data.draws,
        }
        console.log(stats)
        results.push({ stats, info, data })
      }
      assert.deepEqual(errors, [])
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await writeFile(
    dir + mode + '.json',
    JSON.stringify({ results, errors }, null, 2),
  )
  await browser.close()
}
