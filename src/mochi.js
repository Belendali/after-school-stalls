import {
  T,
  vec,
  world,
  local,
  group,
  cyl,
  rough,
  cl,
  mix,
  smooth,
  ran,
  dist,
  fx,
  bump,
  scatter,
  mat,
} from './kit.js'

const Z = vec(0, 0, 1),
  Y = vec(0, 1, 0),
  maxCount = 4
const point = (o) => {
  const p = world(o)
  return [p.x, p.y]
}
function gap(p, a, b) {
  const x = b[0] - a[0],
    y = b[1] - a[1]
  const t = cl(((p.x - a[0]) * x + (p.y - a[1]) * y) / (x * x + y * y || 1))
  return dist(p, a[0] + t * x, a[1] + t * y)
}
function toothpick(tray, side) {
  const root = group(tray),
    wood = rough(0xeac382, 0.18, 0.56)
  root.visible = false
  cyl(root, 1.66, 179, wood, 0, 89.5, 0, 1.53, 12)
  cyl(root, 1.53, 17, wood, 0, -8.5, 0, 0.08, 12)
  cyl(root, 0.17, 13, wood, 0, 185.5, 0, 1.66, 12)
  const tip = group(root, 0, 0, 0),
    handle = group(root, 0, 151, 0),
    end = group(root, 0, 192, 0)
  return {
    root,
    tip,
    handle,
    side,
    anchor: null,
    ends(full = false) {
      return [point(tip), point(full ? end : handle)]
    },
  }
}

// Loose crumbs scatter outward at each landing and along the moving skewer.
function looseCrumbs(tray) {
  const plume = scatter(
    tray,
    144,
    new T.IcosahedronGeometry(1),
    mat(0xffffff, 0.9),
    (_, i) => (i % 4 === 0 ? 0x914619 : i % 3 === 1 ? 0xf6ce8c : 0xe8a057),
  )
  plume.count = 0
  const grains = [],
    o = new T.Object3D()
  function toss(p, n, k = 1) {
    for (let i = 0; i < n && grains.length < 144; i++) {
      const a = ran(-Math.PI, Math.PI),
        dx = Math.cos(a),
        dy = Math.sin(a)
      grains.push({
        x: p.x + dx * 14,
        y: p.y + dy * 13,
        z: ran(0.5, 5),
        vx: dx * ran(29, 69),
        vy: dy * ran(36, 78),
        vz: ran(50, 128) * k,
        r: ran(0.49, 1.52),
      })
    }
  }
  function tick(dt) {
    if (!plume.count && !grains.length) return
    let n = 0
    for (let i = grains.length - 1; i >= 0; i--) {
      const p = grains[i]
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vz -= 545 * dt
      p.z += p.vz * dt
      if (p.z < 0 || Math.abs(p.x) > 131 || Math.abs(p.y) > 74) {
        grains.splice(i, 1)
        continue
      }
      o.position.set(p.x, p.y, p.z)
      o.scale.setScalar(p.r)
      o.rotation.y += 0.87
      o.updateMatrix()
      plume.setMatrixAt(n++, o.matrix)
    }
    plume.count = n
    plume.instanceMatrix.needsUpdate = true
  }
  return { toss, tick }
}

