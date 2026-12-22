import {
  T,
  studio,
  group,
  dispose,
  particles,
  ctx,
  grain,
  cl,
  fx,
  local,
} from './kit.js'
import { wake, stop, mute } from './audio.js'
import { cart } from './cart.js'
import { cotton } from './cotton.js'
import { skewers } from './skewers.js'
const items = [
  ['花生糯米糍', 'Peanut Mochi', cart],
  ['棉花糖', 'Cotton Candy', cotton],
  ['炸串关东煮', 'Skewers & Oden', skewers],
]
const $ = (s) => document.querySelector(s),
  canvas = $('canvas'),
  stage = $('#stage'),
  hint = $('#hint'),
  tilt = $('#tilt')
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const c = ctx(200)
c.fillStyle = '#777'
c.fillRect(0, 0, 200, 200)
grain(c, 127)
document.body.style.setProperty('--grain', 'url(' + c.canvas.toDataURL() + ')')
let rend, scene
try {
  rend = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  scene = studio(rend)
} catch (e) {
  $('#msg').hidden = false
  $('#msg').textContent = '请用支持 WebGL 2 的浏览器打开。'
  throw e
}
const cam = new T.OrthographicCamera(-200, 200, 280, -280, 1, 2700)
cam.position.z = 1250
let current,
  index,
  previous = 0,
  active = new Map(),
  versions = [],
  enabled = false,
  tiltX = 0,
  tiltY = 0,
  shake = 0,
  lastSensor,
  scale,
  notice = 0
function resize() {
  const w = stage.clientWidth,
    h = stage.clientHeight
  scale = Math.min(w / 398, h / 554)
  cam.left = -w / (2 * scale)
  cam.right = -cam.left
  cam.top = h / (2 * scale)
  cam.bottom = -cam.top
  cam.updateProjectionMatrix()
  rend.setPixelRatio(Math.min(devicePixelRatio, 2.35, 1760 / Math.max(w, h)))
  rend.setSize(w, h, false)
}
new ResizeObserver(resize).observe(stage)
resize()
// Overlay positions share the orthographic camera's world-to-CSS scale.
// A cue is only requested by a stall while its matching action is available.
const dots = [...stage.querySelectorAll('.cue')]
const idleDelay = 5000
let nextDot = 0,
  quietUntil = 0,
  idleAt = 0
