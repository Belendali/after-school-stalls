import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
export { fx, bump } from './audio.js'
export { T }
export const PI = Math.PI,
  TAU = 2 * PI,
  R = Math.random,
  ran = (a, b) => a + R() * (b - a),
  cl = (x, a = 0, b = 1) => Math.max(a, Math.min(x, b)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  dist = (p, x = 0, y = 0) => Math.hypot(p.x - x, p.y - y)
export const vec = (...a) => new T.Vector3(...a)
export function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group()
  a.position.set(x, y, z)
  p?.add(a)
  return a
}
export const mat = (color, roughness = 0.36, metalness = 0, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
export function mesh(p, geo, m, x = 0, y = 0, z = 0) {
  const a = new T.Mesh(geo, m.isMaterial ? m : mat(m))
  p.add(a)
  a.position.set(x, y, z)
  return a
}
export function box(p, w, h, d, r, m, ...xyz) {
  return mesh(p, new RoundedBoxGeometry(w, h, d, 3, r), m, ...xyz)
}
export function sphere(p, r, m, x = 0, y = 0, z = 0, segs = 24) {
  const a = mesh(
    p,
    new T.SphereGeometry(r, segs, Math.ceil(segs * 0.7)),
    m,
    x,
    y,
    z,
  )
  return a
}
export function ring(p, r, t, m, ...xyz) {
  return mesh(p, new T.TorusGeometry(r, t, 12, 80), m, ...xyz)
}
export function cyl(p, r, h, m, x = 0, y = 0, z = 0, r2 = r, n = 80) {
  return mesh(p, new T.CylinderGeometry(r, r2, h, n), m, x, y, z)
}
export function disk(p, r, h, m, ...xyz) {
  let a = cyl(p, r, h, m, ...xyz)
  a.rotation.x = PI / 2
  return a
}
export function lathe(p, path, m, x = 0, y = 0, z = 0, n = 96) {
  return mesh(
    p,
    new T.LatheGeometry(
      path.map(([x, y]) => new T.Vector2(x, y)),
      n,
    ),
    m,
    x,
    y,
    z,
  )
}
export function flat(p, r, m, ...xyz) {
  return mesh(p, new T.CircleGeometry(r, 96), m, ...xyz)
}
export function sheet(p, w, h, m, x = 0, y = 0, z = 0, n = 1, k = 1) {
  return mesh(p, new T.PlaneGeometry(w, h, n, k), m, x, y, z)
}
export function ctx(w = 512, h = w) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')
}
export function tex(c, color = true) {
  let m = new T.CanvasTexture(c.canvas)
  if (color) m.colorSpace = T.SRGBColorSpace
  m.anisotropy = 4
  return m
}
export function print(c, opts = {}) {
  return mat(0xffffff, 0.38, 0, { map: tex(c), ...opts })
}
export function text(
  c,
  s,
  x,
  y,
  size,
  color,
  weight = 900,
  border = null,
  width = 0,
) {
  c.save()
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font =
    weight +
    ' ' +
    size +
    'px "Helvetica Neue","PingFang SC","Microsoft YaHei",sans-serif'
  c.lineJoin = 'round'
  if (border) {
    c.lineWidth = width
    c.strokeStyle = border
    c.strokeText(s, x, y)
  }
  c.fillStyle = color
  c.fillText(s, x, y)
  c.restore()
}
export function dot(c, x, y, r, col, ry = r) {
  c.fillStyle = col
  c.beginPath()
  c.ellipse(x, y, r, ry, 0, 0, TAU)
  c.fill()
}
export function stripe(c, x, y, w, h, col, r = 0) {
  c.fillStyle = col
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
export function star(c, x, y, r, col, n = 5, b = 0.45) {
  c.fillStyle = col
  c.beginPath()
  for (let i = 0; i < n * 2; i++) {
    let a = (i * PI) / n - PI / 2
    const u = i % 2 ? r * b : r
    c.lineTo(x + u * Math.cos(a), y + u * Math.sin(a))
  }
  c.closePath()
  c.fill()
}
export function grain(c, amount = 10) {
  let { width: w, height: h } = c.canvas,
    im = c.getImageData(0, 0, w, h)
  for (let j = 0; j < im.data.length; j += 4) {
    let f = (R() - 0.5) * 2 * amount
    for (let i = 0; i < 3; i++) im.data[j + i] += f
  }
  c.putImageData(im, 0, 0)
}
export function grit(w = 256) {
  let c = ctx(w)
  stripe(c, 0, 0, w, w, '#888')
  grain(c, 124)
  const t = tex(c, false)
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
export function brushed(color = 0xd5d4cf, r = 0.28) {
  const c = ctx(512)
  stripe(c, 0, 0, 512, 512, '#bbb')
  for (let n = 0; n < 3100; n++) {
    c.fillStyle = R() < 0.55 ? '#ffffff35' : '#30282321'
    c.fillRect(ran(-160, 512), R() * 512, ran(14, 303), ran(0.15, 1.1))
  }
  for (let n = 0; n < 110; n++) {
    const x = R() * 512,
      y = R() * 512
    c.strokeStyle = '#38353140'
    c.lineWidth = 0.62
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + ran(-28, 28), y + ran(-18, 18))
    c.stroke()
  }
  grain(c, 22)
  const t = tex(c, false)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(2, 1)
  return mat(color, r, 0.88, { roughnessMap: t, bumpMap: t, bumpScale: 0.14 })
}
export function rough(color, scale = 0.28, r = 0.46, met = 0, repeat = 2) {
  let g = grit()
  g.repeat.set(repeat, repeat)
  return mat(color, r, met, { bumpMap: g, bumpScale: scale })
}
export function shade(p, x, y, w, h, z = -100, alpha = 0.76) {
  const c = ctx(96),
    g = c.createRadialGradient(48, 48, 2, 48, 48, 47)
  g.addColorStop(0, '#000')
  g.addColorStop(0.54, '#0007')
  g.addColorStop(1, '#0000')
  stripe(c, 0, 0, 96, 96, g)
  let s = sheet(
    p,
    w,
    h,
    new T.MeshBasicMaterial({
      map: tex(c),
      depthWrite: false,
      transparent: true,
      opacity: alpha,
    }),
    x,
    y,
    z,
  )
  s.renderOrder = -4
  return s
}
export function deform(o, fn, update = true) {
  const g = o.geometry,
    b = g.attributes.position
  let base = (o.userData.original ??= b.array.slice())
  for (let j = 0; j < b.count; j++) {
    let i = j * 3,
      v = fn(base[i], base[i + 1], base[i + 2], j)
    b.setXYZ(j, v[0], v[1], v[2])
  }
  b.needsUpdate = true
  o.frustumCulled = false
  if (update) g.computeVertexNormals()
}
export function local(o, p) {
  const a = o.worldToLocal(vec(p.x, p.y, 700)),
    b = o.worldToLocal(vec(p.x, p.y, -700))
  return a.lerp(b, a.z / (a.z - b.z))
}
export function world(o, x = 0, y = 0, z = 0) {
  return o.localToWorld(vec(x, y, z))
}
export function scatter(parent, n, geo, m, place) {
  const a = new T.InstancedMesh(geo, m, n)
  parent.add(a)
  a.frustumCulled = false
  const o = new T.Object3D()
  for (let i = 0; i < n; i++) {
    let col = place(o, i)
    o.updateMatrix()
    a.setMatrixAt(i, o.matrix)
    if (col != null) a.setColorAt(i, new T.Color(col))
  }
  return a
}
export function dispose(root) {
  const assets = new Set()
  root.traverse((o) => {
    if (o.geometry) assets.add(o.geometry)
    if (o.isInstancedMesh) assets.add(o)
    if (o.material) {
      assets.add(o.material)
      for (let key of [
        'map',
        'bumpMap',
        'roughnessMap',
        'alphaMap',
        'normalMap',
      ])
        if (o.material[key]) assets.add(o.material[key])
    }
  })
  for (let a of assets) a.dispose()
  root.removeFromParent()
}
export function studio(rend) {
  const w = 768,
    h = 384,
    c = ctx(w, h),
    grad = c.createLinearGradient(0, 0, 0, h)
  ;[
    '#d2dded',
    '#555965',
    '#121215',
    '#403938',
    '#867567',
    '#231e1d',
    '#11121a',
    '#454650',
  ].forEach((v, i) =>
    grad.addColorStop([0, 0.24, 0.43, 0.49, 0.51, 0.57, 0.82, 1][i], v),
  )
  stripe(c, 0, 0, w, h, grad)
  for (let x of [6, 65, 173, 387, 462, 555, 652, 703]) {
    stripe(
      c,
      x,
      76 + (x % 3) * 17,
      x % 2 ? 23 : 48,
      108,
      x === 462 ? '#ffecd4' : '#fff',
      4,
    )
    stripe(c, x, 209, 5, 70, '#cac9ce')
  }
  stripe(c, 152, 22, 442, 25, '#fff', 9)
  let b = c.getImageData(0, 0, w, h).data,
    k = new Uint16Array(w * h * 4)
  for (let j = 0; j < b.length; j += 4)
    for (let h = 0; h < 4; h++)
      k[j + h] = T.DataUtils.toHalfFloat(
        h === 3 ? 1 : (b[j + h] / 255) ** 2.2 * (b[j + 1] > 231 ? 5 : 1),
      )
  let src = new T.DataTexture(k, w, h, T.RGBAFormat, T.HalfFloatType)
  src.flipY = true
  src.mapping = T.EquirectangularReflectionMapping
  src.needsUpdate = true
  const gen = new T.PMREMGenerator(rend),
    map = gen.fromEquirectangular(src)
  src.dispose()
  gen.dispose()
  let sc = new T.Scene()
  sc.environment = map.texture
  sc.environmentIntensity = 0.48
  rend.shadowMap.enabled = true
  rend.shadowMap.type = T.PCFShadowMap
  sc.add(new T.HemisphereLight(0xfff9f5, 0xffd4af, 0.53))
  for (const [color, intensity, x, y, z] of [
    [0xfff1dc, 1.6, -4, 6, 5],
    [0xcde5ff, 0.81, 4, 1, 2],
    [0xfff3e7, 2.4, -3, 2, -3],
  ]) {
    let l = new T.DirectionalLight(color, intensity)
    l.position.set(x, y, z).multiplyScalar(110)
    if (x === -4) {
      l.castShadow = true
      l.shadow.mapSize.set(1024, 1024)
      Object.assign(l.shadow.camera, {
        left: -420,
        right: 420,
        top: 420,
        bottom: -420,
        near: 10,
        far: 1700,
      })
      l.shadow.camera.updateProjectionMatrix()
      l.shadow.bias = -0.0004
      l.shadow.normalBias = 1.05
      l.shadow.radius = 2.1
    }
    sc.add(l)
  }
  return sc
}
export function particles(root) {
  let pg = group(root),
    pool = [],
    at = 0
  const im = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    mat(0xffffff, 0.37),
    148,
  )
  im.frustumCulled = false
  pg.add(im)
  im.count = 0
  let o = new T.Object3D()
  function emit(x, y, col, n = 12, size = 2.5, v = 115, z = 190) {
    for (let j = 0; j < n; j++)
      pool[at++ % 148] = {
        x,
        y,
        z,
        col,
        s: ran(size * 0.48, size * 1.5),
        vx: ran(-v, v),
        vy: ran(-v * 0.7, v * 1.44),
        a: ran(0, 6),
        ttl: ran(0.3, 0.88),
      }
  }
  function tick(dt) {
    let j = 0
    for (const a of pool) {
      if (!a || a.ttl <= 0) continue
      a.ttl -= dt
      a.x += a.vx * dt
      a.y += a.vy * dt
      a.vy -= 470 * dt
      a.a += dt * 6
      o.position.set(a.x, a.y, a.z)
      o.rotation.set(a.a, a.a * 0.66, a.a * 1.71)
      o.scale.setScalar(a.s * cl(a.ttl * 4))
      o.updateMatrix()
      im.setMatrixAt(j, o.matrix)
      im.setColorAt(j++, new T.Color(a.col))
    }
    im.count = j
    if (j) {
      im.instanceMatrix.needsUpdate = true
      im.instanceColor.needsUpdate = true
    }
  }
  return { emit, tick }
}
