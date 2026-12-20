import * as T from 'three'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { VehicleModel } from './VehicleModel'
import { rigs } from './Chassis'
import {
  flames,
  trails,
  festival,
  type Cosmetics,
} from '../../../shared/cosmetics'
import type { VehicleId } from '../../types/game'

function Celebration({ style }: { style: Cosmetics }) {
  const ref = useRef<T.InstancedMesh>(null)
  const parts = useMemo(() => {
    const m = new T.Object3D(),
      gold = style.victory === 'Gold Particles',
      color = style.victory === 'Color Festival'
    return { m, gold, color }
  }, [style.victory])
  useEffect(() => {
    const mesh = ref.current!
    for (let i = 0; i < 84; i++)
      mesh.setColorAt(
        i,
        new T.Color(
          parts.gold ? (i % 2 ? 0xffb925 : 0xffee92) : festival[i % 5],
        ),
      )
    mesh.instanceColor!.needsUpdate = true
  }, [parts])
  useFrame(({ clock }) => {
    const mesh = ref.current!,
      { m, gold, color } = parts
    for (let i = 0; i < 84; i++) {
      const t = (clock.elapsedTime * 0.51 + i * 0.381) % 1,
        a = i * 2.39 + t
      m.position.set(
        Math.cos(a) * (1.45 + t * 0.55),
        gold ? t * 1.86 : (color ? Math.sin(t * Math.PI) : 1 - t) * 2.1,
        Math.sin(a) * (1.34 + t * 0.39),
      )
      m.scale.setScalar(0.038 * Math.sin(t * Math.PI))
      m.scale.y *= color ? 4 : gold ? 1 : 1.85
      m.rotation.set(a, t * 13, i + t * 7)
      m.updateMatrix()
      mesh.setMatrixAt(i, m.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 84]}
      frustumCulled={false}
    >
      <boxGeometry args={[1, 1, 0.36]} />
      <meshBasicMaterial />
    </instancedMesh>
  )
}
function Plumes({ id, style }: { id: VehicleId; style: Cosmetics }) {
  const rig = rigs[id],
    flame = flames[style.nitro],
    trail = trails[style.trail]
  const plume = useRef<T.Group>(null)
  useFrame(({ clock }) => {
    plume.current!.scale.z = 0.86 + 0.074 * Math.sin(clock.elapsedTime * 33)
  })
  return (
    <group ref={plume} position={[0, rig.exhaustY, -rig.tail - 0.065]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * rig.exhaustX, 0, 0]}>
          {[0.112, 0.063].map((r, i) => (
            <mesh
              key={i}
              position={[0, 0, i ? -0.236 : -0.434]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <coneGeometry args={[r, i ? 0.482 : 0.91, 14]} />
              <meshBasicMaterial
                color={flame[i]}
                transparent
                opacity={i ? 1 : 0.73}
                depthWrite={false}
              />
            </mesh>
          ))}
          {Array.from(
            { length: style.trail === 'Digital Trail' ? 6 : 1 },
            (_, i) => (
              <mesh
                key={i}
                position={[
                  s * (rig.track - rig.exhaustX),
                  -0.12,
                  -trail[2] / 2 - i * 0.235,
                ]}
              >
                <boxGeometry args={[trail[1] * 0.51, 0.021, trail[2]]} />
                <meshBasicMaterial color={flame[2]} />
              </mesh>
            ),
          )}
        </group>
      ))}
    </group>
  )
}
type Props = { id: VehicleId; style: Cosmetics; spin: boolean; effect: string }
function Stage({ id, style, spin, effect }: Props) {
  const g = useRef<T.Group>(null)
  const { gl, scene, camera, size } = useThree()
  const [drag, hold] = useState(false)
  useEffect(() => {
    void gl.compileAsync(scene, camera)
  }, [camera, gl, scene])
  useEffect(() => {
    g.current!.rotation.y = effect === 'nitro' ? 2.97 : -0.16
  }, [effect, id])
  useEffect(() => {
    const cam = camera as T.PerspectiveCamera
    cam.fov = Math.min(57, Math.max(30, (40 * size.height) / size.width))
    cam.updateProjectionMatrix()
  }, [size, camera])
  useFrame((_, dt) => {
    if (spin && !drag) g.current!.rotation.y += Math.min(dt, 0.05) * 0.245
  })
  return (
    <>
      <hemisphereLight args={['#f2fbff', '#a5bae0', 1.95]} />
      <directionalLight
        position={[3, 5, 2]}
        intensity={2.26}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.012}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
      />
      <directionalLight
        color="#64cbff"
        position={[-3, 2, -3]}
        intensity={3.8}
      />
      <directionalLight
        color="#ffdfb8"
        position={[-2, 1, 3]}
        intensity={1.37}
      />
      <group ref={g} position={[0, -0.39, 0]}>
        <mesh position={[0, -0.099, 0]} receiveShadow>
          <cylinderGeometry args={[1.81, 1.87, 0.19, 120]} />
          <meshStandardMaterial
            color="#344558"
            metalness={0.3}
            roughness={0.46}
          />
        </mesh>
        <mesh position={[0, -0.118, 0]}>
          <cylinderGeometry args={[1.86, 1.86, 0.023, 120]} />
          <meshBasicMaterial color={style.primary} />
        </mesh>
        {[1.45, 1.58, 1.752].map((r, i) => (
          <mesh
            key={i}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.002, 0]}
          >
            <ringGeometry args={[r - 0.009, r, 120]} />
            <meshBasicMaterial color={i === 2 ? '#82fbff' : '#7895a6'} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[1.515 * s, 0.002, 0]}>
            <boxGeometry args={[0.067, 0.004, 0.33]} />
            <meshBasicMaterial color={style.primary} />
          </mesh>
        ))}
        <VehicleModel id={id} cosmetics={style} />
        {effect === 'nitro' && <Plumes id={id} style={style} />}
        {effect === 'victory' && <Celebration style={style} />}
      </group>
      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        minDistance={2.16}
        maxDistance={8.5}
        minPolarAngle={0.24}
        maxPolarAngle={1.484}
        onStart={() => hold(true)}
        onEnd={() => hold(false)}
      />
    </>
  )
}
export default function Showroom(props: Props) {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [3.47, 1.47, 2.85], near: 0.065, far: 38, fov: 38 }}
      gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
    >
      <Stage {...props} />
    </Canvas>
  )
}
