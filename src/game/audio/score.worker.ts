import { renderScore } from './score'
for (const state of ['HIGH', 'FINAL', 'VICTORY', 'RESULTS'] as const) {
  const samples = renderScore(state)
  self.postMessage({ state, samples }, { transfer: [samples.buffer] })
}
self.close()