function clearGuides(wait = 800) {
  const now = performance.now()
  quietUntil = now + wait
  idleAt = now + idleDelay
  for (const dot of dots) dot.hidden = true
}
function mark({ x, y }, gesture) {
  const dot = dots[nextDot++]
  if (gesture && !reduce) {
    const age = current.t
    const cycle = Math.sin(age * 3.1)
    if (gesture === 'sweep') x += cycle * 53
    if (gesture === 'shake') x += cycle * 27
    if (gesture === 'wind') {
      x += Math.cos(age * 2.7) * 98
      y += Math.sin(age * 2.7) * 54
    }
    if (gesture === 'lift') y += 54 * (0.5 - 0.5 * Math.cos(age * 3))
    if (gesture === 'slide') y += cycle * 19
  }
  dot.style.transform = `translate3d(${(x * scale).toFixed(1)}px,${(-y * scale).toFixed(1)}px,0)`
  dot.hidden = false
}
function drawGuides(now) {
  nextDot = 0
  if (!active.size && !swipe && now >= quietUntil)
    current.game.guides(mark, now >= idleAt)
  for (let i = nextDot; i < dots.length; i++) dots[i].hidden = true
}
function showHint(s) {
  if (s && current) {
    current.message = s
    if (hint.dataset.msg !== s) {
      hint.dataset.msg = s
      let [a, b] = s.split('|')
      hint.textContent = b || a
      if (b) {
        let head = document.createElement('strong')
        head.textContent = a
        hint.prepend(head)
      }
    }
  }
}
function flash(s) {
  clearTimeout(notice)
  hint.textContent = s
  notice = setTimeout(() => {
    notice = 0
    showHint(current.message)
  }, 1900)
}
function switchTo(n, dir = 1, reset = false) {
  n = (n + items.length) % items.length
  for (const p of active.values()) current?.game.up?.(p, true)
  active.clear()
  stop()
  clearGuides(dir ? 370 : 200)
  clearTimeout(notice)
  notice = 0
  current?.shell.removeFromParent()
  if (reset && versions[n]) {
    dispose(versions[n].shell)
    versions[n] = null
  }
  index = n
  let [cn, en, init, canTilt] = items[n]
  $('#name').textContent = cn
  $('#number').innerHTML = '0' + (n + 1) + '<small>/ 03</small>'
  $('#en').textContent = en
  canvas.setAttribute('aria-label', cn)
  tilt.hidden =
    !canTilt ||
    !window.DeviceOrientationEvent ||
    !matchMedia('(pointer: coarse)').matches ||
    !window.isSecureContext
  if (!versions[n]) {
    const shell = group(scene),
      root = group(shell),
      dust = particles(root)
    current = versions[n] = {
      shell,
      root,
      dust,
      t: 0,
      hold: 0,
      message: '',
      game: null,
    }
    current.game = init({
      g: root,
      hint: showHint,
      emit: dust.emit,
      reset: () => switchTo(index, 1, true),
    })
    root.traverse((o) => {
      if (
        o.isMesh &&
        o.material?.isMeshStandardMaterial &&
        !o.material.transparent &&
        !o.isInstancedMesh
      ) {
        o.receiveShadow = true
        o.castShadow = o.geometry.type !== 'PlaneGeometry'
      }
    })
  } else {
    current = versions[n]
    scene.add(current.shell)
  }
  showHint(current.message)
  if (dir && !reduce)
    canvas.animate(
      [
        {
          opacity: 0.05,
          transform: 'translateX(' + dir * (reset ? 0 : 14) + '%) scale(.956)',
        },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 260, easing: 'cubic-bezier(.18,.8,.2,1)' },
    )
  current.hold = performance.now() + 330
  current.game.tick?.(0, current.t, { x: 0, y: 0, shake: 0, tilt: false })
  rend.render(scene, cam)
}
function step(now) {
  // Idle poses can run at half rate without affecting a live gesture.
  if (!active.size && now > current.hold && now - previous < 30) {
    requestAnimationFrame(step)
    return
  }
  const dt = Math.min(0.067, (now - previous) * 0.001)
  previous = now
  if (!document.hidden) {
    const a = current
    a.t += dt
    const idle = !a.game.still && !active.size && !reduce && now > a.hold
    a.shell.rotation.y +=
      ((idle ? Math.sin(a.t * 0.84) * 0.068 : 0) - a.shell.rotation.y) *
      Math.min(1, dt * 6)
    a.shell.rotation.x +=
      ((idle ? Math.sin(a.t * 1.25) * 0.029 : 0) - a.shell.rotation.x) *
      Math.min(1, dt * 6)
    a.game.tick?.(dt, a.t, { x: tiltX, y: tiltY, tilt: enabled, shake })
    shake *= Math.exp(-10 * dt)
    a.dust.tick(dt)
    rend.render(scene, cam)
    drawGuides(now)
  }
  requestAnimationFrame(step)
}
function pos(e) {
  const b = canvas.getBoundingClientRect()
  return {
    x: ((e.clientX - b.left) / b.width - 0.5) * cam.right * 2,
    y: (0.5 - (e.clientY - b.top) / b.height) * cam.top * 2,
  }
}
function move(e, up = false, cancel = false) {
  const p = active.get(e.pointerId)
  if (!p) return
  let q = cancel ? p : pos(e)
  p.dx = q.x - p.x
  p.dy = q.y - p.y
  p.x = q.x
  p.y = q.y
  p.mx = p.x - p.x0
  p.my = p.y - p.y0
  p.d = Math.hypot(p.mx, p.my)
  p.path += Math.hypot(p.dx, p.dy)
  p.age = (performance.now() - p.t0) / 1000
  if (p.dx || p.dy) current.game.move?.(p)
  if (up) {
    active.delete(e.pointerId)
    current.game.up?.(p, cancel)
    current.hold = performance.now() + 800
  }
}
// The five seconds start on release, including taps on controls and swipes.
for (const type of ['pointerdown', 'pointerup', 'pointercancel'])
  window.addEventListener(type, () => clearGuides(), true)
