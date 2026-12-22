import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    deviceScaleFactor: +process.env.DPR || 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text())
    }
  })
  await p.goto(new URL('./dev.html?snack=2', import.meta.url).href)
  await p.waitForFunction(() => window.qa)
  const map = (x, y) => p.evaluate(([x, y]) => qa.map(x, y), [x, y])
  const state = () => p.evaluate(() => qa.state())
  const wait = (ms) => p.waitForTimeout(ms)
  async function tap(x, y) {
    let q = await map(x, y)
    await p.touchscreen.tap(q.x, q.y)
  }
  async function shot(n) {
    await p.screenshot({ path: 'qa/' + n + '.png' })
    console.log(n, await state())
  }
  async function wind(n) {
    for (let i = 0; i < n; i++) await tap(82, 39)
  }
  for (let i = 0; i < 5; i++) {
    await tap(-144 + 72 * i, -205)
    await wind(2)
  }
  await wind(2)
  await tap(0, 0)
  await p.waitForFunction(() => qa.state().lift === 1)
  assert.equal((await state()).layers.length, 5)
  await shot('narrowSugar')
  await tap(-6, 65)
  assert.equal((await state()).bites, 1)
  await p.locator('#reset').tap()
  await tap(-72, -205)
  await wind(12)
  await tap(0, 35)
  await p.waitForFunction(() => qa.state().lift === 1)
  const loc = await map(116, -138)
  await p.mouse.move(loc.x, loc.y)
  await p.mouse.down()
  await p.waitForFunction(() => qa.state().toppings >= 30)
  await p.mouse.move(loc.x - 125, loc.y - 15, { steps: 5 })
  await p.waitForFunction(() => qa.state().toppings >= 172)
  await p.mouse.up()
  await p.waitForFunction(() => !qa.state().sprinkling)
  assert.equal((await state()).bites, 0)
  await p.waitForFunction(() => !qa.state().sprinkling)
  for (let [i, x] of [-126, -46, 46].entries()) {
    await tap(x, -183)
    await p.waitForFunction(
      (i) => qa.state().byJar[i] > 0 && !qa.state().sprinkling,
      i,
    )
  }
  assert((await state()).byJar.every((n) => n > 0))
  await shot('narrowTop')
  await p.locator('#next').tap()
  for (let i = 0; i < 5; i++) await tap(80, 85)
  await p.waitForFunction(() => qa.state().temp > 0.46)
  await tap(80, 84)
  await wait(1100)
  for (let i = 0; i < 5; i++) await tap((i - 2) * 64, 60)
  await wait(350)
  await shot('narrowPack')
  await p.waitForFunction(() => qa.state().pack === 1)
  await shot('narrowPot')
  // Start directly with a skewer, then add stock while some are left.
  await tap(...(await state()).handles[0])
  await p.waitForFunction(() => qa.state().ready)
  for (let i = 0; i < 3; i++) await tap(0, 60)
  await p.waitForFunction(() => qa.state().picked < 0)
  assert.equal((await state()).done, 1)
  await tap(106, -185)
  await tap(106, -185)
  await p.waitForFunction(() => qa.state().level > 0.24)
  await shot('narrowLadle')
  await p.waitForFunction(() => qa.state().soup === 'served')
  assert.equal((await state()).level, 0.8)
  await shot('narrowSoup')
  await tap(...(await state()).handles[2])
  await p.waitForFunction(() => qa.state().ready)
  assert.deepEqual(errors, [])
  console.log('small ok')
} finally {
  await browser.close()
}
