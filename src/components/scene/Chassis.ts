import * as T from 'three'
import type { VehicleId } from '../../types/game'
import type { Cosmetics } from '../../../shared/cosmetics'

// Model units. Front is +Z. All mounts and the rolling radius use this same rig.
function rig(
  family: string,
  width: number,
  nose: number,
  tail: number,
  belt: number,
  roof: number,
  cabin: number,
  center: number,
  axle: number,
  radius: number,
  wing: number,
  track = width - 0.045,
) {
  return {
    family,
    width,
    nose,
    tail,
    belt,
    roof,
    cabin,
    center,
    axle,
    radius,
    wing,
    track,
    exhaustX: family === 'Formula' ? 0.15 : 0.3,
    exhaustY: radius + 0.017,
  }
}
export const rigs: Record<VehicleId, ReturnType<typeof rig>> = {
  rookie: rig(
    'Kart',
    0.48,
    0.99,
    1,
    0.48,
    0.89,
    0.33,
    -0.14,
    0.643,
    0.222,
    0.72,
    0.49,
  ),
  storm: rig('Rally', 0.53, 1, 1, 0.53, 0.86, 0.44, -0.12, 0.66, 0.223, 0.82),
  bull: rig('GT', 0.57, 1.06, 1, 0.53, 0.76, 0.42, -0.21, 0.655, 0.226, 0.68),
  apex: rig('Formula', 0.5, 1.06, 1, 0.49, 0.86, 0.32, -0.14, 0.66, 0.222, 0.5),
  'phantom-gt': rig(
    'GT',
    0.535,
    1.03,
    1,
    0.49,
    0.7,
    0.41,
    -0.1,
    0.66,
    0.222,
    0.74,
  ),
  'nova-x': rig(
    'Concept',
    0.54,
    1.05,
    1,
    0.44,
    0.63,
    0.395,
    0.005,
    0.657,
    0.222,
    0.66,
  ),
  'vortex-gp': rig(
    'Formula',
    0.515,
    1.19,
    1.08,
    0.415,
    0.83,
    0.33,
    -0.025,
    0.757,
    0.241,
    0.765,
    0.505,
  ),
  'legend-88': rig(
    'Formula',
    0.485,
    1.065,
    1.03,
    0.45,
    0.86,
    0.36,
    -0.155,
    0.69,
    0.237,
    0.82,
    0.51,
  ),
  stratos: rig(
    'Formula',
    0.53,
    1.23,
    1.09,
    0.395,
    0.72,
    0.265,
    0.016,
    0.79,
    0.215,
    0.69,
    0.51,
  ),
  'thunder-gp': rig(
    'Formula',
    0.54,
    1.1,
    1.065,
    0.48,
    0.9,
    0.335,
    -0.086,
    0.7,
    0.26,
    0.895,
    0.516,
  ),
  leviathan: rig(
    'Endurance',
    0.587,
    1.15,
    1.145,
    0.46,
    0.725,
    0.275,
    -0.16,
    0.735,
    0.232,
    0.75,
  ),
  'eclipse-lmp': rig(
    'Endurance',
    0.576,
    1.19,
    1.22,
    0.418,
    0.657,
    0.31,
    0.115,
    0.76,
    0.215,
    0.62,
  ),
  'raptor-gt': rig(
    'GT',
    0.575,
    1.145,
    1.01,
    0.545,
    0.805,
    0.418,
    -0.24,
    0.69,
    0.235,
    0.83,
  ),
  'kitsune-r': rig(
    'GT',
    0.524,
    1.02,
    0.995,
    0.517,
    0.815,
    0.441,
    -0.1,
    0.647,
    0.213,
    0.72,
  ),
  'venom-rs': rig(
    'GT',
    0.577,
    1.115,
    1.05,
    0.47,
    0.655,
    0.397,
    0.045,
    0.702,
    0.216,
    0.795,
  ),
  'dust-wolf': rig(
    'Rally',
    0.545,
    1,
    0.944,
    0.618,
    0.975,
    0.435,
    -0.048,
    0.626,
    0.265,
    0.99,
  ),
  'glacier-rx': rig(
    'Rally',
    0.554,
    0.988,
    0.971,
    0.562,
    0.897,
    0.452,
    -0.08,
    0.645,
    0.24,
    0.965,
  ),
  'titan-x': rig(
    'Rally',
    0.565,
    1.105,
    1.115,
    0.711,
    1.075,
    0.454,
    0.168,
    0.716,
    0.303,
    0,
    0.54,
  ),
  'retro-v12': rig(
    'Classic',
    0.512,
    1.185,
    1.01,
    0.47,
    0.726,
    0.361,
    -0.304,
    0.69,
    0.218,
    0,
  ),
  'orion-one': rig(
    'Concept',
    0.569,
    1.131,
    1.119,
    0.399,
    0.645,
    0.345,
    0.112,
    0.701,
    0.209,
    0,
  ),
}
const black = '#111927',
  rubber = '#10131d',
  carbon = '#263343',
  glass = '#15304b',
  silver = '#a5bed0',
  ivory = '#fff8df',
  red = '#ff2732'
