import ts from 'typescript'
import { execFileSync } from 'node:child_process'
import { VEHICLES } from '../src/config/gameConfig.ts'
import { motor, cue, effects } from '../src/game/audio/synthesis.ts'
import assert from 'node:assert/strict'
// Trusted V1.3 reference in this repository. Compare generated PCM, before the mix.
const old = execFileSync(
  'git',
  ['show', '2e5c959:src/game/audio/AudioEngine.ts'],
  { encoding: 'utf8' },
)
const js = ts.transpile(
  old
    .slice(old.indexOf('const scores'), old.indexOf('class AudioEngine'))
    .replaceAll('export ', ''),
  { target: ts.ScriptTarget.ES2022 },
)
const before = new Function('VEHICLES', js + ';return {motor,cue}')(VEHICLES)
const context = {
  createBuffer: (c, len, rate) => {
    assert.equal(c, 1)
    assert.equal(rate, 22050)
    const buf = new Float32Array(len)
    return { getChannelData: () => buf }
  },
}
let seed = 0,
  count = 0,
  total = 0
Math.random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function compare(k, fn, params) {
  seed = 95
  const a = before[k](context, ...params).getChannelData(0)
  seed = 95
  const b = fn(...params)
  assert.equal(a.length, b.length)
  for (let i = 0; i < a.length; i++) assert.equal(a[i], b[i])
  count++
  total += a.length
}
for (const vehicle of Object.keys(VEHICLES))
  for (let j = 0; j < 3; j++) compare('motor', motor, [vehicle, j])
for (const kind of effects) compare('cue', cue, [kind])
console.log({ count, total, changed: 0 })
