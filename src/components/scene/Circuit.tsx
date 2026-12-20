import { classic, district, terrain, type Piece } from './world'
import { Atmosphere } from './Atmosphere'
import type { Director } from '../../game/juice/Director'
import { asphalt } from './Asphalt'
import { useLayoutEffect, useMemo, useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { TRACKS } from '../../config/gameConfig'
import {
  trackPose,
  buildRoadGeometry,
  getTrackCurve,
} from '../../game/racing/tracks'
import type { TrackId, Quality } from '../../types/game'
import type { RaceEngine } from '../../game/core/RaceEngine'

const shapes = {
  box: new T.BoxGeometry(),
  peak: new T.ConeGeometry(0.5, 1, 4),
  ring: new T.TorusGeometry(1, 0.085, 5, 24),
  globe: new T.SphereGeometry(0.5, 18, 12),
  rock: new T.DodecahedronGeometry(0.62),
  cone: new T.CylinderGeometry(0.13, 0.56, 1, 7),
}
const lit = new T.MeshBasicMaterial()
const matte = new T.MeshLambertMaterial({ flatShading: true })
function Batch({
  rows,
  shape = 'box',
  wave = false,
  light = false,
  engine,
}: {
  rows: Piece[]
  shape?: keyof typeof shapes
  wave?: boolean
  light?: boolean
  engine: RaceEngine
}) {
  const ref = useRef<T.InstancedMesh>(null)
  const dummy = useMemo(() => new T.Object3D(), [])
  function place(t: number, initial = false) {
    const m = ref.current!
    rows.forEach(([x, y, z, w, h, l, a, c, pitch = 0, roll = 0], i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(
        pitch,
        a + (wave ? 0.36 * Math.sin(t * 6 + i) : 0),
        roll,
        'YXZ',
      )
      dummy.scale.set(w, h, l)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      if (initial) m.setColorAt(i, new T.Color(c))
    })
    m.instanceMatrix.needsUpdate = true
    if (initial) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }
  useLayoutEffect(() => place(0, true), [rows])
  useFrame(() => {
    if (wave && engine.time > 0 && engine.phase !== 'PAUSED') place(engine.time)
  })
  return (
    <instancedMesh
      ref={ref}
      args={[shapes[shape], light ? lit : matte, rows.length]}
      frustumCulled={false}
    />
  )
}
function dressing(id: TrackId, q: Quality) {
  const night = id === 'neon-city',
    sand = id === 'desert-canyon'
  const boxes: Piece[] = [],
    trees: Piece[] = [],
    rocks: Piece[] = [],
    flags: Piece[] = []
  const original = classic(id)
  const white = '#fff7e7',
    red = night ? '#fa3999' : original ? '#ff3c36' : TRACKS[id].accent,
    cool = night ? '#19ddff' : '#e9f2ea'
  function piece(
    t: number,
    lane: number,
    y: number,
    w: number,
    h: number,
    l: number,
    c: string,
    list = boxes,
    rot = 0,
  ) {
    const { point, angle } = trackPose(id, t, lane)
    list.push([point.x, y, point.z, w, h, l, angle + rot, c])
  }
  const occupied: T.Vector3[] = []
  const path = getTrackCurve(id).getSpacedPoints(300)
  for (let i = 0; i < 240; i++) {
    const t = i / 240
    if (i % 5 === 0) {
      piece(t, -5.5, 1.17, 0.069, 2.36, 0.069, white)
      piece(
        t,
        -5.5,
        2.01,
        0.074,
        0.64,
        1.12,
        [cool, red, '#ffbf30', '#2078ea'][i % 4],
        flags,
      )
    }
    if (original && i % 4 === 0)
      for (const bank of [1, -1]) {
        const lane = bank * ((bank === 1 ? 9.4 : 12.4) + ((i * 7) % 11) * 0.55),
          s = 1 + (i % 7) * 0.23
        const point = trackPose(id, t, lane).point
        const clearance = Math.min(...path.map((p) => p.distanceTo(point)))
        if (
          clearance < 9 ||
          occupied.some((o) => o.distanceToSquared(point) < (sand ? 15 : 6.6))
        )
          continue
        occupied.push(point)
        const roof = (clearance - 6.3) * 0.43
        if (night) {
          const h = Math.min(s * 2.45, roof)
          piece(t, lane, h / 2, 1.8, h, 2.4, '#344679')
          const neon = i % 12 ? '#37efff' : '#ff76bd'
          piece(t, lane, h, 1.85, 0.14, 2.45, neon)
          piece(t, lane, h + 0.16, 1.62, 0.24, 2.19, '#24355d')
          piece(t, lane, h + 0.36, 0.9, 0.22, 0.77, '#536798')
          for (const side of [-1, 1]) {
            piece(t, lane + side * 0.85, h / 2, 0.12, h, 2.44, neon)
          }
          for (let j = 1; j < h; j += 0.76)
            piece(
              t,
              lane - 0.92,
              j,
              0.06,
              0.17,
              1.97,
              j % 3 < 1 ? '#ff5fbd' : '#35c8ff',
            )
        } else if (sand) {
          const rise = Math.min(s, roof / 2.35)
          for (let j = 0; j < 3; j++)
            piece(
              t,
              lane,
              j * rise * 0.74,
              s * (2.3 - j * 0.48),
              rise * 1.24,
              s * 1.8,
              ['#ab4426', '#d56838', '#fb9951'][j],
              rocks,
            )
        } else {
          const rise = Math.min(1, roof / 3.4)
          piece(t, lane, rise, 0.23, rise * 2, 0.23, '#875332')
          piece(
            t,
            lane,
            rise * 1.7,
            s,
            2.25 * rise,
            s,
            i % 8 ? '#188254' : '#278f45',
            trees,
          )
          piece(
            t,
            lane,
            2.55 * rise,
            s * 0.72,
            1.68 * rise,
            s * 0.72,
            '#52b94f',
            trees,
          )
        }
      }
  }
  for (let i = 0; original && i < (q === 'LOW' ? 35 : 112); i++) {
    const a = i * 2.4,
      r = Math.sqrt((i * 47) % 113) * 1.43
    if (
      path.some(
        (p) => (p.x - Math.cos(a) * r) ** 2 + (p.z - Math.sin(a) * r) ** 2 < 44,
      )
    )
      continue
    if (!sand && !night)
      trees.push([
        Math.cos(a) * r,
        1,
        Math.sin(a) * r,
        1.6,
        3.2,
        1.7,
        a,
        i % 2 ? '#298958' : '#599d39',
      ])
    else
      rocks.push([
        Math.cos(a) * r,
        0,
        Math.sin(a) * r,
        3,
        night ? 4 : 3,
        3,
        a,
        night ? '#263e69' : '#c95838',
      ])
  }
  for (const t of [0.025, 0.28, 0.54, 0.78]) {
    const base = trackPose(id, t, -6.5)
    if (
      path.some(
        (p) =>
          Math.abs(p.clone().sub(base.point).dot(base.tangent)) < 4.6 &&
          Math.abs(p.clone().sub(base.point).dot(base.right) + 1) < 6.3,
      )
    )
      continue
    function stand(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      color: string,
    ) {
      const p = base.point
        .clone()
        .addScaledVector(base.tangent, z)
        .addScaledVector(base.right, -x)
      boxes.push([p.x, y, p.z, w, h, l, base.angle, color])
    }
    for (let j = 0; j < 4; j++) {
      const x = j * 0.68
      stand(x, 0.28 + j * 0.19, 0, 0.69, 0.56 + j * 0.38, 7.8, '#35486a')
      for (let k = 0; k < 18; k++) {
        const y = 0.78 + j * 0.38,
          z = (k - 8.5) * 0.41
        stand(
          x,
          y,
          z,
          0.29,
          0.45,
          0.29,
          [red, white, '#217ed0', '#ffb630', '#18375c'][(k * 7 + j * 3) % 5],
        )
        stand(
          x,
          y + 0.31,
          z,
          0.21,
          0.21,
          0.2,
          ['#e09f76', '#99604e', '#ffcc90'][(k + j) % 3],
        )
      }
    }
    stand(1.74, 3.35, 0, 3.64, 0.19, 8.2, red)
    stand(0.02, 3.27, 0, 0.18, 0.18, 8.22, cool)
    for (const z of [-3.6, 3.6]) stand(2.24, 1.62, z, 0.12, 3.35, 0.12, white)
  }
  for (const side of [-1, 1]) {
    piece(0, side * 4.72, 1.45, 0.46, 2.9, 0.65, '#1e2c45')
    for (let j = 0; j < 4; j++)
      piece(0, side * 4.72, j * 0.5 + 0.3, 0.49, 0.11, 0.68, cool)
    piece(0, side * 2.25, 3.52, 4.55, 0.09, 0.28, red)
  }
  return {
    boxes,
    trees,
    rocks,
    flags,
    ...district(id, boxes, rocks, trees, flags),
  }
}
// Baked contact shadows and theme-specific terrain stay on a single ground plane.
function landscape(id: TrackId, data: ReturnType<typeof dressing>) {
  const c = document.createElement('canvas')
  c.width = c.height = 1536
  const g = c.getContext('2d')!,
    night = id === 'neon-city',
    sand = id === 'desert-canyon'
  g.fillStyle = night ? '#121c38' : sand ? '#e9a95e' : '#72b958'
  g.fillRect(0, 0, c.width, c.height)
  g.translate(768, 768)
  g.scale(12, 12)
  let seed = 17
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  if (!classic(id)) terrain(g, id, rand)
  else if (night) {
    g.fillStyle = '#5a7bbc35'
    for (let k = -64; k < 64; k += 2) {
      g.fillRect(k, -64, 0.04, 128)
      g.fillRect(-64, k, 128, 0.04)
    }
  } else if (!sand) {
    g.save()
    g.rotate(0.32)
    g.fillStyle = '#22553918'
    for (let k = -90; k < 90; k += 4) g.fillRect(k, -90, 2, 180)
    g.restore()
  }
  for (let i = 0; classic(id) && i < 4700; i++) {
    g.fillStyle = sand
      ? i % 2
        ? '#aa582426'
        : '#fff0ae3a'
      : night
        ? '#4085ed17'
        : '#b6dd7022'
    g.fillRect(
      rand() * 105 - 52,
      rand() * 105 - 52,
      0.12 + rand() * (sand ? 0.63 : 0.26),
      0.12,
    )
  }
  for (const [x, y, z, w, h, l] of [
    ...data.boxes,
    ...data.rocks,
    ...data.trees,
  ]) {
    if (w < 0.4 || l < 0.4 || y > 4) continue
    g.save()
    g.translate(x - h * 0.19, z + h * 0.12)
    g.scale(w * 0.94, l * 0.94)
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    shade.addColorStop(0, night ? '#1d94df75' : '#24182866')
    shade.addColorStop(1, night ? '#1555ff00' : '#231f2800')
    g.fillStyle = shade
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  return map
}
function signTexture(label: string) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 72
  const g = c.getContext('2d')!
  g.fillStyle = '#142239'
  g.fillRect(0, 0, 512, 72)
  g.fillStyle = '#ff543d'
  g.fillRect(0, 0, 76, 72)
  g.fillRect(436, 0, 76, 72)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 4; i++) {
      g.fillStyle = (i + j) % 2 ? '#ffffff' : '#18243c'
      for (const x of [0, 458]) g.fillRect(x + i * 14, j * 18, 14, 18)
    }
  g.fillStyle = 'white'
  g.font = 'italic 900 43px Arial'
  g.textAlign = 'center'
  g.fillText(label, 256, 51, 350)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function Sign({ e, t, label }: { e: RaceEngine; t: number; label: string }) {
  const p = trackPose(e.settings.trackId, t, t ? -5.6 : 0)
  const material = useRef<T.MeshBasicMaterial>(null)
  const map = useMemo(() => signTexture(label), [label])
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    gl.initTexture(map)
    return () => map.dispose()
  }, [gl, map])
  useFrame(() => {
    if (e.settings.trackId === 'neon-city')
      material.current!.color.setHSL(
        0.52 + Math.sin(e.time * 2 + t) * 0.22,
        0.8,
        0.79,
      )
  })
  return (
    <mesh
      position={[p.point.x, t ? 1.06 : 2.9, p.point.z]}
      rotation={[0, p.angle + (t ? Math.PI / 2 : 0), 0]}
    >
      <boxGeometry args={[t ? 4 : 9.6, t ? 0.83 : 1.13, 0.13]} />
      <meshBasicMaterial ref={material} map={map} />
    </mesh>
  )
}
export default function Circuit({
  e,
  quality,
  fx,
  reduced,
}: {
  e: RaceEngine
  quality: Quality
  fx: Director
  reduced: boolean
}) {
  const id = e.settings.trackId,
    track = TRACKS[id],
    night = id === 'neon-city'
  const data = useMemo(() => dressing(id, quality), [id, quality]),
    ground = useMemo(() => landscape(id, data), [id, data]),
    road = useMemo(() => buildRoadGeometry(id), [id]),
    map = useMemo(() => asphalt(id), [id])
  const lights = useRef<T.Group>(null),
    gate = trackPose(id, 0)
  useEffect(() => () => ground.dispose(), [ground])
  useEffect(
    () => () => {
      road.dispose()
      map.dispose()
    },
    [road, map],
  )
  useFrame(() =>
    lights.current!.children.forEach((m, i) =>
      ((m as T.Mesh).material as T.MeshBasicMaterial).color.set(
        !e.countdown ? '#32ff97' : i >= e.countdown - 1 ? '#ff2932' : '#282e34',
      ),
    ),
  )
  return (
    <>
      <Atmosphere
        fx={fx}
        ground={ground}
        road={road}
        map={map}
        reduced={reduced}
      />
      {data.peaks.length > 0 && (
        <Batch rows={data.peaks} shape="peak" engine={e} />
      )}
      {data.rings.length > 0 && (
        <Batch rows={data.rings} shape="ring" light engine={e} />
      )}
      {data.spheres.length > 0 && (
        <Batch rows={data.spheres} shape="globe" engine={e} />
      )}
      {data.glow.length > 0 && <Batch rows={data.glow} light engine={e} />}
      <Batch rows={data.boxes} engine={e} />

      <Batch rows={data.trees} shape="cone" engine={e} />
      <Batch rows={data.rocks} shape={night ? 'box' : 'rock'} engine={e} />
      <Batch rows={data.flags} wave engine={e} />
      <group position={gate.point} rotation={[0, gate.angle, 0]}>
        <group ref={lights}>
          {[-0.58, 0, 0.58].map((x) => (
            <mesh key={x} position={[x, 2.13, 0]}>
              <sphereGeometry args={[0.17, 8, 6]} />
              <meshBasicMaterial />
            </mesh>
          ))}
        </group>
      </group>
      <Sign e={e} t={0} label="CHRONO RACERS" />
      <Sign
        e={e}
        t={0.028}
        label={e.settings.laps + (e.settings.laps === 1 ? ' LAP' : ' LAPS')}
      />
      <Sign e={e} t={0.279} label="FULL THROTTLE" />
      <Sign e={e} t={0.54} label={track.name} />
      <Sign e={e} t={0.78} label="APEX SPORT" />
    </>
  )
}
