import { clips, packed } from './samples.js'

// Decode synchronously on first contact. No network or codec delay on file://.
const rate = 24000
let ac,
  master,
  quiet = false
const bank = {},
  last = {},
  playing = new Set(),
  loops = new Map()
function unpack() {
  const data = atob(packed),
    table = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    const q = i - 128
    table[i] =
      (Math.sign(q) * Math.expm1((Math.abs(q) * Math.log(256)) / 127)) / 255
  }
  for (const [name, parts] of Object.entries(clips)) {
    bank[name] = parts.map(([start, n]) => {
      const buf = ac.createBuffer(1, n, rate),
        a = buf.getChannelData(0)
      for (let i = 0; i < n; i++) a[i] = table[data.charCodeAt(start + i)]
      return buf
    })
  }
}
export function wake() {
  if (quiet) return
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)({
        latencyHint: 'interactive',
      })
      const limiter = ac.createDynamicsCompressor()
      limiter.threshold.value = -11
      limiter.knee.value = 10
      limiter.ratio.value = 5
      limiter.attack.value = 0.003
      limiter.release.value = 0.135
      limiter.connect(ac.destination)
      master = ac.createGain()
      master.gain.value = 0.91
      master.connect(limiter)
      unpack()
    }
    if (ac.state !== 'running') ac.resume().catch(() => {})
  } catch {}
}
function release(v, seconds = 0.035) {
  if (!playing.delete(v)) return
  const t = ac.currentTime
  v.gain.setTargetAtTime(0, t, seconds / 4)
  v.src.stop(t + seconds)
}
export function stop() {
  for (const v of playing) release(v, 0.042)
  loops.clear()
  for (const name in last) delete last[name]
}
export function mute() {
  quiet = !quiet
  if (quiet) stop()
  else wake()
  return quiet
}
export function bump(ms = 7) {
  if (!quiet && navigator.vibrate)
    try {
      navigator.vibrate(ms)
    } catch {}
}
function play(name, gain, speed, pan, loop = false, delay = 0) {
  const parts = bank[name],
    count = parts.length
  const i =
    count === 1
      ? 0
      : ((last[name]?.i ?? -1) + 1 + Math.floor(Math.random() * (count - 1))) %
        count
  const src = ac.createBufferSource(),
    amp = ac.createGain(),
    t = ac.currentTime
  src.buffer = parts[i]
  src.loop = loop
  src.playbackRate.value = speed
  amp.gain.value = gain
  src.connect(amp)
  if (pan && ac.createStereoPanner) {
    const spatial = ac.createStereoPanner()
    spatial.pan.value = Math.max(-1, Math.min(1, pan))
    amp.connect(spatial).connect(master)
  } else amp.connect(master)
  const v = {
    src,
    gain: amp.gain,
    name,
    end: t + delay + src.buffer.duration / speed,
  }
  playing.add(v)
  src.onended = () => {
    playing.delete(v)
    src.disconnect()
    amp.disconnect()
  }
  last[name] = { i, t }
  src.start(t + delay)
  return v
}
const mouth = new Set(['chew', 'melt', 'brothBite', 'friedBite'])
// Keep the tail on the same audio clock so mute/reset can cancel pending voices.
export function endMeal(clip) {
  const soup = clip === 'sip'
  const lead = soup ? 0.29 : 0.07
  if (!ac || quiet || document.hidden) return lead
  const now = ac.currentTime
  let delay = lead
  for (const v of playing) {
    if (mouth.has(v.name)) delay = Math.max(delay, v.end - now + 0.074)
  }
  play(
    clip,
    soup ? 0.83 : 0.78,
    soup ? 1 : 0.995 + Math.random() * 0.024,
    0,
    false,
    delay,
  )
  return delay
}
export function fx(name, strength = 0.76, speed = 1, interval = 38, pan = 0) {
  if (!ac || quiet || !bank[name] || document.hidden) return
  if (last[name] && (ac.currentTime - last[name].t) * 1000 < interval) return
  let previous = 0
  for (const v of [...playing].reverse()) {
    if (mouth.has(name) && mouth.has(v.name)) release(v, 0.081)
    else if (v.name === name && ++previous >= (name === 'bamboo' ? 3 : 2))
      release(v, 0.047)
  }
  play(
    name,
    strength * (0.93 + Math.random() * 0.11),
    speed ** 0.52 * (0.968 + Math.random() * 0.064),
    pan,
  )
}
// Keep the motor and the two pots continuous while the hand moves.
export function bed(name, volume, speed = 1, pan = 0) {
  if (!ac || quiet || !bank[name] || document.hidden) return
  let v = loops.get(name)
  if (!volume) {
    if (v) {
      release(v, name === 'motor' ? 0.38 : 0.23)
      loops.delete(name)
    }
    return
  }
  if (!v) {
    v = play(name, 0, name === 'motor' ? speed * 0.68 : speed, pan, true)
    loops.set(name, v)
  }
  if (v.vol !== volume) {
    v.gain.setTargetAtTime(volume, ac.currentTime, 0.071)
    v.vol = volume
  }
  if (v.speed !== speed) {
    v.src.playbackRate.setTargetAtTime(speed, ac.currentTime, 0.116)
    v.speed = speed
  }
}
