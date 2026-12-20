import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { tuning } from '../../config/gameConfig'
import type { Director } from '../../game/juice/Director'
import type { UserSettings } from '../../types/game'

const vertexShader = `
attribute vec2 style;
attribute vec3 shade;
varying vec2 local;
varying vec2 param;
varying vec3 tint;
void main(){
 local=uv*2.-1.;
 param=style;
 tint=shade;
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader = `
varying vec2 local;
varying vec2 param;
varying vec3 tint;
void main(){
 float r=length(local),a=param.y;
 vec3 c=tint;
 if(param.x<.5) a*=1.-smoothstep(.15,1.,r);
 else if(param.x<1.5) a*=1.-smoothstep(.026,.124,abs(r-.86));
 else if(param.x<2.5){
 float v=.5+.5*local.y;
 float d=abs(local.x)/(.06+.7*(1.-v));
 a*=(1.-smoothstep(.25,1.,d))*smoothstep(0.,.15,1.-v);
 c=mix(c,vec3(1.),(1.-smoothstep(0.,.54,d))*(1.-v));
 }
 else if(param.x<3.5) a*=1.-smoothstep(.72,1.,abs(local.x));
 else a*=1.-smoothstep(.1,1.,abs(local.x));
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`
const size = 900
function particle() {
  return {
    start: 0,
    life: 0,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: 0,
    w: 0,
    h: 0,
    color: 0,
    shape: 0,
    alpha: 0,
  }
}
import { rigs } from './Chassis'
import { flames, trails, festival, stock } from '../../../shared/cosmetics'
// Three uploads an entire attribute when no update ranges are supplied.
// Retain each range object across frames and upload only the live prefix.
function uploader() {
  const range = { start: 0, count: 0 }
  return (attribute: T.BufferAttribute, count: number) => {
    if (!count) return
    range.count = count * attribute.itemSize
    attribute.clearUpdateRanges()
    attribute.updateRanges.push(range)
    attribute.needsUpdate = true
  }
}
function createPool(fx: Director) {
  let cut = 0
  let activeUntil = -Infinity,
    finishTime = -1,
    now = 0
  const pool = Array.from({ length: size }, particle),
    facing = new T.Matrix4(),
    palette = new Map<number, T.Color>()
  const uploadMatrix = uploader(),
    uploadShade = uploader(),
    uploadStyle = uploader()
  const emitters = fx.cars.map(({ driver: d }) => {
    const rig = rigs[d.vehicleId],
      style = d.cosmetics ?? stock(d.vehicleId)
    const offset = (a: number) => [-a * 0.592, a * 0.592]
    return {
      last: -Infinity,
      burst: -Infinity,
      won: false,
      x: offset(rig.exhaustX),
      tyres: offset(rig.track),
      z: (rig.tail + 0.06) * 0.592,
      y: rig.exhaustY * 0.592 + 0.053,
      fire: flames[style.nitro],
      trail: trails[style.trail],
      victory: style.victory,
    }
  })
  const style = new T.InstancedBufferAttribute(new Float32Array(size * 2), 2)
  const geometry = new T.PlaneGeometry()
  const shade = new T.InstancedBufferAttribute(new Float32Array(size * 3), 3)
  shade.setUsage(T.DynamicDrawUsage)
  style.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('shade', shade)
  geometry.setAttribute('style', style)
  let cursor = 0,
    used = 0
  function spawn(
    life: number,
    x: number,
    y: number,
    z: number,
    angle: number,
    w: number,
    h: number,
    color: number,
    shape: number,
    alpha: number,
    vx = 0,
    vy = 0,
    vz = 0,
  ) {
    activeUntil = Math.max(activeUntil, now + life)
    const p = pool[cursor++ % pool.length]
    p.start = now
    p.life = life
    p.x = x
    p.y = y
    p.z = z
    p.angle = angle
    p.w = w
    p.h = h
    p.color = color
    p.shape = shape
    p.alpha = alpha
    p.vx = vx
    p.vy = vy
    p.vz = vz
  }
  function step(mesh: T.InstancedMesh, camera: T.Camera, s: UserSettings) {
    const intensity = s.speedEffects && !s.reducedMotion ? fx.intensity : 0
    used = 0
    if (!intensity || !tuning.particles) {
      mesh.count = fx.stats.particles = 0
      return
    }
    if (cut !== fx.cut) {
      cut = fx.cut
      for (const p of pool) p.life = 0
      for (const emitter of emitters) emitter.last = emitter.burst = -Infinity
    }
    // The race clock freezes at the flag, but the victory particles keep moving.
    if (fx.e.finished && finishTime < 0) finishTime = performance.now()
    now = fx.now + (finishTime < 0 ? 0 : performance.now() - finishTime)
    const view = facing.makeRotationFromQuaternion(camera.quaternion).elements
    const m = mesh.instanceMatrix.array
    function draw(
      x: number,
      y: number,
      z: number,
      angle: number,
      w: number,
      h: number,
      tint: number,
      shape: number,
      a: number,
    ) {
      if (used >= size) return
      // Identical basis to Euler(-PI/2, angle, 0, 'YXZ') or the
      // camera quaternion for smoke. Skip per-instance quaternion composition.
      const j = used * 16
      if (shape === 0) {
        m[j] = view[0] * w
        m[j + 1] = view[1] * w
        m[j + 2] = view[2] * w
        m[j + 4] = view[4] * h
        m[j + 5] = view[5] * h
        m[j + 6] = view[6] * h
        m[j + 8] = view[8]
        m[j + 9] = view[9]
        m[j + 10] = view[10]
      } else {
        const sn = Math.sin(angle),
          cs = Math.cos(angle)
        m[j] = cs * w
        m[j + 1] = 0
        m[j + 2] = -sn * w
        m[j + 4] = -sn * h
        m[j + 5] = 0
        m[j + 6] = -cs * h
        m[j + 8] = 0
        m[j + 9] = 1
        m[j + 10] = 0
      }
      m[j + 12] = x
      m[j + 13] = y
      m[j + 14] = z
      let color = palette.get(tint)
      if (!color) {
        color = new T.Color(tint)
        palette.set(tint, color)
      }
      shade.setXYZ(used, color.r, color.g, color.b)
      style.setXY(used++, shape, Math.min(1, a * intensity))
    }
    fx.cars.forEach((c, i) => {
      if (!c.visible || !Number.isFinite(now)) return
      const own = c === (fx.focus ?? fx.player),
        dist = c.pos.distanceToSquared(camera.position)
      if (!own && dist > 1600) return
      const lod =
        (own ? 1 : dist > 750 ? 0.23 : 0.56) * (s.quality === 'LOW' ? 0.56 : 1)
      const age = now - c.at,
        power = c.power,
        bad = power < 0 && age < tuning.penaltySeconds * 1000
      const hot = power > 0.07 && age < 1370
      const slide = now - c.tyres < 900 || Math.abs(c.drift) > 0.047
      const e = emitters[i],
        a = c.yaw + c.drift,
        sn = Math.sin(a),
        cs = Math.cos(a),
        x = c.pos.x - e.z * sn,
        z = c.pos.z - e.z * cs
      if (!e.won && fx.e.finished && fx.e.winnerIds.includes(c.driver.id)) {
        e.won = true
        for (let k = 0; k < 105; k++) {
          const theta = k * 2.4,
            v = 1 + Math.random() * 4,
            gold = e.victory === 'Gold Particles',
            rainbow = e.victory === 'Color Festival'
          spawn(
            1280 + Math.random() * 565,
            x,
            0.37,
            z,
            theta,
            gold ? 0.18 : 0.102,
            rainbow ? 0.51 : 0.24,
            gold
              ? k % 2
                ? 0xffbb11
                : 0xffeb93
              : festival[k % festival.length],
            gold ? 0 : rainbow ? 4 : 3,
            1,
            Math.sin(theta) * v,
            1 + Math.random() * 3,
            Math.cos(theta) * v,
          )
        }
      }
      const kick = own
        ? Math.max(
            fx.pass,
            fx.leader,
            fx.combo,
            fx.final,
            fx.battle,
            fx.recovered,
          )
        : -Infinity
      const latest = Math.max(kick, c.at)
      if (latest > e.burst) {
        e.burst = latest
        const boost = latest === c.at,
          fail = boost && bad
        const gold = boost
          ? power === 1
          : latest === fx.leader || latest === fx.final
        const amount = boost ? Math.abs(power) : 0.45
        if (gold) spawn(640, x, 0.16, z, a, 1, 1, 0xffd52d, 1, 1.2)
        for (
          let k = 0;
          k < Math.floor(tuning.particles * 2.5 * lod * amount * intensity);
          k++
        ) {
          const theta =
            a +
            (fail
              ? Math.PI + (Math.random() - 0.5) * 1.5
              : Math.random() * 6.28)
          const vel = 2 + Math.random() * 6
          spawn(
            290 + Math.random() * 390,
            x,
            0.22,
            z,
            theta,
            0.035 + Math.random() * 0.052,
            0.22 + Math.random() * 0.45,
            fail ? 0xff6311 : gold ? (k % 3 ? 0xffd12b : 0xfffbe2) : 0x69ecff,
            4,
            1,
            Math.sin(theta) * vel,
            Math.random() * 1.4,
            Math.cos(theta) * vel,
          )
        }
      }
      if (hot || (bad && age < 185)) {
        const length = bad
          ? 0.56
          : Math.max(
              0.25,
              (1.9 + 0.24 * Math.sin(age * 0.072)) *
                power *
                Math.min(1, (1370 - age) / 430),
            )
        for (const side of e.x) {
          draw(
            x + cs * side - (sn * length) / 2,
            e.y,
            z - sn * side - (cs * length) / 2,
            a,
            0.25 + 0.23 * Math.abs(power),
            length,
            bad ? 0xff4206 : e.fire[0],
            2,
            0.98,
          )
          draw(
            x + cs * side - sn * length * 0.27,
            e.y + 0.01,
            z - sn * side - cs * length * 0.27,
            a,
            0.16,
            length * 0.55,
            bad ? 0xffad11 : e.fire[1],
            2,
            1,
          )
        }
      }
      const elapsed = now - e.last
      if (elapsed < 20 / Math.max(0.1, lod * intensity)) return
      e.last = now
      if (bad || slide) {
        const rear = (Math.random() - 0.5) * 0.46
        spawn(
          bad ? 730 : 460,
          x + rear * cs,
          0.31,
          z - rear * sn,
          0,
          bad ? 0.64 : 0.4,
          1,
          bad ? (Math.random() < 0.6 ? 0x111728 : 0x646875) : 0xe5efff,
          0,
          bad ? 0.74 : 0.32,
          -sn * 1.6 + rear,
          1.03,
          -cs * 1.6,
        )
      }
      if (slide || (hot && power >= 0.57) || bad) {
        for (const side of e.tyres) {
          const xx = x + side * cs,
            zz = z - side * sn
          if (slide)
            spawn(1080, xx, 0.053, zz, a, 0.092, 0.53, 0x060d1a, 3, 0.63)
          if (hot && power >= 0.57)
            spawn(
              e.trail[0],
              xx,
              0.16,
              zz,
              a,
              e.trail[1],
              e.trail[2],
              e.fire[2],
              e.trail[2] < 0.2 ? 3 : 4,
              0.85,
            )
          if (bad && age < 610)
            spawn(
              305,
              xx,
              0.21,
              zz,
              a,
              0.053,
              0.26,
              0xff741c,
              4,
              1,
              -sn * 4 + cs * side * 3,
              0.6,
              -cs * 4 - sn * side * 3,
            )
        }
      }
    })
    if (now < activeUntil)
      for (const p of pool) {
        if (!p.life) continue
        const t = now - p.start,
          u = t / p.life
        if (u >= 1) {
          p.life = 0
          continue
        }
        const scale =
          p.shape === 0
            ? 0.6 + 1.7 * u
            : p.shape === 1
              ? 1 + 6 * Math.sqrt(u)
              : 1
        draw(
          p.x + p.vx * t * 0.001,
          p.y + p.vy * t * 0.001,
          p.z + p.vz * t * 0.001,
          p.angle,
          p.w * scale,
          p.h * scale,
          p.color,
          p.shape,
          p.alpha * (1 - u * u),
        )
      }
    mesh.count = fx.stats.particles = used
    uploadMatrix(mesh.instanceMatrix, used)
    uploadShade(shade, used)
    uploadStyle(style, used)
  }
  return { geometry, step }
}
export function Particles({ fx, s }: { fx: Director; s: UserSettings }) {
  const ref = useRef<T.InstancedMesh>(null)
  const pool = useMemo(() => createPool(fx), [fx])
  useFrame(({ camera }) => {
    const mesh = ref.current!
    if (mesh.instanceMatrix.usage !== T.DynamicDrawUsage)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    pool.step(mesh, camera, s)
  })
  return (
    <instancedMesh
      ref={ref}
      args={[pool.geometry, undefined, size]}
      frustumCulled={false}
      renderOrder={2}
    >
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        side={T.DoubleSide}
        forceSinglePass
      />
    </instancedMesh>
  )
}
