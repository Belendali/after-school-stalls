import {
  T,
  PI,
  TAU,
  cl,
  smooth,
  mix,
  ran,
  R,
  vec,
  group,
  mesh,
  ring,
  lathe,
  mat,
  rough,
  ctx,
  tex,
  stripe,
  text,
  grain,
  star,
  fx,
  bump,
} from './kit.js'
import { brothService } from './broth.js'
import { smoke } from './shop.js'

// Print directly on the taper. Keep the seam at the back, away from the logo.
function cupArt() {
  const c = ctx(2048, 384),
    red = '#b32513',
    paper = '#ffecd0'
  stripe(c, 0, 0, 2048, 384, paper)
  for (const x of [0, 1024]) {
    for (const [y, h] of [
      [16, 5],
      [27, 13],
      [332, 4],
      [360, 5],
    ])
      stripe(c, x, y, 1024, h, red)
    for (let j = 0; j < 32; j++) {
      stripe(c, x + j * 32, 339, 16, 10, red)
      stripe(c, x + j * 32 + 16, 349, 16, 9, red)
    }
    for (let i = -1; i <= 1; i += 2) {
      const ox = x + 512 + i * 310
      for (let j = 0; j < 3; j++)
        stripe(c, ox - 48, 166 + j * 18, 96, 6, red, 3)
      star(c, ox, 131, 23, red)
    }
    stripe(c, x + 248, 79, 528, 211, red, 92)
    stripe(c, x + 255, 86, 514, 197, paper, 85)
    stripe(c, x + 261, 92, 502, 185, red, 80)
    text(c, '放学串串', x + 512, 181, 104, paper, 1000, paper, 2)
    for (let i = -1; i <= 1; i++)
      star(c, x + 512 + i * 40, 61, i ? 10 : 16, red)
    for (let i = 0; i < 11; i++) stripe(c, x + 372 + 26 * i, 306, 19, 5, red, 3)
  }
  grain(c, 15)
  return tex(c)
}
function paperCup(g) {
  const cup = group(g)
  const inner = rough(0xf6debb, 0.13, 0.82),
    ivory = rough(0xffefd7, 0.18, 0.64)
  // Top radius 112, bottom radius 94. Inside surfaces have their own unprinted liner.
  mesh(
    cup,
    new T.CylinderGeometry(112, 94, 116, 112, 1, true, PI / 2),
    mat(0xffffff, 0.74, 0, {
      map: cupArt(),
      bumpMap: inner.bumpMap,
      bumpScale: 0.15,
    }),
  )
  lathe(
    cup,
    [
      [0, -57],
      [94, -57],
      [93, -52],
      [111, 58],
      [109, 59],
      [91, -50],
      [0, -50],
    ],
    inner,
    0,
    0,
    0,
    112,
  )
  ring(cup, 111.5, 4.1, ivory, 0, 58).rotation.x = PI / 2
  ring(cup, 111, 1.15, 0xc49362, 0, 53).rotation.x = PI / 2
  ring(cup, 93.4, 2.7, ivory, 0, -57).rotation.x = PI / 2
  // Traces of chilli oil and sesame left behind as the skewers are eaten.
  const stain = ctx(256)
  for (let n = 0; n < 200; n++) {
    const x = ran(-1, 1),
      y = ran(-1, 1)
    if (x * x + y * y > 0.9) continue
    stain.fillStyle = R() < 0.67 ? '#bb3a0c88' : '#e8992466'
    stain.beginPath()
    stain.ellipse(
      128 + 125 * x,
      128 + 125 * y,
      ran(1, 7),
      ran(1, 4),
      R() * PI,
      0,
      TAU,
    )
    stain.fill()
  }
  const dish = new T.Mesh(
    new T.CircleGeometry(90, 64),
    mat(0xffffff, 0.36, 0, {
      map: tex(stain),
      transparent: true,
      depthWrite: false,
    }),
  )
  dish.rotation.x = -PI / 2
  dish.position.y = -49
  cup.add(dish)
  return cup
}

const dropOrder = [2, 0, 4, 1, 3],
  packDuration = 1.86
const startDrop = (i) => 0.6 + dropOrder[i] * 0.166
const fallTime = 0.405
const point = (o, y) =>
  vec(0, y * o.scale.y, 0)
    .applyQuaternion(o.quaternion)
    .add(o.position)
const rot = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z))
const lerpQuat = (o, q, k) => o.quaternion.slerp(q, smooth(k))

