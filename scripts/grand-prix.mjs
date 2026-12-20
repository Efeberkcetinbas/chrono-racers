import { chromium, devices } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const url = 'http://127.0.0.1:4173/',
  dir = 'docs/screenshots/v1.5/'
await mkdir(dir, { recursive: true })
assert.equal(
  (await (await fetch('http://127.0.0.1:3001/health')).json()).protocol,
  '1.5.0',
)
const b = await chromium.launch({
  channel: 'chrome',
  args: [
    '--enable-gpu',
    '--force_high_performance_gpu',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
})
const errors = []
const a = await b.newPage({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: 'test-results/gp/', size: { width: 1152, height: 720 } },
})
const p = await b.newPage({
  ...devices['Pixel 5 landscape'],
  deviceScaleFactor: 1.2,
})
const pages = [a, p]
const shot = (page, name) =>
  page.screenshot({ path: dir + name + '.png', timeout: 12000 })
const both = (fn) => Promise.all(pages.map(fn))
const see = (page, selector, timeout = 25000) =>
  page.locator(selector).first().waitFor({ timeout })
const select = (label, val) =>
  a.getByLabel(label, { exact: true }).selectOption(val)
try {
  await both(async (page, i) => {
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 160))
    })
    await page.addInitScript((i) => {
      const vehicle = i ? 'titan-x' : 'orion-one'
      const paint = {
        number: 41 + i,
        primary: i ? '#ff3a31' : '#18dec0',
        secondary: '#fffdea',
        finish: 'Metallic',
        rim: '#caae54',
        livery: 'Team Colors',
        wheels: 'Mesh',
        nitro: 'Inferno',
        trail: 'Digital Trail',
        victory: 'Gold Particles',
      }
      localStorage.setItem(
        'chrono-racers-profile-v1',
        JSON.stringify({
          version: 1,
          state: {
            profile: {
              selectedVehicle: vehicle,
              ownedVehicles: ['rookie', vehicle],
              cosmetics: { [vehicle]: paint },
            },
          },
        }),
      )
    }, i)
    await page.goto(url)
    await page.locator('.friends-entry').click()
    await page
      .locator('.hub input')
      .first()
      .fill(i ? 'Deniz' : 'Efe')
    await see(page, '.server-line.ok')
  })
  await a.locator('.create').click()
  await p.getByLabel('Oda kodu').fill(await a.locator('.invite b').innerText())
  await p.getByText('JOIN ROOM').click()
  await see(p, '.pilot.self')
  await select('Tur', '1')
  await select('Format', '3')
  await a.locator('.calendar nav button').nth(1).click()
  await select('Hava', 'rain')
  await select('Bot sayısı', '3')
  await a.locator('.calendar nav button').nth(2).click()
  await select('Bot sayısı', '2')
  await select('Hava', 'night')
  await a.locator('.calendar nav button').nth(0).click()
  await see(a, '.calendar nav button[aria-pressed=true]')
  await shot(a, 'calendar')
  await both((page) => page.locator('.ready-btn').click())
  await a.locator('.pit-actions .primary').click()
  for (let i = 0; i < 3; i++) {
    await both((page) => see(page, '.stop-button:enabled', 42000))
    console.log('Race', i + 1)
    if (i === 1) {
      await a.getByLabel('Pause').click()
      await a.getByText('RETIRE & SPECTATE').click()
      await see(a, '.spectator')
      for (const mode of [
        'HELICOPTER',
        'TRACKSIDE',
        'TV BROADCAST',
        'CHASE',
        'RACE',
      ]) {
        await a.getByLabel('Spectator camera').selectOption(mode)
        await a.waitForTimeout(480)
        await shot(a, mode.split(' ')[0])
        assert.ok(await a.locator('.stop-button').isDisabled())
      }
      await a.getByLabel('Follow driver').selectOption({ index: 1 })
      await a.keyboard.press('Space')
    }
    if (i > 0)
      await both((page) =>
        page.evaluate(() => {
          let last
          function tick() {
            const el = document.querySelector('.race-screen')
            if (!el || el.classList.contains('in-replay')) return
            if (
              last !== el.dataset.round &&
              Number(el.querySelector('.power-num').textContent) >= 93 &&
              !el.querySelector('.stop-button').disabled
            ) {
              last = el.dataset.round
              window.dispatchEvent(
                new KeyboardEvent('keydown', { code: 'Space' }),
              )
            }
            requestAnimationFrame(tick)
          }
          tick()
        }),
      )
    if (!i) {
      await see(a, '.flag:not([hidden])', 65000)
      await shot(a, 'photo')
      assert.match(await a.locator('.flag').innerText(), /PHOTO FINISH/)
    }
    await both((page) => see(page, '.in-replay .broadcast', 65000))
    await a.waitForTimeout(420)
    await shot(a, 'highlights-' + i)
    if (!i) {
      await see(a, '.race-screen[data-camera="TRACKSIDE"]', 12500)
      await shot(a, 'photo-replay')
    } else await a.getByText('SKIP', { exact: false }).click()
    await see(a, '.classification')
    if (i !== 1) {
      await see(p, '.classification')
      const tables = await both((page) => page.locator('tbody').innerText())
      assert.equal(tables[0], tables[1])
    }
    await shot(a, i === 2 ? 'champion' : 'standings-' + i)
    if (i === 2) await shot(p, 'mobile-final')
    await a.locator('.gp-tabs button').nth(1).click()
    if (i === 1) assert.match(await a.locator('tbody').innerText(), /DNF/)
    await shot(a, 'race-results-' + i)
    console.log('Results', i + 1, await a.locator('tbody').innerText())
    if (i < 2) {
      if (i === 1) assert.ok(await p.locator('.in-replay').isVisible())
      await a.getByText('NEXT RACE', { exact: false }).click()
    }
  }
  await a.getByText('REMATCH', { exact: true }).click()
  await both((page) => see(page, '.calendar'))
  assert.deepEqual(errors, [])
  console.log('GP, replay, spectator, standings and rematch passed')
} catch (e) {
  await both(async (page, i) => {
    console.log((await page.locator('body').innerText()).slice(-440))
    await shot(page, 'error' + i).catch(() => {})
  })
  throw e
} finally {
  const video = a.video()
  await a.close()
  try {
    await video.saveAs(dir + 'full-session.webm')
  } finally {
    await b.close()
  }
}
