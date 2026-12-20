import { getTrackCurve } from '../../game/racing/tracks'
import type { Director, CarFX } from '../../game/juice/Director'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import * as T from 'three'
import type { VehicleId, RaceEntrant } from '../../types/game'
const contact = new T.CircleGeometry(1, 16)
const shadow = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.38,
  color: '#101726',
  depthWrite: false,
})

import { stock, choices, type Cosmetics } from '../../../shared/cosmetics'
import { chassis, makeWheel, rigs } from './Chassis'
const paint = {
  Gloss: finish(0.32, 0.16),
  Matte: finish(0.86, 0.055),
  Metallic: finish(0.255, 0.52),
}
function finish(roughness: number, metalness: number) {
  return new T.MeshStandardMaterial({
    vertexColors: true,
    roughness,
    metalness,
    flatShading: true,
    side: T.DoubleSide,
  })
}
const wheels = Object.fromEntries(choices.wheels.map((k) => [k, makeWheel(k)]))
const alloy = finish(0.36, 0.28)
alloy.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute float rim;\n' +
    shader.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
 #ifdef USE_INSTANCING_COLOR
 vColor.rgb=mix(color.rgb,instanceColor,rim);
 #endif
 `,
    )
}
export function VehicleModel({
  id,
  color,
  cosmetics,
  driver,
  fx,
  car,
  reduced,
  scale = 1,
}: {
  id: VehicleId
  color?: string
  cosmetics?: Cosmetics
  driver?: RaceEntrant
  fx?: Director
  car?: CarFX
  reduced?: boolean
  scale?: number
}) {
  const style = useMemo(
    () =>
      driver?.cosmetics ??
      cosmetics ?? { ...stock(id), ...(color ? { primary: color } : {}) },
    [id, driver, color, cosmetics],
  )
  const model = useMemo(
    () => chassis(id, style),
    [id, style.primary, style.secondary, style.livery, style.number],
  )
  useEffect(() => () => model.dispose(), [model])
  const { axle, radius, track } = rigs[id]
  const hull = useRef<T.Mesh>(null)
  useFrame((_, dt) => {
    if (!driver || !fx || !car || !car.visible) return
    const d = driver.visualDistance,
      m = hull.current!,
      turn = car.turn,
      age = fx.now - car.at
    const motion = reduced ? 0 : fx.intensity
    const spring = Number.isFinite(age)
      ? Math.exp(-age / 215) * Math.max(0, car.power) * motion
      : 0
    const fault = car.power < 0 ? motion * Math.max(0, 1 - age / 1070) : 0
    const shake = fault * Math.sin(fx.now * 0.14)
    const bump = motion * car.kerb * Math.sin(d * 5.6)
    const k = 1 - Math.exp(-dt * 14)
    m.rotation.x = T.MathUtils.lerp(
      m.rotation.x,
      -T.MathUtils.clamp(driver.acceleration * 0.0012, -0.065, 0.065) -
        spring * 0.12,
      k,
    )
    m.rotation.z = T.MathUtils.lerp(
      m.rotation.z,
      turn * 0.32 + shake * 0.058 + bump * 0.045,
      k,
    )
    m.position.set(
      shake * 0.021,
      Math.sin(d * 2) * 0.008 + bump * 0.023 + 0.012 * shake - 0.037 * spring,
      0,
    )
  })

  return (
    <group scale={scale} dispose={null}>
      <mesh
        ref={hull}
        geometry={model}
        material={paint[style.finish]}
        castShadow
      />
      {!car && (
        <Parked style={style} radius={radius} axle={axle} track={track} />
      )}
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
function Parked({
  style,
  radius,
  axle,
  track,
}: {
  style: Cosmetics
  radius: number
  axle: number
  track: number
}) {
  const mesh = useMemo(() => {
    const m = new T.InstancedMesh(wheels[style.wheels], alloy, 4),
      matrix = new T.Matrix4()
    for (let i = 0; i < 4; i++) {
      m.setMatrixAt(
        i,
        matrix
          .makeScale(radius, radius, radius)
          .setPosition(
            (i % 2 ? 1 : -1) * track,
            radius + 0.003,
            i < 2 ? axle : -axle,
          ),
      )
      m.setColorAt(i, new T.Color(style.rim))
    }
    m.castShadow = true
    return m
  }, [style.wheels, style.rim, radius, axle, track])
  useEffect(
    () => () => {
      mesh.dispose()
    },
    [mesh],
  )
  return <primitive object={mesh} />
}
// Batch by rim geometry. Every instance carries its own alloy colour.
export function RaceWheels({
  fx,
  reduced,
}: {
  fx: Director
  reduced: boolean
}) {
  const batches = useMemo(
    () =>
      choices.wheels
        .map((style) => ({
          style,
          cars: fx.cars.filter(
            (c) =>
              (c.driver.cosmetics ?? stock(c.driver.vehicleId)).wheels ===
              style,
          ),
        }))
        .filter((b) => b.cars.length),
    [fx],
  )
  return (
    <>
      {batches.map((b) => (
        <WheelSet key={b.style} {...b} fx={fx} reduced={reduced} />
      ))}
    </>
  )
}
function WheelSet({
  fx,
  reduced,
  cars,
  style,
}: {
  fx: Director
  reduced: boolean
  cars: CarFX[]
  style: Cosmetics['wheels']
}) {
  const length = useMemo(
    () => getTrackCurve(fx.e.settings.trackId).getLength(),
    [fx],
  )
  const state = useMemo(() => {
    const mesh = new T.InstancedMesh(wheels[style], alloy, 4 * cars.length)
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const colors = cars.map(
      (c) => new T.Color((c.driver.cosmetics ?? stock(c.driver.vehicleId)).rim),
    )
    mesh.setColorAt(0, colors[0])
    return {
      mesh,
      colors,
      base: new T.Object3D(),
      local: new T.Object3D(),
      matrix: new T.Matrix4(),
    }
  }, [cars, style])
  useEffect(
    () => () => {
      state.mesh.dispose()
    },
    [state],
  )
  useFrame(() => {
    const { mesh, base, local, matrix, colors } = state
    let count = 0
    for (let j = 0; j < cars.length; j++) {
      const c = cars[j]
      if (!c.visible) continue
      const d = c.driver,
        { radius, axle, track } = rigs[d.vehicleId]
      base.position.copy(c.pos)
      base.rotation.y = c.yaw + c.drift
      base.scale.setScalar(0.592)
      base.updateMatrix()
      const bump = reduced
        ? 0
        : fx.intensity * c.kerb * Math.sin(d.visualDistance * 5.6)
      const spin =
        (d.visualDistance * length) / fx.e.trackLength / (radius * 0.592)
      local.scale.setScalar(radius)
      for (let i = 0; i < 4; i++) {
        local.position.set(
          (i % 2 ? 1 : -1) * track,
          radius + 0.003 + Math.max(0, bump * 0.021) * (i % 2 ? 1 : 0.62),
          i < 2 ? axle : -axle,
        )
        local.rotation.set(
          spin,
          i < 2 ? c.turn * 0.69 - c.drift * 0.62 : 0,
          0,
          'YXZ',
        )
        local.updateMatrix()
        matrix.multiplyMatrices(base.matrix, local.matrix)
        mesh.setColorAt(count, colors[j])
        mesh.setMatrixAt(count++, matrix)
      }
    }
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
  })
  return <primitive object={state.mesh} />
}
