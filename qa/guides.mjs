import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

// Use only the visible marks on the release build. The finger must reach the
// canvas through the overlay, even on narrow screens and during idle motion.
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 360, height: 760 },
  deviceScaleFactor: 1,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const dots = page.locator('.cue:visible')
const snapshot = async (name) =>
  page.screenshot({ path: 'qa/guide-' + name + '.png' })
const label = async (text) =>
  page.waitForFunction(
    (t) => document.querySelector('#hint').textContent.includes(t),
    text,
    { timeout: 14500 },
  )
async function touch(word, which = 0, shot) {
  await label(word)
  const dot = dots.nth(which)
  await dot.waitFor({ state: 'visible', timeout: 8500 })
  if (shot) await snapshot(shot)
  const { x, y, width, height } = await dot.boundingBox()
  const a = x + width / 2,
    b = y + height / 2
  const receive = await page.evaluate(
    ([x, y]) => document.elementFromPoint(x, y).tagName,
    [a, b],
  )
  assert.equal(receive, 'CANVAS')
  await page.touchscreen.tap(a, b)
  assert.equal(await dots.count(), 0)
  console.log(word, which, Math.round(a), Math.round(b))
}
async function visit(n) {
  const url = new URL(
    process.argv[2] || new URL('../out/index.html', import.meta.url),
  )
  url.searchParams.set('snack', n)
  await page.goto(url.href)
  assert.match(await page.title(), /校门口见/)
}
try {
  if (!process.env.SOUP_ONLY) {
    await visit(1)
    for (let i = 0; i < 8; i++)
      await touch(i + '/8', 0, !i ? 'blade' : undefined)
    for (let i = 0; i < 15; i++) await touch('拌粉', 0, !i ? 'mix' : undefined)
    await touch('点左下角', 0, 'basket')
    for (let i = 0; i < 3; i++) await touch('过筛', 0, !i ? 'sift' : undefined)
    await touch('点左上角', 0, 'tray')
    await touch('还剩 8', 0, 'box')
    for (let i = 0; i < 3; i++) await touch('再点几粒', 1)
    await touch('串好啦', 0, 'toothpick')
    await label('还剩 4')
    await visit(2)
    await touch('选糖', 0, 'jar')
    for (let i = 0; i < 12; i++)
      await touch('绕糖', 0, i === 5 ? 'wind' : undefined)
    await touch('提棒', 0, 'lift')
    await touch('撒糖', 0, 'candy')
    await touch('撒糖', 1)
    await label('尝一口')
  }
  await visit(3)
  for (let i = 0; i < 5; i++) await touch(i + '/5', 0, !i ? 'raw' : undefined)
  await touch('趁热出锅')
  await touch('抹料', 1, 'sauce')
  for (let i = 0; i < 5; i++) await touch('抹料')
  await touch('点汤勺', 1, 'pot')
  await label('浇上热汤')
  await page.waitForTimeout(500)
  await snapshot('pour')
  for (let i = 0; i < 5; i++) {
    await touch('点竹签', 0, !i ? 'skewer' : undefined)
    for (let j = 0; j < 3; j++)
      await touch('点一下吃一口', 0, !i && !j ? 'bite' : undefined)
  }
  await touch('最后一口汤', 0, 'cup')
  await label('咕嘟')
  for (let i = 0; i < 7; i++) {
    await page.waitForTimeout(168)
    await snapshot('drink' + i)
  }
  await label('喝光啦')
  await snapshot('empty')
  assert.deepEqual(errors, [])
  console.log('Passed visible cue test')
} catch (e) {
  await snapshot('fail')
  console.error(errors, await page.locator('#hint').innerText())
  throw e
} finally {
  await browser.close()
}
