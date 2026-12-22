import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage()
  const js = (
    await build({
      entryPoints: ['src/audio.js'],
      bundle: true,
      write: false,
      globalName: 'foley',
      format: 'iife',
    })
  ).outputFiles[0].text
  await p.addScriptTag({ content: js })
  const result = await p.evaluate(async () => {
    const rate = 24000,
      length = 20.62
    let rendered,
      now = 0,
      n = 0,
      count = 0,
      bad = 0
    // Use the same engine as the page, with a deterministic offline playback clock.
    window.AudioContext = class {
      constructor() {
        this.ctx = rendered = new OfflineAudioContext(2, rate * length, rate)
        this.destination = this.ctx.destination
      }
      get currentTime() {
        return now
      }
      get state() {
        return 'running'
      }
      createBuffer(...args) {
        n++
        return this.ctx.createBuffer(...args)
      }
      createGain() {
        return this.ctx.createGain()
      }
      createStereoPanner() {
        return this.ctx.createStereoPanner()
      }
      createDynamicsCompressor() {
        return this.ctx.createDynamicsCompressor()
      }
      createBufferSource() {
        const src = this.ctx.createBufferSource(),
          start = src.start.bind(src)
        src.start = (at = now) => {
          const a = src.buffer.getChannelData(0)
          if (
            !a.some((x) => Math.abs(x) > 0.04) ||
            a.some((x) => !Number.isFinite(x))
          )
            bad++
          count++
          start(at)
        }
        return src
      }
    }
    const { wake, fx, bed, mute, stop } = foley
    wake()
    const cue = (t, ...args) => {
      now = t
      fx(...args)
    }
    const loop = (t, ...args) => {
      now = t
      bed(...args)
    }
    cue(0.04, 'stretch', 0.4, 0.7)
    cue(0.29, 'chop', 0.86)
    cue(0.56, 'stretch', 0.4, 0.7)
    cue(0.77, 'chop', 0.86)
    cue(1.12, 'powder', 0.62)
    cue(1.15, 'scrape', 0.34)
    cue(1.46, 'powder', 0.64)
    cue(1.92, 'dish', 0.5)
    cue(2.27, 'sieve', 0.65)
    cue(2.61, 'sieve', 0.65)
    cue(3.04, 'foil', 0.57)
    cue(3.42, 'cascade', 0.52)
    cue(3.76, 'soft', 0.52)
    cue(3.96, 'soft', 0.52)
    cue(4.22, 'bamboo', 0.42)
    cue(4.54, 'powder', 0.51)
    cue(4.89, 'chew', 0.91)
    foley.endMeal('mochiFinish')
    now = 7.57
    stop()
    cue(7.67, 'sugar', 0.79)
    loop(7.89, 'motor', 0.42, 0.9)
    loop(8.53, 'motor', 0.58, 1.09)
    cue(9.23, 'snap', 0.47)
    loop(9.23, 'motor', 0)
    cue(9.52, 'melt', 0.77)
    foley.endMeal('sugarFinish')
    cue(10.77, 'oilDrop', 0.72, 1, 40, -0.36)
    loop(10.94, 'fryLoop', 0.59, 1, -0.38)
    cue(11.81, 'soupDrop', 0.72, 1, 40, 0.35)
    loop(11.98, 'brothLoop', 0.78, 1, 0.38)
    loop(12.83, 'fryLoop', 0)
    loop(12.83, 'brothLoop', 0)
    cue(12.83, 'drain', 0.81)
    cue(13.65, 'glaze', 1.15)
    cue(14.02, 'season', 0.65)
    cue(14.36, 'paperCup', 0.76)
    cue(14.7, 'cupBase', 0.56)
    cue(14.84, 'bamboo', 0.57)
    cue(14.98, 'bamboo', 0.59)
    cue(15.35, 'friedBite', 0.79)
    cue(16.55, 'brothBite', 1.15)
    now = 17.27
    foley.endMeal('sip')
    now = 20.45
    mute()
    const check = count
    cue(20.46, 'chew')
    foley.endMeal('skewerFinish')
    foley.endMeal('sip')
    loop(20.47, 'motor', 1)
    const out = await rendered.startRendering()
    const data = new Int16Array(out.length * 2)
    let peak = 0
    for (let c = 0; c < 2; c++) {
      const a = out.getChannelData(c)
      for (let i = 0; i < out.length; i++) {
        peak = Math.max(peak, Math.abs(a[i]))
        data[i * 2 + c] = Math.round(a[i] * 32767)
      }
    }
    let str = ''
    const raw = new Uint8Array(data.buffer)
    for (let i = 0; i < raw.length; i += 16384)
      str += String.fromCharCode(...raw.subarray(i, i + 16384))
    return { n, muted: check === count, peak, count, bad, pcm: btoa(str) }
  })
  const { pcm, ...test } = result
  console.log(test)
  assert(
    test.muted &&
      test.count >= 30 &&
      test.peak < 1 &&
      test.peak > 0.3 &&
      !test.bad,
  )
  if (process.argv[2])
    fs.writeFileSync(process.argv[2], Buffer.from(pcm, 'base64'))
} finally {
  await b.close()
}