export function mochiTray(g, tray, pieces, emit, guide) {
  const picks = [toothpick(tray, -1), toothpick(tray, 1)]
  const grains = tray.userData.grains.instanceMatrix
  const initial = grains.array.slice()
  const threaded = [],
    crumbs = looseCrumbs(tray)
  const caramel = new T.Color(0xd88d37),
    peanuts = new T.Color(0xf9d88d)
  let picked,
    finger,
    wobble = 0,
    sway = 0,
    eaten = 0,
    bite = 0,
    shakes = 0
  let dip = 0,
    roll = 0,
    pass = 0,
    rub = 0,
    press = 0,
    dipping = false
  const drag = vec(),
    spit = vec(),
    axis = vec(),
    mid = vec()
  const resting = (q) => q.released && !q.thread && !q.eaten
  const project = (p) => g.worldToLocal(tray.localToWorld(p.clone()))
  function hint() {
    if (bite) return '好软糯|一串一起吃'
    if (!threaded.length)
      return (
        '还剩 ' +
        (pieces.length - eaten) +
        ' 粒  ·  点空处晃盒|点糍粑，串在同一根签上'
      )
    if (dipping) return '裹花生粉|拖动滚一滚，松手提起'
    const more = threaded.length < Math.min(maxCount, pieces.length - eaten)
    return (more ? '再点几粒串起来' : '串好啦') + '|按住签蘸粉，点这串吃'
  }
  // Reparent once, preserving the outgoing path of the skimmer.
  // From here on the floor, food and both picks share the same coordinates.
  function drop(q) {
    tray.attach(q.a)
    q.released = true
    q.k = 1.45 * q.size
    q.radius = q.k * 12.55
    q.floor = q.k * q.depth - 3.35
    q.fall = 0
    q.turn = ran(-4.1, 4.1)
    q.angle = 0
    q.extra = 0
    q.p = q.a.position
    const p = q.p
    const dx = ran(-89, 89) * 0.8 + q.bowl.x * 0.76,
      dy = ran(-49, 49) * 0.76 + q.bowl.y * 0.44
    p.x = cl(p.x, -114, 114)
    p.y = cl(p.y, -54, 54)
    const duration = Math.sqrt((2 * Math.max(1, p.z - q.floor)) / 1950)
    q.v.set(
      (dx - p.x) / (duration + 0.055),
      (dy - p.y) / (duration + 0.055),
      -20,
    )
    q.startQ = q.a.quaternion.clone()
    q.startScale = q.a.scale.x
  }
  function tapBox(p) {
    const side = p.x < 0 ? 1 : -1
    wobble = side
    sway = 0
    shakes++
    for (const q of pieces)
      if (resting(q)) {
        q.v.x += side * ran(83, 198)
        q.v.y += ran(-120, 120)
        q.turn += ran(-3, 3)
      }
    fx('foil', 0.52, 0.93)
    fx('powder', 0.46, 1.04)
    bump(6)
  }
  function before(dt) {
    sway += dt
    const rock = Math.sin(sway * 23) * wobble * Math.exp(-sway * 5.2)
    tray.position.x -= rock * 16
    tray.position.y += Math.abs(rock) * 4
    tray.rotation.z -= rock * 0.071
    tray.rotation.y += rock * 0.11
    tray.rotation.x += rock * 0.038
    if (!wobble) return
    if (sway > 1.25) wobble = 0
    for (let j = 12; j < grains.array.length; j += 16) {
      const x = initial[j]
      grains.array[j] = x + rock * (5 + Math.sin(j) * 3) * (1 - (x / 134) ** 4)
    }
    grains.needsUpdate = true
  }
  function collide(a, b, pinned = false) {
    const x = a.p.x - b.p.x,
      y = a.p.y - b.p.y
    const len = Math.hypot(x, y) || 0.0001
    const min = a.radius + b.radius
    if (len >= min || Math.abs(a.p.z - b.p.z) > min * 0.68) return
    const nx = x / len,
      ny = y / len
    const adjust = (min - len) * (pinned ? 1 : 0.5)
    a.p.x += nx * adjust
    a.p.y += ny * adjust
    if (!pinned) {
      b.p.x -= nx * adjust
      b.p.y -= ny * adjust
    }
    const speed = nx * (a.v.x - b.v.x) + ny * (a.v.y - b.v.y)
    if (speed < 0) {
      const impulse = -speed * (pinned ? 1 : 0.56)
      a.v.x += nx * impulse
      a.v.y += ny * impulse
      if (!pinned) {
        b.v.x -= nx * impulse
        b.v.y -= ny * impulse
      }
    }
  }
  function bounds(q) {
    const { p, v, radius: r } = q
    for (const [dim, edge] of [
      ['x', 133 - r],
      ['y', 74 - r],
    ]) {
      if (Math.abs(p[dim]) > edge) {
        p[dim] = cl(p[dim], -edge, edge)
        if (v[dim] * p[dim] > 0) v[dim] *= -0.23
      }
    }
  }
  function physics(dt) {
    const loose = pieces.filter(resting)
    const steps = Math.max(1, Math.ceil(dt * 105)),
      h = dt / steps
    for (let step = 0; step < steps; step++) {
      for (const q of loose) {
        const { p, v } = q
        q.fall += h
        if (!q.landed) v.z -= 1950 * h
        p.addScaledVector(v, h)
        if (p.z <= q.floor && !q.landed) {
          if (v.z < -235) {
            crumbs.toss(p, 13, 0.87)
            fx('soft', 0.52, ran(0.92, 1.17), 48, p.x * 0.003)
            v.z *= -0.106
            v.x *= 0.65
            v.y *= 0.65
          } else {
            v.z = 0
            q.landed = true
          }
          p.z = q.floor
        }
        if (q.landed) {
          v.multiplyScalar(Math.exp(-8.7 * h))
          q.turn *= Math.exp(-9 * h)
          if (v.lengthSq() < 0.06) v.setScalar(0)
        }
        q.angle += q.turn * h
      }
      for (let k = 0; k < 3; k++) {
        for (let j = 0; j < loose.length; j++) {
          const a = loose[j]
          for (let i = 0; i < j; i++) collide(a, loose[i])
          if (dip > 0.78) for (const b of threaded) collide(a, b, true)
          bounds(a)
        }
      }
    }
    for (const q of loose) {
      const u = smooth(q.fall / 0.36)
      q.a.scale.setScalar(mix(q.startScale, q.k, u))
      q.a.quaternion
        .setFromAxisAngle(Z, q.angle)
        .multiply(q.rest)
        .slerp(q.startQ, 1 - u)
    }
  }
  function thread(q, pick) {
    if (!q || q.eaten || q.thread || bite || threaded.length === maxCount)
      return
    if (!threaded.length) {
      picked = pick || picks.find((p) => p.anchor === q) || picks[1]
      roll = 0
      const s = picked.side
      spit.copy(q.p)
      axis.set(0.4 * s, 0.42, 0.81).normalize()
      mid.copy(q.p)
    }
    q.thread = true
    q.v.setScalar(0)
    q.from = q.p.clone()
    q.fromQ = q.a.quaternion.clone()
    q.progress = 0
    threaded.push(q)
    for (const p of picks) if (p.anchor === q) p.anchor = null
    fx('bamboo', 0.32, 1.12, 42, q.p.x * 0.002)
    fx('stretch', 0.34, 0.86)
    guide()
    bump(7)
  }
  function beginDip() {
    if (dipping || !finger || bite) return
    if (!threaded.length) thread(finger.anchor, finger.pick)
    if (!picked) return
    drag.set(0, 0, 0)
    rub = 0
    dipping = true
    fx('powder', 0.48)
    bump()
    guide()
  }
  function take() {
    if (!threaded.length || bite) return
    bite = 0.001
    guide()
  }
  function finish() {
    for (const q of threaded) {
      q.eaten = true
      q.thread = false
      q.a.visible = q.contact.visible = false
      eaten++
    }
    threaded.length = 0
    picked = null
    bite = 0
    dip = 0
    guide()
  }
  function down(p) {
    if (bite) return
    const food = pieces
      .filter((q) => !q.eaten)
      .map((q) => ({ q, d: dist(p, ...point(q.a)) }))
      .sort((a, b) => a.d - b.d)
    const hit = food[0]?.d < 20 ? food[0].q : null
    const stick = picks
      .filter((s) => s.root.visible)
      .map((s) => ({ s, d: gap(p, ...s.ends(true)) }))
      .sort((a, b) => a.d - b.d)[0]
    const chosen = hit?.thread ? picked : !hit && stick?.d < 18 ? stick.s : null
    finger = {
      hit,
      pick: chosen,
      anchor: chosen?.anchor,
      origin: local(tray, p),
    }
    press = 0
  }
  function move(p) {
    if (!finger || !finger.pick || (picked && picked !== finger.pick)) return
    if (p.d > 9) beginDip()
    if (dipping) drag.copy(local(tray, p)).sub(finger.origin)
  }
  function up(p, cancel) {
    const f = finger
    finger = null
    if (dipping) {
      if (!cancel && dip > 0.82)
        for (const q of threaded) crumbs.toss(q.p, 10, 1.32)
      dipping = false
      if (!cancel) fx('sieve', 0.31, 1.1)
      guide()
      return
    }
    if (cancel || !f || bite || p.d > 18) return
    if (picked && f.pick === picked) take()
    else if (f.hit) thread(f.hit)
    else if (f.anchor) thread(f.anchor, f.pick)
    else tapBox(p)
  }
  function held(dt) {
    if (finger?.pick && (!picked || finger.pick === picked)) {
      press += dt
      if (press > 0.26) beginDip()
    }
    if (!picked) return
    const s = picked.side
    const was = bite
    if (bite) bite = cl(bite + dt * 2.52)
    if (was && was < 0.52 && bite >= 0.52) {
      fx('chew', 0.91)
      const pos = project(mid)
      emit(pos.x, pos.y, 0xe8b466, 12, 1)
      bump(9)
    }
    dip = cl(dip + dt * (dipping ? 4.25 : -4.6))
    const d = smooth(dip)
    if (dipping) {
      rub += dt
      roll += dt * 4.4
    }
    const size = threaded.length,
      spacing = 36,
      half = ((size - 1) * spacing) / 2
    const front = threaded[size - 1]
    const feed = size > 1 ? 1 - smooth(front.progress) : 0
    const range = 100 - half
    const contactX =
      s *
      cl(
        s * (drag.x * 0.64 + Math.sin(rub * 4.6) * 16),
        -range,
        Math.min(range, 55),
      )
    // Pass the handle over the rim while the food stays in the powder.
    const rise = 20 / (134 - s * contactX)
    const contactY = cl(drag.y * 0.67 + Math.cos(rub * 5.4) * 15, -33, 34)
    const aim = vec(-s * 13, 108 + half * 0.34, 93).lerp(
      vec(contactX, contactY, 14),
      d,
    )
    const move = 1 - Math.exp(-dt * 16)
    mid.lerp(aim, move)
    axis
      .lerp(
        vec(0.685 * s, 0.68, 0.265).lerp(vec(0.98 * s, 0.173, rise), d),
        move,
      )
      .normalize()
    spit.copy(mid).addScaledVector(axis, -half + (feed * spacing) / 2)
    const lift = smooth(bite / 0.72)
    spit.y += lift * 115
    spit.z += lift * 83
    const vanish = 1 - smooth((bite - 0.42) / 0.52)
    if (dip > 0.84 && dipping) {
      fx('powder', 0.51, 0.93, 235, mid.x * 0.002)
      pass += dt
      for (const q of threaded) {
        q.extra = cl(q.extra + dt * 1.15)
        if (pass > 0.049) crumbs.toss(q.p, 3, 0.97)
      }
      if (pass > 0.049) pass = 0
      roll += cl(drag.x * 0.006, -0.55, 0.55) * dt
      for (let j = 12; j < initial.length; j += 16) {
        const x = grains.array[j],
          y = grains.array[j + 1]
        const diff = y - mid.y
        if (Math.abs(x - mid.x) < half + 24 && Math.abs(diff) < 20) {
          grains.array[j + 1] = cl(
            y + Math.sign(diff) * dt * (20 - Math.abs(diff)) * 3,
            -72,
            72,
          )
          grains.array[j + 2] =
            initial[j + 2] + Math.abs(Math.sin(rub * 11 + j)) * 3
        } else
          grains.array[j + 2] = mix(
            grains.array[j + 2],
            initial[j + 2],
            cl(dt * 11),
          )
      }
      grains.needsUpdate = true
    }
    for (let j = 0; j < size; j++) {
      const q = threaded[j]
      q.progress = cl(q.progress + dt * 4.7)
      const u = smooth(q.progress)
      q.p
        .copy(spit)
        .addScaledVector(
          axis,
          (size - 1 - j - (q === front ? 0 : feed)) * spacing,
        )
      q.p.z = mix(q.p.z, q.floor, d)
      q.p.lerp(q.from, 1 - u)
      if (size > 1) q.p.z += 22 * Math.sin(Math.PI * u)
      q.a.scale.setScalar(
        Math.max(0.001, q.k * (1 + 0.073 * u * (1 - d)) * vanish),
      )
      q.a.quaternion
        .setFromAxisAngle(axis, roll)
        .multiply(q.rest)
        .slerp(q.fromQ, 1 - u)
      q.coat.count = 540 + Math.floor(q.extra * 340)
      q.m.color.copy(caramel).lerp(peanuts, q.extra * 0.86)
    }
    picked.root.position.copy(size === 1 ? front.p : spit)
    picked.root.quaternion.setFromUnitVectors(Y, axis)
    picked.root.visible = true
    if (bite >= 1) finish()
  }
  function tick(dt, t, ready) {
    if (ready) held(dt)
    physics(dt)
    crumbs.tick(dt)
    for (const q of pieces) {
      if (!q.released || q.eaten) continue
      const height = Math.max(0, q.p.z - q.floor)
      q.contact.visible =
        height < 52 && Math.abs(q.p.x) < 130 && Math.abs(q.p.y) < 70
      if (q.contact.visible) {
        q.contact.position.set(q.p.x + 0.9, q.p.y - 1.7, 1.1)
        q.contact.material.opacity = 0.95 * Math.exp(-height * 0.088)
        q.contact.scale.setScalar(q.size * (1 + height * 0.01))
      }
    }
    for (const p of picks) {
      if (p === picked) continue
      p.root.visible = ready && eaten < pieces.length
      if (!p.root.visible) continue
      const s = p.side
      const loose = pieces
        .filter(resting)
        .sort((a, b) => s * (b.p.x - a.p.x) + 0.3 * (b.p.y - a.p.y))
      if (!p.anchor && !threaded.length)
        p.anchor = loose.find((q) => !picks.some((other) => other.anchor === q))
      if (p.anchor) {
        p.root.position.copy(p.anchor.p)
        p.root.quaternion.setFromUnitVectors(
          Y,
          vec(0.32 * s, 0.38, 0.865).normalize(),
        )
      } else {
        p.root.position.set(-s * 82, -s * 70, 32)
        p.root.quaternion.setFromUnitVectors(Y, vec(s, 0, 0))
      }
    }
  }
  return {
    hint,
    drop,
    down,
    move,
    up,
    before,
    tick,
    guides(mark) {
      if (bite || dipping || dip > 0.1 || threaded.some((q) => q.progress < 1))
        return
      if (picked) mark(world(picked.handle))
      if (threaded.length < maxCount) {
        const food = pieces.find(resting)
        if (food) mark(world(food.a))
      }
    },
    get finished() {
      return eaten === pieces.length
    },
    state: () => ({
      bites: eaten,
      hand: threaded.length ? pieces.indexOf(threaded[0]) : -1,
      threaded: threaded.map((q) => pieces.indexOf(q)),
      shakes,
      dip,
      dipping,
      bite,
      coating: threaded.map((q) => q.extra),
      handles: picks.map((p) => p.ends()[1]),
      handle: picked?.ends()[1],
      centers: pieces.map((q) => point(q.a)),
      seats: pieces.map((q) => [q.p.x, q.p.y, q.p.z - q.floor, q.radius]),
    }),
  }
}
