import { chromium } from '@playwright/test'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
const server = await preview({
  preview: { port: 4191, host: '127.0.0.1', strictPort: true },
})
const summary = []
try {
  for (const channel of ['chrome', 'msedge']) {
    const b = await chromium.launch({
      channel,
      args: ['--enable-gpu', '--force_high_performance_gpu'],
    })
    try {
      const p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(server.resolvedUrls.local[0] + '?lab')
      await p.locator('.mega').click()
      await p.locator('.start').click()
      await p.locator('.stop-button:enabled').waitFor()
      const sample = await p.evaluate(async () => {
        const canvas = document.querySelector('canvas'),
          gl = canvas.getContext('webgl2'),
          renderer = gl.getParameter(
            gl.getExtension('WEBGL_debug_renderer_info')
              .UNMASKED_RENDERER_WEBGL,
          )
        const intervals = [],
          res = new Set(),
          e = window.labRace
        let before = 0,
          round = 0
        const origin = performance.now()
        await new Promise((resolve) => {
          function tick(t) {
            if (before) intervals.push(t - before)
            before = t
            res.add(canvas.width + 'x' + canvas.height)
            if (e.counterValue >= 88 && e.round !== round) {
              window.dispatchEvent(
                new KeyboardEvent('keydown', { code: 'Space' }),
              )
              round = e.round
            }
            if (t - origin < 22000) requestAnimationFrame(tick)
            else resolve()
          }
          requestAnimationFrame(tick)
        })
        intervals.sort((a, b) => a - b)
        return {
          renderer,
          res: [...res],
          cars: e.entrants.length,
          seconds: (before - origin) / 1000,
          frames: intervals.length,
          fps: (intervals.length * 1000) / intervals.reduce((s, n) => s + n, 0),
          p95: intervals[Math.floor(0.95 * intervals.length)],
          p99: intervals[Math.floor(0.99 * intervals.length)],
          slow: intervals.filter((x) => x > 25).length,
          inputs: e.player.inputs,
          metres: e.player.totalDistance,
        }
      })
      const data = { channel, version: b.version(), ...sample, errors }
      console.log(data)
      summary.push(data)
    } finally {
      await b.close()
    }
  }
  await mkdir('docs', { recursive: true })
  await writeFile('docs/performance-v12.json', JSON.stringify(summary, null, 2))
} finally {
  server.httpServer.close()
}
