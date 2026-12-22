import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 375, height: 767 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const dot = page.locator('.cue:visible').first()
  const wait = (word) =>
    page.waitForFunction(
      (word) => document.querySelector('#hint')?.innerText.includes(word),
      word,
    )
  const expectIdle = async () => {
    await dot.waitFor({ state: 'visible', timeout: 8000 })
    const delay = await page.evaluate(() => window.delays.at(-1))
    assert(
      delay >= 4999 && delay < 6600,
      'idle cue appeared after ' + delay + 'ms',
    )
    console.log('Idle after release', Math.round(delay), 'ms')
  }
  const tap = async () => {
    const box = await dot.boundingBox()
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
    assert.equal(await dot.count(), 0)
  }
  await page.goto(
    process.argv[2] || new URL('../out/index.html', import.meta.url).href,
  )
  await wait('切糍粑')
  await page.evaluate(() => {
    let last = performance.now()
    window.delays = []
    addEventListener(
      'pointerup',
      () => {
        last = performance.now()
      },
      true,
    )
    const observer = new MutationObserver((entries) => {
      if (entries.some((e) => !e.target.hidden))
        window.delays.push(performance.now() - last)
    })
    for (const el of document.querySelectorAll('.cue'))
      observer.observe(el, { attributes: true, attributeFilter: ['hidden'] })
  })
  await page.waitForTimeout(1600)
  assert.equal(await dot.count(), 0)
  await page.touchscreen.tap(176, 402)
  await page.waitForTimeout(3650)
  assert.equal(await dot.count(), 0)
  assert.equal(await page.evaluate(() => window.delays.length), 0)
  await expectIdle()
  await tap()
  await wait('1/8')
  await page.waitForTimeout(1200)
  assert.equal(await dot.count(), 0)
  await page.locator('#next').tap()
  await wait('选糖')
  await expectIdle()
  await tap()
  await wait('绕糖')
  await dot.waitFor({ state: 'visible', timeout: 3300 })
  console.log('First winding gesture shown early')
  await tap()
  await page.waitForTimeout(1300)
  assert.equal(await dot.count(), 0)
  await page.locator('#next').tap()
  await wait('全部下锅')
  await expectIdle()
  await tap()
  await wait('1/5')
  assert.deepEqual(errors, [])
  console.log('Cue timing passed across all three stalls')
} finally {
  await browser.close()
}
