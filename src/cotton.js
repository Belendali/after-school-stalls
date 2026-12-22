import { bed, endMeal } from './audio.js'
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
  world,
  group,
  mat,
  box,
  sphere,
  ring,
  cyl,
  disk,
  lathe,
  rough,
  scatter,
  fx,
  bump,
} from './kit.js'
import { plaque } from './shop.js'

import { spunSugar, feed } from './floss.js'
import { confetti } from './confetti.js'
const colors = [0xff5584, 0xa264ef, 0x48bbfc, 0x8fcf3a, 0xffb01c],
  names = ['草莓', '葡萄', '蓝莓', '青苹果', '芒果'],
  inks = ['#b61248', '#6922a3', '#125fa8', '#3a7611', '#ad4906']
const jarX = (i) => (i - 2) * 72
function machine(g) {
  const m = group(g),
    red = rough(0xbe161d, 0.06, 0.27, 0.18),
    chrome = mat(0xe7ded3, 0.19, 0.89)
  m.rotation.set(0.59, -0.094, 0)
  box(m, 260, 100, 199, 16, red, 0, -111)
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) cyl(m, 15, 16, 0x281711, 106 * s, -165, 72 * j)
    for (let j = -4; j <= 4; j++) {
      const angle = j * 0.49
      box(
        m,
        1.3,
        4,
        1,
        0.4,
        0xf5cc8e,
        96 * s + 23 * Math.sin(angle),
        -108 + 23 * Math.cos(angle),
        100,
      ).rotation.z = -angle
    }
    disk(m, 18, 5, chrome, s * 96, -108, 101)
    disk(m, 13, 9, s < 0 ? 0xffd942 : 0x3a1e1a, s * 96, -108, 104)
    box(m, 4, 19, 3, 1, 0xfff3df, s * 96, -108, 109).rotation.z = s * 0.56
    for (let j = 0; j < 7; j++)
      box(m, 6, 53, 6, 3, 0x371614, 128 * s, -103, 16 * j - 47)
  }
  plaque(m, '棉 花 糖', 129, 47, 0, -108, 101, '#ffe9b4', '#b61418')
  const shell = lathe(
    m,
    [
      [1, -61],
      [99, -61],
      [124, -54],
      [148, -43],
      [163, -27],
      [169, -7],
      [171, 27],
      [170, 36],
      [167, 39],
      [164, 37],
      [163, 32],
      [159, -6],
      [153, -24],
      [142, -37],
      [121, -48],
      [92, -53],
      [1, -53],
    ],
    Object.assign(brushed(0xe6e3dd, 0.36), { side: T.DoubleSide }),
    0,
    0,
    0,
    120,
  )
  for (let [y, r] of [
    [35, 169],
    [23, 170],
    [-1, 168],
    [-49, 136],
    [-51, 101],
    [-51, 71],
  ])
    ring(m, r, y === 35 ? 4 : 1.7, chrome, 0, y).rotation.x = PI / 2
  const head = group(m)
  for (let [y, r, h, col] of [
    [-41, 46, 19, 0x393028],
    [-20, 39, 23, chrome],
    [-4, 45, 11, 0x443633],
    [4, 43, 6, chrome],
    [8, 20, 7, 0x261915],
  ])
    cyl(head, r, h, col, 0, y)
  for (let j = 0; j < 22; j++) {
    let a = (j * TAU) / 22
    cyl(head, 2.8, 2, 0x302017, Math.sin(a) * 34, 8, Math.cos(a) * 34)
  }
  for (let y of [-8, -5, -2])
    ring(head, 45, 0.74, chrome, 0, y).rotation.x = PI / 2
  scatter(m, 640, new T.IcosahedronGeometry(1), mat(0xfff6ec, 0.61), (o) => {
    const a = R() * TAU,
      r = ran(52, 121)
    o.position.set(
      r * Math.cos(a),
      -51 + Math.max(0, r - 94) * 0.22,
      r * Math.sin(a),
    )
    o.scale.setScalar(ran(0.25, 1.08))
  })
  const jars = colors.map((col, i) => {
    const a = group(g, jarX(i), -202, 365)
    a.rotation.x = 0.43
    cyl(a, 41, 53, mat(0xf7dfba, 0.38), 0, 0, 0, 34)
    ring(a, 41, 3, chrome, 0, 26).rotation.x = PI / 2
    sphere(a, 38, rough(col, 0.7, 0.88), 0, 26).scale.y = 0.42
    scatter(a, 450, new T.IcosahedronGeometry(1), mat(0xffffff, 0.7), (o) => {
      const ang = R() * TAU,
        r = Math.sqrt(R()) * 37
      o.position.set(
        r * Math.sin(ang),
        26 + 16 * Math.sqrt(1 - (r / 38) ** 2),
        r * Math.cos(ang),
      )
      o.scale.setScalar(ran(0.35, 1.29))
      return R() < 0.19 ? 0xfff8f2 : col
    })
    plaque(a, names[i], 54, 21, 0, -2, 41, inks[i])
    const halo = ring(
      a,
      42,
      2.2,
      new T.MeshBasicMaterial({ color: 0xffdd8b }),
      0,
      27,
    )
    halo.rotation.x = PI / 2
    return { a, halo }
  })
  return { m, head, jars }
}
export function cotton({ g, hint, emit, reset }) {
  const { m, head, jars } = machine(g),
    stick = group(g)
  const sugar = spunSugar(stick),
    threads = feed(g, m, sugar.body),
    finish = confetti(g, sugar.body)
  const bamboo = cyl(stick, 2.45, 1, rough(0xe7b66e, 0.23, 0.53), 0, 0, 0, 3.25)
  const layers = []
  let flavour = -1,
    phase = 0,
    amount = 0,
    shown = 0,
    pour = 0,
    theta = 1.04,
    target = theta,
    held = false,
    lift = 0,
    bites = 0,
    bounce = 0,
    drive = 0,
    spin = 0,
    rotation = 0,
    lastDirection = 1
  function guide() {
    hint(
      [
        '01 选糖|点一罐喜欢的味道',
        '02 绕糖  ·  ' +
          Math.floor(amount * 100) +
          '%|绕到一半，点别的糖罐换色',
        '03 提棒|向上提，拉断最后一缕糖丝',
        bites
          ? '04 尝一口|点棉花糖，慢慢吃'
          : finish.full
            ? '04 彩糖撒好啦|点棉花糖，尝一口'
            : '04 撒糖|点罐子混搭，点棉花糖吃',
        '只剩竹签啦|点一下再选颜色',
      ][phase],
    )
  }
  guide()
  function choose(i) {
    if (i === flavour) return
    flavour = i
    phase = 1
    if (layers[layers.length - 1]?.at === amount) layers.pop()
    if (layers[layers.length - 1]?.flavour !== i)
      layers.push({ at: amount, flavour: i })
    sugar.layer(amount, colors[i])
    pour = 0
    fx('tick', 0.37)
    bump(6)
    guide()
  }
  const angle = (p) => Math.atan2((p.y - 24) * 1.57, p.x)
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  function roll(arc) {
    if (arc <= 0) return
    amount = cl(amount + arc / (TAU * 3.45))
    drive = cl(drive + 0.8 * arc)
    if (amount === 1) {
      phase = 2
      fx('bamboo', 0.36)
      bump(9)
    }
    guide()
  }
  return {
    down(p) {
      p.phase = phase
      if (phase < 2 && p.y < -145 && p.y > -252 && Math.abs(p.x) < 180) {
        p.jar = cl(Math.round(p.x / 72) + 2, 0, 4)
        choose(p.jar)
        return
      }
      if (phase === 1 && p.y > -147) {
        held = true
        p.last = angle(p)
      } else if (phase === 2) held = true
      else if (phase === 3 && !bites && lift > 0.55) {
        const id = finish.hit(p)
        if (id >= 0) {
          p.top = true
          finish.down(id)
        }
      }
    },
    move(p) {
      if (p.top) {
        finish.move(p)
        return
      }
      if (p.jar != null || phase !== p.phase || !held) return
      if (phase === 1 && dist(p, 0, 24) > 19) {
        const a = angle(p),
          delta = wrap(a - p.last)
        p.last = a
        target = a
        if (Math.abs(delta) > 0.001) lastDirection = Math.sign(delta)
        roll(Math.min(Math.abs(delta), 1, Math.hypot(p.dx, p.dy) * 0.029))
      } else if (phase === 2) lift = cl(p.my / 154)
    },
    up(p, cancel) {
      held = false
      if (p.top) {
        finish.up(cancel)
        return
      }
      if (cancel || p.jar != null || p.phase !== phase) return
      if (phase === 1 && p.path < 15 && p.y > -145) {
        target += 1.78
        lastDirection = 1
        roll(1.92)
      } else if (phase === 2 && (lift > 0.5 || p.d < 13)) {
        phase = 3
        fx('snap', 0.53)
        bump(9)
        guide()
      } else if (
        phase === 3 &&
        p.d < 17 &&
        !finish.busy &&
        Math.abs(p.x) < 136 &&
        p.y > -88 &&
        p.y < 219
      ) {
        bites++
        bounce = 1
        emit(p.x, p.y, colors[flavour], 10, 1.1, 51, 344)
        fx('melt', 0.82, ran(0.89, 1.12))
        if (bites === 5) {
          phase = 4
          endMeal('sugarFinish')
        }
        guide()
      } else if (phase === 4 && p.d < 15) reset()
    },
    tick(dt, t) {
      const prev = pour
      pour = cl(pour + (phase ? dt * 1.56 : 0))
      if (prev < 0.29 && pour >= 0.29) fx('sugar', 0.73)
      drive *= Math.exp(-dt * 3.55)
      if (drive < 0.005) drive = 0
      bed(
        'motor',
        phase && phase < 3 && (pour > 0.33 || amount > 0)
          ? (0.31 + 0.29 * drive) * (1 - lift * 0.68)
          : 0,
        0.92 + drive * 0.13 + amount * 0.046,
      )
      if (phase >= 3) lift = cl(lift + dt * 2.72)
      else if (!held) lift *= Math.exp(-11 * dt)
      bounce = cl(bounce - dt * 4.7)
      const progress = shown
      shown = mix(shown, amount, 1 - Math.exp(-dt * 11))
      if (amount - shown < 0.0006) shown = amount
      rotation +=
        dt * (phase < 3 ? 0.33 : 0.088) +
        (shown - progress) * TAU * 3.25 * lastDirection
      theta += wrap(target - theta) * (1 - Math.exp(-dt * 17))
      const raised = smooth(lift),
        twist = Math.sin(PI * pour),
        pre = smooth(pour * 1.8 + (layers.length > 1 || amount > 0 ? 1 : 0))
      m.position.set(0, 24 - 16 * pre - 369 * raised, 0)
      m.scale.setScalar(1 - 0.071 * pre)
      m.visible = lift < 1
      spin += dt * (phase ? 22 : 1)
      head.rotation.y = spin
      jars.forEach(({ a, halo }, i) => {
        const active = i === flavour,
          k = active ? twist : 0
        a.visible = raised < 1
        halo.visible = active && phase === 1
        a.position.set(
          mix(jarX(i), -36, k),
          -203 + (active ? 9 : 0) + 286 * k - 121 * raised,
          366,
        )
        a.scale.setScalar(0.745 + (active ? 0.04 : 0))
        a.rotation.z = -2.17 * k
      })
      if (pour > 0.33 && pour < 0.63 && phase < 3)
        emit(-5, 70 + twist * 8, colors[flavour], 7, 1.42, 21, 330)
      const x = Math.cos(theta) * (99 - 44 * shown)
      const y = 40 + Math.sin(theta) * (55 - 24 * shown) + 50 * shown
      stick.visible =
        phase > 0 && (pour > 0.43 || layers.length > 1 || amount > 0)
      stick.position.set(
        mix(x, 0, raised),
        mix(y, 56, raised) + Math.sin(PI * lift) * 45 + bounce * 12,
        223,
      )
      stick.rotation.z =
        mix(0.07 + 0.34 * Math.cos(theta), -0.058, raised) + bounce * 0.13
      const bottom =
        31 * (1 - shown) -
        7 * bites -
        (24 + 98 * shown ** 0.78) * (1 - 0.154 * bites)
      const top = phase === 4 ? 51 : mix(35, bottom + 11, smooth(shown / 0.14))
      const base = phase === 4 ? -178 : -213
      bamboo.scale.y = top - base
      bamboo.position.y = (top + base) / 2
      sugar.tick(shown, rotation, bites, bounce)
      threads(
        t,
        shown,
        rotation,
        phase === 0 ? 0 : Math.max(pour, amount > 0 ? 0.84 : 0),
        lift,
        drive,
        colors[flavour],
      )
      const full = finish.full
      finish.tick(dt, t, phase >= 3 ? smooth((raised - 0.5) * 2) : 0, bites)
      if (!full && finish.full) guide()
    },
    guides(mark, idle) {
      // Show the gesture once. During winding, leave the sugar unobstructed.
      if (!idle && !(phase === 1 && amount === 0) && phase !== 2) return
      if (phase === 0) mark(world(jars[2].a, 0, 30))
      else if (phase === 1 && pour === 1) {
        mark(world(g, 0, 24), 'wind')
        if (amount > 0.25 && amount < 0.86 && layers.length === 1) {
          mark(world(jars[(flavour + 2) % jars.length].a, 0, 30))
        }
      } else if (phase === 2) mark(world(stick, 0, -125), 'lift')
      else if (phase === 3 && lift === 1 && !finish.busy) {
        if (!bites) finish.guideJar(mark)
        mark(world(sugar.body))
      } else if (phase === 4) mark(world(stick, 0, -73))
    },
    get still() {
      return true
    },
    state: () => ({
      phase,
      flavour,
      amount,
      bites,
      lift,
      layers,
      shown,
      toppings: finish.count,
      byJar: finish.counts,
      sprinkling: finish.busy,
    }),
  }
}
