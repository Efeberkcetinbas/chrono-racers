import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const dir = 'docs/screenshots/v1.1/'
await mkdir(dir, { recursive: true })
const b = await chromium.launch({
    channel: 'chromium',
    args: ['--enable-gpu', '--force_high_performance_gpu'],
  }),
  base = (process.env.CHRONO_URL || 'http://127.0.0.1:4174/') + '?lab'
const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
p.on('pageerror', (e) => console.error(e.message))
const shot = async (name) => {
  await p.screenshot({
    animations: 'disabled',
    path: dir + name + '.png',
    timeout: 15000,
  })
  console.log(name)
}
const click = async (name) =>
  p.getByRole('button', { name }).click({ timeout: 10000 })
const frames = () =>
  p.evaluate(
    () =>
      new Promise((r) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(() => r(true))),
        ),
      ),
  )
try {
  await p.goto(base)
  await p.getByText('GARAGE', { exact: true }).waitFor()
  await p.evaluate(() => document.fonts.ready)
  await frames()
  await shot('00-menu')
  await click('GARAGE')
  await frames()
  await shot('11-garage')
  await click(/BACK/)
  await click(/QUICK RACE/)
  await frames()
  await shot('00-setup')
  if (process.argv.includes('--menu')) process.exitCode = 0
  else {
    // Freeze the browser clock only. Normal callbacks, events, movement and scoring still run.
    const date = new Date('2026-12-14T00:00:00Z')
    await p.clock.install({ time: date })
    await p.clock.pauseAt(new Date(+date + 2500))
    const advance = async (ms) => {
      if (ms > 48) await p.clock.fastForward(Math.floor(ms) - 48)
      await p.clock.runFor(Math.min(48, Math.ceil(ms)))
    }
    const read = () =>
      p.evaluate(async () => {
        const e = window.labRace
        return {
          now: performance.now(),
          round: e.round,
          go: e.go,
          start: e.roundStart,
          end: e.resolveAt,
          w: e.player.window,
          bot: e.entrants[1].botLockAt,
          phase: e.phase,
          lap: e.lap,
          rank: e.ranking.indexOf(e.player) + 1,
          pass: e.passAt,
          finished: e.finished,
          photo: e.photo,
        }
      })
    const until = async (t) => {
      const ms = t - (await read()).now
      if (ms > 0) await advance(ms)
    }
    const press = async (v) => {
      const a = await read()
      await until(a.start + a.w[v] + 6)
      await p.evaluate(() => {
        const ev = new KeyboardEvent('keydown', {
          code: 'Space',
          bubbles: true,
        })
        Object.defineProperty(ev, 'timeStamp', { value: performance.now() })
        window.dispatchEvent(ev)
      })
      await advance(48)
    }
    const start = async () => {
      await p
        .getByRole('button', { name: /START RACE/ })
        .evaluate((el) => el.click())
      await p.locator('.rpm').waitFor()
      await advance(160)
      const a = await read()
      await until(a.go + 1120)
      await advance(64)
    }
    const direct = async (selector) =>
      p.locator(selector).evaluate((el) => el.click())
    await start()
    await shot('01-moving')
    await advance(1020)
    await shot('02-timer')
    await press(42)
    let a = await read()
    await until(a.end + 1700)
    await press(100)
    a = await read()
    await until(a.end + 530)
    await shot('04-perfect')
    await until(a.end + 1050)
    await shot('06-overtake')
    await press(98)
    a = await read()
    await until(a.end + 720)
    await shot('03-high-boost')
    await press(96)
    a = await read()
    await until(a.end + 1100)
    await shot('07-combo')
    a = await read()
    await until(a.end + 480)
    await shot('05-overload')
    await p.setViewportSize({ width: 844, height: 390 })
    await advance(580)
    await shot('12-mobile')
    await p.setViewportSize({ width: 1366, height: 768 })
    await advance(180)
    await direct('[aria-label="Exit race"]')
    await advance(96)
    await direct('.mega')
    await advance(96)
    await p.evaluate(() => {
      const step = document.querySelectorAll('.stepper')
      for (const section of step) {
        const btn = section.querySelector('button')
        if (btn.disabled) throw Error('unexpected grid')
      }
    })
    for (let i = 0; i < 8; i++)
      await p
        .locator('.stepper')
        .first()
        .locator('button')
        .first()
        .evaluate((el) => el.click())
    await p
      .locator('.stepper')
      .last()
      .locator('button')
      .first()
      .evaluate((el) => el.click())
    await p
      .locator('.setup-options .toggle input')
      .first()
      .evaluate((el) => el.click())
    await start()
    let final = false
    for (let i = 0; i < 30; i++) {
      a = await read()
      if (a.finished) break
      if (a.lap === 2 && !final) {
        await shot('08-final-lap')
        final = true
      }
      if (a.bot < a.w[101]) {
        const v = a.w.findIndex((t) => t > a.bot) - 1
        await press(v)
      }
      const n = await read()
      if (n.finished) break
      await until(a.end + 440)
    }
    console.log('photo', (await read()).photo)
    await advance(160)
    await shot('09-photo-finish')
    await advance(2050)
    await advance(300)
    await shot('10-podium')
    await direct('.result-actions .primary')
    await advance(240)
    if ((await read()).phase !== 'COUNTDOWN') throw Error('retry failed')
    console.log('retry ok')
    for (const [i, name] of [
      [1, '13-desert'],
      [2, '14-neon'],
    ]) {
      await direct('[aria-label="Exit race"]')
      await advance(96)
      await direct('.mega')
      await advance(96)
      await p
        .locator('.track-card')
        .nth(i)
        .evaluate((el) => el.click())
      await advance(80)
      await start()
      await press(95)
      await until((await read()).end + 750)
      await shot(name)
    }
  }
} finally {
  await b.close()
}
