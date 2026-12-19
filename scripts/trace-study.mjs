// Summarize the Chrome DevTools timeline produced by frame-study.mjs trace.
import { readFileSync, writeFileSync } from 'node:fs'
const path = 'docs/screenshots/v1.3.1/' + (process.argv[2] || 'after') + '/'
const raw = JSON.parse(
  readFileSync(path + 'chrome-trace.json', 'utf8'),
).traceEvents
const frames = raw
  .filter((x) => x.name === 'study-frame')
  .sort((a, b) => a.ts - b.ts)
const { tid, pid, ts: start } = frames[0],
  end = frames.at(-1).ts
const stats = {},
  calls = {},
  pending = new Map()
const flush = 'RasterDecoderImpl::DoEndRasterCHROMIUM::Flush'
const main = [
  'MinorGC',
  'MajorGC',
  'UpdateLayoutTree',
  'Layout',
  'FunctionCall',
  'PrePaint',
  'Paint',
  'RunTask',
  'FireAnimationFrame',
]
const metrics = [
  'createBufferSource',
  'createStereoPanner',
  'createGain',
  'createBuffer',
  'createShader',
  'compileShader',
  'linkProgram',
  'bufferData',
  'createTexture',
  'texImage2D',
  'texSubImage2D',
]
const samples = []
const grid = {}
function add(table, k, d, time) {
  const group = (table[k] ??= { count: 0, ms: 0, max: 0, above16: 0 })
  group.count++
  group.ms += d
  group.max = Math.max(group.max, d)
  if (d > 16.67) {
    group.above16++
    if (k === flush || k === 'FunctionCall')
      samples.push({ k, at: (time - start) / 1000, d })
  }
}
for (const x of raw) {
  if (x.pid === pid && x.tid === tid && metrics.includes(x.name)) {
    const id = x.id2?.local
    if (x.ph === 'b') pending.set(id, x.ts)
    if (x.ph === 'e' && pending.has(id)) {
      const from = pending.get(id)
      add(
        calls,
        (from < start ? 'grid/' : 'race/') + x.name,
        (x.ts - from) / 1000,
        from,
      )
      pending.delete(id)
    }
  }
  if (
    x.ts < start &&
    x.dur &&
    (x.name === flush || (x.tid === tid && x.name === 'RunTask'))
  ) {
    const entry = (grid[x.name] ??= { count: 0, max: 0 })
    entry.count++
    entry.max = Math.max(entry.max, x.dur / 1000)
  }
  if (x.ts < start || x.ts > end || !x.dur) continue
  if (x.name === flush || (x.tid === tid && main.includes(x.name)))
    add(stats, x.name, x.dur / 1000, x.ts)
}
console.log(stats, samples)
writeFileSync(
  path + 'timeline.json',
  JSON.stringify({ grid, stats, samples, calls }, null, 2),
)
