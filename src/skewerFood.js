import {
  T,
  PI,
  TAU,
  cl,
  mix,
  smooth,
  ran,
  R,
  vec,
  group,
  mesh,
  mat,
  rough,
  cyl,
  lathe,
  ctx,
  tex,
  grain,
  dot,
  stripe,
  scatter,
} from './kit.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const names = ['脆皮肠', '鱼丸', '油豆腐', '海带结', '虾丸']
export const flavours = ['甜辣酱', '蒜蓉酱', '孜然辣粉']
export const hues = [0xa81d04, 0xe39825, 0x9f3c0c]
export const bits = [
  [0xffe6b6, 0x7b2108, 0xe33d0c],
  [0xffed97, 0xffda72, 0x548224],
  [0x633017, 0xc79042, 0xba2708],
]
export function timber(tint, vertical = false) {
  const c = ctx(512, 128)
  stripe(c, 0, 0, 512, 128, '#e9d8ba')
  for (let j = 0; j < 540; j++) {
    const y = R() * 128
    c.strokeStyle = R() < 0.55 ? '#67310727' : '#fffbea45'
    c.lineWidth = ran(0.2, 1.1)
    c.beginPath()
    c.moveTo(-1, y)
    c.bezierCurveTo(
      105,
      y + Math.cos(y * 0.37) * 5,
      325,
      y + Math.sin(y * 0.42) * 3,
      518,
      y + 1,
    )
    c.stroke()
  }
  grain(c, 12)
  const map = tex(c)
  if (vertical) {
    map.center.set(0.5, 0.5)
    map.rotation = PI / 2
  }
  return mat(tint, 0.51, 0, { map, bumpMap: map, bumpScale: 0.135 })
}
function skin(i) {
  const c = ctx(384, 256)
  stripe(c, 0, 0, 384, 256, '#fff7ef')
  for (let n = 0; n < (i === 2 ? 2550 : 1280); n++) {
    const x = R() * 384,
      y = R() * 256,
      r = ran(0.24, i === 2 ? 4.8 : 1.86)
    if (i === 2) dot(c, x, y + r * 0.34, r, '#fff')
    dot(c, x, y, r, R() < 0.88 ? '#7d391226' : '#49180089')
  }
  if (i === 3) {
    for (let j = 0; j < 96; j++)
      stripe(c, 0, 256 * R(), 384, ran(0.4, 1.4), '#24401448')
  }
  grain(c, i === 2 ? 31 : 16)
  const map = tex(c)
  return mat(0xffffff, 0.38, 0, {
    map,
    bumpMap: map,
    bumpScale: [0.32, 0.55, 1.12, 0.36, 0.3][i],
    vertexColors: true,
  })
}
// Bake the outer coating and browned edges into the actual surface.
function form(part, geometry, material, fn) {
  const pos = geometry.attributes.position,
    rgb = []
  for (let n = 0; n < pos.count; n++) {
    const [x, y, z, col] = fn(pos.getX(n), pos.getY(n), pos.getZ(n))
    pos.setXYZ(n, x, y, z)
    rgb.push(col.r, col.g, col.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geometry.computeVertexNormals()
  return mesh(part, geometry, material)
}
const color = (a, b, u) => new T.Color(a).lerp(new T.Color(b), cl(u))
function sausage(p, m, j) {
  const geo = new T.CapsuleGeometry(16.6, 12, 16, 56, 24)
  form(p, geo, m, (x, y, z) => {
    const d = Math.min(Math.abs(y - x * 0.32 - 6), Math.abs(y - x * 0.32 + 6))
    const front = smooth(z / 7) * smooth((15 - Math.abs(x)) / 5)
    const slit = front * smooth(1 - d / 2.35)
    const lip = front * Math.exp(-((d - 2.25) ** 2) * 2)
    const end = cl((Math.abs(y) - 12) / 10)
    const fleck =
      0.09 * Math.cos(0.56 * x + 0.24 * y + j) + 0.065 * Math.sin(y * 1.7 - x)
    let c = color(0xd44925, 0x78180b, end * 0.71 + fleck + lip * 0.7)
    c.lerp(new T.Color(0xffab67), slit * 0.86)
    c.multiplyScalar(1 - slit * slit * 0.52)
    return [
      x + 0.65 * Math.sin(y * 0.17 + j),
      y * 0.96,
      z - 3.55 * slit + 0.89 * lip,
      c,
    ]
  })
}
function dumpling(p, m, i, j) {
  const shrimp = i === 4
  form(p, new T.SphereGeometry(20.8, 64, 46), m, (x, y, z) => {
    const v =
      0.46 * Math.cos(0.39 * x + 0.18 * y + j) +
      0.41 * Math.sin(z * 0.33 - y * 0.41) +
      0.28 * Math.cos(0.36 * y + 0.82 * x)
    const stripe = Math.sin(Math.atan2(x, z) * 4 + y * 0.55 + j)
    const band = shrimp ? smooth((stripe - 0.13) * 1.8) : 0
    const r = 1 + (v + band * 0.51) / 21
    const tint = shrimp
      ? color(0xf27c38, 0xffebbe, band)
      : color(0xffeac1, 0xbf874b, 0.16 - v * 0.2 + 0.09 * Math.cos(y + x * 0.6))
    return [x * r, y * r * 0.967, z * r, tint.multiplyScalar(0.93 + v * 0.083)]
  })
}
function tofu(p, m, j) {
  form(p, new RoundedBoxGeometry(39, 38, 35, 9, 5.5), m, (x, y, z) => {
    const v =
      0.44 * Math.sin(y * 0.53 + j) * Math.cos(x * 0.6 + z * 0.2) +
      0.27 * Math.sin(z * 1.42 + x * 0.36 + y * 0.74)
    const rim = cl((Math.hypot(x, y, z) - 19) / 9)
    const r = 1 + v * 0.058
    return [
      r * x + 0.75 * Math.sin(y * 0.24),
      r * y,
      r * z,
      color(0xfcc764, 0x883306, 0.16 + 0.64 * rim - 0.34 * v),
    ]
  })
}
function kelp(p, m, j) {
  // Two folded loops tied with a broad strip, including the hollow edges.
  m.side = T.DoubleSide
  function ribbon(center, axis, width, shade) {
    const geo = new T.PlaneGeometry(1, 1, 46, 9)
    form(p, geo, m, (u, v) => {
      const t = TAU * (u + 0.5)
      const pt = center(t),
        dir = axis(t)
      const edge = v * v * 4
      pt.addScaledVector(dir, width * v)
      const wave =
        Math.sin(6 * t + v * 4 + j) * 0.87 + Math.sin(13 * t) * edge * 0.69
      const light = cl(
        0.24 + 0.45 * edge + 0.18 * Math.sin(5 * t) + 0.12 * wave + shade,
      )
      return [
        pt.x + wave * 0.6,
        pt.y + wave * 0.8,
        pt.z + 0.7 * wave,
        color(0x142111, 0x657422, light),
      ]
    })
  }
  for (const s of [-1, 1])
    ribbon(
      (t) => {
        const u = 10 + 11 * Math.cos(t)
        return vec(s * u, s * (u * 0.58 - 1), 7 * Math.sin(t) - 2)
      },
      (t) => vec(-0.39, 0.91, 0.2 * Math.sin(t)),
      18,
      0,
    )
  ribbon(
    (t) => vec(9 * Math.cos(t), 14 * Math.sin(t), 13 * Math.sin(t + 0.84)),
    (t) => vec(0.87, -0.55, 0.15),
    15,
    0.07,
  )
}
function makeFood(part, i, j, m) {
  if (i === 0) sausage(part, m, j)
  else if (i === 2) tofu(part, m, j)
  else if (i === 3) kelp(part, m, j)
  else dumpling(part, m, i, j)
}

// Rasterise the front depth once, in local coordinates, so glaze sticks to
// the contours of the skin even as the individual pieces rotate.
function heightMap(part) {
  const N = 51,
    grid = new Float32Array(N * N).fill(-26)
  for (const child of part.children) {
    const g = child.geometry,
      p = g.attributes.position,
      idx = g.index?.array
    for (let n = 0; n < (idx?.length ?? p.count); n += 3) {
      const a = idx ? idx[n] : n,
        b = idx ? idx[n + 1] : n + 1,
        c = idx ? idx[n + 2] : n + 2
      const x = p.getX(a) + 25,
        y = p.getY(a) + 25,
        z = p.getZ(a)
      const dx = p.getX(b) - p.getX(a),
        dy = p.getY(b) - p.getY(a),
        bx = p.getX(c) - p.getX(a),
        by = p.getY(c) - p.getY(a)
      const det = dx * by - bx * dy
      if (Math.abs(det) < 1e-5) continue
      const top = Math.floor(y + Math.max(0, dy, by)),
        right = Math.floor(x + Math.max(0, dx, bx))
      for (let v = Math.ceil(y + Math.min(0, dy, by)); v <= top; v++) {
        for (let u = Math.ceil(x + Math.min(0, dx, bx)); u <= right; u++) {
          const s = ((u - x) * by - (v - y) * bx) / det,
            t = ((v - y) * dx - (u - x) * dy) / det
          if (s < -0.0001 || t < -0.0001 || s + t > 1.0001) continue
          const id = v * N + u
          grid[id] = Math.max(
            grid[id],
            z + s * (p.getZ(b) - z) + t * (p.getZ(c) - z),
          )
        }
      }
    }
  }
  return (x, y) => grid[Math.round(y + 25) * N + Math.round(x + 25)]
}
export function skewersForSale(g) {
  const bamboo = timber(0xffdfa1, true)
  return names.map((_, i) => {
    const o = group(g)
    lathe(
      o,
      [
        [0, -140],
        [2.23, -140],
        [2.73, -139],
        [2.68, 69],
        [0.28, 85],
        [0, 85],
      ],
      bamboo,
      0,
      0,
      0,
      16,
    )
    const foods = []
    for (let j = 0; j < 3; j++) {
      const part = group(o, ran(-0.84, 0.84), j * 43 - 23)
      part.rotation.z = ran(-0.17, 0.17)
      part.scale.set(ran(0.94, 1), ran(0.96, 1.02), 1)
      part.userData.rawScale = part.scale.clone()
      const mat1 = skin(i)
      makeFood(part, i, j, mat1)
      const depth = heightMap(part)
      const coatings = hues.map((tint, flavour) => {
        let sauce = null
        if (flavour !== 2) {
          const pts = Array.from({ length: 46 }, (_, n) => {
            const y = 13 - n * 0.565,
              x =
                Math.sin(
                  n * (flavour ? 0.247 : 0.22) + j * 0.65 + i + flavour * 2.73,
                ) * (i === 3 ? 7 : 11.7)
            return vec(x, y, Math.max(3, depth(x, y)) + 0.12)
          })
          sauce = mesh(
            part,
            new T.TubeGeometry(
              new T.CatmullRomCurve3(pts),
              58,
              flavour ? 1.76 : 2.23,
              9,
            ),
            mat(tint, 0.17),
          )
          sauce.visible = false
        }
        const count = [21, 48, 144][flavour]
        const crumbs = scatter(
          part,
          count,
          new T.IcosahedronGeometry(1),
          mat(0xffffff, 0.5),
          (q, n) => {
            let x, y, z
            for (let trial = 0; trial < 25; trial++) {
              const a = R() * TAU,
                r = Math.sqrt(R()) * 17
              x = r * Math.cos(a)
              y = r * Math.sin(a)
              z = depth(x, y)
              if (z >= 2) break
            }
            q.position.set(x, y, z + 0.48)
            q.scale.set(0.71, ran(0.97, 1.97), 0.84)
            q.rotation.set(ran(-0.25, 0.25), ran(-0.25, 0.25), R() * PI)
            return bits[flavour][n % 3]
          },
        )
        crumbs.visible = false
        return { sauce, crumbs, count }
      })
      foods.push({ part, mat1, coatings })
    }
    return { o, foods }
  })
}
