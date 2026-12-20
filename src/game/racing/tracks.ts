import * as THREE from 'three'
import { TRACKS } from '../../config/gameConfig'
import type { TrackId } from '../../types/game'

const smoothing: Partial<Record<TrackId, number>> = {
  'sunset-circuit': 8,
  'desert-canyon': 38,
  'monaco-coast': 30,
  'tropical-rush': 26,
  'frozen-alps': 28,
  'grand-prix-stadium': 38,
}
const curves = new Map<TrackId, THREE.CatmullRomCurve3>()

export function getTrackCurve(id: TrackId) {
  let curve = curves.get(id)
  if (!curve) {
    curve = new THREE.CatmullRomCurve3(
      TRACKS[id].points.map(([x, z]) => new THREE.Vector3(x * 1.5, 0, z * 1.5)),
      true,
      'catmullrom',
      0.42,
    )
    // A periodic low-pass on equal-length samples rounds tight control points
    // without opening the seam. Logical race metres remain in RaceEngine.
    curve.arcLengthDivisions = 2048
    let path = curve.getSpacedPoints(128).slice(0, -1)
    for (let i = 0; i < (smoothing[id] ?? 30); i++) {
      path = path.map((p, k) =>
        p
          .clone()
          .multiplyScalar(0.5)
          .addScaledVector(path[(k + 127) % 128], 0.25)
          .addScaledVector(path[(k + 1) % 128], 0.25),
      )
      if (i % 4 === 3) {
        const uniform = new THREE.CatmullRomCurve3(path, true)
        uniform.arcLengthDivisions = 1024
        path = uniform.getSpacedPoints(128).slice(0, -1)
      }
    }
    curve = new THREE.CatmullRomCurve3(path, true, 'centripetal')
    curve.arcLengthDivisions = 4096
    if (curves.size >= 2) curves.delete(curves.keys().next().value!)
    curves.set(id, curve)
  }
  return curve
}

export function trackPose(id: TrackId, normalized: number, lane = 0) {
  const curve = getTrackCurve(id),
    t = ((normalized % 1) + 1) % 1
  const point = curve.getPointAt(t),
    tangent = curve.getTangentAt(t).normalize()
  const right = new THREE.Vector3(-tangent.z, 0, tangent.x)
  point.addScaledVector(right, lane)
  return { point, tangent, right, angle: Math.atan2(tangent.x, tangent.z) }
}

// The asphalt, markings, runoff and raised rails share one cross-section.
export const section = [
  [-5.38, 0.04],
  [-5.38, 0.49],
  [-5.15, 0.49],
  [-5.15, 0.04],
  [-4.5, 0.04],
  [-4.04, 0.04],
  [0, 0.04],
  [4.04, 0.04],
  [4.5, 0.04],
  [5.15, 0.04],
  [5.15, 0.49],
  [5.38, 0.49],
  [5.38, 0.04],
]
export function buildRoadGeometry(id: TrackId) {
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  const repeats = 32,
    steps = 24,
    n = steps * repeats
  for (let tile = 0; tile < repeats; tile++)
    for (let row = 0; row <= steps; row++) {
      const i = tile * steps + row
      const { point, right } = trackPose(id, i / n)
      const v = ((tile ? 1 : 0) + row / steps) / 2
      section.forEach(([x, h], j) => {
        positions.push(point.x + right.x * x, h, point.z + right.z * x)
        // 12 m-wide artwork. Use a separate section of the atlas for the starting grid.
        uv.push(
          [
            0, 0.03, 0.05, 0.07, 0.125, 0.163333, 0.5, 0.836667, 0.875, 0.93,
            0.95, 0.97, 1,
          ][j],
          v,
        )
        if (row < steps && j < section.length - 1) {
          const a = (i + tile) * section.length + j,
            b = a + section.length
          indices.push(a, a + 1, b, b, a + 1, b + 1)
        }
      })
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const outlines = new Map<TrackId, string>()
export function trackPolyline(id: TrackId) {
  const saved = outlines.get(id)
  if (saved) return saved
  const line = getTrackCurve(id)
    .getSpacedPoints(128)
    .map((p) => p.x / 1.5 + 26 + ',' + (p.z / 1.5 + 24))
    .join(' ')
  outlines.set(id, line)
  return line
}
const tables = new Map<TrackId, ReturnType<typeof trackPose>[]>()
export function sample(
  id: TrackId,
  t: number,
  lane: number,
  out: THREE.Vector3,
) {
  let lut = tables.get(id)
  if (!lut) {
    lut = Array.from({ length: 1025 }, (_, i) => trackPose(id, i / 1024))
    if (tables.size >= 2) tables.delete(tables.keys().next().value!)
    tables.set(id, lut)
  }
  const f = (((t % 1) + 1) % 1) * 1024,
    i = Math.min(1023, Math.floor(f)),
    a = lut[i],
    b = lut[i + 1],
    u = f - i
  out
    .lerpVectors(a.point, b.point, u)
    .addScaledVector(a.right, lane * (1 - u))
    .addScaledVector(b.right, lane * u)
  return Math.atan2(
    a.tangent.x * (1 - u) + b.tangent.x * u,
    a.tangent.z * (1 - u) + b.tangent.z * u,
  )
}
