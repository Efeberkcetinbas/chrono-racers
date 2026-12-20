import { Particles } from './Particles'
import type { Director, CarFX } from '../../game/juice/Director'
import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useRef, useMemo, useEffect } from 'react'
import * as T from 'three'
import { VehicleModel, RaceWheels } from './VehicleModel'
import { lazy, Suspense } from 'react'
import { sample } from '../../game/racing/tracks'

import type { RaceEngine } from '../../game/core/RaceEngine'
import type { UserSettings, VehicleId } from '../../types/game'
const Circuit = lazy(() => import('./Circuit'))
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
  const gl = useThree((state) => state.gl)
  useEffect(() => {
    gl.initTexture(texture)
    return () => texture.dispose()
  }, [gl, texture])
  useFrame(() => {
    sprite.current!.visible = e.showNames
  })
  return (
    <sprite ref={sprite} position={[0, 1.7, 0]} scale={[3.65, 0.61, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}
// Reserve extra width before cars meet, then ease back to the racing line.
// All cars in a packed group get their full slot even across the lap seam.
function Formation({ fx, s }: { fx: Director; s: UserSettings }) {
  const scratch = useMemo(() => new T.Vector3(), [])
  const gaps = useMemo(() => new Float64Array(fx.cars.length), [fx])
  useFrame(({ camera }, dt) => {
    const e = fx.e,
      id = e.settings.trackId
    const ease = 1 - Math.exp(-dt * 6),
      yawEase = 1 - Math.exp(-dt * 38)
    // Compute each pair once, including the seam and the original DNF exclusion.
    gaps.fill(fx.pack ? 0 : Infinity)
    if (!fx.pack)
      for (let i = 0; i < gaps.length; i++) {
        const a = fx.cars[i].driver
        for (let j = i + 1; j < gaps.length; j++) {
          const b = fx.cars[j].driver
          const delta =
            Math.abs(a.visualDistance - b.visualDistance) % e.trackLength
          const gap = Math.min(delta, e.trackLength - delta)
          if (!b.dnf) gaps[i] = Math.min(gaps[i], gap)
          if (!a.dnf) gaps[j] = Math.min(gaps[j], gap)
        }
      }
    for (let i = 0; i < gaps.length; i++) {
      const c = fx.cars[i],
        d = c.driver,
        near = gaps[i]
      const t =
        (fx.pack ? e.player.visualDistance : d.visualDistance) / e.trackLength
      const clear = T.MathUtils.smoothstep(near, 14, 46)
      const target =
        d.lane * 1.07 * (1 - 0.8 * clear) + clear * 0.86 * Math.sin(t * pi * 6)
      if (!fx.replay) c.lane = T.MathUtils.lerp(c.lane, target, ease)
      // Never shrink the reserved corridor faster than the gap allows.
      const margin = clear * 4.5
      c.lane = T.MathUtils.clamp(
        c.lane,
        d.lane * 1.07 - margin,
        d.lane * 1.07 + margin,
      )
      const a = sample(id, t, c.lane, c.pos),
        b = sample(id, t + 0.009, c.lane, scratch)
      c.visible =
        !d.dnf &&
        (c.pos.distanceToSquared(camera.position) < 2304 ||
          d === (fx.focus ?? fx.player).driver ||
          e.finished)
      c.turn = T.MathUtils.lerp(c.turn, Math.sin(b - a), ease)
      c.kerb =
        T.MathUtils.smoothstep(Math.abs(c.lane), 3.69, 3.85) *
        Math.min(1, d.currentSpeed / 12)
      const transfer = T.MathUtils.smoothstep(d.currentSpeed, 18, 38)
      c.drift = s.reducedMotion
        ? 0
        : T.MathUtils.clamp(
            c.turn * transfer * (0.5 + clear * 0.2),
            -0.11,
            0.11,
          ) *
          (0.28 + 0.72 * clear)
      const delta = a - c.yaw
      c.yaw +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) *
        (Math.abs(delta) > 1 || !e.round ? 1 : yawEase)
      c.pos.y = 0.044
    }
  }, -2)
  return null
}
function Driver({ fx, c, s }: { fx: Director; c: CarFX; s: UserSettings }) {
  const e = fx.e,
    d = c.driver
  const root = useRef<T.Group>(null),
    marker = useRef<T.Group>(null)
  useFrame(() => {
    const g = root.current!
    g.visible = c.visible
    if (!g.visible) return
    g.position.copy(c.pos)
    g.rotation.y = c.yaw + c.drift
    marker.current!.visible = e.finished
      ? e.winnerIds.includes(d.id)
      : !fx.replay && d === (fx.focus ?? fx.player).driver
    marker.current!.position.y = 1.36 + 0.042 * Math.sin(e.time * 6)
  }, -1)
  return (
    <group ref={root}>
      {e.online && d.human && <NameTag e={e} name={d.name} />}
      <VehicleModel
        id={d.vehicleId}
        color={d.color}
        scale={0.592}
        driver={d}
        car={c}
        fx={fx}
        reduced={s.reducedMotion}
      />
      <group ref={marker}>
        <mesh rotation={[pi, 0, 0]}>
          <coneGeometry args={[0.24, 0.34, 4]} />
          <meshBasicMaterial color="#ffe245" depthTest={false} />
        </mesh>
        <mesh position={[0, -1.23, 0]} rotation={[-pi / 2, 0, 0]}>
          <ringGeometry args={[0.73, 0.77, 40]} />
          <meshBasicMaterial color="#ffdc38" />
        </mesh>
      </group>
    </group>
  )
}
const envelope = (t: number, ms: number) =>
  Number.isFinite(t) && t >= 0 ? Math.max(0, 1 - t / ms) : 0
function Rig({ e, s, fx }: { e: RaceEngine; s: UserSettings; fx: Director }) {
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
      cut: -1,
      station: NaN,
      side: new T.Vector3(),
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
    const focus = fx.focus ?? fx.player
    const d = e.finished ? e.ranking[0] : focus.driver,
      id = e.settings.trackId,
      t = d.visualDistance / e.trackLength
    const angle = sample(id, t, e.finished ? d.lane : focus.lane, v.p)
    const mode =
      fx.camera ??
      (!e.round &&
      !s.reducedMotion &&
      e.go - e.now > 1750 &&
      Number.isFinite(e.go)
        ? 'HELICOPTER'
        : s.cameraMode)
    sample(id, t + 0.018, 0, v.ahead)
    const age = fx.now - focus.at
    const motion = s.reducedMotion ? 0 : fx.intensity
    const pulse =
      motion *
      Math.max(
        envelope(age, 570) * Math.max(0, focus.power),
        envelope(fx.now - fx.pulse, 600),
      )
    const fail = focus.power < 0 ? motion * envelope(age, 670) : 0
    const pass = motion * envelope(fx.now - fx.pass, 610)
    const wide = motion * envelope(fx.now - fx.battle, 2350)
    const beat =
      motion * envelope(fx.now - Math.max(fx.leader, fx.combo, fx.final), 750)
    const info = gl.info
    fx.stats.draws = info.render.calls
    fx.stats.geometries = info.memory.geometries
    fx.stats.textures = info.memory.textures
    fx.stats.frame = info.render.frame
    const factor =
      e.finished && !s.reducedMotion ? 0.63 : mode === 'OVERVIEW' ? 1.7 : 1
    const zoom = v.zoom * factor * (size.width / size.height < 1 ? 1.47 : 1)
    const energy = s.reducedMotion
      ? 0
      : Math.max(0, d.currentSpeed - d.baseSpeed) / 30
    if (v.cut !== fx.cut) {
      v.cut = fx.cut
      v.init = false
      v.station = NaN
    }
    const special = mode !== 'RACE' && mode !== 'OVERVIEW'
    if (special) {
      v.p.y = 0.48
      const x = Math.sin(angle),
        z = Math.cos(angle)
      if (mode === 'HELICOPTER') {
        v.pos.set(4, 27, 6.2).multiplyScalar(zoom).add(v.p)
      } else if (mode === 'CHASE') {
        v.pos
          .set(-x * 5.8, 2.32, -z * 5.8)
          .multiplyScalar(zoom)
          .add(v.p)
        v.p.lerp(v.ahead, 0.24)
      } else if (mode === 'TRACKSIDE') {
        if (
          !Number.isFinite(v.station) ||
          t > v.station + 0.019 ||
          t < v.station - 0.068
        ) {
          v.station = t + 0.031
          sample(id, v.station, focus.lane < 0 ? -4.96 : 4.96, v.side)
          v.side.y = 2.7
          v.init = false
        }
        v.pos.copy(v.side)
      } else {
        v.pos
          .set(-z * 7.2 + x * 3, 5.6, x * 7.2 + z * 3)
          .multiplyScalar(zoom)
          .add(v.p)
        v.p.lerp(v.ahead, 0.13)
      }
    } else {
      v.p.lerp(v.ahead, e.finished ? 0 : 0.46)
      v.p.y = -0.66
      v.pos
        .set(8.3 + pass * 0.63, fx.height, 10.3)
        .multiplyScalar(zoom * (1 + energy * 0.06))
        .add(v.p)
    }
    const k = v.init
      ? 1 - Math.exp(-Math.min(dt, 0.16) * (special ? 20 : e.finished ? 3 : 7))
      : 1
    cam.position.lerp(v.pos, k)
    v.aim.lerp(v.p, k)
    cam.lookAt(v.aim)
    if (s.cameraShake && (pulse || fail)) {
      cam.rotateZ(Math.sin(fx.now * 0.08) * (0.006 * pulse + 0.009 * fail))
      cam.rotateX(Math.sin(fx.now * 0.119) * (0.004 * pulse + 0.003 * fail))
    }
    v.init = true
    const previousFov = cam.fov
    cam.fov = T.MathUtils.lerp(
      cam.fov,
      (mode === 'CHASE'
        ? 59
        : mode === 'TRACKSIDE'
          ? 53
          : mode === 'TV BROADCAST'
            ? 44
            : fx.fov) +
        (s.fovEffects && !s.reducedMotion
          ? energy * 5 +
            pulse * 10 +
            wide * 5 +
            pass * 3 +
            beat * 1.5 +
            (e.lap === e.settings.laps ? 1 : 0)
          : 0),
      k,
    )
    if (previousFov !== cam.fov) cam.updateProjectionMatrix()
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
  fx,
}: {
  fx: Director
  e: RaceEngine
  s: UserSettings
  ready?: () => void
}) {
  return (
    <Canvas
      dpr={resolution(s)}
      gl={{
        antialias: s.quality !== 'LOW',
        powerPreference: 'high-performance',
      }}
      camera={{ near: 0.12, far: 100, position: [8, 14, 10] }}
    >
      <Suspense fallback={null}>
        {ready && <SceneReady ready={ready} />}
        <Formation fx={fx} s={s} />
        <Rig e={e} s={s} fx={fx} />
        <Circuit e={e} quality={s.quality} fx={fx} reduced={s.reducedMotion} />
        {fx.cars.map((c) => (
          <Driver key={c.driver.id} fx={fx} c={c} s={s} />
        ))}
        <RaceWheels fx={fx} reduced={s.reducedMotion} />
        <Particles fx={fx} s={s} />
      </Suspense>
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
