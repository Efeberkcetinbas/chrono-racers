import { chromium } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
const b = await chromium.launch({ channel: 'chrome' }),
  p = await b.newPage(),
  dir = 'docs/screenshots/v1.3.1/',
  output = {}
try {
  for (const title of ['perfect', 'overload', 'overtake']) {
    const result = await p.evaluate(
      async (pair) => {
        const pixels = await Promise.all(
          pair.map(async (data) => {
            const img = new Image()
            img.src = 'data:image/png;base64,' + data
            await img.decode()
            const { width, height } = img
            if (width !== 1920 || height !== 1080) throw Error('size')
            const ctx = new OffscreenCanvas(width, height).getContext('2d')
            ctx.drawImage(img, 0, 0)
            return ctx.getImageData(0, 0, width, height).data
          }),
        )
        let changed = 0,
          visible = 0,
          diff = 0,
          peak = 0
        for (let i = 0; i < pixels[0].length; i += 4) {
          let max = 0
          for (let j = i; j < i + 3; j++) {
            let delta = Math.abs(pixels[0][j] - pixels[1][j])
            diff += delta
            max = Math.max(max, delta)
          }
          if (max) changed++
          if (max > 10) visible++
          peak = Math.max(max, peak)
        }
        return { changed, visible, peak, mae: diff / (1920 * 1080 * 3) }
      },
      ['before', 'after'].map((k) =>
        readFileSync(dir + k + '/' + title + '.png').toString('base64'),
      ),
    )
    console.log(title, result)
    output[title] = result
  }
  writeFileSync(dir + 'pixels.json', JSON.stringify(output, null, 2))
} finally {
  await b.close()
}
