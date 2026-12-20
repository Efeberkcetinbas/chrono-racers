import { TRACKS } from '../../config/gameConfig'
import type { TrackId } from '../../types/game'
import { getTrackCurve, trackPose } from '../../game/racing/tracks'

export type Piece = [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number?,
  number?,
]
export const classic = (id: TrackId) =>
  id === 'sunset-circuit' || id === 'neon-city' || id === 'desert-canyon'
export function district(
  id: TrackId,
  boxes: Piece[],
  rocks: Piece[],
  trees: Piece[],
  flags: Piece[],
) {
  const glow: Piece[] = [],
    peaks: Piece[] = [],
    rings: Piece[] = [],
    spheres: Piece[] = []
  const path = getTrackCurve(id).getSpacedPoints(320)
  const occupied = boxes
    .filter((b) => b[5] > 7 && b[3] > 3)
    .map((b) => [b[0], b[2], 4.3])
  const ivory = '#fff5df',
    navy = '#153253',
    gold = '#ffaf37',
    red = '#ed403c',
    wood = '#854329',
    ice = '#e7f9ff',
    cyan = '#48f6ff'
  const stadium = id === 'grand-prix-stadium'
  const base = TRACKS[id]
  let originX = 0,
    originZ = 0,
    a = 0,
    scale = 1
  // One local coordinate system for each landmark. Its road-facing side is -X.
  function put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: string,
    list = boxes,
    angle = 0,
    pitch = 0,
    roll = 0,
  ) {
    const sn = Math.sin(a),
      cs = Math.cos(a)
    list.push([
      originX + (x * cs + z * sn) * scale,
      y * scale,
      originZ + (z * cs - x * sn) * scale,
      w * scale,
      h * scale,
      l * scale,
      a + angle,
      c,
      pitch,
      roll,
    ])
  }
  function landing(i: number) {
    put(0, 0.1, 0, 2.25, 0.26, 4.9, navy)
    put(0, 0.4, 0, 2.18, 0.51, 4.55, ivory)
    put(0, 0.49, 2.05, 2.2, 0.45, 1.55, ivory, rocks)
    put(0, 0.7, 0, 1.98, 0.14, 4.44, '#d9ac78')
    put(0, 1, -0.32, 1.67, 0.53, 2.6, '#25567c')
    put(0, 1.31, -0.32, 1.92, 0.14, 2.86, ice)
    put(0, 1.54, -0.6, 1.25, 0.34, 1.27, '#37779a')
    put(0, 1.78, -0.6, 1.42, 0.14, 1.6, ivory)
    put(0, 2.23, -0.75, 0.06, 1.1, 0.06, ivory)
    put(0, 2.6, -0.52, 0.05, 0.29, 0.46, i % 2 ? red : cyan, flags)
    for (const side of [-1, 1])
      for (let j = -2; j < 3; j++)
        put(side * 1.09, 0.46, j * 0.63, 0.04, 0.14, 0.26, navy)
  }
  function villa(i: number) {
    put(0, 0.09, 0, 4.6, 0.24, 4.7, '#dba576')
    const h = 2.4 + (i % 4) * 0.7
    put(0, h / 2, 0, 3.1, h, 3.6, ['#efad82', ivory, '#ffd28e'][i % 3])
    put(0, h, 0, 3.45, 0.2, 3.94, ivory)
    for (let f = 1; f < h; f += 0.92) {
      for (let j = -1; j <= 1; j++)
        put(-1.56, f, j * 1.05, 0.09, 0.56, 0.64, '#326082')
      put(-1.73, f - 0.31, 0, 0.57, 0.13, 3.5, ice)
      put(
        -1.74,
        f + 0.37,
        0,
        0.6,
        0.1,
        3.52,
        i % 2 ? '#168f9e' : red,
        boxes,
        0,
        0,
        0.2,
      )
    }
    put(0, h + 0.42, 0, 4.2, 0.95, 4.65, '#d35931', peaks, Math.PI / 4)
  }
  function temple() {
    put(0, 0.1, 0, 4.6, 0.35, 4.6, '#8a7688')
    for (let k = 0; k < 3; k++) {
      const s = 1 - k * 0.18,
        y = k * 1.25
      put(0, y + 0.67, 0, 2.7 * s, 1.13, 2.7 * s, '#e54431')
      for (const side of [-1, 1])
        put(side * 1.36 * s, y + 0.75, 0, 0.09, 0.65, 1.94 * s, ivory)
      put(0, y + 1.2, 0, 4.1 * s, 0.16, 4.1 * s, '#12374b')
      put(0, y + 1.5, 0, 5.8 * s, 0.74, 5.8 * s, '#2e5762', peaks, Math.PI / 4)
    }
    put(0, 4.65, 0, 0.17, 1.66, 0.17, gold)
    put(0, 5.44, 0, 0.43, 0.42, 0.43, gold, rocks)
  }
  function pine(x: number, z: number) {
    put(x, 0.6, z, 0.25, 1.2, 0.25, wood)
    for (let j = 0; j < 3; j++) {
      const w = 2.2 - j * 0.41
      put(x, 1.18 + j * 0.85, z, w, 1.65, w, '#176062', trees)
      put(x, 1.41 + j * 0.85, z, w * 0.79, 1.48, w * 0.79, ice, trees)
    }
  }
  function chalet() {
    put(0, 1, 0, 3, 2, 3.6, wood)
    for (const k of [-1, 1]) {
      put(k * 0.91, 2.64, 0, 2.4, 0.28, 4.15, navy, boxes, 0, 0, -k * 0.65)
      put(k * 0.91, 2.84, 0, 2.45, 0.25, 4.24, ice, boxes, 0, 0, -k * 0.65)
      put(-1.52, 1.16, k * 0.95, 0.09, 0.7, 0.74, gold, glow)
      put(-1.58, 1.16, k * 0.95, 0.09, 0.77, 0.065, wood)
    }
    put(0, 2.61, 0, 2, 2, 3.55, '#a55a2e', boxes, 0, 0, 0.785)
    put(0.8, 3.1, 1, 0.48, 1.4, 0.47, '#923f2f')
    put(-1.55, 0.7, 0, 0.13, 1.4, 0.67, navy)
  }
  function palm() {
    put(0, 0.04, 0, 5, 0.23, 4.6, '#ffdb90', rocks)
    put(0, 1.37, 0, 0.26, 2.75, 0.26, '#aa5828', trees, 0, 0, 0.14)
    for (let j = 0; j < 8; j++) {
      const u = (j * Math.PI) / 4
      put(
        Math.sin(u) * 0.85 - 0.19,
        2.68,
        Math.cos(u) * 0.85,
        0.62,
        0.17,
        2.12,
        j % 2 ? '#70ca44' : '#0aa462',
        rocks,
        u,
        0.21,
      )
    }
    for (const k of [-1, 1])
      put(-0.19, 2.46, k * 0.23, 0.42, 0.4, 0.42, wood, rocks)
  }
  function station(i: number) {
    put(0, 0.67, 0, 2.4, 1.35, 2.4, navy, rocks)
    put(0, 1.5, 0, 1.15, 1.85, 1.15, ice)
    put(0, 2.42, 0, 1.55, 0.25, 1.55, i % 2 ? cyan : '#ec61ff', glow)
    put(0, 2.8, 0, 0.76, 0.62, 0.76, navy)
    if (i % 2) put(0, 2.9, 0, 1.8, 1.8, 1.8, cyan, rings, 0, 0.4)
    else
      for (const k of [-1, 1]) {
        put(0, 1.97, k * 1.76, 1.92, 0.16, 2.35, '#423ac0', boxes, 0, 0, 0.32)
        for (let j = 0; j < 5; j++)
          put(
            0,
            2.07,
            k * (0.62 + 0.56 * j),
            1.94,
            0.04,
            0.035,
            cyan,
            glow,
            0,
            0,
            0.32,
          )
      }
  }
  function pit(i: number) {
    const c = [red, cyan, gold, '#46ee86'][i % 4]
    put(0, 1.36, 0, 3.7, 2.72, 5.6, '#435169')
    put(-1.87, 2, 0, 0.13, 0.95, 5.55, '#11263a')
    put(-0.3, 2.8, 0, 4.57, 0.29, 5.82, ivory)
    put(-2, 1.4, 0, 0.64, 0.2, 5.63, c)
    for (let j = -1; j <= 1; j++) {
      put(-1.9, 0.64, 1.83 * j, 0.2, 1.27, 1.58, navy)
      put(-2.2, 0.33, 1.83 * j, 1.56, 0.53, 0.92, c)
      put(-2.1, 0.67, 1.83 * j, 0.7, 0.31, 0.8, navy)
      put(-1.98, 1.98, j * 1.8, 0.12, 1, 0.12, ivory)
    }
  }
  // Reserve the full bounding disc against every section, including the opposite side of a hairpin.
  if (id === 'orbital-gp') {
    // Orbits outside the racing envelope, lit by the same sun as the station.
    for (let i = 0; i < 5; i++) {
      const u = (2 * Math.PI * i) / 5 + 0.35
      originX = 50 * Math.cos(u)
      originZ = 50 * Math.sin(u)
      a = u
      scale = 1
      put(
        0,
        3,
        0,
        11,
        11,
        11,
        ['#f6a36a', '#71c3fe', '#a389ff'][i % 3],
        spheres,
      )
      put(0, 3, 0, 7, 7, 7, '#aaa7ff', rings, 0, 1.2)
    }
  }
  // Infield footprints stay clear of both rails, even at the narrowest bend.
  if (
    id === 'frozen-alps' ||
    id === 'sakura-speedway' ||
    id === 'volcano-circuit' ||
    id === 'orbital-gp' ||
    stadium
  ) {
    originX = stadium
      ? 14
      : id === 'orbital-gp'
        ? 4
        : id === 'volcano-circuit'
          ? -1
          : -6
    originZ = stadium ? -8 : id === 'volcano-circuit' ? -7 : 1
    const radius = stadium ? 5 : id === 'orbital-gp' ? 7 : 10.6
    if (
      !path.some(
        (p) =>
          (p.x - originX) ** 2 + (p.z - originZ) ** 2 < (radius + 5.6) ** 2,
      )
    ) {
      occupied.push([originX, originZ, radius])
      if (id === 'orbital-gp') {
        put(0, 3, 0, 8, 8, 8, '#7375ff', spheres)
        for (const r of [5.5, 6.1])
          put(0, 3, 0, r, r, r, r > 6 ? cyan : '#ae67ff', rings, 0.5, 1.1)
      } else if (stadium) {
        put(0, 0.2, 0, 6, 0.4, 6, navy)
        put(0, 3, 0, 2, 6, 2, ivory)
        for (let j = 0; j < 3; j++)
          put(0, 3.1 + j * 1.24, 0, 3.2, 0.94, 3.2, '#114773')
        put(0, 6.14, 0, 5, 0.37, 5, red)
        put(0, 6.61, 0, 0.14, 2.64, 0.14, navy)
        put(0, 7.43, 0.77, 0.11, 1.03, 1.61, gold, flags)
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 3; k++)
            put(
              1.61,
              3.1 + j * 1.24,
              k * 0.72 - 0.72,
              0.09,
              0.25,
              0.56,
              k === j ? gold : cyan,
              glow,
            )
      } else {
        const lava = id === 'volcano-circuit',
          frost = id === 'frozen-alps'
        const h = lava ? 8.5 : 9.2
        put(
          0,
          h / 2 - 0.08,
          0,
          18,
          h,
          18,
          lava ? '#3b2438' : frost ? '#617f9e' : '#56658d',
          trees,
        )
        if (!lava) {
          put(0, h * 0.79, 0, 10.05, h * 0.44, 10.05, ice, trees)
          for (let i = 0; i < 7; i++) {
            const u = (i * 2 * Math.PI) / 7
            put(
              Math.sin(u) * 6,
              1.42,
              Math.cos(u) * 6,
              6,
              3.3,
              6,
              frost ? '#a1c7db' : '#758ca5',
              rocks,
            )
          }
        } else {
          put(0, h - 0.15, 0, 4.36, 0.36, 4.36, '#ff4b0d', glow)
          put(0, h + 0.05, 0, 3.75, 0.055, 3.75, gold, glow)
          for (let j = 0; j < 7; j++) {
            const u = (j * 2 * Math.PI) / 7
            for (let i = 0; i < 5; i++) {
              const d = 2.43 + i * 1.61
              put(
                Math.sin(u) * d,
                8.1 - i * 1.51,
                Math.cos(u) * d,
                0.47,
                0.22,
                2.65,
                i % 2 ? gold : '#ff4810',
                glow,
                u,
                0.76,
              )
            }
            put(
              Math.sin(u) * 1.56,
              8.8 + (j % 3) * 0.6,
              Math.cos(u) * 1.55,
              0.31,
              0.66,
              0.36,
              '#ff731a',
              glow,
              u,
              0.43,
            )
          }
        }
      }
    }
  }
  if (!classic(id)) {
    let count = 0
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 120; i++) {
        const t = ((i * 47) % 120) / 120,
          side = i % 3 === 1 ? 1 : -1
        const p = trackPose(id, t, side * (9.25 + j * 5.4 + (i % 5) * 0.37))
        originX = p.point.x
        originZ = p.point.z
        a = p.angle + (side === 1 ? Math.PI : 0)
        const r = stadium
          ? 3.6
          : id === 'monaco-coast'
            ? 3.05
            : id === 'orbital-gp'
              ? 3
              : 2.5
        const dist = Math.min(...path.map((v) => v.distanceToSquared(p.point)))
        if (
          dist < (5.65 + r) ** 2 ||
          occupied.some(
            ([x, z, d]) =>
              (x - originX) ** 2 + (z - originZ) ** 2 < (d + r) ** 2,
          )
        )
          continue
        occupied.push([originX, originZ, r])
        scale =
          Math.min(1, (Math.sqrt(dist) - 5.5) / (stadium ? 5.3 : 5.6)) *
          (stadium ? 1 : 0.95)
        const k = count++
        if (id === 'monaco-coast') {
          if (side === 1 || k % 4 === 0) {
            landing(k)
            put(1.61, 0.12, 0, 0.72, 0.23, 5.6, wood)
            for (let n = -5; n <= 5; n++)
              put(1.61, 0.26, n * 0.49, 0.76, 0.06, 0.43, '#dea76c')
            for (const z of [-2.38, 2.38])
              put(1.8, 0.34, z, 0.17, 0.7, 0.17, navy)
          } else villa(k)
        } else if (id === 'sakura-speedway') {
          if (k % 8 === 0) temple()
          else if (k % 5 === 0) {
            for (const sign of [-1, 1]) {
              put(0, 1.76, sign * 1.48, 0.32, 3.52, 0.32, red)
              put(0, 0.4, sign * 1.48, 0.39, 0.8, 0.39, navy)
            }
            put(0, 3.6, 0, 0.48, 0.28, 4.8, navy)
            put(0, 3.29, 0, 0.35, 0.47, 4.42, red)
            put(0, 2.55, 0, 0.29, 0.21, 4, red)
            put(0, 2.95, 0, 0.53, 0.73, 0.54, gold)
          } else {
            put(0, 1.15, 0, 0.28, 2.3, 0.28, '#5a3042')
            for (let n = 0; n < 6; n++) {
              const u = n * 2.4,
                x = Math.cos(u) * 1.06,
                z = Math.sin(u) * 1.06
              put(
                x * 0.39,
                1.61,
                z * 0.39,
                0.14,
                1.34,
                0.14,
                '#743842',
                boxes,
                -u,
                0,
                -0.77,
              )
              put(
                x,
                2.15 + (n % 3) * 0.33,
                z,
                1.95,
                1.63,
                1.86,
                ['#f575a1', '#ffabc6', '#ffd5e9'][n % 3],
                rocks,
              )
            }
            put(0, 3.14, 0, 2.31, 1.58, 2.31, '#ffbacc', rocks)
          }
        } else if (id === 'frozen-alps') {
          if (k % 5 === 0) chalet()
          else {
            pine(0, -0.82)
            scale *= 0.74
            pine(1.37, 1.41)
          }
        } else if (id === 'tropical-rush') {
          palm()
          if (k % 3 === 1) {
            put(0.97, 0.82, 1, 0.07, 1.64, 0.07, ivory)
            put(0.97, 1.6, 1, 1.98, 0.62, 1.98, k % 2 ? red : gold, trees)
            put(0.97, 0.3, 1, 0.52, 0.12, 1.4, ivory)
          }
        } else if (id === 'volcano-circuit') {
          const h = 2 + (k % 3)
          for (let n = 0; n < 4; n++) {
            const x = Math.sin(n * 2) * 1.12,
              z = Math.cos(n * 2) * 1.12,
              y = h / (1 + n * 0.44)
            put(x, y / 2, z, 1.7, y, 1.72, '#41283b', rocks)
            put(x, y * 0.83, z, 1.29, 0.27, 1.29, '#ff5414', glow)
            put(x, y * 0.94, z, 1.34, y * 0.54, 1.36, '#241932', rocks)
          }
        } else if (id === 'orbital-gp') station(k)
        else if (stadium) {
          if (k % 3 === 0) {
            pit(k)
            put(0, 0.012, 0, 6.4, 0.018, 6.4, '#73828a')
            for (const z of [-2.8, -0.94, 0.94, 2.8])
              put(-2.44, 0.028, z, 1.45, 0.012, 0.05, ivory)
          } else {
            for (let n = 0; n < 6; n++) {
              put(
                n * 0.46 - 1.3,
                0.26 + n * 0.19,
                0,
                0.49,
                0.5 + n * 0.38,
                6.9,
                navy,
              )
              for (let m = 0; m < 15; m++)
                put(
                  n * 0.46 - 1.3,
                  0.69 + n * 0.38,
                  (m - 7) * 0.45,
                  0.32,
                  0.53,
                  0.33,
                  [ivory, red, '#478ed1', gold, '#895cb2'][(n + m * 7 + k) % 5],
                )
            }
            put(
              0.2,
              3.62,
              0,
              4.4,
              0.23,
              7.04,
              k % 2 ? ivory : red,
              boxes,
              0,
              0,
              0.1,
            )
            put(-1.98, 3.32, 0, 0.11, 0.16, 7, ice, glow)
            for (const z of [-3, 3]) put(1.66, 1.85, z, 0.13, 3.77, 0.13, navy)
          }
        }
        if (count >= (stadium ? 32 : 70)) break
      }
    if (['sakura-speedway', 'frozen-alps', 'volcano-circuit'].includes(id)) {
      const lava = id === 'volcano-circuit'
      for (let i = 0; i < 19; i++) {
        a = (i * 2 * Math.PI) / 19
        originX = Math.cos(a) * 60
        originZ = Math.sin(a) * 60
        scale = 1
        const h = 7 + ((i * 13) % 8)
        put(
          0,
          h * 0.5 - 0.45,
          0,
          20,
          h,
          22,
          lava ? '#401f31' : '#6a829e',
          trees,
        )
        put(
          0,
          h * 0.85 - 0.38,
          0,
          8.94,
          0.3 * h,
          9.82,
          lava ? '#ff4314' : ice,
          trees,
        )
        if (lava) put(0, h - 0.39, 0, 2, 0.4, 2, gold, glow)
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const lamp = trackPose(id, (i + 0.46) / 16, -5.83)
    originX = lamp.point.x
    originZ = lamp.point.z
    a = lamp.angle
    scale = 1
    put(0, 1.91, 0, 0.093, 3.85, 0.093, '#526683')
    put(0, 3.85, 0, 0.23, 0.53, 1.59, navy)
    for (let j = -2; j <= 2; j++)
      put(-0.14, 3.86, j * 0.293, 0.085, 0.36, 0.21, ice, glow)
  }
  for (const [x, y, z, w, h, l, yaw] of boxes)
    if (l > 6.9 && w > 3 && y > 2.8 && h < 0.3)
      glow.push([x, y - 0.11, z, w + 0.03, 0.059, l + 0.02, yaw, '#fff4ca'])
  return { glow, peaks, rings, spheres }
}

