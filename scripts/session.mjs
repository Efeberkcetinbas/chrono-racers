import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const server = await preview({
  preview: { port: 4192, host: '127.0.0.1', strictPort: true },
})
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    let id = 0
    window.commits = 0
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      inject: () => ++id,
      onCommitFiberRoot: () => window.commits++,
      onCommitFiberUnmount() {},
      onPostCommitFiberRoot() {},
    }
  })
  await p.goto(server.resolvedUrls.local[0] + '?lab')
  await p.locator('.mega').click()
  await p.locator('.start').click()
  await p.locator('.stop-button:enabled').waitFor()
  const data = await p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const e = window.labRace,
          num = document.querySelector('.power-num'),
          rail = document.querySelector('.rail')
        const initial = window.commits
        let n = 0,
          drift = 0,
          stops = 0,
          last = e.player.totalDistance,
          lastTime = e.now,
          pressed = 0,
          lockedFrames = 0
        function tick() {
          if (e.time > 140) return reject(Error('timeout'))
          if (e.finished)
            return resolve({
              frames: n,
              drift,
              stops,
              lockedFrames,
              initial,
              commits: window.commits - initial,
              seconds: e.time,
              rounds: e.round,
              inputs: e.player.inputs,
              metres: last,
              passes: e.player.stats.overtakes,
            })
          if (e.now > lastTime) {
            n++
            if (e.player.totalDistance <= last) stops++
            if (e.player.roundLocked) lockedFrames++
            if (
              num.textContent !==
                (e.counterValue > 100 ? '!' : String(e.counterValue)) ||
              Math.abs(
                parseFloat(rail.style.getPropertyValue('--pct')) -
                  e.progress * 100,
              ) > 0.001
            )
              drift++
            lastTime = e.now
            last = e.player.totalDistance
          }
          if (
            e.round % 7 &&
            e.counterValue >= [87, 92, 96, 99, 98, 94, 82][e.round % 7] &&
            e.round !== pressed
          ) {
            window.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space' }),
            )
            pressed = e.round
          }
          requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
  await p.locator('.reward-card').waitFor()
  await p.locator('.result-actions .primary').click()
  await p.locator('.rpm').waitFor()
  await p.setViewportSize({ width: 802, height: 293 })
  await p.locator('.stop-button:enabled').waitFor()
  const visible = await p.evaluate(() => {
    const board = document.querySelector('.board').getBoundingClientRect()
    return [...document.querySelectorAll('.runner')].filter(
      (row) => row.getBoundingClientRect().bottom <= board.bottom + 1,
    ).length
  })
  console.log({ data, visible, errors })
  await writeFile(
    process.env.SESSION_OUT || 'docs/session-v13.json',
    JSON.stringify({ data, visible, errors }, null, 2),
  )
  assert.equal(data.drift + data.stops, 0)
  assert.ok(data.lockedFrames > 0)
  assert.equal(visible, 10)
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
  server.httpServer.close()
}
