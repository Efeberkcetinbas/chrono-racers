import { cue, motor } from './synthesis'
import { renderScore } from './score'

// Prepare the exact same mono PCM as the on-demand fallback, without
// constructing or connecting any Web Audio nodes on the rendering thread.
function send(state: string, samples: Float32Array<ArrayBuffer>) {
  self.postMessage({ state, samples }, { transfer: [samples.buffer] })
}
send('rival', motor('storm', 1))
for (const name of [
  'insane',
  'overload',
  'perfect',
  'recovery',
  'overtake',
  'battle',
  'kerb',
  'gear',
  'tyres',
  'combo',
  'boost',
  'leader',
  'final',
  'stop',
  'weak',
  'good',
  'great',
  'finish',
  'crowd',
] as const)
  send(name, cue(name))
for (const state of ['FINAL', 'HIGH', 'VICTORY', 'RESULTS'] as const)
  send(state, renderScore(state))
self.close()