const cube = new T.BoxGeometry().toNonIndexed(),
  circle = new T.CylinderGeometry(1, 1, 1, 20).toNonIndexed()
const unitHead = new T.SphereGeometry(1, 16, 10).toNonIndexed()
const colors = new Map<string, T.Color>()
function builder() {
  const v: number[] = [],
    rgb: number[] = [],
    mask: number[] = []
  const temp = new T.Vector3(),
    m = new T.Matrix4(),
    e = new T.Euler(),
    q = new T.Quaternion(),
    scale = new T.Vector3(),
    origin = new T.Vector3()
  const coords: number[] = []
  function point(p: number[], c: string, rim = false) {
    v.push(p[0], p[1], p[2])
    let color = colors.get(c)
    if (!color) {
      color = new T.Color(c)
      if (colors.size > 160) colors.clear()
      colors.set(c, color)
    }
    rgb.push(color.r, color.g, color.b)
    mask.push(+rim)
  }
  function shape(
    src: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: string,
    rx = 0,
    ry = 0,
    rz = 0,
    rim = false,
  ) {
    m.compose(
      origin.set(x, y, z),
      q.setFromEuler(e.set(rx, ry, rz)),
      scale.set(w, h, l),
    )
    const a = src.attributes.position
    for (let i = 0; i < a.count; i++)
      point(
        temp.fromBufferAttribute(a, i).applyMatrix4(m).toArray(coords),
        c,
        rim,
      )
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: string,
    rx = 0,
    ry = 0,
    rz = 0,
    rim = false,
  ) => shape(cube, x, y, z, w, h, l, c, rx, ry, rz, rim)
  function quad(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    col: string,
    end = col,
  ) {
    point(a, col)
    point(b, col)
    point(c, end)
    if (a !== d) {
      point(a, col)
      point(c, end)
      point(d, end)
    }
  }
  function finish(wheel = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    if (wheel) g.setAttribute('rim', new T.Float32BufferAttribute(mask, 1))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  return { box, quad, shape, finish }
}
export function makeWheel(style: Cosmetics['wheels']) {
  const { shape, box, finish } = builder()
  const disc = (r: number, w: number, c: string, paint = false) =>
    shape(circle, 0, 0, 0, r, w, r, c, 0, 0, Math.PI / 2, paint)
  disc(1, 0.93, rubber)
  disc(0.938, 0.98, '#202634')
  disc(0.84, 0.99, rubber)
  disc(0.717, 1, '#ffffff', true)
  disc(0.642, 1.018, carbon)
  disc(0.503, 1.023, '#677789')
  const n = { Star: 5, Turbine: 9, Mesh: 14, Disc: 6 }[style]
  if (style === 'Disc') disc(0.605, 1.036, '#ffffff', true)
  for (let i = 0; i < n; i++) {
    const a = (i * Math.PI * 2) / n,
      y = Math.cos(a),
      z = Math.sin(a)
    if (style === 'Disc')
      box(0, y * 0.508, z * 0.508, 1.045, 0.1, 0.225, black, a)
    else
      box(
        0,
        y * 0.36,
        z * 0.36,
        1.043,
        0.63,
        style === 'Star' ? 0.176 : style === 'Mesh' ? 0.058 : 0.134,
        '#ffffff',
        a +
          (style === 'Turbine'
            ? 0.35
            : style === 'Mesh'
              ? i % 2
                ? 0.26
                : -0.26
              : 0),
        0,
        0,
        true,
      )
  }
  disc(0.218, 1.057, black)
  disc(0.13, 1.069, '#ffb627')
  return finish(true)
}
export function chassis(id: VehicleId, style: Cosmetics) {
  const { box, shape, quad, finish } = builder()
  const spec = rigs[id],
    {
      family,
      width: w,
      nose: n,
      tail: t,
      belt: b,
      roof: h,
      cabin: c,
      center: o,
      axle,
      radius: r,
      wing,
    } = spec
  const f = family === 'Formula',
    kart = id === 'rookie',
    rally = family === 'Rally',
    proto = family === 'Endurance',
    future = family === 'Concept',
    classic = id === 'retro-v12',
    pickup = id === 'titan-x',
    vintage = id === 'legend-88',
    wedge = id === 'stratos',
    low = proto || future || id === 'venom-rs'
  const main = style.primary,
    accent = style.secondary,
    l = style.livery
  const mirror = [-1, 1]
  const bands: Record<Cosmetics['livery'], number[]> = {
    'Racing Stripes': [-1, -0.314, -0.075, 0.075, 0.314, 1],
    'Classic GP': [-1, -0.295, 0.295, 1],
    Gradient: [-1, 1],
    Geometric: [-1, -0.61, -0.51, 0.23, 0.61, 1],
    Retro: [-1, -0.62, -0.52, -0.42, -0.18, 1],
    'Team Colors': [-1, -0.71, 0.71, 1],
  }
  type Ring = [number, number, number, number, number]
  function shell(col: string, striped: boolean, ...rings: Ring[]) {
    const cuts = striped ? bands[l] : [-1, 1]
    const sections = rings.map(([z, width, base, top, flat], i) => {
      const chamfer = Math.min((top - base) * 0.35, 0.078)
      return [
        [-width, base, z],
        [width, base, z],
        [width, top - chamfer, z],
        ...cuts
          .slice()
          .reverse()
          .map((x) => [
            flat *
              (striped && l === 'Geometric' && i % 2 && Math.abs(x) < 0.9
                ? x - 0.25
                : x),
            top,
            z,
          ]),
        [-width, top - chamfer, z],
      ]
    })
    for (let i = 0; i < sections.length; i++) {
      const current = sections[i],
        prev = sections[i - 1],
        count = current.length
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count
        if (i === 0 || i === sections.length - 1) {
          const center = [0, (rings[i][2] + rings[i][3]) / 2, rings[i][0]]
          quad(center, current[i ? j : k], current[i ? k : j], center, col)
        }
        if (!prev) continue
        const roof = j >= 3 && j < count - 2,
          edge = j === 2 || j === count - 2
        const stripe =
          striped &&
          ((roof && (j % 2 === 0) !== (l === 'Team Colors')) ||
            (edge && l === 'Retro'))
        const color = stripe ? accent : col
        if (striped && l === 'Gradient') {
          const tint = (x: number) =>
            '#' +
            new T.Color(accent)
              .lerp(new T.Color(col), x / (sections.length - 1))
              .getHexString()
          quad(prev[j], prev[k], current[k], current[j], tint(i - 1), tint(i))
        } else quad(prev[j], prev[k], current[k], current[j], color)
      }
    }
  }
  const waist = f ? 0.264 : kart ? 0.366 : w
  const floor = rally ? r - 0.069 : 0.144,
    tip = f
      ? wedge
        ? 0.045
        : vintage
          ? 0.192
          : 0.113
      : proto
        ? 0.29
        : future
          ? 0.347
          : rally
            ? w * 0.91
            : classic
              ? 0.406
              : w * 0.84
  const front = f
    ? 0.315
    : rally
      ? b - 0.049
      : low
        ? 0.318
        : classic
          ? 0.374
          : b - 0.102
  box(0, floor - 0.023, 0, waist * 1.96, 0.086, n + t - 0.128, carbon)
  shell(
    main,
    true,
    [-t, waist * 0.91, floor, b - 0.034, waist * 0.74],
    [-axle, waist, floor, b + 0.024, 0.8 * waist],
    [o, waist, floor, b, waist * 0.8],
    [
      axle * 0.65,
      f ? 0.145 : waist * 0.97,
      floor,
      b - 0.026,
      f ? 0.125 : waist * 0.79,
    ],
    [n * 0.885, tip * 1.04, floor, front + 0.047, tip * 0.85],
    [n, tip, floor + 0.024, front, tip * 0.78],
  )
  const cabBack = pickup
    ? -0.22
    : rally
      ? -0.81
      : Math.max(-t + 0.07, o - (low ? 0.78 : 0.64))
  const cabFront = pickup ? 0.68 : classic ? 0.14 : o + (low ? 0.72 : 0.57)
  const roofHalf = pickup
    ? 0.259
    : rally
      ? 0.348
      : classic
        ? 0.174
        : proto
          ? 0.133
          : low
            ? 0.17
            : 0.242
  if (f || kart) {
    const helmet = kart ? 0.215 : 0.162
    box(0, b + 0.01, o, 0.411, 0.095, 0.546, black)
    shape(unitHead, 0, b + helmet * 0.86, o, helmet, helmet, helmet, ivory)
    shape(
      unitHead,
      0,
      b + helmet * 0.98,
      o + helmet * 0.334,
      helmet * 0.979,
      helmet * 0.43,
      helmet * 0.827,
      glass,
    )
    box(0, b + 0.11, o + 0.182, 0.271, 0.044, 0.044, black)
    if (f) {
      const finHeight = wedge ? 0.678 : vintage ? 0.682 : h
      shell(
        main,
        true,
        [-t + 0.08, 0.112, b - 0.115, b + 0.055, 0.085],
        [
          o - 0.46,
          vintage ? 0.222 : 0.128,
          b - 0.057,
          finHeight - 0.042,
          0.092,
        ],
        [o - 0.2, 0.151, b - 0.06, finHeight, 0.107],
      )
      box(0, finHeight - 0.058, o - 0.197, 0.156, 0.071, 0.025, black)
      if (!vintage) {
        box(0, b + 0.139, o + 0.231, 0.032, 0.26, 0.033, carbon)
        for (const s of mirror)
          box(
            0.109 * s,
            b + 0.25,
            o + 0.06,
            0.041,
            0.042,
            0.413,
            black,
            0,
            -0.43 * s,
          )
      }
      if (wedge) box(0, b + 0.064, -0.68, 0.048, 0.31, 0.755, accent, -0.35)
      if (id === 'thunder-gp')
        box(0, b + 0.103, -0.605, 0.37, 0.111, 0.41, accent)
    }
  } else {
    const high = c * (low ? 0.665 : rally ? 0.85 : 0.785)
    shell(
      glass,
      false,
      [cabBack, c * 0.87, b - 0.106, b + 0.029, c * 0.755],
      [o - roofHalf, c, b - 0.072, h, high],
      [o + roofHalf, c, b - 0.079, h - 0.012, high],
      [cabFront, c * 0.965, b - 0.092, b - 0.015, c * 0.82],
    )
    // A narrow sky reflection on the raked windscreen.
    const wind = (u: number, v: number) => [
      u * (high * (1 - v) + c * 0.82 * v),
      (h - 0.012) * (1 - v) + (b - 0.015) * v + 0.004,
      (o + roofHalf) * (1 - v) + cabFront * v + 0.004,
    ]
    quad(
      wind(-0.98, 0.096),
      wind(0.98, 0.096),
      wind(0.98, 0.167),
      wind(-0.98, 0.167),
      '#356080',
    )
    if (!future || id === 'nova-x')
      shell(
        main,
        true,
        [o - roofHalf - 0.053, high + 0.028, h - 0.051, h + 0.007, high],
        [o, high + 0.035, h - 0.024, h + 0.035, high],
        [o + roofHalf + 0.025, high + 0.023, h - 0.035, h + 0.001, high],
      )
    for (const s of mirror) {
      const pillar = (
        a: number,
        y: number,
        z: number,
        a2: number,
        y2: number,
        z2: number,
        width: number,
        col: string,
      ) => {
        const off = [width, 0, -width]
        const u = [s * a, y, z],
          v = [s * a2, y2, z2]
        const dx = s * width * 0.45
        quad(
          [u[0] + dx, y, z + off[0]],
          [u[0] + dx, y, z + off[2]],
          [v[0] + dx, y2, z2 - width],
          [v[0] + dx, y2, z2 + width],
          col,
        )
      }
      pillar(
        c * 0.975,
        b - 0.026,
        cabFront,
        c + 0.008,
        h - 0.067,
        o + roofHalf,
        0.021,
        main,
      )
      pillar(
        c * 0.88,
        b,
        cabBack,
        c + 0.006,
        h - 0.054,
        o - roofHalf,
        proto ? 0.03 : 0.075,
        main,
      )
      if (!proto && !future)
        box(
          s * (c + 0.007),
          (h + b - 0.045) / 2,
          o - 0.04,
          0.028,
          h - b - 0.047,
          0.051,
          carbon,
        )
      box(
        s * (w + 0.04),
        b + 0.025,
        o + roofHalf + 0.079,
        0.169,
        0.061,
        0.113,
        main,
        0.1,
        0.14 * s,
      )
      box(
        s * (w + 0.055),
        b + 0.025,
        o + roofHalf + 0.021,
        0.107,
        0.045,
        0.012,
        silver,
      )
    }
  }

  // Number plates use crisp vector strokes in the same draw as the paint.
  function plate(side: number, x: number, y: number, z: number, k: number) {
    const digits = String(style.number)
    function mark(
      u: number,
      v: number,
      a: number,
      b: number,
      depth: number,
      col: string,
    ) {
      if (side)
        box(
          (x + depth) * side,
          y + v * k,
          z - u * k * side,
          0.01,
          b * k,
          a * k,
          col,
        )
      else box(u * k, y + depth, z - v * k, a * k, 0.012, b * k, col)
    }
    mark(0, 0, 0.302, 0.226, 0, ivory)
    for (let j = 0; j < digits.length; j++) {
      const d = Number(digits[j]),
        offset = (j - (digits.length - 1) / 2) * 0.127
      const strokes = [
        'abcdef',
        'bc',
        'abdeg',
        'abcdg',
        'bcfg',
        'acdfg',
        'acdefg',
        'abc',
        'abcdefg',
        'abcdfg',
      ][d]
      for (const s of strokes) {
        const vert = 'bcef'.includes(s)
        mark(
          offset + (vert ? ('bc'.includes(s) ? 0.042 : -0.042) : 0),
          vert
            ? 'bf'.includes(s)
              ? 0.038
              : -0.038
            : s === 'a'
              ? 0.075
              : s === 'd'
                ? -0.075
                : 0,
          vert ? 0.025 : 0.097,
          vert ? 0.081 : 0.024,
          0.009,
          black,
        )
      }
    }
  }
  const podX = f ? (vintage ? 0.478 : 0.456) : kart ? 0.467 : w + 0.009
  const plateY = f || kart ? 0.304 : (b + floor) * 0.5
  for (const s of mirror) {
    if (f || kart) {
      const z = vintage ? -0.07 : 0.015,
        extent = kart ? 0.317 : axle - r - 0.046
      box(s * 0.325, 0.153, z, 0.397, 0.087, extent * 2 + 0.055, carbon)
      box(s * (podX - 0.122), 0.295, z, 0.246, 0.227, extent * 2, main)
      box(
        s * (podX - 0.135),
        0.294,
        z + extent + 0.01,
        0.214,
        0.152,
        0.019,
        black,
      )
      box(s * (podX - 0.123), 0.411, z, 0.252, 0.037, extent * 2, accent)
      for (const a of [-axle, axle]) {
        for (const m of mirror)
          box(
            s * 0.314,
            r,
            a + m * 0.061,
            0.414,
            0.029,
            0.043,
            carbon,
            0,
            m * s * 0.467,
          )
        box(
          s * 0.304,
          r + 0.073,
          a,
          0.401,
          0.042,
          0.058,
          silver,
          0,
          0,
          -s * 0.272,
        )
      }
      box(
        s * 0.256,
        b + 0.078,
        o + 0.137,
        0.171,
        0.045,
        0.045,
        carbon,
        0,
        0,
        0.22 * s,
      )
      box(s * 0.363, b + 0.111, o + 0.137, 0.122, 0.081, 0.118, accent)
      box(
        s * 0.503,
        0.241,
        n - 0.042,
        0.038,
        0.192,
        vintage ? 0.193 : 0.308,
        main,
      )
      box(s * 0.342, 0.212, n - 0.03, 0.35, 0.044, 0.174, accent, 0.14)
      if (id === 'vortex-gp' || wedge)
        box(s * 0.31, 0.29, n - 0.092, 0.394, 0.033, 0.103, main, 0.34)
    } else {
      // A raised arch around each tyre, with contrasting lips on rally bodies.
      for (const a of [-axle, axle]) {
        const high = Math.max(
          r * 2 + 0.048,
          b + (proto ? 0.089 : low ? 0.052 : 0.014),
        )
        const x = spec.track + 0.064
        for (let j = 0; j < 10; j++) {
          const p = (Math.PI * j) / 10,
            d = p + Math.PI / 10
          const arch = (a0: number, rad: number) => [
            s * x,
            r + Math.sin(a0) * rad,
            a + Math.cos(a0) * rad,
          ]
          const edge = (a0: number) => [
            s * x,
            high - 0.043 * Math.abs(Math.cos(a0)),
            a + Math.cos(a0) * (r + 0.067),
          ]
          const inner = (a0: number) => [
            s * (w - (proto ? 0.213 : 0.148)),
            high + 0.01 - 0.044 * Math.abs(Math.cos(a0)),
            a + Math.cos(a0) * (r + 0.067),
          ]
          quad(
            arch(p, r + 0.018),
            arch(d, r + 0.018),
            arch(d, r + 0.045),
            arch(p, r + 0.045),
            rally ? carbon : main,
          )
          quad(arch(p, r + 0.045), arch(d, r + 0.045), edge(d), edge(p), main)
          quad(
            edge(p),
            edge(d),
            inner(d),
            inner(p),
            proto && j < 4 ? accent : main,
          )
        }
      }
      if (proto || future) {
        box(s * (w - 0.079), front - 0.018, n - 0.15, 0.206, 0.228, 0.33, main)
        box(
          s * (w - 0.079),
          front + 0.082,
          n - 0.145,
          0.169,
          0.04,
          0.224,
          glass,
          0.1,
        )
        for (let j = 0; j < 3; j++)
          box(
            s * (w - 0.079),
            front + 0.106 + j * 0.005,
            n - 0.184 - j * 0.048,
            0.14,
            0.011,
            0.024,
            ivory,
            0.1,
          )
        box(
          s * (w + 0.008),
          b * 0.745,
          -0.311,
          0.042,
          0.116,
          0.138,
          black,
          -0.25,
        )
      } else if (classic || rally) {
        shape(
          circle,
          s * tip * 0.781,
          front - 0.058,
          n + 0.008,
          0.087,
          0.049,
          0.087,
          carbon,
          Math.PI / 2,
        )
        shape(
          circle,
          s * tip * 0.781,
          front - 0.058,
          n + 0.035,
          0.067,
          0.041,
          0.067,
          ivory,
          Math.PI / 2,
        )
      } else {
        box(s * 0.34, front - 0.039, n, 0.244, 0.073, 0.062, glass, 0, 0.12 * s)
        box(
          s * 0.34,
          front - 0.037,
          n + 0.023,
          0.209,
          0.042,
          0.047,
          ivory,
          0,
          0.12 * s,
          0.095 * s,
        )
      }
      for (let j = 0; j < 3; j++)
        box(
          s * (w + 0.018),
          plateY + 0.027,
          0.232 + j * 0.052,
          0.024,
          0.114,
          0.026,
          carbon,
          -0.35,
        )
      box(s * (w - 0.025), b - 0.115, -0.09, 0.027, 0.034, 0.141, silver)
    }
    const x = podX
    if (!f && !kart) {
      const skirt = floor + 0.035,
        top = b - 0.054,
        z = axle - r - 0.065
      const px = s * (x + 0.014)
      const band = (start: number, end: number, dy: number, color: string) => {
        quad(
          [px, skirt, start],
          [px, skirt, end],
          [px, top, end + dy],
          [px, top, start + dy],
          color,
        )
      }
      band(-z, -z + 0.058, 0.071, accent)
      if (l === 'Team Colors' || l === 'Geometric')
        band(0.122, z - 0.066, 0.08, accent)
      if (l === 'Racing Stripes' || l === 'Retro') {
        band(-z + 0.08, -z + 0.103, 0.071, accent)
        box(s * (x + 0.015), floor + 0.061, 0, 0.01, 0.013, z * 2, accent)
      }
      box(s * (x + 0.008), floor - 0.033, 0, 0.077, 0.052, z * 2 + 0.116, black)
    }
    box(s * x, plateY, -0.018, 0.02, 0.202, 0.37, main)
    plate(s, x + 0.014, plateY, -0.045, 0.83)
    box(s * x, floor + 0.02, 0, 0.047, 0.053, (axle - r) * 2, accent)
    if (!f && !kart && l === 'Retro')
      box(s * x, plateY + 0.117, 0, 0.042, 0.026, 0.692, accent)
    if (wing) {
      const bottom = b - 0.025
      box(
        s * (f ? 0.167 : 0.306),
        (wing + bottom) / 2,
        -t + 0.131,
        0.037,
        wing - bottom,
        0.083,
        black,
        0.14,
      )
      if (!classic)
        box(
          s * (w + 0.032),
          wing,
          -t + 0.104,
          0.028,
          f ? 0.208 : 0.119,
          f ? 0.277 : 0.202,
          main,
        )
    }
    box(s * (f ? 0.174 : w * 0.695), b - 0.108, -t, 0.214, 0.055, 0.038, red)
    const ex = s * spec.exhaustX
    shape(
      circle,
      ex,
      spec.exhaustY,
      -t - 0.024,
      0.072,
      0.108,
      0.072,
      future ? accent : silver,
      Math.PI / 2,
    )
    shape(
      circle,
      ex,
      spec.exhaustY,
      -t - 0.051,
      0.053,
      0.062,
      0.053,
      black,
      Math.PI / 2,
    )
  }
  if (wing) {
    box(
      0,
      wing,
      -t + 0.103,
      2 * w + 0.07,
      0.057,
      f ? 0.229 : 0.178,
      vintage || rally ? accent : black,
      0.094,
    )
    box(0, wing + 0.025, -t + 0.035, 2 * w + 0.076, 0.042, 0.039, accent)
    if (f)
      box(0, wing - 0.112, -t + 0.095, 2 * w + 0.046, 0.034, 0.155, main, 0.13)
  }
  box(
    0,
    floor - 0.026,
    n - 0.016,
    w * 2 + 0.083,
    0.056,
    0.159,
    f ? main : black,
  )
  box(0, front - 0.071, n + 0.007, tip * 1.015, 0.094, 0.031, black)
  for (let j = -2; j <= 2; j++) {
    box(j * 0.118, floor - 0.011, -t + 0.02, 0.024, 0.096, 0.208, black, -0.177)
    if (!f && !kart)
      box(j * 0.061, front - 0.072, n + 0.026, 0.013, 0.069, 0.011, silver)
  }
  if (f || kart) {
    plate(0, 0, b + 0.033, 0.261, 0.735)
    for (const s of mirror)
      box(s * 0.369, 0.25, n + 0.051, 0.143, 0.028, 0.031, ivory)
  } else if (!low) plate(0, 0, h + 0.046, o, 0.92)
  else plate(0, 0, b + 0.002, 0.678, 0.876)
  if (id === 'storm' || id === 'dust-wolf' || pickup) {
    box(0, h + 0.066, o + 0.15, 0.79, 0.064, 0.11, black)
    for (let i = -2; i <= 2; i++)
      box(i * 0.148, h + 0.079, o + 0.199, 0.108, 0.085, 0.066, ivory)
  }
  if (id === 'dust-wolf') {
    for (const i of [-1.5, -0.5, 0.5, 1.5])
      shape(
        circle,
        i * 0.159,
        b - 0.05,
        n + 0.098,
        0.076,
        0.085,
        0.076,
        ivory,
        Math.PI / 2,
      )
    box(0, b - 0.21, n + 0.082, 0.83, 0.049, 0.072, carbon)
  }
  if (pickup) {
    box(0, b + 0.041, -0.635, 0.78, 0.063, 0.712, black)
    for (const s of mirror) {
      box(0.482 * s, b + 0.09, -0.681, 0.112, 0.179, 0.826, main)
      box(0.355 * s, b + 0.191, -0.436, 0.071, 0.592, 0.07, carbon, 0.979)
      box(0.456 * s, b + 0.125, n - 0.522, 0.052, 0.46, 0.083, carbon)
    }
    box(0, b + 0.136, -t, 0.971, 0.142, 0.054, main)
  }
  if (id === 'glacier-rx') {
    box(0, h + 0.149, -0.671, 1.092, 0.049, 0.245, black, 0.15)
    for (const s of mirror)
      box(s * 0.399, h + 0.104, -0.696, 0.038, 0.175, 0.187, accent, 0.19)
  }
  if (
    id === 'bull' ||
    id === 'raptor-gt' ||
    id === 'kitsune-r' ||
    id === 'glacier-rx'
  ) {
    const wide = id === 'bull' ? 0.385 : 0.284
    box(
      0,
      b + 0.008,
      0.604,
      wide,
      id === 'bull' ? 0.132 : 0.074,
      0.333,
      main,
      0.126,
    )
    box(0, b - 0.004, 0.766, wide * 0.87, 0.052, 0.029, black)
    if (id === 'raptor-gt')
      for (let i = 0; i < 4; i++)
        for (const s of mirror)
          box(
            0.29 * s,
            b - 0.03,
            0.547 + 0.06 * i,
            0.166,
            0.018,
            0.034,
            black,
            0.18,
          )
  }
  if (proto) {
    for (const s of mirror) {
      const x = 0.021 * s
      quad(
        [x, b, -t + 0.13],
        [x, wing, -t + 0.13],
        [x, h + 0.044, o - 0.176],
        [x, b, o - 0.18],
        main,
      )
    }
    box(0, h - 0.014, -0.657, 0.048, 0.066, 0.926, accent, -0.034)
    box(0, h + 0.04, o - 0.154, 0.187, 0.078, 0.302, main)
    if (id === 'leviathan')
      for (const s of mirror)
        box(s * 0.407, b + 0.11, -0.86, 0.052, 0.241, 0.487, main, 0.29)
  }
  if (future || id === 'venom-rs') {
    box(0, b - 0.089, -t - 0.014, 0.928, 0.036, 0.043, red)
    for (let i = 0; i < 5; i++)
      box(
        0,
        b + 0.037 + i * 0.022,
        -t + 0.103 + i * 0.073,
        0.688,
        0.023,
        0.042,
        carbon,
        -0.168,
      )
    if (id === 'orion-one')
      for (const s of mirror) {
        const x = s * 0.442
        quad(
          [x, 0.38, -1.075],
          [x, 0.739, -1.064],
          [x, 0.554, -0.597],
          [x, 0.37, -0.312],
          accent,
        )
        box(x, 0.655, -0.832, 0.048, 0.052, 0.52, accent, 0.377)
        box(x, 0.43, -0.686, 0.076, 0.063, 0.669, accent)
      }
  }
  if (classic) {
    shape(unitHead, 0, 0.44, 0.462, 0.133, 0.097, 0.491, main)
    for (const s of mirror)
      for (let j = 0; j < 4; j++)
        box(
          s * 0.228,
          b - 0.022,
          0.391 + j * 0.067,
          0.085,
          0.017,
          0.021,
          silver,
          0.1,
        )
  }
  return finish()
}
