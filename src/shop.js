import {
  T,
  PI,
  TAU,
  R,
  ran,
  cl,
  mix,
  smooth,
  dist,
  vec,
  group,
  mesh,
  mat,
  box,
  sphere,
  ring,
  cyl,
  disk,
  lathe,
  flat,
  sheet,
  ctx,
  tex,
  print,
  text,
  dot,
  stripe,
  star,
  grain,
  grit,
  rough,
  shade,
  deform,
  local,
  world,
  scatter,
  fx,
  bump,
} from './kit.js'

export function plaque(
  g,
  word,
  w,
  h,
  x,
  y,
  z,
  color = '#af2315',
  ink = '#fff3cd',
) {
  const c = ctx(640, Math.round((h / w) * 640)),
    H = c.canvas.height
  stripe(c, 0, 0, 640, H, color, 12)
  c.strokeStyle = ink
  c.lineWidth = 4
  c.strokeRect(10, 10, 620, H - 20)
  text(c, word, 320, H / 2 + 3, Math.min(547 / word.length, H * 0.65), ink, 900)
  grain(c, 12)
  return sheet(
    g,
    w,
    h,
    new T.MeshBasicMaterial({ map: tex(c), transparent: true }),
    x,
    y,
    z,
  )
}
export function rod(g, a, b, r, m) {
  const v = vec(...a),
    u = vec(...b),
    o = cyl(g, r, v.distanceTo(u), m, 0, 0, 0, r, 12)
  o.position.copy(v).lerp(u, 0.5)
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), u.sub(v).normalize())
  return o
}
export function wire(g, pts, r, m) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(pts.map((v) => vec(...v))),
      26,
      r,
      6,
    ),
    m,
  )
}
export function pan(g, w, h, d) {
  const steel = rough(0xb4b2a8, 0.095, 0.32, 0.84),
    rim = mat(0xe8f0f1, 0.16, 0.91)
  box(g, w, h, 8, 3, steel)
  for (let k of [-1, 1]) {
    box(g, w + 6, 5, d, 2, steel, 0, (k * h) / 2, d / 2)
    box(g, 5, h, d, 2, steel, (k * w) / 2, 0, d / 2)
    box(g, w + 9, 8, 5, 2, rim, 0, (k * h) / 2, d)
    box(g, 8, h, 5, 2, rim, (k * w) / 2, 0, d)
    for (let j of [-1, 1])
      disk(g, 3.5, 3, rim, k * (w / 2 - 12), j * (h / 2 - 11), d)
  }
}
export function smoke(g, n) {
  const c = ctx(96),
    m = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  m.addColorStop(0, '#fff9')
  m.addColorStop(1, '#fff0')
  stripe(c, 0, 0, 96, 96, m)
  const map = tex(c),
    cloud = Array.from(
      { length: n },
      () =>
        new T.Sprite(
          new T.SpriteMaterial({ map, depthWrite: false, transparent: true }),
        ),
    )
  g.add(...cloud)
  return (t, x, y, z, w, alpha) =>
    cloud.forEach((v, i) => {
      const k = (t * 0.68 + i / n) % 1
      v.position.set(
        x + w * Math.sin(i * 23) + 14 * Math.sin(k * 6 + i),
        y + k * 113,
        z + 4 * i,
      )
      v.scale.set(28 + 48 * k, 51 + 68 * k, 1)
      v.material.opacity = alpha * Math.sin(PI * k)
    })
}
