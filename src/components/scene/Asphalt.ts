import { TRACKS } from '../../config/gameConfig'
import * as T from 'three'
import type { TrackId } from '../../types/game'

// Two seamless tiles. Paint lives in the albedo, never in coplanar decals.
export function asphalt(id: TrackId) {
  const night = id === 'neon-city',
    sand = id === 'desert-canyon'
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 1024
  const g = c.getContext('2d')!
  const noise = g.createImageData(1024, 1024)
  let seed = 431
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 1024; x++) {
      const k = (y * 1024 + x) * 4
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      const a = Math.abs(x - 512)
      const level =
        (night ? 61 : 66) +
        ((seed >>> 24) - 127) * 0.115 -
        8 * Math.exp(-(((a - 192) / 63) ** 2)) -
        8 * (a / 350) ** 6
      noise.data[k] = level + (sand ? 8 : -4)
      noise.data[k + 1] = level + (night ? 5 : 1)
      noise.data[k + 2] = level + (night ? 28 : sand ? -2 : 9)
      noise.data[k + 3] = 255
    }
  g.putImageData(noise, 0, 0)
  const hot = night
      ? '#ff308b'
      : id === 'sunset-circuit' || sand
        ? '#ec3836'
        : TRACKS[id].accent,
    cool = night ? '#22eaff' : '#fff9ed'
  function rect(x: number, y: number, w: number, h: number, color: string) {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  for (let tile = 0; tile < 2; tile++) {
    const y = tile * 512
    for (let side = 0; side < 2; side++) {
      g.save()
      if (side) {
        g.translate(1024, 0)
        g.scale(-1, 1)
      }
      rect(0, y, 128, 512, night ? '#222b59' : sand ? '#a76038' : '#268f85')
      rect(0, y, 72, 512, '#24324a')
      rect(0, y, 72, 240, cool)
      rect(32, y, 16, 512, hot)
      rect(128, y, 40, 512, cool)
      for (let j = 0; j < 8; j += 2) rect(128, y + j * 64, 40, 64, hot)
      rect(128, y, 6, 512, '#04142555')
      rect(176, y, 8, 512, '#fffdf5')
      rect(93, y, 4, 512, cool)
      g.restore()
    }
    for (let j = 0; j < 2; j++) rect(509, y + 126 + 256 * j, 6, 82, '#fffbea99')
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 20; i++)
      rect(
        192 + i * 32,
        8 + j * 32,
        32,
        32,
        (i + j) % 2 ? '#fafeff' : '#101a2c',
      )
  const map = new T.CanvasTexture(c)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
