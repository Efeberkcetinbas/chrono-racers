import { chromium } from '@playwright/test'
const b = await chromium.launch({
  channel: 'chromium',
  args: ['--enable-gpu', '--force_high_performance_gpu'],
})
try {
  const p = await b.newPage({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: 'test-results/recording',
      size: { width: 1280, height: 720 },
    },
  })
  await p.goto('http://127.0.0.1:4174/?lab')
  await p.locator('.mega').click()
  await p.locator('.start').click()
  await p.locator('.stop-button:enabled').waitFor()
  await p.evaluate(
    () =>
      new Promise((resolve) => {
        const e = window.labRace
        let last = 0
        function tick() {
          if (e.round >= 7) {
            resolve(true)
            return
          }
          if (
            e.counterValue >= [0, 65, 95, 98, 94, 102, 97][e.round] &&
            last !== e.round
          ) {
            window.dispatchEvent(
              new KeyboardEvent('keydown', { code: 'Space' }),
            )
            last = e.round
          }
          requestAnimationFrame(tick)
        }
        tick()
      }),
  )
  const video = p.video()
  await p.close()
  await video.saveAs('docs/screenshots/v1.1/full-throttle.webm')
} finally {
  await b.close()
}
