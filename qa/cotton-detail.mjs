import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 393, height: 800 },
    deviceScaleFactor: +process.env.DPR || 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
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
  await shot('fiveJars')
  await tap(-144, -203)
  await wait(920)
  await shot('silk')
  await wind(1)
  await wait(350)
  await shot('early')
  await wind(3)
  await wait(450)
  await shot('pink')
  await tap(0, -200)
  await wait(790)
  await wind(4)
  await wait(430)
  await shot('double')
  await tap(144, -200)
  await wait(800)
  await wind(4)
  await wait(620)
  await shot('triple')
  assert.equal((await state()).phase, 2)
  await tap(0, 60)
  await p.waitForFunction(() => qa.state().lift === 1)
  await shot('unsweetened')
  await tap(115, -142)
  await p.waitForFunction(() => qa.state().toppings > 12)
  await shot('sugarShower')
  await p.waitForFunction(() => !qa.state().sprinkling)
  await wait(350)
  await shot('sugared')
  for (const [i, x] of [-126, -46, 46].entries()) {
    await tap(x, -183)
    await p.waitForFunction(
      (i) => qa.state().byJar[i] > 0 && !qa.state().sprinkling,
      i,
    )
    await shot('extra' + i)
  }
  assert((await state()).byJar.every((n) => n > 8))
  assert((await state()).toppings > 20 && !(await state()).bites)
  for (let i = 0; i < 5; i++) await tap(0, 39)
  assert.equal((await state()).phase, 4)
  await tap(0, 0)
  assert.equal((await state()).phase, 0)
  assert(!errors.length)
} finally {
  await browser.close()
}
