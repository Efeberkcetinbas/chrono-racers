import * as THREE from 'three'
import { TRACKS } from '../../config/gameConfig'
import type { TrackId } from '../../types/game'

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
    curve.arcLengthDivisions = 500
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

export function buildRoadGeometry(id: TrackId, width = 7, segments = 320) {
  const curve = getTrackCurve(id),
    positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      p = curve.getPointAt(t),
      tan = curve.getTangentAt(t).normalize(),
      right = new THREE.Vector3(-tan.z, 0, tan.x)
    const left = p.clone().addScaledVector(right, -width / 2),
      r = p.clone().addScaledVector(right, width / 2)
    positions.push(left.x, 0.04, left.z, r.x, 0.04, r.z)
    uvs.push(0, t * 28, 1, t * 28)
    if (i < segments) {
      const a = i * 2,
        b = a + 1,
        c = a + 2,
        d = a + 3
      indices.push(a, b, c, c, b, d)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  )
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function trackPolyline(id: TrackId) {
  return getTrackCurve(id)
    .getSpacedPoints(128)
    .map((p) => p.x / 1.5 + 26 + ',' + (p.z / 1.5 + 24))
    .join(' ')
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
