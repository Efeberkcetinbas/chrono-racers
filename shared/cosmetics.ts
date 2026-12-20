import { VEHICLES } from '../src/config/gameConfig'
import { VEHICLE_IDS, type VehicleId } from '../src/types/game'

export const choices = {
  finish: ['Gloss', 'Matte', 'Metallic'],
  livery: [
    'Racing Stripes',
    'Classic GP',
    'Gradient',
    'Geometric',
    'Retro',
    'Team Colors',
  ],
  wheels: ['Star', 'Turbine', 'Mesh', 'Disc'],
  nitro: [
    'Classic Blue',
    'Golden Flame',
    'Inferno',
    'Ice Burst',
    'Purple Plasma',
  ],
  trail: ['Minimal', 'Speed Streak', 'Energy Trail', 'Digital Trail'],
  victory: ['Confetti', 'Gold Particles', 'Color Festival'],
} as const
export type Category = keyof typeof choices
export type Cosmetics = { [K in Category]: (typeof choices)[K][number] } & {
  primary: string
  secondary: string
  rim: string
  number: number
}
export const flames: Record<Cosmetics['nitro'], [number, number, number]> = {
  'Classic Blue': [0x008dff, 0xbaffff, 0x22cfff],
  'Golden Flame': [0xff9207, 0xfff6bd, 0xffc431],
  Inferno: [0xff1739, 0xffae21, 0xff4523],
  'Ice Burst': [0x42ebff, 0xffffff, 0xb6fbff],
  'Purple Plasma': [0x9c22ff, 0xffafff, 0xd959ff],
}
export const trails: Record<Cosmetics['trail'], [number, number, number]> = {
  Minimal: [185, 0.098, 0.5],
  'Speed Streak': [310, 0.17, 0.82],
  'Energy Trail': [460, 0.24, 1.3],
  'Digital Trail': [420, 0.21, 0.19],
}
export const festival = [0xff4f71, 0x5be6ff, 0xffd441, 0x84ff69, 0xd68bff]
export function stock(id: VehicleId): Cosmetics {
  const v = VEHICLES[id],
    i = VEHICLE_IDS.indexOf(id)
  return {
    primary: v.primary,
    secondary: v.secondary,
    rim: i % 5 === 2 ? '#ebba69' : '#d5e3f4',
    finish: i % 3 === 1 ? 'Metallic' : 'Gloss',
    number: id === 'legend-88' ? 88 : i + 1,
    livery: choices.livery[i % 6],
    wheels: choices.wheels[i % 4],
    nitro: 'Classic Blue',
    trail: 'Speed Streak',
    victory: 'Confetti',
  }
}
export const hex = /^#[\da-f]{6}$/i
export function validStyle(value: unknown): value is Cosmetics {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const v = value as Cosmetics
  return (
    Object.keys(v).length === 10 &&
    [v.primary, v.secondary, v.rim].every(
      (c) => typeof c === 'string' && hex.test(c),
    ) &&
    Number.isInteger(v.number) &&
    v.number >= 1 &&
    v.number <= 99 &&
    (Object.keys(choices) as Category[]).every((k) =>
      (choices[k] as readonly string[]).includes(v[k]),
    )
  )
}
