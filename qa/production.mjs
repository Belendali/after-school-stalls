import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 393, height: 818 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
})
const errors = []
p.on('pageerror', (e) => {
  errors.push(e)
  console.error(e)
})
try {
  await p.addInitScript(() => {
    window.endings = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (at, ...args) {
      if (at > this.context.currentTime + 0.03)
        window.endings.push(this.buffer.duration)
      return start.call(this, at, ...args)
    }
  })
  await p.goto(
    process.argv[2] ||
      new URL('../out/index.html?snack=3', import.meta.url).href,
  )
  const wait = (word) =>
    p.waitForFunction(
      (s) => document.querySelector('#hint').innerText.includes(s),
      word,
    )
  const area = await p.locator('#stage').boundingBox()
  const k = Math.min(area.width / 398, area.height / 554)
  const tap = (x, y) =>
    p.touchscreen.tap(
      area.x + area.width / 2 + x * k,
      area.y + area.height / 2 - y * k,
    )
  await wait('全部下锅')
  for (let i = 0; i < 5; i++) await tap(-80, 84)
  await wait('趁热出锅')
  await p.screenshot({ path: 'qa/five.png' })
  await tap(-80, 84)
  await wait('抹料')
  await p.waitForTimeout(1250)
  for (let i = 0; i < 4; i++) {
    if (i === 1) await tap(0, -150)
    if (i === 3) await tap(115, -150)
    await tap((i - 2) * 64, 60)
  }
  await tap(-115, -161)
  await tap(0, 50)
  await p.waitForTimeout(480)
  await p.screenshot({ path: 'qa/layers2x.png' })
  await tap(128, 60)
  await wait('装杯')
  await wait('点汤勺')
  await p.screenshot({ path: 'qa/cup2x.png' })
  await tap(103, -188)
  await wait('舀一勺')
  await p.waitForTimeout(1330)
  await p.screenshot({ path: 'qa/ladle2x.png' })
  await wait('浇上热汤')
  await p.waitForTimeout(425)
  await p.screenshot({ path: 'qa/pour2x.png' })
  await wait('点竹签')
  await p.waitForTimeout(330)
  await p.screenshot({ path: 'qa/serve2x.png' })
  for (const x of [0, -126, 126, 71, -71]) {
    await tap(x, 117)
    await wait('点一下吃一口')
    if (!x) await p.screenshot({ path: 'qa/tofu2x.png' })
    for (let j = 0; j < 3; j++) {
      await tap(0, 90)
      await p.waitForTimeout(132)
    }
    await wait(x === -71 ? '最后一口汤' : '点竹签')
  }
  await p.waitForTimeout(750)
  await p.screenshot({ path: 'qa/brothLeft2x.png' })
  await tap(-153, 185)
  await wait('最后一口汤')
  await tap(0, 22)
  await wait('咕嘟')
  await tap(0, 22)
  await p.waitForTimeout(710)
  await p.screenshot({ path: 'qa/drinking2x.png' })
  await wait('喝光啦')
  await p.screenshot({ path: 'qa/drunk2x.png' })
  const ends = await p.evaluate(() => window.endings)
  assert.equal(ends.length, 1, 'sip only, no second voice')
  assert(ends[0] > 2.6)
  await tap(0, 0)
  await wait('全部下锅')
  await p.locator('#reset').tap()
  await wait('全部下锅')
  assert.equal(await p.evaluate(() => !!window.qa), false)
  assert.deepEqual(errors, [])
  console.log('production ok')
} finally {
  await browser.close()
}
