import {
  T,
  PI,
  TAU,
  R,
  ran,
  vec,
  group,
  mesh,
  mat,
  rough,
  brushed,
  lathe,
  cyl,
  ring,
  disk,
  box,
  ctx,
  tex,
  stripe,
  dot,
  scatter,
  cl,
  mix,
  smooth,
  fx,
  bump,
} from './kit.js'
import { plaque, rod, smoke } from './shop.js'

import { endMeal } from './audio.js'
import { cupLiquid } from './liquid.js'

const portion = 0.8
const brothHeight = (level) => mix(-48, 40, level)
const potX = 101,
  potY = -202

function stock(parent, r, n, texture) {
  const soup = group(parent)
  const liquid = mesh(
    soup,
    new T.CircleGeometry(r, 96),
    mat(0xffe6ba, 0.19, 0.065, { map: texture }),
  )
  liquid.rotation.x = -PI / 2
  scatter(
    soup,
    n,
    new T.TorusGeometry(2.48, 0.79, 6, 14),
    mat(0xffffff, 0.29),
    (o, i) => {
      const a = R() * TAU,
        rad = Math.sqrt(R()) * r * 0.95
      o.position.set(rad * Math.cos(a), ran(-0.18, 0.53), rad * Math.sin(a))
      o.rotation.set(1.58 + ran(-0.4, 0.4), ran(-0.21, 0.21), a)
      o.scale.set(ran(0.5, 1.04), ran(0.96, 1.52), 0.9)
      return [0x447813, 0x84a82b, 0xe0d558, 0x678e12][i % 4]
    },
  )
  scatter(
    soup,
    n * 3,
    new T.IcosahedronGeometry(1, 1),
    mat(0xffffff, 0.12, 0.035),
    (o, i) => {
      const a = R() * TAU,
        rad = Math.sqrt(R()) * r * 0.963
      o.position.set(rad * Math.cos(a), 0.24, rad * Math.sin(a))
      const size = ran(0.52, 1.88)
      o.rotation.y = a
      if (i % 4 === 0) {
        o.scale.set(size * 2.2, 0.64, size * 0.75)
        return i % 8 ? 0x648512 : 0xa22e0b
      }
      o.scale.set(size, 0.36, size)
      return i % 3 ? 0xfba222 : 0xe15c0b
    },
  )
  return soup
}