canvas.onpointerdown = (e) => {
  if (e.button > 0 || active.size) return
  wake()
  canvas.setPointerCapture(e.pointerId)
  let q = pos(e),
    p = {
      ...q,
      x0: q.x,
      y0: q.y,
      t0: performance.now(),
      age: 0,
      dx: 0,
      dy: 0,
      mx: 0,
      my: 0,
      d: 0,
      path: 0,
      id: e.pointerId,
    }
  current.shell.rotation.set(0, 0, 0)
  active.set(p.id, p)
  current.game.down?.(p)
}
canvas.onpointermove = (e) => move(e)
canvas.onpointerup = (e) => move(e, true)
canvas.onpointercancel = (e) => move(e, true, true)
canvas.onlostpointercapture = (e) => move(e, true, true)
const bar = $('footer')
let swipe,
  skip = 0
bar.onpointerdown = (e) => {
  skip = 0
  swipe = e
  e.target.setPointerCapture(e.pointerId)
}
bar.onpointercancel = () => (swipe = null)
bar.onpointerup = (e) => {
  if (!swipe || swipe.pointerId !== e.pointerId) return
  const dx = e.clientX - swipe.clientX,
    dy = e.clientY - swipe.clientY
  swipe = null
  if (Math.abs(dx) > 25 && Math.abs(dx) > Math.abs(dy) * 0.8) {
    skip = performance.now() + 240
    const d = dx < 0 ? 1 : -1
    switchTo(index + d, d)
  }
}
for (const [id, d] of [
  ['#back', -1],
  ['#next', 1],
])
  $(id).onclick = () => {
    if (performance.now() > skip) switchTo(index + d, d)
  }
$('#reset').onclick = () => switchTo(index, 1, true)
$('#sound').onclick = (e) => {
  clearGuides()
  const off = mute()
  $('#sound').classList.toggle('muted', off)
  $('#sound').setAttribute('aria-label', off ? '开启声音' : '关闭声音')
  if (!off) fx('tick')
}
window.onkeydown = (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return

  if (e.key === 'ArrowLeft') switchTo(index - 1, -1)
  if (e.key === 'ArrowRight') switchTo(index + 1)
  if (e.key.toLowerCase() === 'r') $('#reset').click()
  if (e.key.toLowerCase() === 'm') $('#sound').click()
}
document.addEventListener('visibilitychange', () => {
  clearGuides()
  if (document.hidden) {
    stop()
    for (let p of active.values()) current.game.up?.(p, true)
    active.clear()
  }
})
canvas.addEventListener('webglcontextrestored', () => location.reload())
switchTo(
  cl(
    (parseInt(new URLSearchParams(location.search).get('snack')) || 1) - 1,
    0,
    items.length - 1,
  ),
  0,
)
requestAnimationFrame(step)
if (TEST)
  window.qa = {
    go: switchTo,
    get i() {
      return index
    },
    state: () => current.game.state?.(),
    get t() {
      return current.t
    },
    get stats() {
      return rend.info.memory
    },
    map: (x, y) => {
      let b = stage.getBoundingClientRect()
      return {
        x: b.left + b.width / 2 + x * scale,
        y: b.top + b.height / 2 - y * scale,
      }
    },
  }
