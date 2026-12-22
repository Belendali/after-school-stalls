import {
  T,
  brushed,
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
import { plaque, rod, wire, pan, smoke } from './shop.js'

import { endMeal } from './audio.js'
import { mochiTray } from './mochi.js'

// Lean the grip away from the spout; only the cutting edge approaches it.
const outletY = 43,
  cutY = outletY - 13,
  cutAngle = 0.48,
  pitch = 0.41
const strokeTime = 0.46,
  severAt = 0.395,
  stubLength = 2.25,
  loadLength = 22
const freeEnd = vec(
  71,
  36 - loadLength * Math.cos(pitch),
  125 - loadLength * Math.sin(pitch),
)
function chopPose(blade, cut) {
  // Lead with the wrist, then drop the edge across the dough. The return
  // clears the stub vertically before the next piece is extruded.
  const lower = smooth((cut - 0.11) / 0.38) ** 1.28
  const retract = smooth((cut - 0.55) / 0.45)
  const reach = smooth(cut / 0.405) * (1 - retract)
  const drop = lower * (1 - smooth((cut - 0.55) / 0.33))
  blade.rotation.set(
    PI / 2 + 0.15,
    0,
    cutAngle - 0.225 * drop + 0.04 * Math.sin(PI * reach),
  )
  blade.position.set(
    -18 + 54 * reach + 26 * drop,
    cutY - 13 * (1 - reach),
    200 + 10 * Math.sin(PI * reach) - 111 * drop,
  )
}
function onBlade(blade, p) {
  // Test the actual projected blade and the handle with a little finger padding.
  const q = local(blade, p)
  return (
    q.y >= -9 &&
    q.y <= 73 &&
    Math.abs(q.x) < (q.y > 45 ? 48 : 54 - cl(q.y / 56) * 14)
  )
}

const stackedScale = 0.32,
  pickupScale = 0.36,
  servingScale = 0.97
function foamBox(g, empty = false) {
  const white = rough(0xe7ddcc, 0.85, 0.77)
  const tray = group(g),
    a = tray,
    height = 39
  box(a, 285, 166, 14, 7, white, 0, 0, -12)
  for (let i of [-1, 1]) {
    box(
      a,
      14,
      179,
      height,
      5,
      white,
      i * 143,
      0,
      height * 0.5 - 11,
    ).rotation.y = i * 0.14
    box(a, 292, 15, height, 6, white, 0, i * 84, height * 0.5 - 11).rotation.x =
      -i * 0.14
    box(a, 315, 7, 6, 3, white, 0, i * 91, height - 10)
    box(a, 7, 182, 6, 3, white, i * 155, 0, height - 10)
    box(a, 6, 132, 5, 2, white, i * 118, 0, -4)
    box(a, 239, 6, 5, 2, white, 0, i * 65, -4)
  }
  if (empty) return tray
  const dust = group(a)
  tray.userData.dust = dust
  // Opaque powder beneath the crumbs also receives contact shadows.
  const bed = ctx(560, 326)
  const image = bed.createImageData(560, 326)
  for (let i = 0; i < image.data.length; i += 4) {
    const x = (((i / 4) % 560) - 280) / 280,
      y = (Math.floor(i / 2240) - 163) / 163
    const edge = cl(
      (x ** 4 +
        y ** 4 +
        ran(-0.08, 0.08) +
        0.06 * Math.sin(16 * x + 9 * y) -
        0.44) *
        2,
    )
    const n =
      (ran(-27, 27) +
        6 * Math.sin(x * 7 + y * 12) +
        6 * Math.cos(y * 15 - x * 16)) *
        (1 - edge) +
      ran(-6, 6)
    image.data.set(
      [
        mix(173, 227, edge) + n,
        mix(110, 217, edge) + n,
        mix(53, 200, edge) + n,
        255,
      ],
      i,
    )
  }
  bed.putImageData(image, 0, 0)
  for (let k = 0; k < 16000; k++) {
    const x = ran(-1, 1),
      y = ran(-1, 1)
    if (x ** 4 + y ** 4 + R() * 0.48 < 0.92)
      dot(
        bed,
        280 + x * 278,
        163 + y * 159,
        ran(0.38, 2.4),
        R() < 0.52 ? '#98542691' : '#ebbd7590',
      )
  }
  sheet(dust, 274, 155, print(bed, { roughness: 0.94 }), 0, 0, -1.9)
  tray.userData.grains = scatter(
    dust,
    2200,
    new T.IcosahedronGeometry(1, 0),
    mat(0xffffff, 0.79),
    (o) => {
      const x = ran(-130, 130),
        y = ran(-72, 72)
      o.position.set(
        x,
        y,
        ran(-2.1, 0.7) + 1.5 * Math.sin(x * 0.054 - y * 0.04) ** 2,
      )
      o.rotation.z = R() * 6
      const sesame = R() < 0.021
      if (sesame) o.scale.set(1.08, 2.29, 0.89)
      else o.scale.setScalar(ran(0.38, 1.41))
      return sesame ? 0x371f11 : R() < 0.48 ? 0xaf682c : 0xe9ad61
    },
  )

  return tray
}

// Finish mixing in one scoop-sized patch of the tray. Assign neighbouring
// pieces to neighbouring seats, without changing the player's stirring order.
const pile = vec(33, -44, 0)
const wireHeight = (x, y) => (26 * (x * x + y * y)) / (81 * 81)
function gatherSeats(pieces) {
  const phase = ran(0, TAU)
  const inner = 2
  const outer = pieces.length - inner
  const seats = pieces.map((q, i) => {
    const turn = i < inner ? i / inner : (i - inner + 0.5) / outer
    const a = phase + turn * TAU + ran(-0.04, 0.04)
    const r = (i < inner ? 18.5 : 51.5) + ran(-1, 1)
    return vec(r * Math.cos(a), r * Math.sin(a))
  })
  function travel(q, seat) {
    return (q.p.x - pile.x - seat.x) ** 2 + (q.p.y - pile.y - seat.y) ** 2
  }
  for (let pass = 0; pass < 6; pass++) {
    let changed = false
    for (let i = 0; i < pieces.length; i++)
      for (let j = i + 1; j < pieces.length; j++) {
        const a = seats[i],
          b = seats[j]
        if (
          travel(pieces[i], b) + travel(pieces[j], a) <
          travel(pieces[i], a) + travel(pieces[j], b)
        ) {
          seats[i] = b
          seats[j] = a
          changed = true
        }
      }
    if (!changed) break
  }
  const z = vec(0, 0, 1),
    v = vec()
  pieces.forEach((q, i) => {
    const b = (q.bowl = seats[i])
    const normal = vec(
      (-52 * b.x) / (81 * 81),
      (-52 * b.y) / (81 * 81),
      1,
    ).normalize()
    q.bowlRot = new T.Quaternion()
      .setFromUnitVectors(z, normal)
      .multiply(new T.Quaternion().setFromAxisAngle(z, ran(-PI, PI)))
    // Seat the real rounded corners on the curved wire mesh.
    const vertices = q.a.children[0].geometry.attributes.position
    for (let k = 0; k < vertices.count; k++) {
      v.fromBufferAttribute(vertices, k)
        .multiplyScalar(q.size * 1.22)
        .applyQuaternion(q.bowlRot)
      b.z = Math.max(b.z, wireHeight(b.x + v.x, b.y + v.y) + 1.2 - v.z)
    }
  })
}
function scoopPose(sieve, d, t, waiting, shift, toss) {
  // Dip the leading lip, slide it under the whole pile, then raise the basket.
  const enter = smooth(d / 0.2),
    slide = smooth((d - 0.15) / 0.38)
  const lift = smooth((d - 0.54) / 0.435),
    draw = smooth((d - 0.66) / 0.32)
  const seat = smooth((d - 0.54) / 0.16)
  const rock = Math.sin(PI * draw)
  sieve.position.set(
    mix(-124 + 12 * enter, pile.x, slide) - 30 * draw + shift,
    mix(-97, pile.y, enter) - 8 * draw,
    77 -
      28 * enter -
      33 * slide +
      157 * lift +
      (waiting ? 2 * Math.sin(t * 4) : 0),
  )
  sieve.rotation.set(
    -0.04 * (1 - enter) - 0.052 * draw + toss * 0.012,
    0.63 * enter - 0.53 * slide - 0.1 * seat + 0.004 * shift - 0.047 * rock,
    0.21 * (1 - enter) - 0.15 * draw,
  )
}

function skimmer(g, steel) {
  const a = group(g)
  for (let i = 1; i <= 13; i++) {
    const r = i * 6.25
    ring(a, r, i === 13 ? 2.3 : 1, steel, 0, 0, 26 * (r / 81) ** 2)
  }
  for (let j = 0; j < 12; j++) {
    let ang = (j * PI) / 6
    wire(
      a,
      [0, 20, 40, 60, 82].map((r) => [
        r * Math.cos(ang),
        r * Math.sin(ang),
        26 * (r / 81) ** 2,
      ]),
      1.12,
      steel,
    )
  }
  for (let i of [-1, 1])
    wire(
      a,
      [
        [-58, i * 53, 24],
        [-89, i * 14, 38],
        [-131, i * 6, 46],
        [-186, i * 5, 61],
      ],
      2.4,
      steel,
    )
  rod(a, [-116, 0, 44], [-192, 0, 63], 9, rough(0x692911, 0.32, 0.37))
  for (let x of [117, 181])
    rod(
      a,
      [-x, 0, 44 + (x - 116) * 0.25],
      [-x - 9, 0, 46 + (x - 116) * 0.25],
      10,
      steel,
    )
  return a
}
function flour(g) {
  const c = ctx(768),
    noise = c.createImageData(768, 768)
  for (let j = 0; j < noise.data.length; j += 4) {
    const n = ran(-31, 26) - (R() < 0.021 ? 65 : 0)
    noise.data.set([220 + n, 168 + n, 96 + n, 255], j)
  }
  c.putImageData(noise, 0, 0)
  const bed = sheet(
    g,
    302,
    292,
    print(c, { roughness: 0.96, bumpMap: tex(c, false), bumpScale: 0.52 }),
    0,
    0,
    33,
    72,
    66,
  )
  const seeds = Array.from({ length: 12 }, () => [
    ran(-138, 138),
    ran(-130, 130),
    ran(5, 25),
  ])
  deform(bed, (x, y) => [
    x,
    y,
    Math.min(
      28,
      5 * Math.sin(x * 0.055 + y * 0.027) +
        seeds.reduce(
          (s, [a, b, h]) =>
            s + h * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / 1480),
          0,
        ) +
        10 * (x / 150) ** 8 +
        ran(-1, 1),
    ),
  ])
  const gritMesh = scatter(
    g,
    3500,
    new T.IcosahedronGeometry(1),
    mat(0xffffff, 0.89),
    (o) => {
      let i = Math.floor(R() * bed.geometry.attributes.position.count)
      o.position.fromBufferAttribute(bed.geometry.attributes.position, i)
      o.position.z += 33
      o.scale.setScalar(ran(0.25, 1.32))
      return R() < 0.018 ? 0x59300c : R() < 0.5 ? 0xf9ce77 : 0xaf6d27
    },
  )
  const pos = bed.geometry.attributes.position,
    base = pos.array.slice(),
    matrix = gritMesh.instanceMatrix,
    orig = matrix.array.slice()
  const rain = scatter(
    g,
    1000,
    new T.IcosahedronGeometry(1),
    mat(0xffffff, 0.86),
    (o, i) => (i % 3 ? 0xffde94 : 0x955016),
  )
  const poolShade = shade(g, 0, 0, 188, 146, 63, 0.49)
  const grains = [],
    obj = new T.Object3D()
  let energy = 0
  return {
    height(x, y) {
      return (
        33 +
        pos.getZ(
          Math.round(((146 - y) * 66) / 292) * 73 +
            Math.round(((x + 151) * 72) / 302),
        )
      )
    },
    shake(dx) {
      energy = Math.min(1, energy + Math.abs(dx) * 0.044)
    },
    tick(dt, tool, active, sieve, up, closing, lift) {
      if (active || (closing && lift < 0.82)) {
        // Loosen the powder under the basket and leave a shallow scoop mark.
        const trench = smooth((lift - 0.34) / 0.37)
        const shape = (x, y, z, push) => {
          const r = Math.hypot(x - pile.x, y - pile.y)
          const level = 9 + z * 0.115 + Math.sin(x * 0.14 + y * 0.23) * 0.87
          const path = 1 - smooth((r - 63) / 27)
          return mix(z + push, level - trench * 7, closing * path)
        }
        const drive = (x, y) =>
          Math.exp(-(((x - tool.x) / 56) ** 2 + ((y - tool.y) / 28) ** 2))
        for (let i = 0; i < pos.count; i++) {
          const x = base[i * 3],
            y = base[i * 3 + 1],
            z = base[i * 3 + 2],
            d = drive(x, y)
          const push = (Math.abs(y - tool.y) / 17 - 1) * 17 * d
          pos.setZ(
            i,
            mix(
              pos.getZ(i),
              shape(x, y, z, push),
              cl(dt * (2 + 19 * d + closing * 12)),
            ),
          )
        }
        pos.needsUpdate = true
        bed.geometry.computeVertexNormals()
        for (let i = 12; i < orig.length; i += 16) {
          const x = orig[i],
            y = orig[i + 1],
            d = drive(x, y)
          matrix.array[i] = mix(
            matrix.array[i],
            x + (x - tool.x) * 0.55 * d,
            cl(dt * 13),
          )
          matrix.array[i + 1] = mix(
            matrix.array[i + 1],
            y + (y - tool.y) * 1.1 * d,
            cl(dt * 13),
          )
          matrix.array[i + 2] = mix(
            matrix.array[i + 2],
            33 +
              shape(
                x,
                y,
                orig[i + 2] - 33,
                (Math.abs(y - tool.y) / 16 - 1) * 18 * d,
              ),
            cl(dt * 13),
          )
        }
        matrix.needsUpdate = true
      }
      poolShade.visible = up
      poolShade.position.x = sieve.position.x
      poolShade.position.y = sieve.position.y - 13
      energy *= Math.exp(-2.1 * dt)
      if (up && energy > 0.035)
        for (let j = 0; j < Math.min(110, Math.ceil(2200 * dt * energy)); j++) {
          const a = ran(0, TAU),
            r = ran(6, 61)
          grains.push({
            x: sieve.position.x + Math.cos(a) * r,
            y: sieve.position.y + Math.sin(a) * r,
            z: sieve.position.z - 4,
            v: ran(25, 116),
            vx: ran(-32, 32),
            s: ran(0.55, 1.62),
          })
        }
      let count = 0
      for (let j = grains.length - 1; j >= 0; j--) {
        const h = grains[j]
        h.v += 675 * dt
        h.z -= h.v * dt
        h.x += h.vx * dt
        if (h.z < 39) {
          grains.splice(j, 1)
          continue
        }
        if (count >= 1000) continue
        obj.position.set(h.x, h.y, h.z)
        obj.scale.set(h.s, h.s, h.s * 1.65)
        obj.updateMatrix()
        rain.setMatrixAt(count++, obj.matrix)
      }
      rain.count = count
      rain.instanceMatrix.needsUpdate = true
    },
  }
}
function stall(g) {
  const stage = group(g, 0, -69)
  stage.rotation.set(-0.78, 0, 0.145)
  const steel = brushed(0xd8d6ce, 0.36),
    silver = mat(0xe3dbcd, 0.22, 0.92)
  pan(stage, 306, 296, 65)
  const powder = flour(stage)
  box(stage, 312, 255, 65, 7, steel, 0, 4, -33)
  plaque(stage, '花 生 糯 米 糍', 168, 34, 0, -152, 26).rotation.x = PI / 2
  for (let i of [-1, 1]) {
    const w = group(stage, 111 * i, -44, -79)
    ring(w, 49, 9, mat(0x241e1b, 0.57))
    ring(w, 42, 3, steel)
    disk(w, 9, 7, silver)
    for (let j = 0; j < 10; j++)
      box(w, 1.8, 84, 2, 0.8, steel).rotation.z = (PI * j) / 10
    w.rotation.x = 1.3
    rod(stage, [i * 139, -162, 18], [i * 139, -162, -61], 5, steel)
  }
  rod(stage, [-142, -164, -56], [142, -164, -56], 6, silver)
  const pot = group(stage, 56, 165, 68)
  disk(pot, 75, 113, steel, 0, 0, 54)
  for (let z of [1, 11, 98, 111]) disk(pot, 77, 5, silver, 0, 0, z)
  disk(pot, 71, 5, steel, 0, 0, 115)
  for (let r of [42, 65]) ring(pot, r, 1.7, silver, 0, 0, 118)
  for (let j = 0; j < 8; j++) {
    const x = Math.sin((j * PI) / 4) * 55,
      y = Math.cos((j * PI) / 4) * 55
    disk(pot, 2.8, 1.6, silver, x, y, 118)
    box(pot, 3.8, 0.65, 0.45, 0.15, 0x4c4841, x, y, 119).rotation.z = j * 2
  }
  for (let z of [5, 94, 106]) ring(pot, 75, 0.85, 0x473730, 0, 0, z)
  const crank = group(pot, 0, 0, 119)
  disk(crank, 13, 20, silver, 0, 0, 8)
  box(crank, 69, 9, 7, 3, steel, 26, 0, 18)
  disk(crank, 7, 33, rough(0x803915), 55, 0, 35)
  let topBox
  for (let i = 0; i < 5; i++) {
    const wrap = foamBox(stage, true)
    wrap.position.set(-79, 177, 69 + 7 * i)
    wrap.scale.setScalar(stackedScale)
    if (i === 4) topBox = wrap
    wrap.rotation.z = 0.017 * i - 0.15
  }
  box(stage, 62, 49, 48, 7, steel, 71, 79, 126)
  disk(stage, 24, 9, silver, 71, 79, 101)
  disk(stage, 20, 3, 0x44382e, 71, 79, 96)
  const dough = cyl(stage, 12, 1, rough(0xf9f1dd, 0.095, 0.49), 71, 56, 121, 11)
  dough.rotation.x = pitch
  for (let [r, y, m] of [
    [24, 51, silver],
    [20, outletY + 3, 0x43362d],
  ])
    cyl(stage, r, 6, m, 71, y, 125)
  const tip = sphere(dough, 11.8, dough.material, 0, -0.5, 0)
  plaque(stage, '糯 米', 45, 16, 71, 80, 151)
  const blade = group(stage)
  blade.scale.set(0.78, 0.86, 0.86)
  const shape = new T.Shape()
  shape.moveTo(-46, 0)
  shape.lineTo(46, 0)
  shape.lineTo(32, 56)
  shape.lineTo(-32, 56)
  shape.closePath()
  const face = new T.ExtrudeGeometry(shape, {
    depth: 2,
    bevelThickness: 1,
    bevelSize: 0.8,
    bevelSegments: 3,
  })
  const { position, uv } = face.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, position.getX(i) / 94 + 0.5, position.getY(i) / 58)
  const polished = brushed(0xfffaf1, 0.38)
  polished.metalness = 0.52
  // A soft stripe reflected in the brushed steel, visible on the downward face too.
  const c = ctx(256),
    sheen = c.createLinearGradient(0, 19, 88, 251)
  for (const [k, col] of [
    [0, '#584335'],
    [0.07, '#938780'],
    [0.48, '#474644'],
    [0.71, '#9b988b'],
    [0.88, '#534946'],
    [1, '#261f1b'],
  ])
    sheen.addColorStop(k, col)
  stripe(c, 0, 0, 256, 256, sheen)
  grain(c, 6)
  polished.emissive.setHex(0xf1f5ff)
  polished.emissiveMap = tex(c)
  mesh(blade, face, polished)
  box(
    blade,
    93,
    2.6,
    4.25,
    0.7,
    mat(0xfffcf1, 0.18, 0.44, { emissive: 0x96847b }),
    0,
    0,
    1,
  )
  rod(blade, [-40, 56, 0], [40, 56, 0], 8, rough(0x743618, 0.3, 0.48))
  for (let i of [-1, 1]) {
    rod(blade, [i * 33, 56, 0], [i * 36, 56, 0], 8.35, silver)
    disk(blade, 2.6, 3, silver, i * 21, 45, 2)
  }
  const sieve = skimmer(stage, silver)
  return { topBox, powder, stage, blade, sieve, dough, tip, crank }
}
export function cart({ g, hint, emit, reset }) {
  const { topBox, powder, stage, blade, sieve, dough, tip, crank } = stall(g),
    tray = foamBox(g)
  const pieces = Array.from({ length: 8 }, (_, i) => {
    const a = group(g),
      m = rough(0xede4ce, 0.17, 0.63)
    const ball = box(a, 25, 21, 19, 6.3, m)
    deform(ball, (x, y, z) => [
      x + 0.65 * Math.sin(i + y * 0.3),
      y + 0.5 * Math.cos(x * 0.32),
      z + 0.55 * Math.sin(y * 0.25 + i),
    ])
    const coat = scatter(
      a,
      880,
      new T.IcosahedronGeometry(1),
      mat(0xffffff, 0.9),
      (o) => {
        let t = R() * TAU,
          h = ran(-1, 1),
          r = Math.sqrt(1 - h * h) * 18
        const x = (r * Math.cos(t)) / 18,
          y = (r * Math.sin(t)) / 18,
          k =
            1 /
            Math.pow(
              x ** 5 * Math.sign(x) + Math.abs(y) ** 5 + Math.abs(h) ** 5,
              0.2,
            )
        o.position.set(x * 12.6 * k, y * 10.6 * k, h * 9.6 * k)
        o.rotation.set(t, h, 2 * t)
        const sesame = R() < 0.012
        if (sesame) o.scale.set(0.54, 1.67, 0.58)
        else o.scale.setScalar(ran(0.28, 1.12))
        return sesame
          ? 0x321b08
          : R() < 0.46
            ? 0xfce0ab
            : R() < 0.48
              ? 0xe4a759
              : 0xb16a28
      },
    )
    const rest = new T.Quaternion().setFromEuler(
      new T.Euler(ran(-0.12, 0.12), ran(-0.12, 0.12), ran(-PI, PI)),
    )
    const point = vec(),
      vertices = ball.geometry.attributes.position
    let depth = 0
    for (let j = 0; j < vertices.count; j++)
      depth = Math.max(
        depth,
        -point.fromBufferAttribute(vertices, j).applyQuaternion(rest).z,
      )
    const contact = shade(tray, 0, 0, 67, 60, 1.1, 0.88)
    contact.visible = false
    return {
      a,
      coat,
      rest,
      depth,
      contact,
      m,
      p: vec(),
      v: vec(),
      shadow: shade(stage, 0, 0, 41, 35, 42, 0.74),
      land: vec(
        (i < 4 ? 83 : 97) - (i % 4) * 39 + ran(-4, 4),
        -26 - Math.floor(i / 4) * 43 + ran(-5, 5),
        54,
      ),
      bowl: null,
      caught: false,
      age: 0,
      size: 1,
      eaten: false,
    }
  })
  const meal = mochiTray(g, tray, pieces, emit, guide)
  let n = 0,
    phase = 0,
    len = loadLength,
    hold = false,
    cut = 0,
    pending = 0,
    moving = false,
    join = 0,
    previousTap = null,
    spin = 0,
    stir = 0,
    shake = 0,
    offer = 0,
    origin = null,
    scoop = null,
    pour = 0,
    serve = 0,
    lifting = false,
    delay = 0,
    shift = 0
  const seatRotation = new T.Quaternion(),
    touchPoint = vec()
  const tool = vec(0, 0, 65),
    white = new T.Color(0xede4ce),
    tan = new T.Color(0xd88d37)
  function guide() {
    hint(
      [
        `01 切糍粑  ·  ${n}/${pieces.length}|点刮刀，向下切一粒`,
        '02 拌粉  ·  ' + Math.floor(stir * 100) + '%|划动刮刀，滚上花生粉',
        !lifting
          ? '03 捞起|点左下角的漏勺'
          : delay < 1
            ? '03 捞起|正在捞糍粑'
            : '04 过筛  ·  ' +
              Math.floor(shake * 100) +
              '%|左右抖动漏勺，筛掉浮粉',
        '05 装盘|点左上角的小泡沫盘',
        meal.hint(),
        '收摊啦|点一下再做一盒',
      ][phase],
    )
  }
  guide()
  function chop() {
    const q = pieces[n++]
    q.size = ran(0.92, 1.035)
    q.p.copy(freeEnd)
    fx('chop', 0.86, ran(0.9, 1.14))
    bump(10)
    guide()
  }
  function bladeTick(dt, t) {
    if (!phase) {
      if (!moving && pending > 0) {
        pending--
        cut = 0
        moving = true
      }
      if (moving) {
        const was = cut
        cut = cl(cut + dt / strokeTime)
        if (was < severAt && cut >= severAt) chop()
        if (was < 0.73 && cut >= 0.73 && n < pieces.length)
          fx('stretch', 0.31, 0.84)
      }
      chopPose(blade, cut)
      const refill = n < pieces.length ? smooth((cut - 0.73) / 0.27) : 0
      len = cut < severAt ? loadLength : mix(stubLength, loadLength, refill)
      dough.scale.y = len
      tip.scale.y = (0.24 + 0.26 * smooth((len - stubLength) / 18)) / len
      dough.position.set(
        71,
        45 - (Math.cos(pitch) * len) / 2,
        125 - (Math.sin(pitch) * len) / 2,
      )
      spin += dt * (cut > 0.67 && n < pieces.length ? 8 : 0.9)
      crank.rotation.z = spin
      if (cut === 1) {
        moving = false
        if (n === pieces.length) {
          phase = 1
          tool.set(-59, 9, 47)
          guide()
        }
      }
    } else if (phase === 1) {
      join = cl(join + dt * 3.3)
      const weight = smooth(join)
      blade.position.lerp(tool, cl(dt * 21))
      blade.rotation.set(
        mix(PI / 2 + 0.15, 1.32, weight),
        0,
        mix(cutAngle, 0.2 * Math.sin(t * 4), weight),
      )
      // Keep the whole tilted handle ahead of the machine even on a fast
      // diagonal drag. Its local profile fits within radius 80, depth 8.
      const backExtent = 0.86 * (80 * Math.abs(Math.cos(blade.rotation.x)) + 8)
      const safeY = blade.position.x < -36 ? 78 : outletY - 5
      blade.position.y = Math.min(blade.position.y, safeY - backExtent)
    } else {
      blade.position.set(-82, 65, 42)
      blade.rotation.set(1.43, 0, 0.1)
    }
    dough.visible = !phase
  }
  function touch(p) {
    let q = local(stage, p)
    const x = cl(q.x, -98, 98)
    tool.set(x, cl(q.y - 52, -109, 13 + 35 * smooth((-x - 36) / 40)), 47)
  }
  function shakeBy(dx) {
    powder.shake(dx)
    shift = cl(shift + dx * 0.63, -61, 61)
    shake = cl(shake + Math.abs(dx) / 290)
    fx('sieve', 0.65, dx > 0 ? 1 : 0.92, 158, shift * 0.005)
    if (shake === 1) {
      phase = 3
      fx('dish', 0.36)
      bump()
    }
    guide()
  }
  function stirBy(p, delta) {
    touch(p)
    stir = cl(stir + delta / 1460)
    if (stir >= 0.57 && !pieces[0].bowl) gatherSeats(pieces)
    pieces.forEach((q, i) => {
      const dir = q.p.clone().sub(tool)
      dir.z = 0
      const near = cl(1 - dir.length() / 107)
      q.v.addScaledVector(dir.normalize(), near * delta * 6)
      q.v.x += p.dx * near * 2 - delta * q.p.y * 0.007
      q.v.y += p.dy * near * 2 + delta * q.p.x * 0.007
    })
    fx('scrape', 0.34, 0.92, 285, tool.x * 0.0026)
    fx('powder', 0.43 + cl(delta / 28) * 0.24, 1.04, 226, tool.x * 0.0026)
    if (stir === 1) {
      phase = 2
      fx('dish', 0.51)
      bump(8)
    }
    guide()
  }
  return {
    down(p) {
      p.phase = phase
      hold = true
      if (phase === 4) meal.down(p)
      if (phase === 1) touch(p)
      if (!phase) {
        const repeat =
          moving && previousTap && dist(p, previousTap.x, previousTap.y) < 14
        p.bladeTap = onBlade(blade, p) || repeat
      }
    },
    move(p) {
      if (p.phase !== phase) return
      if (phase === 4) meal.move(p)
      if (phase === 1) stirBy(p, Math.hypot(p.dx, p.dy))
      if (phase === 2 && delay === 1) shakeBy(p.dx)
    },
    up(p, cancel) {
      hold = false
      if (p.phase === 4) return meal.up(p, cancel)
      if (cancel || p.phase !== phase) return
      if (!phase) {
        const remaining =
          pieces.length - n - pending - (moving && cut < severAt ? 1 : 0)
        if (p.bladeTap && p.path < 20 && remaining > 0) {
          if (!moving) previousTap = { x: p.x, y: p.y }
          pending++
        }
      } else if (phase === 1 && p.d < 12) stirBy(p, 104)
      else if (phase === 2 && !lifting && p.path < 24) {
        const center = world(sieve, 0, 0, 22)
        if (Math.hypot((p.x - center.x) / 113, (p.y - center.y) / 89) > 1)
          return
        lifting = true
        fx('dish', 0.67)
        bump()
        guide()
      } else if (phase === 2 && delay === 1 && p.d < 12)
        shakeBy(shift > 0 ? -106 : 106)
      else if (phase === 3 && !origin && p.path < 25) {
        const at = world(topBox)
        if (Math.abs(p.x - at.x) > 88 || Math.abs(p.y - at.y) > 81) return
        origin = g.worldToLocal(at)
        topBox.visible = false
        g.attach(sieve)
        scoop = sieve.position.clone()
        fx('foil', 0.57)
        bump()
        hint('05 装盘|接住刚筛好的糍粑')
      } else if (phase === 5 && p.d < 12) reset()
    },
    tick(dt, t) {
      bladeTick(dt, t)
      if (lifting && delay < 1) {
        const prev = delay
        delay = cl(delay + dt / 1.58)
        if (prev < 0.155 && delay >= 0.155) fx('scrape', 0.35, 0.87)
        if (prev < 0.34 && delay >= 0.34) fx('powder', 0.54, 0.9)
        if (prev < 0.625 && delay >= 0.625) {
          fx('sieve', 0.49, 0.87)
          bump(5)
        }
        if (prev < 0.763 && delay >= 0.763) {
          powder.shake(9)
          fx('cascade', 0.25)
        }
        if (delay === 1) {
          guide()
          bump()
        }
      }
      if (!hold) shift *= Math.exp(-5 * dt)
      if (origin && serve < 1) {
        serve = cl(serve + dt * 1.65)
        if (serve === 1) {
          pour = 0.001
          fx('cascade', 0.52)
        }
      }
      if (pour) {
        pour = cl(pour + dt * 0.76)
        if (pour === 1 && phase === 3) {
          phase = 4
          guide()
          fx('foil', 0.56)
        }
      }
      const fill = smooth(pour),
        boxIn = smooth(serve)
      if (phase === 3 && !origin) {
        // Ease just the top tray clear of the pot while waiting for a tap.
        offer = cl(offer + dt * 4)
        const ready = smooth(offer)
        topBox.scale.setScalar(mix(stackedScale, pickupScale, ready))
        topBox.position.set(
          -79 - 7 * ready,
          177 + 3 * ready,
          97 + ready * (10 + 3 * Math.sin(t * 5)),
        )
      }
      stage.position.set(410 * boxIn, -53 - 91 * boxIn, 0)
      stage.visible = serve < 1
      tray.userData.dust.visible = pour > 0.26
      tray.userData.dust.scale.setScalar(
        Math.max(0.001, smooth(cl((pour - 0.26) * 4))),
      )
      const toss = phase === 2 ? Math.abs(shift) * 0.14 : 0
      tray.visible = !!origin
      if (origin) {
        tray.scale.setScalar(mix(topBox.scale.x, servingScale, boxIn))
        tray.rotation.set(
          mix(-0.78, -0.53, boxIn),
          -0.11 * boxIn,
          mix(stage.rotation.z + topBox.rotation.z, -0.09, boxIn),
        )
        tray.position.set(
          origin.x * (1 - boxIn),
          mix(origin.y, -24, boxIn),
          mix(100, 250, boxIn),
        )
        const exit = smooth((pour - 0.63) / 0.37)
        sieve.position.set(
          mix(scoop.x, -46, boxIn) - 250 * exit,
          mix(scoop.y, 70, boxIn) + 42 * exit,
          mix(scoop.z, 425, smooth(serve * 2)),
        )
        sieve.rotation.set(
          -0.83 - 0.45 * fill,
          1.32 * smooth(pour * 2.1),
          -0.055,
        )
        sieve.scale.setScalar(1.28 - 0.34 * boxIn)
      } else {
        scoopPose(sieve, delay, t, phase === 2 && !lifting, shift, toss)
      }
      const closing = smooth((stir - 0.57) / 0.43)
      powder.tick(
        dt,
        blade.position,
        phase === 1,
        sieve,
        (phase === 2 && delay > 0.745) || (phase === 3 && !origin),
        closing,
        delay,
      )
      if (phase === 1) {
        for (let i = 0; i < n; i++) {
          const q = pieces[i]
          q.p.addScaledVector(q.v, dt)
          q.v.multiplyScalar(Math.exp(-6 * dt))
          for (let j = 0; j < i; j++) {
            const other = pieces[j],
              d = q.p.clone().sub(other.p)
            d.z = 0
            const l = d.length()
            if (l < 26) {
              d.normalize().multiplyScalar((26 - l) * 0.49)
              q.p.add(d)
              other.p.sub(d)
            }
          }
          q.p.x = cl(q.p.x, -113, 113)
          q.p.y = cl(q.p.y, -106, 79)
        }
      }
      // The dough stays on the powder until the actual basket reaches it.
      if (closing && delay <= 0.54) {
        const pull = 1 - Math.exp(-dt * closing * 12)
        for (const q of pieces) {
          q.v.multiplyScalar(1 - pull)
          q.p.x = mix(q.p.x, pile.x + q.bowl.x, pull)
          q.p.y = mix(q.p.y, pile.y + q.bowl.y, pull)
        }
      }
      if (pour) meal.before(dt, t)
      pieces.forEach((q, i) => {
        const { a, m, coat } = q
        a.visible = i < n && !q.eaten
        q.shadow.visible = a.visible && !q.caught
        if (q.released) return
        if (!a.visible) return
        q.age += dt
        const fall = cl(q.age / 0.39)
        if (fall < 1 || phase === 0 || q.age - dt < 0.39) {
          q.p.copy(freeEnd).lerp(q.land, smooth(fall))
          q.p.y -= Math.sin(PI * fall) * 16
          q.p.z = mix(freeEnd.z, q.land.z, fall * fall)
        }
        const ground = powder.height(q.p.x, q.p.y)
        if (fall >= 1 && !q.caught)
          q.p.z = mix(q.p.z, ground + 11 + closing * 1.2, cl(dt * 28))
        q.shadow.position.set(q.p.x, q.p.y, ground + 3)
        if (!q.caught && delay >= 0.53) {
          touchPoint
            .copy(q.bowl)
            .applyQuaternion(sieve.quaternion)
            .add(sieve.position)
          if (touchPoint.z >= q.p.z) {
            q.caught = true
            q.shadow.visible = false
          }
        }
        if (q.caught) {
          a.position.copy(
            world(
              sieve,
              q.bowl.x,
              q.bowl.y,
              q.bowl.z + toss * (0.34 + (i % 3) * 0.26),
            ),
          )
        } else a.position.copy(world(stage, q.p.x, q.p.y, q.p.z))
        if (pour >= 0.135 + i * 0.029) {
          meal.drop(q)
          return
        }
        const k = cl(stir * 1.2 + fall * 0.045)
        coat.count = Math.floor(k * 540)
        m.color.copy(white).lerp(tan, k)
        a.scale.setScalar(
          q.size *
            (1.28 - 0.06 * closing - 0.28 * boxIn - 0.25 * (1 - smooth(fall))),
        )
        a.rotation.set(i + fall * 3 + q.p.x * 0.03, i * 0.23 + q.p.y * 0.033, i)
        if (q.caught) {
          sieve.getWorldQuaternion(seatRotation)
          a.quaternion.copy(seatRotation).multiply(q.bowlRot)
        } else if (closing) {
          seatRotation.copy(stage.quaternion).multiply(q.bowlRot)
          a.quaternion.slerp(seatRotation, closing)
        }
      })
      if (pour) {
        meal.tick(dt, t, phase === 4)
        if (phase === 4 && meal.finished) {
          phase = 5
          endMeal('mochiFinish')
          guide()
        }
      }
    },
    guides(mark, idle) {
      if (!phase) {
        if (idle && !moving && !pending) mark(world(blade, 0, 28))
      } else if (phase === 1) {
        if (!stir || idle) mark(world(stage, 18, -44, 53), 'sweep')
      } else if (phase === 2) {
        if (!lifting) mark(world(sieve, 0, 0, 22))
        else if (delay === 1 && (!shake || idle))
          mark(world(sieve, 0, 0, 22), 'shake')
      } else if (phase === 3 && !origin) mark(world(topBox))
      else if (idle && phase === 4) meal.guides(mark)
      else if (idle && phase === 5) mark(world(tray))
    },
    get still() {
      return phase <= 1 || !!origin
    },
    state: () => ({
      phase,
      n,
      stir,
      lifting,
      delay,
      caught: pieces.filter((q) => q.caught).length,
      ladle: sieve.position.toArray(),
      shake,
      serve,
      pour,
      blade: world(blade, 0, 28, 0).toArray(),
      grip: world(blade, 0, 56, 0).toArray(),
      ...meal.state(),
      cut,
      moving,
      pending,
      len,
    }),
  }
}
