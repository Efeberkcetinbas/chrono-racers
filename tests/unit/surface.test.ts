import { test, expect } from 'vitest'
import { Vector3 } from 'three'
import {
  section,
  buildRoadGeometry,
  trackPose,
} from '../../src/game/racing/tracks'
import { TRACKS } from '../../src/config/gameConfig'
import type { TrackId } from '../../src/types/game'

const side = (a: Vector3, b: Vector3, c: Vector3) =>
  (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
for (const id of Object.keys(TRACKS) as TrackId[])
  test(id + ' · asphalt and safety envelope', () => {
    const g = buildRoadGeometry(id),
      p = g.getAttribute('position'),
      uv = g.getAttribute('uv'),
      idx = g.index!
    const pt = (i: number) => new Vector3().fromBufferAttribute(p, i)
    let minArea = Infinity,
      minUV = Infinity
    for (let i = 0; i < idx.count; i += 3) {
      const a = idx.getX(i),
        b = idx.getX(i + 1),
        c = idx.getX(i + 2)
      const face = pt(b)
        .sub(pt(a))
        .cross(pt(c).sub(pt(a)))
      minArea = Math.min(minArea, face.length())
      if (pt(a).y === pt(b).y && pt(b).y === pt(c).y)
        minArea = Math.min(minArea, face.y)
      minUV = Math.min(
        minUV,
        (uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) -
          (uv.getY(b) - uv.getY(a)) * (uv.getX(c) - uv.getX(a)),
      )
    }
    expect(minArea).toBeGreaterThan(0.001)
    expect(minUV).toBeGreaterThan(0)
    const w = section.length
    for (let k = 0; k < 32; k++)
      for (let j = 0; j < w; j++)
        expect(
          pt(k * 25 * w + j).distanceTo(
            pt(((k * 25 * w - w + p.count) % p.count) + j),
          ),
        ).toBeLessThan(0.00001)
    let radius = Infinity
    const poses = Array.from({ length: 1024 }, (_, i) =>
      trackPose(id, i / 1024),
    )
    const boundaries = [-5.38, -4.2, 0, 4.2, 5.38].flatMap((lane) => {
      const polygon = poses.map(({ point, right }) =>
        point.clone().addScaledVector(right, lane),
      )
      return polygon.map((a, i) => [a, polygon[(i + 1) % 1024]])
    })
    for (let i = 0; i < 1024; i++) {
      const a = poses[i],
        b = poses[(i + 1) % 1024]
      radius = Math.min(
        radius,
        a.point.distanceTo(b.point) / a.right.distanceTo(b.right),
      )
    }
    expect(radius).toBeGreaterThan(6)
    let crosses = 0
    for (let i = 0; i < boundaries.length; i++) {
      const [a, b] = boundaries[i]
      for (let j = i + 1; j < boundaries.length; j++) {
        const [c, d] = boundaries[j]
        if (
          Math.max(a.x, b.x) < Math.min(c.x, d.x) ||
          Math.min(a.x, b.x) > Math.max(c.x, d.x)
        )
          continue
        if (
          side(a, b, c) * side(a, b, d) < 0 &&
          side(c, d, a) * side(c, d, b) < 0
        )
          crosses++
      }
    }
    expect(crosses).toBe(0)
    g.dispose()
  })
