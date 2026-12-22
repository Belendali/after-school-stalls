import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await browser.newPage({
  viewport: { width: 393, height: 800 },
  deviceScaleFactor: +process.env.DPR || 1,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
})
p.on('pageerror', (e) => console.error(e))
p.on('console', (m) => {
  if (m.type() === 'error') console.error(m.text())
})
try {
  await p.goto(new URL('./dev.html', import.meta.url).href)
  for (let q of process.argv.slice(2)) {
    let [i, ...actions] = q.split(':')
    if (i === 'wide') {
      await p.setViewportSize({ width: 1340, height: 790 })
      continue
    }
    await p.evaluate((i) => qa.go(+i - 1, 0, true), i)
    for (let a of actions) {
      if (a[0] === 'w') {
        await p.waitForTimeout(+a.slice(1))
        continue
      }
      const [x, y, x1, y1] = a.split(',').map(Number)
      const map = (x, y) => p.evaluate(([x, y]) => qa.map(x, y), [x, y])
      let from = await map(x, y)
      await p.mouse.move(from.x, from.y)
      await p.mouse.down()
      if (x1 != null) {
        let to = await map(x1, y1)
        await p.mouse.move(to.x, to.y, { steps: 8 })
      }
      await p.mouse.up()
    }
    await p.waitForTimeout(310)
    await p.screenshot({ path: 'qa/' + q.replaceAll(':', '_') + '.png' })
    console.log(q, await p.evaluate(() => [qa.state(), qa.stats]))
  }
} finally {
  await browser.close()
}
