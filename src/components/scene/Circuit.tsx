import { useLayoutEffect, useMemo, useRef, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { TRACKS } from '../../config/gameConfig'
import {
  trackPose,
  buildRoadGeometry,
  getTrackCurve,
} from '../../game/racing/tracks'
import type { TrackId, Quality } from '../../types/game'
import type { RaceEngine } from '../../game/core/RaceEngine'
type Piece = [number, number, number, number, number, number, number, string]
const shapes = {
  box: new T.BoxGeometry(),
  rock: new T.DodecahedronGeometry(0.62),
  cone: new T.CylinderGeometry(0.13, 0.56, 1, 7),
  tyre: new T.CylinderGeometry(0.5, 0.5, 1, 10),
}
const matte = new T.MeshLambertMaterial({ flatShading: true })
function Batch({
  rows,
  shape = 'box',
  wave = false,
  engine,
}: {
  rows: Piece[]
  shape?: keyof typeof shapes
  wave?: boolean
  engine: RaceEngine
}) {
  const ref = useRef<T.InstancedMesh>(null)
  const dummy = useMemo(() => new T.Object3D(), [])
  function place(t: number) {
    const m = ref.current!
    rows.forEach(([x, y, z, w, h, l, a, c], i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, a + (wave ? 0.19 * Math.sin(t * 4 + i) : 0), 0)
      dummy.scale.set(w, h, l)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      if (t === 0) m.setColorAt(i, new T.Color(c))
    })
    m.instanceMatrix.needsUpdate = true
    if (!t) {
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }
  useLayoutEffect(() => place(0), [rows])
  useFrame(() => {
    if (wave) place(engine.time)
  })
  return (
    <instancedMesh
      ref={ref}
      args={[shapes[shape], matte, rows.length]}
      frustumCulled={false}
    />
  )
}
function dressing(id: TrackId, q: Quality) {
  const night = id === 'neon-city',
    sand = id === 'desert-canyon',
    length = getTrackCurve(id).getLength()
  const boxes: Piece[] = [],
    trees: Piece[] = [],
    rocks: Piece[] = [],
    tyres: Piece[] = [],
    flags: Piece[] = []
  const white = '#fff7e7',
    red = night ? '#fa3999' : '#ff3c36',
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
  const path = getTrackCurve(id).getSpacedPoints(300)
  for (let i = 0; i < 240; i++) {
    const t = i / 240
    for (const sign of [-1, 1]) {
      piece(
        t,
        sign * 4.31,
        i % 2 ? 0.071 : 0.068,
        0.46,
        0.075,
        length / 230,
        i % 2 ? red : cool,
      )
      piece(t, sign * 3.99, 0.057, 0.083, 0.022, length / 228, white)
      piece(
        t,
        sign * 5.25,
        i % 8 < 4 ? 0.22 : 0.224,
        0.23,
        0.46,
        length / 218,
        i % 8 < 4 ? '#23344b' : cool,
      )
      if (i % 6 === 0) piece(t, sign * 5.25, 0.54, 0.24, 0.23, 0.2, red)
    }
    if (i % 3 === 0) piece(t, 0, 0.059, 0.075, 0.016, 0.98, '#a4adac')
    if (i % 18 === 0)
      for (const sign of [-1, 1])
        piece(
          t + 0.006,
          sign * 0.26,
          0.066,
          0.13,
          0.023,
          0.75,
          white,
          boxes,
          sign * 0.76,
        )
    if (i % 2 === 0 && !sand && !night)
      piece(t, 4.91, 0.22, 0.56, 0.44, 0.56, i % 4 ? red : '#1c2c3d', tyres)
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
    if (i % 4 === 0) {
      const lane = (night ? 9 : 7.6) + ((i * 7) % 11) * 0.53,
        s = 1 + (i % 7) * 0.23
      const point = trackPose(id, t, lane).point
      const clearance = Math.min(...path.map((p) => p.distanceTo(point)))
      if (clearance < (sand ? 8 : 6.3)) continue
      if (night) {
        const h = Math.min(s * 2.45, (clearance - 5) * 0.74)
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
        piece(t, 4.65, 0.062, 0.14, 0.025, 1.4, i % 8 ? red : cool)
      } else if (sand) {
        for (let j = 0; j < 3; j++)
          piece(
            t,
            lane,
            j * s * 0.74,
            s * (2.3 - j * 0.48),
            s * 1.24,
            s * 1.8,
            ['#ab4426', '#d56838', '#fb9951'][j],
            rocks,
          )
      } else {
        piece(t, lane, 1, 0.23, 2, 0.23, '#875332')
        piece(t, lane, 1.7, s, 2.25, s, i % 8 ? '#188254' : '#278f45', trees)
        piece(t, lane, 2.55, s * 0.72, 1.68, s * 0.72, '#52b94f', trees)
      }
    }
  }
  for (let i = 0; i < (q === 'LOW' ? 35 : 112); i++) {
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
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 3; j++)
      piece(
        (j * 0.38) / length,
        i * 0.4 - 3.8,
        0.083,
        0.403,
        0.036,
        0.385,
        (j + i) % 2 ? white : '#161923',
      )
  for (const t of [0.025, 0.28, 0.54, 0.78]) {
    for (let j = 0; j < 4; j++) {
      piece(t, -6.5 - j * 0.68, 0.28 + j * 0.39, 0.8, 0.55, 7.8, '#42526b')
      for (let k = 0; k < 18; k++)
        piece(
          t + ((k - 9) * 0.4) / length,
          -6.5 - j * 0.68,
          0.81 + j * 0.4,
          0.34,
          0.58,
          0.3,
          [red, white, '#217ed0', '#ffb630', '#18375c'][(k * 7 + j * 3) % 5],
        )
    }
    piece(t, -8.2, 3.35, 4.1, 0.19, 8.2, red)
    for (const d of [-3.6, 3.6])
      piece(t + d / length, -9, 1.62, 0.12, 3.35, 0.12, white)
  }
  return { boxes, trees, tyres, rocks, flags }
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
  g.fillStyle = 'white'
  g.font = 'italic 900 43px Arial'
  g.textAlign = 'center'
  g.fillText(label, 256, 51, 350)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return map
}
function Sign({ e, t, label }: { e: RaceEngine; t: number; label: string }) {
  const p = trackPose(e.settings.trackId, t, t ? -5.03 : 0)
  const material = useRef<T.MeshBasicMaterial>(null)
  const map = useMemo(() => signTexture(label), [label])
  useEffect(() => () => map.dispose(), [map])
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
      <boxGeometry args={[t ? 5 : 9, t ? 0.83 : 1.13, 0.13]} />
      <meshBasicMaterial ref={material} map={map} />
    </mesh>
  )
}
export function Circuit({ e, quality }: { e: RaceEngine; quality: Quality }) {
  const id = e.settings.trackId,
    track = TRACKS[id],
    night = id === 'neon-city',
    sand = id === 'desert-canyon'
  const data = useMemo(() => dressing(id, quality), [id, quality]),
    road = useMemo(() => buildRoadGeometry(id, 8.4, 640), [id])
  const lights = useRef<T.Group>(null),
    gate = trackPose(id, 0)
  useEffect(() => () => road.dispose(), [road])
  useFrame(() =>
    lights.current!.children.forEach((m, i) =>
      ((m as T.Mesh).material as T.MeshBasicMaterial).color.set(
        !e.countdown ? '#32ff97' : i >= e.countdown - 1 ? '#ff2932' : '#282e34',
      ),
    ),
  )
  return (
    <>
      <color attach="background" args={[track.sky]} />
      <fog attach="fog" args={[track.sky, night ? 29 : 39, 82]} />
      <hemisphereLight
        args={[
          night ? '#b1caff' : '#fff9eb',
          night ? '#6358bf' : '#f4d09b',
          night ? 1.93 : 1.67,
        ]}
      />
      <directionalLight
        position={[15, 28, -12]}
        intensity={night ? 1.16 : 2.04}
        color={sand ? '#ffe7cf' : night ? '#9cf4ff' : '#fff2d6'}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[180, 180]} />
        <meshLambertMaterial
          color={night ? '#152039' : sand ? '#efac61' : '#7bc462'}
        />
      </mesh>
      <mesh geometry={road}>
        <meshStandardMaterial
          color={night ? '#414d72' : '#39414d'}
          side={T.DoubleSide}
          roughness={night ? 0.26 : 0.93}
        />
      </mesh>
      <Batch rows={data.boxes} engine={e} />
      <Batch rows={data.tyres} shape="tyre" engine={e} />
      <Batch rows={data.trees} shape="cone" engine={e} />
      <Batch rows={data.rocks} shape={night ? 'box' : 'rock'} engine={e} />
      <Batch rows={data.flags} wave engine={e} />
      <group position={gate.point} rotation={[0, gate.angle, 0]}>
        {[-4.56, 4.56].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]}>
            <boxGeometry args={[0.26, 3, 0.35]} />
            <meshLambertMaterial color="#f6f8ff" />
          </mesh>
        ))}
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
