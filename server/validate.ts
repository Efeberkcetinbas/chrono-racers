import { validStyle, type Cosmetics } from '../shared/cosmetics'
import { TRACK_IDS, VEHICLE_IDS } from '../src/types/game'
import { WEATHER } from '../shared/weather'
import { z } from 'zod'
const name = z
  .string()
  .max(80)
  .transform((s) => s.normalize('NFC').trim().replace(/ +/g, ' '))
  .refine(
    (s) =>
      [...s].length >= 2 &&
      [...s].length <= 20 &&
      /^[\p{L}\p{M}\p{N} ._'-]+$/u.test(s),
  )
const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-HJ-NP-Z2-9]{6}$/)
const id = z.string().uuid(),
  n = z.number().int().positive()
const options = z.strictObject({
  trackId: z.enum(TRACK_IDS),
  weather: z.enum(WEATHER),
  laps: n.max(5),
  speed: z.enum(['BEGINNER', 'NORMAL', 'FRIENDLY', 'EXPERT', 'EXTREME']),
  max: n.min(2).max(10),
  bots: z.number().int().min(0).max(9),
  difficulty: z.enum(['EASY', 'NORMAL', 'HARD', 'EXPERT']),
  turboRounds: z.boolean(),
})
const appearance = {
  vehicleId: z.enum(VEHICLE_IDS).optional(),
  cosmetics: z.custom<Cosmetics>(validStyle).optional(),
}
export const schema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('create'), ...appearance, name }),
  z.strictObject({ kind: z.literal('join'), ...appearance, name, code }),
  z.strictObject({
    kind: z.literal('resume'),
    code,
    id,
    token: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.strictObject({ kind: z.literal('ready'), ready: z.boolean() }),
  z.strictObject({
    kind: z.literal('car'),
    ...appearance,
    vehicleId: z.enum(VEHICLE_IDS),
  }),
  z.strictObject({
    kind: z.literal('format'),
    count: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(10)]),
    random: z.boolean().optional(),
  }),
  z.strictObject({ kind: z.enum(['retire', 'next']), raceId: id }),
  z.strictObject({
    kind: z.literal('settings'),
    patch: options.partial(),
    leg: z.number().int().min(0).max(9).optional(),
  }),
  z.strictObject({ kind: z.literal('kick'), id }),
  z.strictObject({ kind: z.literal('loaded'), raceId: id }),
  z.strictObject({ kind: z.enum(['start', 'leave', 'lobby', 'rematch']) }),
  z.strictObject({
    kind: z.literal('stop'),
    raceId: id,
    roundId: n,
    sequenceId: n,
    clientMonotonicTime: z.number().finite().nonnegative(),
  }),
])
export class Limits {
  private rates = new Map<string, { count: number; until: number }>()
  allow(key: string, max: number, ms: number) {
    const t = performance.now()
    let r = this.rates.get(key)
    if (!r || r.until <= t) {
      if (this.rates.size > 4096) this.sweep(t)
      if (this.rates.size > 4096) return false
      r = { count: 0, until: t + ms }
      this.rates.set(key, r)
    }
    return ++r.count <= max
  }
  sweep(t: number) {
    for (const [k, v] of this.rates) if (v.until < t) this.rates.delete(k)
  }
}
