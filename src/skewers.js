import { bed, endMeal } from './audio.js'
import {
  T,
  PI,
  TAU,
  R,
  ran,
  cl,
  mix,
  smooth,
  brushed,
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
import { service } from './serving.js'
import { plaque, rod, wire, pan, smoke } from './shop.js'

import {
  skewersForSale,
  names,
  flavours,
  hues,
  bits,
  timber,
} from './skewerFood.js'
function stove(g) {
  const a = group(g, 0, 87),
    silver = brushed(0xeadecd, 0.25)
  a.rotation.set(-0.78, 0, 0.045)
  box(a, 341, 197, 85, 11, rough(0xb72d19, 0.21, 0.41, 0.42), 0, 0, -45)
  for (let i of [-1, 1]) {
    box(a, 18, 167, 55, 7, 0x342622, 165 * i, 0, -53)
    for (let j of [-1, 1]) {
      disk(a, 10, 18, 0x181310, i * 131, j * 75, -93)
    }
    for (const x of [15, 157])
      disk(a, 2.6, 2, silver, i * x, -99, -13).rotation.x = PI / 2
    for (let j = -2; j <= 2; j++)
      box(a, 2.8, 2, 22, 1, 0x341517, j * 6, -99, -43)
    const knob = group(a, i * 127, -102, -42)
    knob.rotation.x = PI / 2
    disk(knob, 15, 8, silver)
    disk(knob, 12, 14, 0x271816)
    for (let j = -4; j <= 4; j++) {
      const r = j * 0.54
      box(
        knob,
        1.4,
        j === 0 ? 5 : 3,
        0.8,
        0.25,
        0xffe1af,
        20 * Math.sin(r),
        20 * Math.cos(r),
        1,
      ).rotation.z = -r
    }
    box(knob, 3, 19, 3, 1, 0xffddb2, 0, 0, 8).rotation.z = -0.5
  }
  const baths = [-1, 1].map((s) => {
    const pot = group(a, 83 * s, 0)
    pan(pot, 156, 190, 45)
    const soup = s > 0
    const pool = ctx(256)
    const tint = pool.createRadialGradient(94, 108, 10, 127, 120, 174)
    tint.addColorStop(0, soup ? '#b34d15' : '#fdb339')
    tint.addColorStop(0.72, soup ? '#722005' : '#bf6204')
    tint.addColorStop(1, soup ? '#501005' : '#703603')
    stripe(pool, 0, 0, 256, 256, tint)
    for (let n = 0; n < 640; n++)
      dot(
        pool,
        R() * 256,
        R() * 256,
        ran(0.28, 1.7),
        R() < 0.63 ? '#722b0855' : '#ffde9874',
      )
    grain(pool, 8)
    box(
      pot,
      150,
      184,
      26,
      5,
      mat(0xffffff, 0.26, 0.13, { map: tex(pool) }),
      0,
      0,
      19,
    )
    plaque(
      a,
      soup ? '关 东 煮' : '香 酥 炸',
      80,
      31,
      69 * s,
      -101,
      -45,
      soup ? '#47251e' : '#f7c74c',
      soup ? '#ffe8c0' : '#742201',
    ).rotation.x = PI / 2
    if (soup) {
      const floating = group(pot)
      for (let i = 0; i < 6; i++) {
        const x = i % 2 ? 51 : -51,
          y = -59 + 59 * (i % 3)
        if (i % 3 === 0) {
          disk(floating, 17, 8, rough(0xf7d595, 0.23, 0.27), x, y, 32)
          for (let r of [6, 13]) ring(floating, r, 0.5, 0xeebb76, x, y, 36)
        } else if (i % 3 === 1) {
          box(
            floating,
            23,
            31,
            11,
            4,
            rough(0xe3a24f, 0.47, 0.36),
            x,
            y,
            31,
          ).rotation.z = 0.31
        } else {
          const roll = ring(
            floating,
            11,
            6.9,
            rough(0xe9a34d, 0.52, 0.29),
            x,
            y,
            32,
          )
          deform(roll, (x, y, z) => [x, y * 0.91, z + 0.64 * Math.sin(x * 0.6)])
          ring(floating, 8, 2, 0xf9ca76, x, y, 37)
        }
      }
      scatter(
        pot,
        62,
        new T.TorusGeometry(2.5, 0.83, 4, 8),
        mat(0x7e951c, 0.26),
        (o) => {
          o.position.set(ran(-68, 68), ran(-83, 83), 35)
          o.rotation.set(ran(-0.48, 0.48), ran(-0.48, 0.48), ran(0, PI))
          o.scale.set(ran(0.52, 1.13), ran(0.8, 1.39), 1)
          return R() < 0.58 ? 0xa4c84f : 0xfffb9b
        },
      )
    } else {
      for (let j = 0; j < 12; j++)
        box(pot, 1.3, 168, 2, 0.53, 0x9e5510, -66 + j * 12, 0, 31.5)
      for (let j = 0; j < 7; j++)
        box(pot, 141, 1.1, 2, 0.48, 0xad580d, 0, -76 + 25 * j, 31.6)
    }
    const surge = ring(
      pot,
      1,
      0.038,
      mat(soup ? 0xffcc73 : 0xffef96, 0.13, 0.24, {
        transparent: true,
        depthWrite: false,
      }),
      0,
      0,
      35,
    )
    let impact = 1
    const surface = sheet(
      pot,
      149,
      182,
      mat(soup ? 0x9e3907 : 0xe19012, 0.13, 0.19, {
        transparent: true,
        opacity: 0.39,
        depthWrite: false,
      }),
      0,
      0,
      33.5,
      30,
      32,
    )
    const oil = scatter(
      pot,
      soup ? 72 : 26,
      new T.TorusGeometry(1, 0.14, 5, 14),
      mat(0xffb344, 0.14, 0.21, { transparent: true, opacity: 0.51 }),
      (o) => {
        o.position.set(ran(-68, 68), ran(-86, 86), 34.4)
        o.scale.setScalar(ran(0.74, 4.6))
      },
    )
    const bubbles = scatter(
      pot,
      230,
      new T.SphereGeometry(1, 7, 6),
      mat(soup ? 0xffd78c : 0xffefa5, 0.14, 0.26, {
        transparent: true,
        opacity: 0.67,
      }),
      () => {},
    )
    const q = new T.Object3D(),
      seeds = Array.from({ length: 230 }, () => [
        ran(-71, 71),
        ran(-89, 89),
        ran(0.6, 3.9),
        ran(0.6, 3),
      ])
    return (t, hot, dt, splash) => {
      if (splash) impact = 0
      impact = cl(impact + dt * 2.14)
      surge.visible = impact < 1
      surge.scale.setScalar(3 + 65 * impact)
      surge.material.opacity = 0.81 * (1 - impact)
      deform(surface, (x, y) => [
        x,
        y,
        (hot ? 0.88 : 0.32) *
          (Math.sin(0.23 * x + 3 * t + 0.44 * Math.cos(y * 0.25)) +
            Math.cos(y * 0.26 + t * 5) +
            Math.sin(0.42 * (x + y) + 7 * t)),
      ])
      oil.position.x = Math.cos(t * 1.4) * 2
      oil.position.y = Math.sin(t * 2) * 2
      let count = (bubbles.count = hot ? 230 : soup ? 44 : 18)
      for (let j = 0; j < count; j++) {
        const [x, y, r, speed] = seeds[j],
          age = (t * speed * (hot ? 1.8 : 0.74) + j * 0.314) % 1
        q.position.set(x, y, 32 + age ** 6 * (hot ? 12 : 3))
        q.scale.setScalar(r * Math.sin(PI * age))
        q.updateMatrix()
        bubbles.setMatrixAt(j, q.matrix)
      }
      bubbles.instanceMatrix.needsUpdate = true
    }
  })
  const steam = smoke(g, 14)
  const vapor = smoke(g, 9)
  return (t, active, dt, splashes) => {
    baths.forEach((fn, i) => fn(t, active[i], dt, splashes[i]))
    steam(t, 87, 142, 76, 56, active[1] ? 0.36 : 0.15)
    vapor(t, -85, 127, 83, 51, active[0] ? 0.15 : 0.014)
  }
}
function counter(g) {
  const a = group(g, 0, -146, 2)
  a.rotation.x = -0.34
  const m = timber(0xab6336),
    panel = timber(0xbb7746)
  for (let j = 0; j < 6; j++) {
    box(a, 334, 31, 9, 2, j % 2 ? m : panel, 0, 75 - 31 * j)
  }
  for (let x of [-1, 1]) box(a, 11, 198, 24, 3, m, 166 * x, 0, 2)
  for (let y of [-1, 1]) box(a, 339, 8, 22, 3, m, 0, 95 * y, 2)
  box(a, 320, 10, 13, 3, panel, 0, -71, 9)
  for (let x of [-166, 166])
    for (let y of [-77, 77]) disk(a, 2.7, 2, 0x51321b, x, y, 14)
  return Array.from({ length: 5 }, (_, i) =>
    shade(a, (i - 2) * 63, -5, 61, 161, 7, 0.42),
  )
}
export function skewers({ g, hint, emit, reset }) {
  const stalls = group(g),
    heat = stove(stalls),
    shadows = counter(stalls)
  const sticks = skewersForSale(g)
  const brothTone = new T.Color(0xe29a54),
    fryTone = new T.Color(0xb14d12)
  let selected = 0
  const seasoning = Array(5).fill(-1),
    layers = sticks.map(() => []),
    strokes = sticks.map(() => [0, 0, 0]),
    rack = group(g, 0, -166, 202)
  const pots = flavours.map((name, i) => {
    const pot = group(rack, 115 * (i - 1), 0, 0)
    const b = group(pot)
    b.rotation.x = 0.8
    const porcelain = rough(0xffefd6, 0.085, 0.3)
    lathe(
      b,
      [
        [0, -26],
        [30, -26],
        [36, -23],
        [45, 10],
        [46, 19],
        [42, 19],
        [39, 11],
        [0, 7],
      ],
      porcelain,
    )
    ring(b, 44, 2.2, porcelain, 0, 19).rotation.x = PI / 2
    ring(b, 44, 1.1, 0x24467c, 0, 8).rotation.x = PI / 2
    cyl(
      b,
      42,
      4,
      rough(hues[i], i === 2 ? 0.95 : 0.12, i === 2 ? 0.79 : 0.19),
      0,
      13,
    )
    scatter(
      b,
      [90, 280, 950][i],
      new T.IcosahedronGeometry(1),
      mat(0xffffff, i === 2 ? 0.7 : 0.3),
      (q, n) => {
        const a = R() * TAU,
          r = Math.sqrt(R()) * 40
        q.position.set(
          r * Math.sin(a),
          15 + R() * (i === 2 ? 8 * (1 - r / 42) : 1),
          r * Math.cos(a),
        )
        q.rotation.set(R(), a, R())
        q.scale.set(ran(0.5, 1.6), 1, ran(1, i === 1 ? 3.4 : 2.3))
        return bits[i][n % 3]
      },
    )
    const glow = ring(
      b,
      48,
      1.8,
      new T.MeshBasicMaterial({ color: 0xffcb64 }),
      0,
      20,
    )
    glow.rotation.x = PI / 2
    plaque(pot, name, 88, 29, 0, -49, 49, ['#992510', '#84521b', '#703928'][i])
    return { pot, glow }
  })
  const bristles = mat(hues[0], 0.32)
  const brush = group(g)
  const ferrule = brushed(0xc7bdad, 0.32)
  const handle = box(brush, 23, 103, 11, 5, timber(0xae5128, true), 0, 71)
  deform(handle, (x, y, z) => [
    x * (1 + 0.2 * Math.cos(y * 0.065 + 0.36)),
    y,
    z,
  ])
  disk(brush, 3.7, 1, 0x281103, 0, 112, 5.4)
  ring(brush, 3.8, 0.62, ferrule, 0, 112, 6)
  box(brush, 43, 23, 14, 3, ferrule, 0, 22)
  for (let i of [-1, 1]) {
    disk(brush, 2.2, 2, 0x6b594d, 14 * i, 23, 7)
    box(brush, 41, 1.4, 1.4, 0.6, ferrule, 0, 22 + 8 * i, 7)
  }
  for (let i = 0; i < 20; i++)
    box(brush, 2.12, ran(28, 37), 9, 1, bristles, i * 2.03 - 19.3, 1)
  const meter = group(g, 0, 212, 161)
  box(meter, 246, 12, 4, 3, 0x69412a)
  box(meter, 73, 11, 5, 3, 0xffbe47, 26, 0, 1)
  for (let i = -10; i <= 10; i++)
    box(meter, 1, i % 5 ? 4 : 7, 1, 0.4, 0xfce1a4, i * 11.7, -3, 3)
  const needle = box(meter, 6, 25, 6, 2, 0xfff4da, 0, 0, 6)
  const target = vec(-105, -120, 270)
  const serve = service(g, sticks, emit)
  const broth = serve.broth
  const dipped = new Map(),
    coated = new Set(),
    eaten = [0, 0, 0, 0, 0]
  let phase = 0,
    temp = 0,
    pack = 0,
    drag = -1,
    done = 0,
    flash = false
  const hot = [false, false],
    splash = [false, false]
  let drain = 0,
    stroke = 0
  function servingHint() {
    if (pack < 1) return '04 装杯  ·  ' + serve.drops + '/5|小心烫，马上就好'
    if (broth.step === 'scooping')
      return broth.level > 0 ? '05 浇上热汤|小心烫呀' : '05 舀一勺高汤|马上就好'
    if (serve.picked >= 0) {
      const i = serve.picked
      return (
        names[i] +
        ' · ' +
        layers[i].map((v) => flavours[v]).join('＋') +
        '|' +
        (serve.removing ? '吃完啦' : serve.ready ? '点一下吃一口' : '提起竹签')
      )
    }
    if (done === 5)
      return broth.step === 'drinking'
        ? '咕嘟咕嘟|暖到肚子里了'
        : '最后一口汤|点纸杯，趁热喝'
    return (
      '05 趁热吃  ·  ' +
      (5 - done) +
      ' 串|' +
      (broth.step === 'available' ? '点竹签开吃，点汤勺加汤' : '点竹签，挑一串')
    )
  }
  function guide() {
    hint(
      [
        '01 全部下锅  ·  ' + dipped.size + '/5|拖进左油锅或右汤锅',
        flash ? '02 趁热出锅|点一下，整批捞起' : '02 一起炸煮|等火候进入金色区',
        '03 抹料  ·  ' + coated.size + '/5|点碗换料，同一串能叠刷',
        servingHint(),
        (broth.step === 'empty' ? '喝光啦' : '吃光啦') + '|点一下，再来一杯',
      ][phase],
    )
  }
  guide()
  function put(i, s) {
    if (i < 0 || i > 4 || dipped.has(i)) return
    dipped.set(i, s)
    const st = sticks[i]
    st.entry = 0
    st.origin = st.o.position.clone()
    st.start = st.o.rotation.x
    fx('bamboo', 0.39, 1.05, 60, s ? 0.33 : -0.33)
    bump()
    if (dipped.size === 5) phase = 1
    guide()
  }
  function lift() {
    phase = 2
    for (const st of sticks) st.exit = st.o.position.clone()
    fx('drain', 0.81)
    bump()
    guide()
  }
  function paint(x, y) {
    if (y < -75) return
    target.set(x, y, 270)
    if (y < -4 || y > 149) return
    const i = Math.round(x / 64) + 2
    if (i < 0 || i > 4 || layers[i].includes(selected)) return
    seasoning[i] = selected
    layers[i].push(selected)
    stroke = 1
    for (const { coatings } of sticks[i].foods) {
      const next = coatings[selected]
      if (next.sauce) next.sauce.position.z = (layers[i].length - 1) * 0.94
      next.crumbs.position.z = (layers[i].length - 1) * 0.38
    }
    coated.add(i)
    // Lock the batch on the first coat of the last bare skewer.
    if (coated.size === sticks.length) phase = 3
    fx(
      selected === 2 ? 'season' : 'glaze',
      selected === 2 ? 0.65 : 1.15,
      ran(0.9, 1.16),
      40,
      (i - 2) * 0.183,
    )
    bump()

    guide()
  }
  return {
    down(p) {
      p.phase = phase
      if (!phase && p.y < -25) {
        const i = Math.round(p.x / 63) + 2
        if (sticks[i] && !dipped.has(i)) {
          drag = i
          p.grip = sticks[i].o.position.y - p.y
          fx('bamboo', 0.47, 1.14)
        }
      }
      if (phase === 2) {
        if (p.y < -102 && p.y > -252 && Math.abs(p.x) < 174) {
          selected = cl(Math.round(p.x / 115) + 1, 0, 2)
          target.set((selected - 1) * 115, -141, 286)
          bristles.color.setHex(hues[selected])
          fx('dish', 0.4)
          bump()
        } else paint(p.x, p.y)
      }
    },
    move(p) {
      if (p.phase !== phase) return
      if (drag >= 0) {
        const o = sticks[drag].o
        o.position.set(p.x, cl(p.y + p.grip * 0.72, -129, 153), 172)
        o.rotation.x = -0.13
        o.rotation.z = cl(-p.dx * 0.004, -0.19, 0.19)
      }
      if (phase === 2) {
        const steps = Math.ceil(Math.hypot(p.dx, p.dy) / 18)
        for (let j = 1; j <= steps && phase === 2; j++)
          paint(p.x - p.dx * (1 - j / steps), p.y - p.dy * (1 - j / steps))
      }
    },
    up(p, cancel) {
      const i = drag
      drag = -1
      if (cancel || p.phase !== phase) return
      if (!phase) {
        if (i >= 0 && (p.y > 0 || p.d < 18))
          put(i, p.d < 18 ? i % 2 : +(p.x > 0))
        else if (p.y > 0 && p.d < 18)
          put(
            sticks.findIndex((_, j) => !dipped.has(j)),
            +(p.x > 0),
          )
      } else if (phase === 1 && flash) lift()
      else if (phase === 3 && pack === 1 && broth.ready) {
        if (serve.picked < 0 && p.path < 30) {
          if (done === 5) serve.drink(p.x, p.y)
          else if (broth.onLadle(p.x, p.y)) broth.scoop()
          else serve.pick(p.x, p.y, eaten)
          guide()
        } else if (serve.ready && p.path < 32) {
          const j = serve.picked
          eaten[j]++
          serve.bite(j, 3 - eaten[j], !dipped.get(j))
          if (eaten[j] === 3) done++
          guide()
        }
      } else if (phase === 4) reset()
    },
    tick(dt, t) {
      const move = dt ? cl(dt * 12) : 1
      if (phase === 1) {
        temp = cl(temp + dt / 4.6)
        if (temp >= 0.45 && !flash) {
          flash = true
          fx('dish', 0.38)
          bump()
          guide()
        }

        if (temp === 1) lift()
      }
      const away = phase >= 2
      bed(
        'fryLoop',
        !away && hot[0] ? (phase === 1 ? 0.63 : 0.37) : 0,
        1,
        -0.38,
      )
      bed(
        'brothLoop',
        !away && hot[1] ? (phase === 1 ? 0.83 : 0.53) : 0,
        1,
        0.38,
      )
      if (away) drain = cl(drain + dt * 1.55)
      stroke = cl(stroke - dt * 4.2)
      meter.visible = phase === 1
      needle.position.x = 236 * (temp - 0.5)
      stalls.position.y = -660 * smooth((drain - 0.16) / 0.84)
      stalls.visible = drain < 1
      if (stalls.visible) heat(t, hot, dt, splash)
      splash.fill(false)
      brush.visible = rack.visible = phase === 2 || (phase === 3 && pack < 0.18)
      rack.position.y =
        -166 - 305 * (1 - smooth((drain - 0.23) / 0.77) + smooth(pack / 0.18))
      pots.forEach(({ pot, glow }, i) => {
        glow.visible = i === selected
        pot.position.y = mix(pot.position.y, i === selected ? 9 : 0, move)
      })
      const strokePose = target.clone()
      strokePose.y -= 220 * (1 - smooth(drain) + smooth(pack / 0.18))
      brush.position.lerp(strokePose, move)
      brush.rotation.z = mix(
        brush.rotation.z,
        (target.x > 60 ? 0.58 : -0.58) + Math.sin(stroke * PI) * 0.13,
        move,
      )
      brush.rotation.x = 0.19 * Math.sin(stroke * PI)
      brush.scale.y = 1 - 0.06 * Math.sin(stroke * PI)
      if (phase >= 3) {
        const was = serve.picked,
          ready = serve.ready,
          drops = serve.drops,
          brothStatus = broth.step,
          filled = broth.level > 0,
          prev = pack
        // Leave the final brush stroke visible for its natural duration.
        if (!stroke && dt > 0) {
          if (pack === 0) serve.begin()
          pack = serve.tick(dt, t, eaten)
        }
        if (phase === 3 && done === 5 && serve.picked < 0) {
          if (broth.step === 'empty') phase = 4
          else if (broth.step === 'available') {
            phase = 4
            endMeal('skewerFinish')
          }
        }
        if (
          broth.step !== brothStatus ||
          filled !== broth.level > 0 ||
          serve.picked !== was ||
          ready !== serve.ready ||
          drops !== serve.drops ||
          (prev < 1 && pack === 1)
        )
          guide()
      }
      sticks.forEach(({ o, foods }, i) => {
        const inPot = dipped.has(i),
          s = dipped.get(i),
          k = i - 2
        shadows[i].visible = !inPot && drag !== i
        if (drag === i) return
        if (phase < 3) {
          const set = [...dipped.keys()].filter((j) => dipped.get(j) === s)
          const rank = set.indexOf(i),
            num = set.length
          const x =
            (s ? 83 : -83) +
            (rank - (num - 1) / 2) * Math.min(42, 118 / Math.max(1, num - 1))
          const st = sticks[i],
            tight = num > 3 ? 0.65 : 0.8
          const pot = vec(
            x,
            88 + (rank % 2) * 6 + Math.sin(6 * t + i) * 1.15,
            56 - (rank % 2) * 4 + 1.1 * Math.cos(t * 6 + i),
          )
          if (away) {
            const up = smooth((drain - 0.032 * i) / 0.86)
            o.position.copy(st.exit).lerp(vec(64 * k, 45, 176), up)
            o.position.y += Math.sin(PI * up) * 63
            o.rotation.set(
              mix(-0.995, 0.015, up),
              0,
              k * 0.091 * Math.sin(PI * up),
            )
            o.scale.setScalar(mix(tight, 1.15, up))
            if (up > 0.19 && !st.drained) {
              st.drained = true
              emit(
                o.position.x,
                o.position.y - 24,
                s ? 0xc87127 : 0xffb438,
                4,
                1.33,
                51,
                136,
              )
            }
          } else if (inPot) {
            const before = st.entry
            st.entry = cl(st.entry + dt * 2.9)
            const u = st.entry
            if (before < 0.76 && u >= 0.76) {
              hot[s] = splash[s] = true
              fx(s ? 'soupDrop' : 'oilDrop', 0.72, 1, 65, s ? 0.34 : -0.34)
              emit(x, pot.y + 7, s ? 0xc8762c : 0xffca46, 9, 1.32, 77, 111)
            }
            if (before < 1) {
              o.position.copy(st.origin).lerp(pot, smooth(u))
              o.position.y += Math.sin(PI * u) * 38
              o.position.z += Math.sin(PI * u) * 87
              o.rotation.x = mix(st.start, -0.995, smooth(u))
            } else o.position.lerp(pot, move)
            o.rotation.z = mix(o.rotation.z, Math.cos(t * 3 + i) * 0.021, move)
            o.scale.setScalar(mix(o.scale.x, tight, move))
          } else {
            o.position.lerp(vec(k * 63, -123, 18), move)
            o.rotation.set(-0.34, 0, 0.019 * Math.sin(i * 4))
            o.scale.setScalar(0.84)
          }
        }
        for (const f of layers[i]) strokes[i][f] = cl(strokes[i][f] + dt * 4.25)
        foods.forEach(({ part, mat1, coatings }, j) => {
          if (phase < 3) part.visible = true
          mat1.color
            .setHex(0xffffff)
            .lerp(s ? brothTone : fryTone, temp * (s ? 0.46 : 0.67))
          mat1.roughness = inPot ? (s ? 0.245 : 0.265) : 0.39
          for (const f of layers[i]) {
            const u = smooth(strokes[i][f] * 1.43 - j * 0.21)
            const { sauce, crumbs, count } = coatings[f]
            crumbs.visible = true
            crumbs.count = Math.floor(u * count)
            if (sauce) {
              sauce.visible = true
              sauce.geometry.setDrawRange(0, Math.floor(u * 58) * 54)
            }
          }
        })
      })
    },
    guides(mark, idle) {
      // The golden cooking window closes before the idle timer expires.
      const liftNow = phase === 1 && flash
      const lastSip = phase === 3 && done === 5
      if (!idle && !liftNow && !lastSip) return
      if (!phase) {
        const stick = sticks.find((_, i) => !dipped.has(i))
        if (stick) mark(world(stick.o, 0, 29), 'slide')
      } else if (phase === 1 && flash) {
        mark(world(sticks[2].o, 0, -35))
      } else if (phase === 2 && drain === 1) {
        const stick = sticks.find((_, i) => !coated.has(i))
        if (stick) mark(world(stick.o, 0, 25), 'slide')
        if (!coated.size)
          mark(world(pots[(selected + 1) % pots.length].pot, 0, 10))
      } else if (phase === 3 && pack === 1 && broth.ready) {
        const i = serve.picked
        if (i >= 0) {
          if (serve.ready) mark(world(sticks[i].foods[2 - eaten[i]].part))
        } else if (done === 5) mark(serve.cupCenter())
        else {
          const next = eaten.findIndex((n) => n < 3)
          mark(world(sticks[next].o, 0, -109))
          if (broth.step === 'available') mark(broth.ladleCenter())
        }
      } else if (phase === 4) mark(serve.cupCenter())
    },
    get still() {
      return phase === 2 || phase === 3
    },
    state: () => ({
      phase,
      temp,
      pack,
      done,
      count: dipped.size,
      season: coated.size,
      handles: serve.handles(),
      picked: serve.picked,
      ready: serve.ready,
      eaten,
      drops: serve.drops,
      seasoning,
      layers,
      soup: broth.step,
      level: broth.level,
      selected,
    }),
  }
}