export function service(g, sticks, emit) {
  const cup = paperCup(g),
    broth = brothService(g, cup),
    mist = group(g),
    steam = smoke(mist, 10)
  cup.visible = mist.visible = false
  const rests = sticks.map((_, i) => {
    const lean = [0.294, 0.157, -0.018, -0.164, -0.293][i]
    const roll = [-0.036, -0.031, 0.073, -0.05, -0.025][i]
    // Fan out around the *lower* food end; alternate front and back rows.
    return {
      lean,
      roll,
      base: vec([-48, -29, 0, 29, 48][i], -47, [7, -38, 27, -38, 7][i]),
      hit: false,
    }
  })
  let emptyTime = 0,
    clock = 0,
    picked = -1,
    lift = 0,
    lastBite = -1,
    remove = 0,
    recoil = 0,
    wobble = 0
  function begin() {
    fx('paperCup', 0.76)
    for (const st of sticks) st.from = st.o.position.clone()
  }
  function pick(x, y, eaten) {
    if (clock < packDuration || picked !== -1) return -1
    let best = Infinity
    sticks.forEach(({ o }, i) => {
      if (eaten[i] === 3) return
      const a = point(o, -137),
        b = point(o, -13)
      const dx = b.x - a.x,
        dy = b.y - a.y
      const u = cl(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy))
      const d = Math.hypot(a.x + dx * u - x, a.y + dy * u - y)
      if (d < 30 && d < best) {
        best = d
        picked = i
      }
    })
    if (picked >= 0) {
      fx('bamboo', 0.55, 1.3)
      bump(6)
      lift = 0
    }
    return picked
  }
  function bite(i, foodIndex, fried) {
    const st = sticks[i]
    lastBite = foodIndex
    const p = point(st.o, st.foods[foodIndex].part.position.y)
    if (fried) emit(p.x, p.y, 0xf0b159, 10, 1.05, 66, p.z + 30)
    fx(fried ? 'friedBite' : 'brothBite', fried ? 0.79 : 1.15, ran(0.95, 1.06))
    recoil = 1
    bump(9)
    if (foodIndex === 0) remove = 0.001
  }
  function drink(x, y) {
    if (Math.hypot((x - cup.position.x) / 133, (y - cup.position.y) / 123) <= 1)
      broth.drink()
  }
  function tick(dt, t, eaten) {
    const was = clock
    clock = Math.min(packDuration, clock + dt)
    recoil = cl(recoil - dt * 5.4)
    if (remove) {
      remove = cl(remove + dt * 2.85)
      if (remove >= 1) {
        remove = 0
        picked = -1
        lift = 0
        lastBite = -1
      }
    } else if (picked >= 0) lift = cl(lift + dt * 1.68)
    const focus = smooth(lift) * (1 - smooth(remove)),
      entry = smooth((clock - 0.115) / 0.49)
    const allEaten = eaten.every((n) => n === 3)
    const finish = allEaten && picked < 0
    wobble *= Math.exp(-dt * 12)
    for (const [i, rest] of rests.entries()) {
      if (!rest.hit && clock >= startDrop(i) + fallTime) {
        rest.hit = true
        wobble = 1
        fx('bamboo', 0.65, 0.91 + dropOrder[i] * 0.059, 38, (i - 2) * 0.14)
        bump(4)
      }
    }
    if (was < 0.34 && clock >= 0.34) fx('cupBase', 0.56)
    cup.visible = true
    const emptyTilt = finish ? smooth((emptyTime += dt) * 1.6) : 0
    const { pan, level, raise, swallow } = broth.pose(dt)
    cup.position.set(
      -54 * pan - 7 * raise,
      mix(-390, -66, entry) -
        65 * pan -
        100 * focus -
        2.4 * wobble +
        58 * emptyTilt +
        42 * raise +
        5 * swallow,
      165 + 44 * raise,
    )
    cup.rotation.set(
      0.345 +
        focus * 0.1 +
        emptyTilt * 0.48 +
        0.136 * pan +
        0.084 * level +
        (0.43 + 0.21 * (1 - level)) * raise +
        0.04 * swallow,
      0,
      -0.014 + 0.015 * wobble - (0.082 + 0.055 * swallow) * raise,
    )
    cup.scale.setScalar(1.07 - 0.34 * focus - 0.15 * pan + 0.29 * raise)
    cup.updateMatrix()
    broth.tick(
      t,
      allEaten ? 0 : smooth((clock - 1.48) / 0.38) * (1 - smooth(focus / 0.67)),
    )
    mist.visible = !finish || level > 0
    steam(
      t,
      cup.position.x,
      cup.position.y + 61,
      243,
      62,
      (level * 0.48 + (!finish ? 0.065 : 0)) * entry,
    )
    sticks.forEach((st, i) => {
      const { o } = st,
        k = i - 2
      const held = i === picked
      o.visible = held || eaten[i] < 3
      if (!o.visible) return
      const { base, lean, roll } = rests[i],
        u = cl((clock - startDrop(i)) / fallTime)
      const seated = clock - startDrop(i) - fallTime
      const tap = seated > 0 ? Math.exp(-9 * seated) * Math.sin(seated * 28) : 0
      const turn = smooth((clock - 0.055 - 0.021 * i) / 0.47)
      const s = 1.255
      // Turn through depth, leaving the glazed face visible when it settles.
      const angle = lean * (0.52 + 0.48 * u) + tap * 0.043
      const within = rot(roll, 0, PI + angle)
      const tipped = cup.quaternion.clone().multiply(within)
      const axis = vec(0, -1, 0).applyQuaternion(within)
      const pos = base.clone().addScaledVector(axis, s * 84)
      pos.y += Math.abs(tap) * 5
      const place = pos.applyMatrix4(cup.matrix)
      const air = vec(
        (base.x + axis.x * 111) * 1.07,
        107,
        181 + (base.z + axis.z * 105) * 1.07,
      )
      const start = st.from
      o.position.copy(start).lerp(air, turn)
      o.position.y += 25 * Math.sin(PI * turn)
      o.quaternion
        .copy(rot(-turn * PI, turn * PI, 0))
        .multiply(rot(0, 0, -0.37 * Math.sin(PI * turn)))
      lerpQuat(o, tipped, (turn - 0.66) * 3)
      const drop = u * u * (1.5 - 0.5 * u)
      o.position.lerp(place, drop)
      o.scale.setScalar(mix(mix(1.15, 0.97, turn), s * cup.scale.x, drop))
      if (held) {
        // Slide the food clear of the rolled rim before turning it toward the viewer.
        const clear = smooth(lift / 0.45),
          spin = smooth((lift - 0.36) / 0.64)
        const lifted = vec(k * 28, 98, 330)
        o.position.lerp(lifted, clear)
        o.scale.setScalar(mix(o.scale.x, 1.04, clear))
        const face = rot(-0.075, 0.07 * Math.sin(t * 2), k * 0.056 - 0.16)
        // Turn the food upright around the wrist; avoid the end-on pose where
        // all three pieces would collapse into a single dot.
        const direction = k < 0 ? -1 : 1
        const halfway = rot(0.18, 0, direction * PI * 0.5)
        if (spin < 0.5) o.quaternion.slerp(halfway, spin * 2)
        else o.quaternion.copy(halfway).slerp(face, 2 * spin - 1)
        o.position.lerp(vec(-3, 67, 440), spin)
        o.position.x -= direction * 36 * Math.sin(PI * spin)
        const tug = Math.sin(PI * recoil)
        o.position.y += tug * 9 - 500 * smooth(remove)
        o.rotation.z += tug * 0.042
        o.scale.setScalar(mix(o.scale.x, 1.93, smooth((spin - 0.39) / 0.61)))
      }
      st.foods.forEach(({ part }, j) => {
        // Each bite pulls the next morsel a little way up the skewer.
        if (held)
          part.position.y =
            j * 43 -
            23 +
            15 * (eaten[i] - smooth(recoil)) +
            Math.sin(PI * recoil) * 4
        const shrinking = held && j === lastBite && recoil > 0.35
        part.visible = j < 3 - eaten[i] || shrinking
        const v = shrinking ? smooth((recoil - 0.35) / 0.65) : 1
        part.scale.copy(part.userData.rawScale).multiplyScalar(v)
      })
    })
    return clock / packDuration
  }
  return {
    begin,
    broth,
    tick,
    pick,
    bite,
    drink,
    cupCenter: () => cup.position,
    get picked() {
      return picked
    },
    get ready() {
      return lift === 1 && !remove
    },
    get removing() {
      return !!remove
    },
    get drops() {
      return rests.filter((r) => r.hit).length
    },
    handles: () =>
      sticks.map(({ o }) => {
        const a = point(o, -111),
          b = point(o, 63)
        return [a.x, a.y, b.x, b.y]
      }),
  }
}
