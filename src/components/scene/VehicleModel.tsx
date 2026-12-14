import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { VEHICLES } from '../../config/gameConfig'
import type { VehicleId, RaceEntrant } from '../../types/game'
const contact = new T.CircleGeometry(1, 16)
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.38,
  color: '#101726',
  depthWrite: false,
})
const paint = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.5,
  metalness: 0.12,
  flatShading: true,
  side: T.DoubleSide,
})
const parts = new Map<string, T.BufferGeometry>()
const dark = '#121e30',
  white = '#fff9df'
function bake(
  key: string,
  build: (add: (g: T.BufferGeometry, c: string) => void) => void,
) {
  if (!parts.has(key)) {
    const list: T.BufferGeometry[] = []
    build((src, c) => {
      const g = src.index ? src.toNonIndexed() : src
      g.deleteAttribute('uv')
      g.computeVertexNormals()
      const a = new T.Color(c),
        colors = new Float32Array(g.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) a.toArray(colors, i)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
      list.push(g)
    })
    parts.set(key, mergeGeometries(list))
    list.forEach((g) => g.dispose())
  }
  return parts.get(key)!
}
function body(id: VehicleId, c: string) {
  return bake(id + c, (add) => {
    const open = id === 'apex',
      kart = id === 'rookie',
      truck = id === 'storm',
      bull = id === 'bull',
      nova = id === 'nova-x'
    const trim = bull ? dark : nova ? '#11dbfc' : white
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      col: string,
    ) => add(new T.BoxGeometry(w, h, l).translate(x, y, z), col)
    function shell(col: string, ...rings: number[][]) {
      const v: number[] = []
      let prev: number[][] = []
      for (const [z, w, b, t, r] of rings) {
        const ring = [
          [-w, b, z],
          [w, b, z],
          [w, t - 0.055, z],
          [r, t, z],
          [-r, t, z],
          [-w, t - 0.055, z],
        ]
        if (prev.length)
          for (let j = 0; j < 6; j++) {
            const k = (j + 1) % 6
            v.push(
              ...prev[j],
              ...prev[k],
              ...ring[j],
              ...prev[k],
              ...ring[k],
              ...ring[j],
            )
          }
        prev = ring
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      add(g, col)
    }
    const w = open ? 0.32 : bull ? 0.57 : 0.53,
      h = truck ? 0.86 : bull ? 0.76 : nova ? 0.62 : 0.7
    box(0, 0.16, 0, w * 1.94, 0.12, 1.98, dark)
    shell(
      c,
      [-1, 0, 0.28, 0.39, 0],
      [-0.96, w, 0.2, 0.51, w * 0.84],
      [-0.46, w, 0.19, 0.55, w * 0.84],
      [0.34, w, 0.18, 0.48, w * 0.85],
      [
        0.93,
        open ? 0.14 : w * 0.94,
        0.18,
        bull ? 0.49 : 0.39,
        open ? 0.12 : w * 0.76,
      ],
      [1, 0, 0.23, 0.32, 0],
    )
    if (kart || open) {
      box(0, 0.52, -0.15, 0.45, 0.15, 0.66, dark)
      add(new T.SphereGeometry(0.215, 12, 8).translate(0, 0.695, -0.14), white)
      add(
        new T.SphereGeometry(0.21, 12, 6)
          .scale(0.98, 0.45, 0.86)
          .translate(0, 0.72, -0.073),
        dark,
      )
      box(0, 0.39, 0.97, 1.21, 0.1, 0.19, trim)
      box(0, 0.36, 0.84, 0.26, 0.19, 0.38, c)
    } else {
      shell(
        '#183852',
        [-0.84, 0.39, 0.48, 0.54, 0.32],
        [-0.38, 0.43, 0.48, h, 0.32],
        [0.09, 0.43, 0.46, h, 0.34],
        [0.56, 0.435, 0.44, 0.47, 0.38],
      )
      box(0, h, -0.145, 0.7, 0.04, 0.5, c)
      box(0, h + 0.024, -0.145, 0.16, 0.013, 0.49, trim)
      for (const sign of [-1, 1])
        box(sign * 0.416, 0.566, -0.15, 0.046, h - 0.47, 0.055, c)
    }
    for (const side of [-1, 1]) {
      box(side * w, 0.265, -0.02, 0.058, 0.104, 0.83, trim)
      box(side * 0.33, 0.325, 0.937, 0.235, 0.091, 0.06, '#fffbd4')
      box(side * 0.32, 0.376, -0.963, 0.28, 0.079, 0.045, '#fa363e')
      box(side * 0.3, 0.177, -1, 0.132, 0.082, 0.092, '#697d8e')
      box(side * 0.3, 0.606, -0.835, 0.044, 0.237, 0.055, dark)
      if (!open) box(side * 0.518, 0.49, 0.12, 0.14, 0.073, 0.1, c)
    }
    box(
      0,
      0.74,
      -0.85,
      1.16,
      0.066,
      0.205,
      id === 'phantom-gt' || open ? dark : trim,
    )
    box(0, 0.166, 1, 1.13, 0.063, 0.116, dark)
    box(0, 0.301, 0.973, 0.36, 0.075, 0.05, dark)
    if (truck)
      for (let i = -2; i <= 2; i++)
        box(i * 0.131, 0.91, 0.056, 0.11, 0.087, 0.075, white)
    if (bull) box(0, 0.51, 0.652, 0.352, 0.085, 0.32, dark)
    if (!open && !kart)
      add(
        new T.BoxGeometry(0.165, 0.018, 0.47)
          .rotateX(0.13)
          .translate(0, 0.46, 0.687),
        trim,
      )
  })
}
const wheel = bake('wheel', (add) => {
  for (const [r, w, c] of [
    [0.222, 0.205, '#131826'],
    [0.148, 0.215, '#8595a1'],
    [0.112, 0.225, dark],
    [0.054, 0.236, '#ffb627'],
  ] as const)
    add(new T.CylinderGeometry(r, r, w, 16).rotateZ(Math.PI / 2), c)
  for (let i = 0; i < 3; i++)
    add(
      new T.BoxGeometry(0.228, 0.025, 0.235).rotateX((i * Math.PI) / 3),
      '#dbe4ee',
    )
})
export function VehicleModel({
  id,
  color,
  driver,
  scale = 1,
}: {
  id: VehicleId
  color?: string
  driver?: RaceEntrant
  scale?: number
}) {
  const hull = useRef<T.Mesh>(null),
    axles = useRef<T.Group>(null)
  useFrame(() => {
    if (!driver) return
    const a = driver.acceleration,
      d = driver.visualDistance,
      turn = axles.current!.parent!.parent!.userData.turn || 0
    const m = hull.current!
    m.rotation.set(-a * 0.00165, 0, turn * 0.18)
    m.position.y = Math.sin(d * 2) * 0.009
    axles.current!.children.forEach((obj, i) => {
      obj.rotation.y = i < 2 ? turn * 0.56 : 0
      obj.children[0].rotation.x = d * 2.9
    })
  })
  return (
    <group scale={scale} dispose={null}>
      <mesh
        ref={hull}
        geometry={body(id, color ?? VEHICLES[id].primary)}
        material={paint}
        castShadow
      />
      <group ref={axles}>
        {[0, 1, 2, 3].map((i) => (
          <group
            key={i}
            position={[
              (i % 2 ? 1 : -1) * (id === 'apex' ? 0.5 : 0.484),
              0.225,
              i < 2 ? 0.657 : -0.643,
            ]}
          >
            <mesh geometry={wheel} material={paint} castShadow />
          </group>
        ))}
      </group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.76, 1.24, 1]}
        position={[0.04, 0.017, -0.025]}
        geometry={contact}
        material={shadow}
      />
    </group>
  )
}
