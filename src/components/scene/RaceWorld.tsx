import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useRef, useMemo, useEffect } from 'react'
import * as T from 'three'
import { VehicleModel } from './VehicleModel'
import { Circuit } from './Circuit'
import { sample } from '../../game/racing/tracks'
import { tuning } from '../../config/gameConfig'
import type { RaceEngine } from '../../game/core/RaceEngine'
import type { RaceEntrant, UserSettings, VehicleId } from '../../types/game'
const pi = Math.PI
function NameTag({ e, name }: { e: RaceEngine; name: string }) {
  const sprite = useRef<T.Sprite>(null)
  const texture = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = 384
    c.height = 64
    const g = c.getContext('2d')!
    g.font = 'bold 33px Arial'
    g.textAlign = 'center'
    const width = Math.min(384, g.measureText(name).width + 32)
    g.fillStyle = '#091526d9'
    g.fillRect(192 - width / 2, 4, width, 52)
    g.fillStyle = '#ffffff'
    g.fillText(name, 192, 42, 352)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    return map
  }, [name])
  useEffect(() => () => texture.dispose(), [texture])
  useFrame(() => {
    sprite.current!.visible = e.showNames
  })
  return (
    <sprite ref={sprite} position={[0, 1.7, 0]} scale={[3.65, 0.61, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}
function Driver({
  e,
  d,
  s,
}: {
  e: RaceEngine
  d: RaceEntrant
  s: UserSettings
}) {
  const root = useRef<T.Group>(null),
    marker = useRef<T.Group>(null),
    jets = useRef<T.Mesh>(null),
    dust = useRef<T.InstancedMesh>(null)
  const scratch = useMemo(() => new T.Vector3(), []),
    dummy = useMemo(() => new T.Object3D(), [])
  const count = d === e.player ? tuning.particles : 3
  useFrame(({ camera }) => {
    const g = root.current!,
      t = d.visualDistance / e.trackLength,
      id = e.settings.trackId
    // Reserved lateral channels fan out in traffic. A clear stretch allows a return to the racing line.
    let near = 1000
    for (const b of e.entrants)
      if (d !== b) {
        const delta =
          Math.abs(d.visualDistance - b.visualDistance) % e.trackLength
        near = Math.min(near, delta, e.trackLength - delta)
      }
    const lane =
      d.lane * (1 - 0.74 * T.MathUtils.smoothstep(near, 6, 30)) +
      0.18 * Math.sin(t * pi * 6)
    const a = sample(id, t, lane, g.position),
      b = sample(id, t + 0.012, lane, scratch)
    g.visible =
      !d.dnf &&
      (g.position.distanceToSquared(camera.position) < 2304 ||
        d === e.player ||
        e.finished)
    if (!g.visible) return
    g.position.y = 0.11
    g.rotation.y = a
    g.userData.turn = Math.sin(b - a)
    const win = e.finished && e.winnerIds.includes(d.id)
    marker.current!.visible = e.finished ? win : d === e.player
    marker.current!.position.y = 1.36 + 0.056 * Math.sin(e.time * 6)
    const strong = d.currentSpeed > d.baseSpeed + 8,
      perfect = d.applied?.label === 'PERFECT',
      bad = d.overloadPenalty > 0.01,
      fx = s.speedEffects && !s.reducedMotion
    const j = jets.current!
    j.visible = fx && strong
    j.scale.z = 0.43 + (d.currentSpeed - d.baseSpeed) * 0.055
    j.position.z = -0.61 - j.scale.z / 2
    ;(j.material as T.MeshBasicMaterial).color.set(
      perfect ? '#ffcc43' : '#20eaff',
    )
    const m = dust.current!,
      burst = strong && perfect
    m.visible =
      fx &&
      !!count &&
      (burst ||
        bad ||
        Math.abs(g.userData.turn) > 0.42 ||
        (id === 'desert-canyon' && d.currentSpeed > 0))
    if (!m.visible) return
    ;(m.material as T.MeshBasicMaterial).color.set(
      burst
        ? '#fff3ab'
        : bad
          ? '#884d50'
          : id === 'desert-canyon'
            ? '#f4c485'
            : '#d8e4e7',
    )
    for (let i = 0; i < count; i++) {
      const u = (i / count + e.time * (burst ? 2.4 : 1.5)) % 1
      dummy.position.set(
        (i % 2 ? 1 : -1) * (0.23 + u * (burst ? 1.3 : 0.31)),
        0.19 + u * (bad ? 1.3 : 0.51),
        -0.56 - u * (burst ? 3.1 : 1.6),
      )
      dummy.scale.setScalar((1 - u) * (burst ? 0.085 : bad ? 0.3 : 0.145))
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <group ref={root}>
      {e.online && d.human && <NameTag e={e} name={d.name} />}
      <VehicleModel id={d.vehicleId} color={d.color} scale={0.592} driver={d} />
      <group ref={marker}>
        <mesh rotation={[pi, 0, 0]}>
          <coneGeometry args={[0.3, 0.4, 4]} />
          <meshBasicMaterial color="#ffe245" depthTest={false} />
        </mesh>
        <mesh position={[0, -1.2, 0]} rotation={[-pi / 2, 0, 0]}>
          <ringGeometry args={[0.71, 0.764, 32]} />
          <meshBasicMaterial color="#ffdc38" />
        </mesh>
      </group>
      <mesh ref={jets} position={[0, 0.18, -1]}>
        <boxGeometry args={[0.25, 0.082, 1]} />
        <meshBasicMaterial transparent opacity={0.74} />
      </mesh>
      <instancedMesh
        ref={dust}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <icosahedronGeometry />
        <meshBasicMaterial transparent depthWrite={false} opacity={0.72} />
      </instancedMesh>
    </group>
  )
}
function Rig({ e, s }: { e: RaceEngine; s: UserSettings }) {
  const { camera, setDpr, size } = useThree(),
    cam = camera as T.PerspectiveCamera
  const v = useMemo(
    () => ({
      p: new T.Vector3(),
      aim: new T.Vector3(),
      ahead: new T.Vector3(),
      pos: new T.Vector3(),
      zoom: 1,
      init: false,
      dt: 0,
      frames: 0,
      res: 1,
    }),
    [],
  )
  const gl = useThree((x) => x.gl)
  useEffect(() => {
    const zoom = (ev: WheelEvent) => {
      ev.preventDefault()
      v.zoom = T.MathUtils.clamp(v.zoom + ev.deltaY * 0.0008, 0.78, 1.55)
    }
    gl.domElement.addEventListener('wheel', zoom, { passive: false })
    return () => gl.domElement.removeEventListener('wheel', zoom)
  }, [gl, v])
  useFrame((_, dt) => {
    const d = e.finished ? e.ranking[0] : e.player,
      id = e.settings.trackId,
      t = d.visualDistance / e.trackLength
    const a = sample(id, t, d.lane * 0.65, v.p)
    sample(id, t + 0.018, 0, v.ahead)
    const pulse =
      !s.reducedMotion && d.applied?.label === 'PERFECT'
        ? Math.max(0, 1 - e.elapsed / 150)
        : 0
    const factor =
      e.finished && !s.reducedMotion
        ? 0.63
        : s.cameraMode === 'OVERVIEW'
          ? 1.7
          : 1
    const zoom = v.zoom * factor * (size.width / size.height < 1 ? 1.47 : 1)
    const energy = s.reducedMotion
      ? 0
      : Math.max(0, d.currentSpeed - d.baseSpeed) / 30
    v.p.lerp(v.ahead, e.finished ? 0 : 0.46)
    v.p.y = -0.66
    v.pos
      .set(8.3, tuning.height, 10.3)
      .multiplyScalar(zoom * (1 + energy * 0.06))
      .add(v.p)
    if (pulse && s.cameraShake)
      v.pos.x += Math.sin(e.elapsed * 0.14) * pulse * 0.133
    if (!s.reducedMotion && e.now - e.passAt < 400)
      v.pos.z += Math.cos(a) * 0.21
    const k = v.init
      ? 1 - Math.exp(-Math.min(dt, 0.16) * (e.finished ? 3 : 7))
      : 1
    cam.position.lerp(v.pos, k)
    v.aim.lerp(v.p, k)
    cam.lookAt(v.aim)
    v.init = true
    cam.fov = T.MathUtils.lerp(
      cam.fov,
      tuning.fov +
        (s.fovEffects && !s.reducedMotion
          ? energy * 5 + pulse * 6 + (e.lap === e.settings.laps ? 1 : 0)
          : 0),
      k,
    )
    cam.updateProjectionMatrix()
    if (s.adaptiveQuality && dt > 0 && e.phase !== 'PAUSED') {
      v.dt += dt
      v.frames++
      if (v.dt > 2) {
        const fps = v.frames / v.dt,
          r = T.MathUtils.clamp(
            v.res + (fps < 43 ? -0.12 : fps > 58 ? 0.06 : 0),
            0.7,
            1,
          )
        if (r !== v.res) {
          v.res = r
          setDpr(r * resolution(s))
        }
        v.dt = 0
        v.frames = 0
      }
    }
  })
  return null
}
const resolution = (s: UserSettings) =>
  Math.min(
    devicePixelRatio,
    { LOW: 0.85, MEDIUM: 1.15, HIGH: 1.5, ULTRA: 2 }[s.quality],
  )
function SceneReady({ ready }: { ready: () => void }) {
  const frames = useRef(0)
  useFrame(() => {
    if (++frames.current === 3) ready()
  })
  return null
}
export function RaceCanvas({
  e,
  s,
  ready,
}: {
  e: RaceEngine
  s: UserSettings
  ready?: () => void
}) {
  return (
    <Canvas
      dpr={resolution(s)}
      gl={{
        antialias: s.quality === 'HIGH' || s.quality === 'ULTRA',
        powerPreference: 'high-performance',
      }}
      camera={{ near: 0.12, far: 100, position: [8, 14, 10] }}
    >
      {ready && <SceneReady ready={ready} />}
      <Rig e={e} s={s} />
      <Circuit e={e} quality={s.quality} />
      {e.entrants.map((d) => (
        <Driver key={d.id} e={e} d={d} s={s} />
      ))}
    </Canvas>
  )
}
function Turntable({ id, garage }: { id: VehicleId; garage: boolean }) {
  const ref = useRef<T.Group>(null)
  useFrame(({ clock }) => {
    if (!garage)
      ref.current!.rotation.y =
        -0.17 + 0.13 * Math.sin(clock.elapsedTime * 0.46)
  })
  return (
    <group ref={ref}>
      <VehicleModel id={id} scale={garage ? 1.69 : 2.12} />
    </group>
  )
}
export function ShowcaseCanvas({
  vehicleId = 'apex',
  garage = false,
}: {
  vehicleId?: VehicleId
  garage?: boolean
}) {
  return (
    <Canvas
      dpr={[1, 1.35]}
      camera={{ position: [4.7, 2.6, 5.1], fov: garage ? 37 : 40 }}
      gl={{ alpha: true, antialias: true }}
    >
      <hemisphereLight args={['#fffaff', '#9db1cf', 1.8]} />
      <directionalLight position={[3, 6, 4]} intensity={2.8} />
      <directionalLight
        position={[-4, 2, -5]}
        color="#a8ecff"
        intensity={2.1}
      />
      <group position={[0, -0.49, 0]}>
        <Turntable id={vehicleId} garage={garage} />
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[3.1, 3.17, 0.22, 64]} />
          <meshStandardMaterial color="#364455" />
        </mesh>
        {[2.68, 2.75, 3.09].map((r) => (
          <mesh key={r} rotation={[-pi / 2, 0, 0]}>
            <ringGeometry args={[r - 0.028, r, 96]} />
            <meshBasicMaterial color={r > 3 ? '#f84e3e' : '#bce3e6'} />
          </mesh>
        ))}
        {Array.from({ length: 32 }, (_, i) => (
          <group key={i} rotation={[0, (pi * i) / 16, 0]}>
            <mesh position={[0, 0, 2.9]}>
              <boxGeometry args={[0.22, 0.012, 0.16]} />
              <meshBasicMaterial color={i % 2 ? '#f0423a' : '#f3eddb'} />
            </mesh>
          </group>
        ))}
      </group>
      {garage && (
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={4}
          maxDistance={10}
          minPolarAngle={0.56}
          maxPolarAngle={1.43}
        />
      )}
    </Canvas>
  )
}
