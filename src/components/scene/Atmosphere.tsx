import { rigs } from './Chassis'
import { useMemo, useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { blend, type Sky } from '../../../shared/weather'
import type { Director } from '../../game/juice/Director'
import { trackPose } from '../../game/racing/tracks'
import { TRACKS } from '../../config/gameConfig'

function palette(
  sky: string,
  sun: string,
  skyLight: string,
  bounce: string,
  key: number,
  fill: number,
  near: number,
  far: number,
  gloss: number,
) {
  return {
    sky: new T.Color(sky),
    sun: new T.Color(sun),
    skyLight: new T.Color(skyLight),
    bounce: new T.Color(bounce),
    key,
    fill,
    near,
    far,
    gloss,
  }
}
const skies: Record<Sky, ReturnType<typeof palette>> = {
  sunny: palette(
    '#76cdfb',
    '#fff2d6',
    '#fff9eb',
    '#f4d09b',
    2.04,
    1.67,
    39,
    82,
    0.91,
  ),
  sunset: palette(
    '#ffaf79',
    '#ffca90',
    '#ffebdb',
    '#f69484',
    2.58,
    1.62,
    31,
    78,
    0.73,
  ),
  night: palette(
    '#091337',
    '#9cf4ff',
    '#b1caff',
    '#6358bf',
    1.16,
    1.93,
    29,
    82,
    0.64,
  ),
  rain: palette(
    '#657da0',
    '#caecff',
    '#a6c2dc',
    '#6c7696',
    1.5,
    1.73,
    19,
    58,
    0.23,
  ),
  fog: palette(
    '#e7e2dd',
    '#fff7bf',
    '#ffefd9',
    '#d0c2d8',
    1.55,
    1.75,
    7,
    42,
    0.69,
  ),
  snow: palette(
    '#c9e3ff',
    '#cce6ff',
    '#ecf6ff',
    '#96c1f0',
    1.86,
    1.86,
    16,
    58,
    0.81,
  ),
}
const white = new T.Color(0xffffff)
const skyVertex = `varying vec3 ray;
void main(){ ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const skyFragment = `varying vec3 ray;
uniform vec3 tint;
uniform vec3 top;
void main(){
 vec3 d=normalize(ray);
 gl_FragColor=vec4(mix(tint,top,smoothstep(-.12,.42,d.y)),1.);
 #include <colorspace_fragment>
}`

// One instanced layer for track lighting, two headlights and wet light trails per vehicle.
function Lighting({ fx }: { fx: Director }) {
  const ref = useRef<T.InstancedMesh>(null)
  const kit = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 64
    const g = canvas.getContext('2d')!,
      grad = g.createRadialGradient(32, 32, 1, 32, 32, 32)
    grad.addColorStop(0, 'white')
    grad.addColorStop(0.35, '#ffffff88')
    grad.addColorStop(1, '#ffffff00')
    g.fillStyle = grad
    g.fillRect(0, 0, 64, 64)
    const tex = new T.CanvasTexture(canvas)
    const lamp = Array.from({ length: 16 }, (_, i) =>
      trackPose(fx.e.settings.trackId, (i + 0.46) / 16, -3.9),
    )
    return { lamp, tex, obj: new T.Object3D(), color: new T.Color() }
  }, [fx])
  useEffect(() => () => kit.tex.dispose(), [kit])
  useFrame(() => {
    const m = ref.current!,
      { lamp, obj, color } = kit,
      s = fx.sky
    const intensity = s.dark + 0.44 * s.wet + 0.29 * s.mist + 0.14 * s.snow
    if (!intensity && fx.stats.frame > 3) {
      m.count = 0
      return
    }
    let n = 0
    function beam(
      x: number,
      y: number,
      z: number,
      yaw: number,
      w: number,
      h: number,
      tint: number,
      k: number,
    ) {
      obj.position.set(x, y, z)
      obj.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ')
      obj.scale.set(w, h, 1)
      obj.updateMatrix()
      m.setMatrixAt(n, obj.matrix)
      m.setColorAt(n++, color.setHex(tint).multiplyScalar(k))
    }
    for (const { point: p, angle } of lamp)
      beam(p.x, 0.054, p.z, angle, 10, 9, 0x9fcfff, 0.38 * intensity)
    for (const c of fx.cars) {
      if (!c.visible) continue
      const p = c.pos,
        y = c.yaw + c.drift,
        sn = Math.sin(y),
        cs = Math.cos(y)
      beam(
        p.x + sn * 1.68,
        0.065,
        p.z + cs * 1.68,
        y,
        1.56,
        3.92,
        0xd6faff,
        0.63 * intensity,
      )
      const rig = rigs[c.driver.vehicleId],
        front = (rig.nose + 0.026) * 0.592,
        tail = (rig.tail + 0.046) * 0.592
      for (let sign = -1; sign <= 1; sign += 2) {
        const side = sign * rig.width * 0.41
        beam(
          p.x + sn * front + cs * side,
          rig.belt * 0.592 - 0.025,
          p.z + cs * front - sn * side,
          y,
          0.28,
          0.31,
          0xfffdee,
          3 * intensity,
        )
        beam(
          p.x - sn * tail + cs * side,
          rig.belt * 0.592 - 0.02,
          p.z - cs * tail - sn * side,
          y,
          0.22,
          0.2,
          0xff180c,
          2 * intensity,
        )
        if (s.wet > 0)
          beam(
            p.x - sn * 0.81 + cs * side,
            0.057,
            p.z - cs * 0.81 - sn * side,
            y,
            0.17,
            1.47,
            0xff3120,
            0.82 * s.wet,
          )
      }
    }
    m.count = n
    m.instanceMatrix.needsUpdate = true
    m.instanceColor!.needsUpdate = true
  })
  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, 86]}
      frustumCulled={false}
      renderOrder={1}
    >
      <planeGeometry />
      <meshBasicMaterial
        map={kit.tex}
        transparent
        blending={T.AdditiveBlending}
        fog={false}
        opacity={0.64}
        depthWrite={false}
      />
    </instancedMesh>
  )
}

// Stable particle seeds live on the GPU. Precipitation and the ten spray emitters share a single draw.
const dropsVertex = `
uniform float clockTime,wet,snow,mist,dust,sakura,fire;
uniform vec3 anchor;
uniform vec4 cars[10];
attribute float emitter;
varying vec4 ink;
varying float streak;
void main(){
 vec3 p=position;
 float seed=p.x*71.+p.y*293.;
 float radius=2.;
 streak=0.;
 if(emitter>=0.){
  vec4 car=cars[int(emitter)];
  float t=fract(p.y+clockTime*2.6);
  float side=sign(p.x-.5)*(.22+t*p.z*.36);
  vec2 trail=car.xy-car.zw*(.71+1.55*t)+vec2(car.w,-car.z)*side;
  p=vec3(trail.x,.09+t*(.6+p.x*.4),trail.y);
  radius=3.+t*10.;
  ink=vec4(.76,.93,1.,wet*(1.-t)*.55*length(car.zw));
 }else{
  float fall=clockTime*(.09+wet*.97+snow*.043);
  float height=fract(p.y-fall+fire*clockTime*.22);
  vec2 offset=(p.xz-.5)*30.;
  offset.x+=sin(seed+clockTime*1.45)*(.42+snow*.52);
  p=vec3(anchor.x+offset.x,height*10.,anchor.z+offset.y);
  float fade=smoothstep(0.,.12,height)*(1.-smoothstep(.79,1.,height));
  float flecks=step(fract(seed),.12);
  vec3 base=mix(vec3(1.,.85,.52),vec3(1.,.28,.035),fire);
  base=mix(base,vec3(1.,.54,.75),sakura);
  vec3 hue=mix(base,vec3(.95,.99,1.),snow+mist);
  ink=vec4(mix(hue,vec3(.67,.85,1.),wet),fade*(.48*wet+.86*snow+flecks*(.084*mist+.53*dust)));
  radius=2.3+wet*15.+snow*3.2+sakura*2.+mist*28.;
  streak=wet;
 }
 vec4 mv=viewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(radius*17./max(4.,-mv.z),1.,40.);
 if(ink.a<.006)gl_Position=vec4(2.,2.,2.,1.);
}`
const dropsFragment = `
varying vec4 ink;varying float streak;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 p.x=(p.x+p.y*.27*streak)*(1.+streak*8.);
 gl_FragColor=vec4(ink.rgb,ink.a*(1.-smoothstep(.24,1.,dot(p,p))));
}`
function Precipitation({ fx, reduced }: { fx: Director; reduced: boolean }) {
  const kit = useMemo(() => {
    const count = 1540,
      seed = new Float32Array(count * 3),
      index = new Float32Array(count)
    let n = 275
    for (let i = 0; i < seed.length; i++)
      seed[i] = ((n = Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let j = 0; j < count; j++)
      index[j] = j < 1200 ? -1 : Math.floor((j - 1200) / 34)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(seed, 3))
    geometry.setAttribute('emitter', new T.BufferAttribute(index, 1))
    const number = (value = 0) => ({ value })
    return {
      geometry,
      uniforms: {
        anchor: { value: new T.Vector3() },
        cars: {
          value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, 0, 0)),
        },
        clockTime: number(),
        wet: number(),
        snow: number(),
        mist: number(),
        dust: number(),
        sakura: number(+(fx.e.settings.trackId === 'sakura-speedway')),
        fire: number(+(fx.e.settings.trackId === 'volcano-circuit')),
      },
    }
  }, [fx])
  const drops = useMemo(
    () =>
      new T.ShaderMaterial({
        vertexShader: dropsVertex,
        fragmentShader: dropsFragment,
        uniforms: kit.uniforms,
        depthWrite: false,
        transparent: true,
      }),
    [kit],
  )
  useEffect(
    () => () => {
      kit.geometry.dispose()
      drops.dispose()
    },
    [kit, drops],
  )
  useFrame(() => {
    const u = kit.uniforms,
      s = fx.sky
    u.clockTime.value = fx.e.time * (reduced ? 0.4 : 1)
    u.anchor.value.copy((fx.focus ?? fx.player).pos)
    u.wet.value = s.wet
    u.snow.value = s.snow
    u.mist.value = s.mist
    u.dust.value =
      (1 - s.wet - s.snow) *
      (u.sakura.value || u.fire.value ? 0.97 : 0.21 + 0.25 * blend(s, 'sunset'))
    if (s.wet > 0)
      for (let i = 0; i < fx.cars.length; i++) {
        const c = fx.cars[i],
          k = Math.min(1, Math.max(0, c.driver.currentSpeed / 12))
        u.cars.value[i].set(
          c.pos.x,
          c.pos.z,
          Math.sin(c.yaw) * k,
          Math.cos(c.yaw) * k,
        )
      }
  })
  return (
    <points
      geometry={kit.geometry}
      material={drops}
      frustumCulled={false}
      renderOrder={4}
    />
  )
}

// Keep the original asphalt atlas and its kerbs. Shade water, reflected sky and lamp streaks
// in the asphalt pass so an extra coplanar surface cannot fight the road depth.
export function Atmosphere({
  fx,
  ground,
  road,
  map,
  reduced,
}: {
  fx: Director
  ground: T.Texture
  road: T.BufferGeometry
  map: T.Texture
  reduced: boolean
}) {
  const { gl, scene, camera } = useThree(),
    id = fx.e.settings.trackId
  const sun = useRef<T.DirectionalLight>(null),
    fill = useRef<T.HemisphereLight>(null),
    fog = useRef<T.Fog>(null),
    dome = useRef<T.Mesh>(null)
  const kit = useMemo(() => {
    const tint = new T.Color(),
      top = new T.Color(),
      air = new T.Vector4()
    const surface = new T.MeshStandardMaterial({ map, roughness: 0.9 })
    const soil = new T.MeshLambertMaterial({ map: ground })
    const local = new T.Color(TRACKS[id].sky)
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.air = { value: air }
      shader.uniforms.skyColor = { value: tint }
      shader.fragmentShader =
        'uniform vec4 air; uniform vec3 skyColor;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
   #include <map_fragment>
   float lane=abs(vMapUv.x-.5);
   float asphalt=1.-smoothstep(.31,.33,lane);
   if(air.x>.001){
     float ripples=sin(vMapUv.y*128.+air.z*2.+sin(vMapUv.x*92.+vMapUv.y*30.));
     float sheen=.48+.34*sin(vMapUv.x*36.+sin(vMapUv.y*16.)+ripples*.15);
     float reflection=exp(-abs(lane-.243+.007*ripples)*49.)*pow(.5+.5*cos(vMapUv.y*12.566),4.);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+skyColor*sheen*.24+vec3(.46,.73,.95)*reflection*(.62+.32*ripples),air.x*asphalt);
   }
   float bank=smoothstep(.24,.36,lane)*asphalt+step(.39,lane)*.76;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.88,1.),air.y*bank);
   diffuseColor.rgb+=air.w*vec3(.07,.13,.2)*smoothstep(.30,.4,lane);
   `,
        )
    }
    return {
      tint,
      local,
      top,
      air,
      surface,
      soil,
      sky: { tint: { value: tint }, top: { value: top } },
    }
  }, [map, ground, id])
  useEffect(() => {
    gl.initTexture(ground)
    gl.initTexture(map)
    // Start linking all variants during grid loading, including rain and snow.
    void gl.compileAsync(scene, camera).catch(() => {})
    return () => {
      kit.surface.dispose()
      kit.soil.dispose()
    }
  }, [kit, gl, scene, camera, ground, map])
  useFrame(() => {
    const s = fx.sky,
      a = skies[s.from],
      b = skies[s.to],
      t = s.mix
    const { surface, soil, tint, top, air, local } = kit
    tint
      .lerpColors(a.sky, b.sky, t)
      .lerp(local, id === 'orbital-gp' ? 0.48 : 0.14)
    top.copy(tint).multiplyScalar(0.51)
    dome.current!.position.copy(camera.position)
    const f = fog.current!,
      key = sun.current!,
      hemi = fill.current!
    f.color.copy(tint)
    const lift = Math.max(0, camera.position.y - 14)
    f.near = lift + T.MathUtils.lerp(a.near, b.near, t)
    f.far = lift + T.MathUtils.lerp(a.far, b.far, t)
    key.intensity = T.MathUtils.lerp(a.key, b.key, t)
    key.color.lerpColors(a.sun, b.sun, t)
    key.position.set(15, 28 - blend(s, 'sunset') * 19, -12)
    hemi.color.lerpColors(a.skyLight, b.skyLight, t)
    hemi.groundColor.lerpColors(a.bounce, b.bounce, t)
    hemi.intensity = T.MathUtils.lerp(a.fill, b.fill, t)
    soil.color.copy(white).multiplyScalar(1 - 0.34 * s.wet - 0.46 * s.dark)
    soil.emissive.setRGB(0.48 * s.snow, 0.61 * s.snow, 0.77 * s.snow)
    surface.roughness = T.MathUtils.lerp(a.gloss, b.gloss, t)
    surface.metalness = s.wet * 0.32
    air.set(s.wet, s.snow, fx.e.time, s.dark)
  })
  return (
    <>
      <mesh ref={dome} renderOrder={-3}>
        <sphereGeometry args={[86, 24, 14]} />
        <shaderMaterial
          side={T.BackSide}
          depthWrite={false}
          uniforms={kit.sky}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
        />
      </mesh>
      <fog ref={fog} attach="fog" args={['#ffffff', 35, 82]} />
      <hemisphereLight ref={fill} />
      <directionalLight ref={sun} position={[15, 28, -12]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={kit.soil}>
        <planeGeometry args={[128, 128]} />
      </mesh>
      <mesh geometry={road} material={kit.surface} />
      <Lighting fx={fx} />
      <Precipitation fx={fx} reduced={reduced} />
    </>
  )
}
