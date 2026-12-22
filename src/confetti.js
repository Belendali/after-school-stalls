import {
  T,
  PI,
  TAU,
  R,
  ran,
  vec,
  group,
  mat,
  rough,
  cyl,
  ring,
  lathe,
  scatter,
  smooth,
  cl,
  mix,
  fx,
  bump,
} from './kit.js'
import { surface } from './floss.js'

// Each shaker has a different mould, so the contents can be seen through
// the glass and the very same shapes land on the spun sugar.
const toppings = [
  {
    x: -126,
    cap: 0x553126,
    fill: 0x642e18,
    palette: [0x391505, 0x6b2915, 0x873917, 0x482111],
    rate: 56,
    limit: 98,
    size: 4.9,
  },
  {
    x: -46,
    cap: 0xe74369,
    fill: 0xfe7486,
    palette: [0xd90639, 0xff426a, 0xff164b, 0xffb6c0],
    rate: 31,
    limit: 63,
    size: 6.1,
  },
  {
    x: 46,
    cap: 0xffaf12,
    fill: 0xffca48,
    palette: [0xffbb09, 0xffe353, 0xff9826, 0xfff6c8],
    rate: 34,
    limit: 65,
    size: 6.8,
  },
  {
    x: 126,
    cap: 0xd9222e,
    fill: 0xffdfa3,
    palette: [
      0xff195d, 0xffbd0a, 0x43ccf8, 0xff6326, 0x77dd44, 0x9049fe, 0xfffdea,
    ],
    rate: 144,
    limit: 235,
    size: 2.4,
  },
]
const homeY = -183
function mould(i) {
  if (i === 0) return new T.DodecahedronGeometry(1, 0)
  if (i === 3) return new T.IcosahedronGeometry(1, 1)
  const s = new T.Shape()
  if (i === 1) {
    s.moveTo(0, -0.87)
    s.bezierCurveTo(-0.11, -0.73, -1, -0.18, -1, 0.39)
    s.bezierCurveTo(-1, 1.03, -0.38, 1.18, 0, 0.62)
    s.bezierCurveTo(0.38, 1.18, 1, 1.03, 1, 0.39)
    s.bezierCurveTo(1, -0.18, 0.11, -0.73, 0, -0.87)
  } else {
    for (let j = 0; j < 10; j++) {
      const a = (j * PI) / 5,
        r = j % 2 ? 0.47 : 1
      if (!j) s.moveTo(0, 1)
      else s.lineTo(r * Math.sin(a), r * Math.cos(a))
    }
    s.closePath()
  }
  const shape = new T.ExtrudeGeometry(s, {
    depth: 0.31,
    bevelThickness: 0.085,
    bevelSize: 0.058,
    curveSegments: 5,
    bevelSegments: 2,
  })
  shape.center()
  return shape
}
function shaker(g, food, i, geo) {
  const jar = group(g),
    lid = rough(food.cap, 0.095, 0.29, 0.14)
  const glass = mat(0xfffdfa, 0.16, 0.2, {
    transparent: true,
    opacity: 0.115,
    depthWrite: false,
    side: T.DoubleSide,
  })
  lathe(
    jar,
    [
      [0, -48],
      [23, -48],
      [27, -44],
      [27, 21],
      [26, 25],
      [20, 32],
      [20, 37],
    ],
    glass,
  )
  cyl(jar, 22, 62, rough(food.fill, 0.53), 0, -10, 0, 22)
  const sugar = mat(0xffffff, 0.36)
  const candy = i === 1 || i === 2
  // Pack rows around the cylinder, with a slightly uneven surface at the neck.
  const across = i === 3 ? 39 : candy ? 16 : 23,
    rows = i === 3 ? 20 : candy ? 7 : 12
  scatter(jar, across * rows + 24, geo, sugar, (o, j) => {
    const row = Math.floor(j / across),
      cap = row >= rows
    const a =
      (TAU * ((j % across) + (row % 2) * 0.5 + ran(-0.16, 0.16))) / across
    const r = cap ? Math.sqrt(R()) * 21 : 23.9
    o.position.set(
      r * Math.sin(a),
      cap ? ran(20, 23) : -42 + (64 * (row + 0.5)) / rows + ran(-1.2, 1.2),
      r * Math.cos(a),
    )
    o.rotation.set(ran(-0.26, 0.26), a, ran(-1.3, 1.3), 'YXZ')
    const k = ran(0.82, 1.09) * (candy ? 5.16 : i === 0 ? 3.59 : 1.66)
    o.scale.set(k, k * (i === 3 ? ran(1.25, 2.45) : 1), k * (candy ? 1 : 0.63))
    return food.palette[Math.floor(R() * food.palette.length)]
  })
  const lip = mat(0xfff4d8, 0.23, 0.25)
  for (const y of [-45, -42, 29, 33])
    ring(jar, y > 0 ? 21 : 25.6, 1.15, lip, 0, y).rotation.x = PI / 2
  cyl(jar, 24, 14, lid, 0, 40)
  scatter(jar, 32, new T.CylinderGeometry(0.79, 0.84, 10, 6), lid, (o, j) => {
    const a = (j * TAU) / 32
    o.position.set(24 * Math.cos(a), 40, 24 * Math.sin(a))
  })
  const hole = mat(0x301209, 0.86)
  const count = i === 3 ? 7 : 3
  scatter(
    jar,
    count,
    new T.CylinderGeometry(i === 3 ? 2.65 : 5.8, i === 3 ? 2.65 : 5.8, 1, 16),
    hole,
    (o, j) => {
      const a = (j * TAU) / (count === 7 ? 6 : 3),
        r = j === 6 ? 0 : 10
      o.position.set(r * Math.sin(a), 47, r * Math.cos(a))
    },
  )
  return jar
}