function stream(g) {
  const geo = new T.CylinderGeometry(1, 1, 1, 14, 32, true)
  const pos = geo.attributes.position,
    orig = pos.array.slice()
  const obj = mesh(
    g,
    geo,
    mat(0xde6813, 0.12, 0.08, {
      transparent: true,
      opacity: 0.88,
      side: T.DoubleSide,
    }),
  )
  obj.frustumCulled = false
  const at = vec()
  return (source, end, t, f) => {
    obj.visible = f > 0 && f < 1.14
    if (!obj.visible) return
    const radius = 0.4 + 4.75 * smooth(f * 4) * (1 - smooth((f - 0.68) * 3))
    for (let i = 0; i < pos.count; i++) {
      const u = 0.5 - orig[3 * i + 1],
        k = mix(smooth((f - 0.91) / 0.23), smooth(f / 0.17), u)
      at.copy(source).lerp(end, k)
      const y = mix(source.y, end.y, 0.21 * k + 0.79 * k * k)
      const w = radius * (1.16 - 0.35 * k + 0.078 * Math.sin(19 * k - 22 * t))
      pos.setXYZ(
        i,
        at.x + orig[3 * i] * w + 0.93 * Math.sin(9 * k - 13 * t),
        y,
        at.z + w * orig[3 * i + 2] + 9 * Math.sin(PI * k),
      )
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}

export function brothService(g, cup) {
  const steel = brushed(0xe4dfd3, 0.29),
    edge = mat(0xece5d9, 0.17, 0.87)
  const c = ctx(256),
    pool = c.createRadialGradient(106, 94, 7, 126, 126, 158)
  pool.addColorStop(0, '#ce560b')
  pool.addColorStop(0.74, '#a33302')
  pool.addColorStop(1, '#5f1804')
  stripe(c, 0, 0, 256, 256, pool)
  for (let i = 0; i < 630; i++) {
    const x = R() * 256,
      y = R() * 256,
      r = 0.36 + 3.8 * R() ** 4
    dot(c, x, y, r, R() < 0.75 ? '#ffa10d50' : '#91220089')
    if (r < 1.4) continue
    c.lineWidth = 0.65
    c.strokeStyle = '#78240282'
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.stroke()
    c.strokeStyle = '#ffec98b0'
    c.beginPath()
    c.arc(x, y, 0.86 * r, -2.84, -1.32)
    c.stroke()
  }
  const map = tex(c),
    inside = stock(cup, 100, 23, map)
  inside.visible = false
  const animateLiquid = cupLiquid(inside)
  const scene = group(g),
    pot = group(scene)
  lathe(
    pot,
    [
      [0, -51],
      [66, -51],
      [72, -43],
      [74, 38],
      [72, 43],
      [70, 42],
      [68, -41],
      [0, -41],
    ],
    steel,
    0,
    0,
    0,
    96,
  )
  for (const y of [-44, 32, 42])
    ring(pot, 73, y === 42 ? 3.2 : 1.52, edge, 0, y).rotation.x = PI / 2
  for (const s of [-1, 1]) {
    box(pot, 27, 8, 24, 3, edge, 77 * s, 18, 0)
    box(pot, 16, 13, 46, 5, 0x311811, 87 * s, 19, 0)
  }
  plaque(pot, '高 汤', 72, 27, 0, -5, 74, '#942513', '#ffebbe')
  const bath = stock(pot, 70, 43, map)
  bath.position.y = 29
  const ladle = group(scene)
  lathe(
    ladle,
    [
      [0, -29],
      [12, -28],
      [23, -23],
      [31, -15],
      [35, -3],
      [35, 1],
      [33, 1],
      [31, -11],
      [23, -20],
      [12, -25],
      [0, -26],
    ],
    steel,
  )
  ring(ladle, 34.6, 1.64, edge).rotation.x = PI / 2
  rod(ladle, [31, -5, 0], [113, 42, 0], 3.66, edge)
  rod(ladle, [79, 23, 0], [128, 51, 0], 7, rough(0x802c12, 0.28, 0.38))
  rod(ladle, [79, 23, 0], [85, 26, 0], 7.4, edge)
  const spoonful = stock(ladle, 32, 7, map)
  const lip = group(ladle, -34.5, 1, 0),
    pour = stream(scene)
  const vapour = group(scene),
    steam = smoke(vapour, 12)
  scene.visible = false
  const l = vec(),
    r = vec()
  const droplets = scatter(
    scene,
    26,
    new T.IcosahedronGeometry(1, 1),
    mat(0xf49630, 0.12, 0.09),
    (o, i) => (i % 2 ? 0xffb944 : 0xffefb2),
  )
  const bead = new T.Object3D()
  let time = 0
  let step = 'available',
    level = 0,
    sipTime = 0,
    raise = 0
  function scoop() {
    if (step !== 'available') return
    step = 'scooping'
    bump()
    fx('dish', 0.45)
  }
  function drink() {
    if (step !== 'served') return
    step = 'drinking'
    sipTime = -endMeal('sip')
    bump(6)
  }
  function pose(dt) {
    const prev = time
    if (step === 'scooping') {
      time = Math.min(3.82, time + dt)
      if (prev < 0.86 && time >= 0.86) fx('soupDrop', 0.62, 0.92)
      if (prev < 1.33 && time >= 1.33) fx('dish', 0.31, 0.94)
      if (prev < 2.16 && time >= 2.16) {
        fx('pourSoup', 0.89)
        bump(6)
      }
      if (prev < 3.19 && time >= 3.19) fx('soupDrop', 0.27, 1.19)
      if (time === 3.82) step = 'served'
    }
    if (step === 'scooping' || step === 'served')
      level = portion * smooth((time - 2.18) / 1.07)
    if (step === 'drinking') {
      sipTime += dt
      // A short sip, then the last swallow, followed by the exhale.
      const gulp =
        0.63 * smooth((sipTime - 0.06) / 0.89) +
        0.37 * smooth((sipTime - 1.06) / 0.53)
      level = portion * (1 - gulp)
      raise =
        smooth((sipTime + 0.29) / 0.56) * (1 - smooth((sipTime - 1.54) / 0.77))
      if (sipTime >= 2.69) step = 'empty'
    }
    const pan = smooth(time / 0.58) * (1 - smooth((time - 3.22) / 0.6))
    return {
      pan,
      level,
      raise,
      swallow:
        0.84 * Math.sin(PI * smooth((sipTime - 0.65) / 0.39)) +
        Math.sin(PI * smooth((sipTime - 1.23) / 0.33)),
    }
  }
  function tick(t, dock) {
    inside.visible = level > 0.0005
    if (inside.visible) {
      const tilt = step === 'drinking' ? smooth((sipTime + 0.29) / 0.61) : 0
      const pouring =
        smooth((time - 2.18) / 0.18) * (1 - smooth((time - 3.15) / 0.66))
      animateLiquid(t, level / portion, tilt, sipTime, pouring, cup.position.y)
    }
    scene.visible = step === 'scooping' || (step === 'available' && dock > 0)
    if (!scene.visible) return
    const entry = smooth(time / 0.57),
      out = smooth((time - 3.16) / 0.66)
    const dip = smooth((time - 0.56) / 0.48),
      lift = smooth((time - 1.06) / 0.55)
    const cross = smooth((time - 1.47) / 0.59)
    const tilt =
      smooth((time - 1.92) / 0.61) * (1 - smooth((time - 3.08) / 0.48))
    const f = (time - 2.055) / 1.035
    // The same pot and ladle rest by the cup, then swing around its right edge.
    const s = mix(0.68, 1, entry)
    scene.scale.setScalar(s)
    scene.position.set(
      mix(potX - 89 * s, 0, entry) + 72 * Math.sin(PI * entry),
      mix(potY - 115 * s, 0, entry) - 144 * (1 - dock) * (1 - entry),
      0,
    )
    pot.position.set(89 + 232 * out, 115, 1)
    pot.rotation.x = 0.655
    steam(t, pot.position.x, 143, 32, 38, 0.31)
    bath.rotation.y = 0.12 * t
    // Stir below the surface, then carry a full bowl across the gap.
    ladle.position.set(
      88 -
        23 * (1 - entry) +
        15 * (1 - dip) -
        16 * lift -
        43 * cross +
        221 * out,
      191 - 39 * (1 - entry) - 59 * dip + 70 * lift - 88 * cross + 87 * out,
      17 + 17 * dip + 24 * lift + 215 * cross,
    )
    ladle.rotation.set(
      0.54 - 0.35 * dip + 0.36 * lift,
      0,
      0.48 * (1 - cross) +
        1.29 * tilt -
        (0.39 + 0.042 * Math.sin(3 * t)) * (1 - entry),
    )
    const fill = smooth((time - 0.89) / 0.27) * (1 - smooth(f))
    spoonful.visible = fill > 0.02
    spoonful.scale.setScalar(0.55 + 0.45 * fill)
    spoonful.position.y = -23 + 21 * fill
    ladle.updateMatrix()
    lip.updateMatrix()
    l.setFromMatrixPosition(lip.matrix).applyMatrix4(ladle.matrix)
    r.set(42, brothHeight(level), 26).applyMatrix4(cup.matrix)
    pour(l, r, t, f)
    droplets.visible = f > 0.17 && f < 1.16
    if (droplets.visible) {
      for (let i = 0; i < 26; i++) {
        const u = (t * 3.1 + i * 0.391) % 1,
          a = i * 8.2,
          d = (11 + 9 * Math.sin(i * 47)) * u
        bead.position.copy(r)
        bead.position.x += Math.cos(a) * d
        bead.position.z += Math.sin(a) * d
        bead.position.y += 4 * u * (1 - u) * (10 + (i % 8))
        bead.scale.setScalar((0.6 + 0.32 * (i % 4)) * Math.sin(u * PI))
        bead.updateMatrix()
        droplets.setMatrixAt(i, bead.matrix)
      }
      droplets.instanceMatrix.needsUpdate = true
    }
  }
  return {
    pose,
    tick,
    scoop,
    drink,
    ladleCenter: () => vec(potX, potY + 14),
    onLadle(x, y) {
      return (
        step === 'available' &&
        (Math.hypot((x - potX) / 71, (y - potY) / 59) < 1 ||
          (x > potX &&
            x < potX + 94 &&
            Math.abs(y - potY - 24 - (x - potX) * 0.51) < 24))
      )
    },
    get level() {
      return level
    },
    get step() {
      return step
    },
    get ready() {
      return step === 'served' || step === 'available'
    },
  }
}
