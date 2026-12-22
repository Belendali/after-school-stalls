import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await b.newPage({
    viewport: { width: 393, height: 800 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    deviceScaleFactor: +process.env.DPR || 1,
  })
  p.on('pageerror', (e) => console.error(e))
  await p.addInitScript(() => {
    let q = [],
      t = 2
    window.requestAnimationFrame = (fn) => q.push(fn)
    window.stepOne = (dt) => {
      t += dt
      q.splice(0).forEach((f) => f(t))
    }
  })
  await p.goto(new URL('./dev.html?snack=1', import.meta.url).href)
  const at = async (x, y) => p.evaluate(([x, y]) => qa.map(x, y), [x, y])
  async function tap(x, y) {
    const a = await at(x, y)
    await p.touchscreen.tap(a.x, a.y)
  }
  const advance = (n = 1, dt = 60) =>
    p.evaluate(
      ([n, dt]) => {
        for (let i = 0; i < n; i++) window.stepOne(dt)
        return qa.state()
      },
      [n, dt],
    )
  let s = await advance()
  for (let i = 0; i < 12; i++) await tap(...s.blade)
  s = await advance(100)
  assert.equal(s.phase, 1)
  for (let i = 0; i < 7; i++) {
    let a = await at(i % 2 ? 126 : -123, -47),
      end = await at(i % 2 ? -123 : 126, -68)
    await p.mouse.move(a.x, a.y)
    await p.mouse.down()
    for (let j = 1; j <= 7; j++) {
      await p.mouse.move(
        a.x + ((end.x - a.x) * j) / 7,
        a.y + ((end.y - a.y) * j) / 7,
      )
      await advance(1, 40)
    }
    await p.mouse.up()
  }
  s = await advance(10)
  assert.equal(s.phase, 2)
  await tap(-135, -98)
  for (let i = 0; i <= 26; i++) {
    if (i) s = await advance(1, 62)
    console.log(i, s.delay.toFixed(3), s.caught, s.ladle.map(Math.round))
    if ([0, 4, 7, 10, 13, 15, 16, 17, 18, 21, 24, 26].includes(i))
      await p.screenshot({
        path: 'qa/scoop' + i + '.png',
        clip: { x: 0, y: 128, width: 393, height: 493 },
      })
    if (s.delay < 0.54) assert.equal(s.caught, 0)
    if (s.delay > 0.73) assert.equal(s.caught, 12)
  }
  assert.equal(s.delay, 1)
} finally {
  await b.close()
}