export function confetti(g, body) {
  const jars = toppings.map((food, i) => {
    const geo = mould(i),
      jar = shaker(g, food, i, geo)
    const bits = scatter(
      g,
      food.limit,
      geo,
      mat(0xffffff, 0.35, 0.055, { transparent: true, depthWrite: false }),
      (o, j) => food.palette[j % food.palette.length],
    )
    bits.renderOrder = 7
    bits.count = 0
    return { food, jar, bits, drops: [] }
  })
  const tmp = new T.Object3D(),
    basis = new T.Matrix4(),
    pos = vec(),
    aim = vec()
  const filled = ({ food, drops }) => drops.length >= food.limit
  let age = 0,
    time = 0,
    hold = false,
    rate = 0,
    activity = 0,
    dir = 0,
    active = -1,
    requested = -1
  function launch({ jar, drops, food }, i) {
    const v = ran(0.045, 0.936),
      a = PI * 0.5 + body.rotation.y + ran(-1.25, 1.25) - dir * 0.47
    const end = surface(1, v, a, ran(1.008, 1.046))
    const start = vec(ran(-9, 9), 48, ran(-5, 5))
      .applyQuaternion(jar.quaternion)
      .add(jar.position)
    drops.push({
      start,
      end,
      age: 0,
      t: ran(0.3, 0.49),
      size: food.size * ran(i === 3 ? 0.39 : 0.7, 1.07),
      long: i === 3 ? ran(1.08, 2.54) : i === 0 ? ran(0.68, 1.22) : 1,
      angle: i === 1 ? ran(-0.8, 0.8) : ran(-PI, PI),
      a,
    })
  }
  return {
    guideJar(mark) {
      const choice =
        jars.find((j) => !j.drops.length) ?? jars.find((j) => !filled(j))
      if (choice?.jar.visible) mark(choice.jar.position)
    },
    hit(p) {
      return jars.findIndex(
        ({ jar }, i) =>
          !filled(jars[i]) &&
          Math.abs(p.x - jar.position.x) < 37 &&
          Math.abs(p.y - jar.position.y) < 61,
      )
    },
    down(i) {
      if (i < 0 || filled(jars[i])) return
      requested = i
      hold = true
      time = 0.94
      dir = 0
      fx('tick', 0.37)
      bump(5)
    },
    move(p) {
      dir = cl(p.mx / 90, -1, 1)
    },
    up(cancel) {
      hold = false
      if (cancel) time = 0
    },
    get count() {
      return jars.reduce((n, j) => n + j.drops.length, 0)
    },
    get counts() {
      return jars.map((j) => j.drops.length)
    },
    get full() {
      return jars.every(filled)
    },
    get busy() {
      return active !== -1 || time > 0 || hold
    },
    tick(dt, t, shown, bites) {
      if (active < 0 && requested >= 0 && (time > 0 || hold)) {
        active = requested
        rate = 0
        age = 0
      }
      if (active === requested) time = Math.max(0, time - dt)
      age += dt
      const pouring =
        active >= 0 &&
        requested === active &&
        (time > 0 || hold) &&
        !filled(jars[active])
      activity = cl(activity + (pouring ? 1 : -1) * dt * 3.65)
      if (!activity && !pouring) active = -1
      const x = dir * 53 + Math.sin(9 * age) * 24
      body.updateWorldMatrix(true, false)
      basis.copy(g.matrixWorld).invert().multiply(body.matrixWorld)
      jars.forEach((j, i) => {
        const { jar, food, drops, bits } = j
        const k = i === active ? smooth(activity) : 0
        const side = Math.sign(food.x)
        jar.visible = shown > 0 && !bites && (!filled(j) || k > 0)
        bits.visible = bites < 5 && shown > 0 && drops.length > 0
        if (!shown) return
        if (jar.visible) {
          jar.position.set(
            mix(food.x, side * 79 + x, k),
            mix(homeY - 146 * (1 - shown), 199 + 6 * Math.sin(age * 40), k),
            398,
          )
          jar.rotation.set(
            0.33,
            0,
            mix(
              -side * 0.064 + 0.028 * Math.sin(t * 2.5 + i),
              side * (2.39 + 0.16 * Math.sin(age * 32)),
              k,
            ),
          )
          jar.scale.setScalar(0.97 + 0.065 * k)
        }
        if (k > 0.9 && pouring) {
          rate += dt * food.rate
          while (rate >= 1 && !filled(j)) {
            launch(j, i)
            rate--
          }
          fx(
            'season',
            0.52,
            [0.84, 1.12, 1.25, 1.04][i],
            173,
            side * 0.2 + x * 0.003,
          )
          if (filled(j)) {
            hold = false
            time = 0
          }
        }
        if (!bits.visible) return
        let n = 0
        for (const b of drops) {
          b.age += dt
          const u = cl(b.age / b.t)
          const toward = Math.sin(b.a - body.rotation.y)
          if (u >= 1 && toward < 0) continue
          aim.copy(b.end).applyMatrix4(basis)
          pos.copy(b.start).lerp(aim, u)
          pos.y += (b.start.y - aim.y) * 0.83 * u * (1 - u)
          if (u === 1)
            pos.y +=
              Math.max(0, Math.sin((b.age - b.t) * 32)) *
              Math.exp(-23 * (b.age - b.t)) *
              8
          tmp.position.copy(pos)
          tmp.rotation.set(0.16 + 4 * (1 - u), 0.11, b.angle + 6 * (1 - u))
          const s =
            b.size * (1 - bites * 0.154) * (u < 1 ? 1 : smooth(toward * 4))
          tmp.scale.set(s, s * b.long, s)
          tmp.updateMatrix()
          bits.setMatrixAt(n++, tmp.matrix)
        }
        bits.count = n
        bits.instanceMatrix.needsUpdate = true
      })
    },
  }
}