export function terrain(
  g: CanvasRenderingContext2D,
  id: TrackId,
  rand: () => number,
) {
  const course = TRACKS[id],
    space = id === 'orbital-gp',
    water = id === 'monaco-coast' || id === 'tropical-rush',
    lava = id === 'volcano-circuit'
  g.fillStyle = course.ground
  g.fillRect(-64, -64, 128, 128)
  if (space) {
    for (let i = 0; i < 3000; i++) {
      const s = 0.022 + rand() ** 5 * 0.13
      g.fillStyle = i % 4 ? '#e1f3ff' : '#6d64ec'
      g.fillRect(rand() * 128 - 64, rand() * 128 - 64, s, s)
    }
    for (const [x, z, r] of [
      [0, 1, 10],
      [-31, -22, 7],
      [33, 18, 8],
      [-34, 22, 5],
      [28, -25, 5],
    ]) {
      g.save()
      g.translate(x, z)
      g.rotate(-0.35)
      g.strokeStyle = '#a4baff'
      g.lineWidth = 0.34
      g.beginPath()
      g.ellipse(0, 0, r * 1.68, r * 0.32, 0, 0, Math.PI * 2)
      g.stroke()
      const orb = g.createRadialGradient(-r * 0.55, -r * 0.6, 0.1, 0, 0, r)
      orb.addColorStop(0, '#98faff')
      orb.addColorStop(0.45, '#5869e0')
      orb.addColorStop(0.88, '#2d125a')
      orb.addColorStop(1, '#8255ff')
      g.fillStyle = orb
      g.beginPath()
      g.arc(0, 0, r, 0, Math.PI * 2)
      g.fill()
      g.strokeStyle = '#eadcff'
      g.beginPath()
      g.ellipse(0, 0, r * 1.68, r * 0.32, 0, 0, Math.PI)
      g.stroke()
      g.restore()
    }
  } else if (water) {
    for (let i = 0; i < 3800; i++) {
      g.fillStyle = i % 2 ? '#52f6ff55' : '#ffffff77'
      g.fillRect(
        rand() * 128 - 64,
        rand() * 128 - 64,
        0.22 + rand() * 1.25,
        0.085,
      )
    }
  } else if (lava) {
    for (let i = 0; i < 32; i++) {
      let x = rand() * 128 - 64
      g.beginPath()
      g.moveTo(x, -64)
      for (let z = -64; z <= 65; z += 2.5) g.lineTo((x += rand() * 6 - 3), z)
      for (const [c, w] of [
        ['#9c2332', 2.5],
        ['#ff4712', 1.1],
        ['#ffb81a', 0.45],
        ['#fff083', 0.15],
      ] as const) {
        g.strokeStyle = c
        g.lineWidth = w
        g.stroke()
      }
    }
  } else {
    for (let i = -64; i < 64; i += 4) {
      g.fillStyle = '#ffffff15'
      g.fillRect(-64, i, 128, 2)
    }
    for (let i = 0; i < 620; i++) {
      g.fillStyle = i % 3 ? '#ffffff34' : '#2e3e660e'
      g.beginPath()
      g.arc(rand() * 120 - 60, rand() * 120 - 60, rand() * 0.82, 0, Math.PI * 2)
      g.fill()
    }
  }
  const edge = space
    ? '#55e7ff'
    : water
      ? '#8af5e0'
      : lava
        ? '#ff7515'
        : course.accent
  const land = space
    ? '#343555'
    : id === 'tropical-rush'
      ? '#f9dd8c'
      : id === 'monaco-coast'
        ? '#e2b487'
        : lava
          ? '#2e2437'
          : course.ground
  g.beginPath()
  for (const v of getTrackCurve(id).getSpacedPoints(320)) g.lineTo(v.x, v.z)
  g.closePath()
  for (const [w, c] of [
    [water ? 17 : 14, edge],
    [water ? 15.8 : 13.4, land],
    [11.9, '#10223a44'],
  ] as const) {
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke()
  }
}
