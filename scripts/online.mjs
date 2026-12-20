import { chromium, devices } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const url = process.env.GAME_URL || 'http://127.0.0.1:4174/'
const live = url.startsWith('https:')
const study = process.env.FIXED_PROFILE === '1' && !live
const vehicles =
  process.env.VEHICLE_QA === '1' &&
  ['127.0.0.1', 'localhost'].includes(new URL(url).hostname) &&
  !live
const world = (process.env.WORLD_QA === '1' || vehicles) && !live
const grids = new Map()
const models = ['orion-one', 'leviathan', 'dust-wolf']
const expected = study || world ? 10 : 5
const dir =
  process.env.QA_DIR || 'docs/multiplayer/' + (live ? 'live' : 'local')
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-gpu',
    '--force_high_performance_gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})
const pages = [],
  errors = [],
  wires = []
const shot = (p, name) =>
  p.screenshot({
    path: dir + '/' + name + '.png',
    animations: 'disabled',
    timeout: 15000,
  })
try {
  const names = ['Efe', 'Deniz', 'Çağrı']
  for (let i = 0; i < 3; i++) {
    const context = await browser.newContext(
      i === 2
        ? { ...devices['Pixel 5 landscape'], deviceScaleFactor: 1.25 }
        : {
            viewport:
              study && i === 0
                ? { width: 1920, height: 1080 }
                : { width: 1280, height: 720 },
          },
    )
    const p = await context.newPage()
    if (study)
      await p.addInitScript(() => {
        localStorage.setItem(
          'chrono-racers-profile-v1',
          JSON.stringify({
            version: 1,
            state: {
              profile: {
                settings: { adaptiveQuality: false, quality: 'MEDIUM' },
              },
            },
          }),
        )
        window.socketTimes = []
        const descriptor = Object.getOwnPropertyDescriptor(
          WebSocket.prototype,
          'onmessage',
        )
        if (descriptor?.set)
          Object.defineProperty(WebSocket.prototype, 'onmessage', {
            ...descriptor,
            set(cb) {
              if (!cb) return descriptor.set.call(this, cb)
              descriptor.set.call(this, function (event) {
                const start = performance.now()
                try {
                  return cb.call(this, event)
                } finally {
                  window.socketTimes.push(performance.now() - start)
                }
              })
            },
          })
      })
    if (vehicles)
      await p.addInitScript((i) => {
        const key = 'chrono-racers-profile-v1'
        if (localStorage.getItem(key)) return
        const selectedVehicle = ['orion-one', 'thunder-gp', 'venom-rs'][i],
          id = ['orion-one', 'leviathan', 'dust-wolf'][i]
        const style = {
          number: 91 + i,
          primary: ['#ff1923', '#ffda12', '#12bafa'][i],
          secondary: '#ebffed',
          finish: 'Metallic',
          rim: '#12abcd',
          livery: 'Team Colors',
          wheels: 'Mesh',
          nitro: 'Inferno',
          trail: 'Digital Trail',
          victory: 'Gold Particles',
        }
        localStorage.setItem(
          key,
          JSON.stringify({
            version: 1,
            state: {
              profile: {
                selectedVehicle,
                ownedVehicles: ['rookie', selectedVehicle, id],
                cosmetics: { [id]: style },
              },
            },
          }),
        )
      }, i)
    pages.push(p)
    p.setDefaultTimeout(30000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('page error', e.stack?.slice(0, 480))
    })
    p.on('websocket', (ws) => {
      // Capture only the first STOP acknowledgement, never tickets or full packets.
      if (vehicles) {
        let ack = '',
          sentAt = 0
        ws.on('framesent', ({ payload }) => {
          if (
            ack ||
            typeof payload !== 'string' ||
            !payload.includes('"kind":"stop"')
          )
            return
          const id = payload.match(/^42([0-9]+)/)?.[1]
          if (id) {
            ack = '43' + id + '['
            sentAt = performance.now()
          }
        })
        ws.on('framereceived', ({ payload }) => {
          if (!ack || typeof payload !== 'string' || !payload.startsWith(ack))
            return
          const [reply] = JSON.parse(payload.slice(ack.length - 1))
          console.log(
            'first STOP',
            i,
            Math.round(performance.now() - sentAt),
            'ms',
            reply.result ? 'accepted' : reply.error,
          )
        })
      }
      if (vehicles)
        ws.on('framereceived', ({ payload }) => {
          if (typeof payload !== 'string') return
          if (payload.startsWith('42["room",'))
            grids.set(p, JSON.parse(payload.slice(2))[1].grid)
          if (
            payload.startsWith('42["frame",') &&
            payload.includes('cosmetics')
          )
            errors.push('redundant cosmetics in frame')
        })
      if (ws.url().includes('/socket.io/')) wires.push(ws.url().split('?')[0])
    })
  }
  function checkVehicles() {
    if (!vehicles) return
    assert.equal(grids.size, 3)
    for (const grid of grids.values())
      for (const [i, name] of names.entries()) {
        const car = grid.find((s) => s.name === name)
        assert.equal(car.vehicleId, models[i])
        assert.equal(car.cosmetics.number, 91 + i)
        assert.equal(car.cosmetics.nitro, 'Inferno')
        assert.equal(car.color, car.cosmetics.primary)
        assert.equal(car.cosmetics.wheels, 'Mesh')
      }
    console.log('matching models, rim, paint, nitro and numbers on all clients')
  }
  const [a, b, c] = pages
  const btn = (p, name) => p.getByRole('button', { name, exact: true })
  await a.goto(url)
  await a.locator('.friends-entry').waitFor()
  await a.evaluate(() => document.fonts.ready)
  await shot(a, 'menu')
  await a.locator('.friends-entry').click()
  await a.locator('.hub input').first().fill(names[0])
  await a.locator('.server-line.ok').waitFor({ timeout: 90000 })
  await shot(a, 'entry')
  await a.locator('.create').click()
  const code = await a.locator('.invite b').innerText()
  assert.match(code, /^[A-Z2-9]{6}$/)
  await a.getByLabel('Tur', { exact: true }).selectOption('1')
  if (study || world) await a.getByLabel('Kapasite').selectOption('10')
  await a.getByLabel('Bot sayısı').selectOption(String(expected - 3))
  await a
    .getByLabel('Pist', { exact: true })
    .selectOption(world ? 'tropical-rush' : 'neon-city')
  if (world) await a.getByLabel('Hava', { exact: true }).selectOption('dynamic')
  await Promise.all(
    [b, c].map(async (p, j) => {
      await p.goto(url + '?room=' + code.toLowerCase())
      if (j === 1) await p.reload()
      await p
        .locator('.hub input')
        .first()
        .fill(names[j + 1])
      assert.equal(
        await p.getByLabel('Oda kodu', { exact: true }).inputValue(),
        code,
      )
      await btn(p, 'JOIN ROOM').click()
      await p.locator('.pilot.self').waitFor()
      await btn(p, 'Sonraki araç').click()
    }),
  )
  await a
    .locator('.pilot')
    .nth(expected - 1)
    .waitFor()
  const ids = await Promise.all(
    pages.map((p) =>
      p.evaluate(
        () => JSON.parse(sessionStorage.getItem('chrono-friends-session')).id,
      ),
    ),
  )
  assert.equal(new Set(ids).size, 3)
  console.log('three pilots joined', wires)
  await Promise.all(pages.map((p) => p.locator('.ready-btn').click()))
  await a.waitForSelector('.pit-actions .primary:enabled')
  await shot(a, 'lobby')
  await shot(c, 'mobile-lobby')
  await a.locator('.pit-actions .primary').click()
  await Promise.all(pages.map((p) => p.waitForSelector('.stop-button:enabled')))
  const read = async (p) =>
    p.locator('.race-screen').evaluate((el) => ({
      go: el.dataset.go,
      round: el.dataset.round,
      profile: el.dataset.profile,
      d: Number(el.dataset.metres),
      order: Array.from(el.querySelectorAll('.runner'))
        .sort((a, b) => +a.firstChild.textContent - +b.firstChild.textContent)
        .map((e) => e.querySelector('strong').textContent),
      track: el.querySelector('.ribbon>div').firstChild.textContent,
    }))
  const states = await Promise.all(pages.map(read))
  checkVehicles()
  console.log('start', states[0])
  for (const key of ['go', 'round', 'profile', 'track', 'order'])
    assert.equal(new Set(states.map((s) => JSON.stringify(s[key]))).size, 1)
  assert.ok(states[0].go !== 'Infinity')
  // Observe each short lock in its own context without waiting for the other driver.
  await Promise.all(
    [a, c].map(async (p) => {
      await Promise.all([
        p.getByText('LOCKED', { exact: true }).waitFor({ timeout: 5000 }),
        p === a ? p.keyboard.press('Space') : p.locator('.stop-button').tap(),
      ])
    }),
  )
  await a.keyboard.press('Escape')
  await a.locator('.pause').waitFor()
  await a.waitForTimeout(350)
  assert.ok((await read(a)).d > states[0].d)
  await a.keyboard.press('Escape')
  await b.keyboard.press('Space')
  await shot(a, 'race')
  await shot(c, 'mobile-race')
  if (world) {
    for (const p of pages)
      assert.equal(
        await p.locator('.race-screen').getAttribute('data-weather'),
        'sunny',
      )
    await a.waitForFunction(
      () => document.querySelector('.race-screen')?.dataset.weather === 'rain',
    )
  }
  await b.context().setOffline(true)
  await b.waitForTimeout(1300)
  await b.context().setOffline(false)
  await b.reload()
  await b.locator('.hub').waitFor()
  await b.getByRole('button', { name: /RECONNECT/ }).click()
  await b.locator('.race-screen').waitFor()
  assert.equal(
    await b.evaluate(
      () => JSON.parse(sessionStorage.getItem('chrono-friends-session')).id,
    ),
    ids[1],
  )
  await b.waitForFunction(
    () => Number(document.querySelector('.race-screen')?.dataset.metres) > 10,
  )
  assert.equal((await read(b)).go, states[0].go)
  checkVehicles()
  console.log('resumed original player')
  if (world) {
    for (const p of pages)
      await p
        .locator('.race-screen[data-weather="rain"]')
        .waitFor({ timeout: 6000 })
    console.log('all three in rain after reconnect')
    await shot(b, 'weather-reconnect')
  }
  await Promise.all(
    pages.map((p, i) =>
      p.evaluate((i) => {
        const start = performance.now()
        let last = 0,
          n = 0
        window.measure = { frames: 0, inputs: 0, elapsed: 0 }
        let prior = 0
        window.deltas = []
        window.sizes = new Set()
        function loop(t) {
          const screen = document.querySelector('.race-screen')
          if (!screen) return
          if (prior) window.deltas.push(t - prior)
          prior = t
          const c = screen.querySelector('canvas')
          if (c) window.sizes.add(c.width + 'x' + c.height)
          const v = Number(document.querySelector('.power-num').textContent)
          const r = Number(screen.dataset.round)
          if (
            r &&
            r !== last &&
            v >= [88, 74, 94][i] &&
            !document.querySelector('.stop-button').disabled
          ) {
            last = r
            window.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space', bubbles: true }),
            )
            n++
          }
          window.measure.frames++
          window.measure.inputs = n
          window.measure.elapsed = performance.now() - start
          requestAnimationFrame(loop)
        }
        requestAnimationFrame(loop)
      }, i),
    ),
  )
  await a.waitForTimeout(4200)
  await a.locator('.net-quality').click()
  await shot(a, 'network')
  const net = await a.locator('.net-debug').innerText()
  console.log(net)
  await Promise.all(
    pages.map((p) => p.locator('.standings tbody').waitFor({ timeout: 80000 })),
  )
  const standings = await Promise.all(
    pages.map((p) => p.locator('tbody').innerText()),
  )
  assert.equal(new Set(standings).size, 1)
  assert.equal(await a.locator('tbody tr').count(), expected)
  assert.equal(
    (await a.locator('tbody tr').first().locator('td').nth(3).innerText()) ===
      'DNF',
    false,
  )
  await shot(a, 'results')
  const perf = await Promise.all(
    pages.map((p) =>
      p.evaluate(() => ({
        ...window.measure,
        ...(window.socketTimes
          ? (() => {
              const d = window.deltas.sort((a, b) => a - b),
                n = d.length
              const low = d.slice(-Math.ceil(n / 100))
              const ws = window.socketTimes.sort((a, b) => a - b)
              return {
                resolution: [...window.sizes],
                low: (1000 * low.length) / low.reduce((a, b) => a + b, 0),
                p95: d[Math.floor(n * 0.95)],
                p99: d[Math.floor(n * 0.99)],
                max: d.at(-1),
                wsMessages: ws.length,
                wsP95: ws[Math.floor(ws.length * 0.95)],
                wsMax: ws.at(-1),
              }
            })()
          : {}),
        fps: (1000 * window.measure.frames) / window.measure.elapsed,
      })),
    ),
  )
  console.log('common result', standings[0], perf)
  await btn(a, 'REMATCH').click()
  await Promise.all([b, c].map((p) => p.locator('.ready-btn').click()))
  await a.locator('.pit-actions .primary').click()
  await Promise.all(pages.map((p) => p.waitForSelector('.stop-button:enabled')))
  assert.notEqual((await read(a)).go, states[0].go)
  checkVehicles()
  if (world)
    for (const p of pages)
      await p
        .locator('.race-screen[data-weather="sunny"]')
        .waitFor({ timeout: 3500 })
  await a.keyboard.press('Space')
  await a.getByText('LOCKED', { exact: true }).waitFor()
  for (const p of pages) {
    await p.getByLabel('Exit race').click()
    await p.locator('.menu-screen').waitFor()
  }
  assert.equal(errors.length, 0)
  assert.ok(
    wires.length >= 3 && (!live || wires.every((w) => w.startsWith('wss:'))),
  )
  await writeFile(
    dir + '/qa.json',
    JSON.stringify(
      { wires, net, perf, results: standings[0], errors },
      null,
      2,
    ),
  )
  console.log('rematch and cleanup passed')
} catch (e) {
  for (const [i, p] of pages.entries()) {
    console.log(
      i,
      (
        await p
          .locator('body')
          .innerText()
          .catch(() => '')
      ).slice(-340),
    )
    await shot(p, 'failure' + i).catch(() => {})
  }
  throw e
} finally {
  await browser.close()
}
