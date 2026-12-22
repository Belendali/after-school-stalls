import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
let errors = []
function watch(p) {
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text())
    }
  })
}
try {
  const p = await browser.newPage({
    viewport: { width: 375, height: 720 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  watch(p)
  await p.addInitScript(() => {
    window.endings = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (at, ...more) {
      if (at > this.context.currentTime + 0.035)
        window.endings.push(this.buffer.length)
      return start.call(this, at, ...more)
    }
  })
  let hits = 0
  const map = (x, y) => p.evaluate(([x, y]) => qa.map(x, y), [x, y])
  const wait = (ms) => p.waitForTimeout(ms),
    state = () => p.evaluate(() => qa.state())
  const tap = async (x, y) => {
    let at = await map(x, y)
    await p.touchscreen.tap(at.x, at.y)
  }
  const check = async (f, label) => {
    await p.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    )
    let data = await state()
    assert(f(data), label + ' ' + JSON.stringify(data))
    console.log('ok ' + label)
    hits++
  }
  await p.goto(new URL('./dev.html', import.meta.url).href)
  await p.waitForFunction(() => window.qa)
  const input = await p.context().newCDPSession(p)
  const finger = (type, pt) =>
    input.send('Input.dispatchTouchEvent', {
      type: 'touch' + type,
      touchPoints: pt ? [{ ...pt, id: 1 }] : [],
    })
  async function drag(points) {
    let coords = await p.evaluate(
      (a) => a.map(([x, y]) => qa.map(x, y)),
      points,
    )
    await finger('Start', coords.shift())
    for (let pt of coords) await finger('Move', pt)
    await finger('End')
  }
  const slide = async (x, y, a, b) =>
    drag(
      Array.from({ length: 6 }, (_, i) => [
        x + ((a - x) * i) / 5,
        y + ((b - y) * i) / 5,
      ]),
    )
  const shot = async (name) => {
    await wait(220)
    await p.screenshot({ path: 'qa/' + name + '.png' })
  }
  const swipe = async (n) => {
    const foot = await p.locator('footer').boundingBox(),
      y = foot.y + foot.height * 0.52
    await finger('Start', { x: 277, y })
    await finger('Move', { x: 111, y })
    await finger('End')
    await p.waitForFunction((k) => qa.i === k, n - 1, { timeout: 4500 })
  }
  await shot('cut')
  assert.match(await p.innerText('#hint'), /0\/8/)
  const blade = (await state()).blade
  await tap(64, 82)
  await tap(64, 35)
  await check((v) => v.n === 0 && !v.pending && !v.moving, 'spout ignored')
  await slide(...blade.slice(0, 2), 103, 87)
  await check((v) => v.n === 0 && !v.pending && !v.moving, 'drag ignored')
  await tap(...blade)
  await p.waitForFunction(() => qa.state().n === 1 && !qa.state().moving)
  await check((v) => v.len === 22, 'one cut and refill')
  await tap(...(await state()).grip)
  await p.waitForFunction(() => qa.state().n === 2 && !qa.state().moving)
  for (let i = 2; i < 7; i++) await tap(...blade)
  await p.waitForFunction(() => qa.state().n === 7 && !qa.state().moving)
  assert.match(await p.innerText('#hint'), /7\/8/)
  await tap(...blade)
  await p.waitForFunction(() => qa.state().phase === 1, undefined, {
    timeout: 14000,
  })
  await wait(420)
  await check(
    (v) => v.phase === 1 && v.n === 8 && v.stir === 0,
    'wait for mixing',
  )
  await shot('mix')
  for (let k = 0; k < 4; k++) await slide(-123, -34, 126, -81)
  await check(
    (v) => v.stir > 0.5 && v.stir < 1,
    'four passes leave time to mix',
  )
  for (let k = 0; k < 3; k++) await slide(126, -81, -123, -34)
  await wait(760)
  await check((v) => v.phase === 2 && v.stir === 1, 'mixed')
  await shot('ready')
  await tap(65, 25)
  await slide(-100, 0, 100, 0)
  await check((v) => !v.lifting && !v.shake && !v.delay, 'wait for spoon tap')
  await tap(-135, -98)
  await check((v) => v.lifting, 'scoop on tap')
  await p.waitForFunction(() => qa.state().delay === 1)

  await slide(-90, 0, 90, 0)
  await shot('sift')
  await slide(110, 0, -110, 4)
  await wait(510)
  await check(
    (v) => v.phase === 3 && v.pour === 0,
    'sieved and waiting for player',
  )
  await shot('transfer')
  await slide(0, -133, 0, 110)
  await tap(0, 0)
  await check((v) => v.phase === 3 && v.serve === 0, 'no swipe or empty tap')
  await tap(-131, 177)
  await check((v) => v.serve > 0, 'tap stack')
  await p.waitForFunction(() => qa.state().pour > 0.1)
  await shot('loadingBox')
  await p.waitForFunction(() => qa.state().phase === 4, undefined, {
    timeout: 10000,
  })
  await shot('box')
  const seated = (v) =>
    v.seats.every(
      ([x, y, z, r]) =>
        Math.abs(x) + r <= 133.01 &&
        Math.abs(y) + r <= 74.01 &&
        Math.abs(z) < 0.02,
    )
  await check(
    (v) => v.seats.length === 8 && seated(v),
    'all eight settled into powder',
  )
  const initial = (await state()).centers
  await tap(0, 180)
  await check((v) => v.hand === -1 && v.shakes === 1, 'empty tap shakes tray')
  await wait(950)
  await check(
    (v) =>
      seated(v) &&
      v.centers.some(
        ([x, y], i) => Math.hypot(initial[i][0] - x, initial[i][1] - y) > 3,
      ),
    'pieces slide within rim',
  )
  for (let group = 0; group < 2; group++) {
    for (let j = 0; j < 4; j++) {
      const i = group * 4 + j
      await tap(...(await state()).centers[i])
      await check((v) => v.threaded.includes(i), 'thread ' + i)
    }
    await wait(430)
    if (!group) {
      await shot('picked')
      const [x, y] = (await state()).handle
      await finger('Start', await map(x, y))
      await p.waitForFunction(() => qa.state().dipping && qa.state().dip === 1)
      await finger('Move', await map(x - 42, y - 24))
      await shot('dipping')
      await check(
        (v) => v.coating.every((c) => c > 0),
        'roll four in peanut powder',
      )
      await finger('End')
      await wait(460)
      await check(
        (v) => v.dip === 0 && v.bites === 0,
        'release lifts the loaded pick',
      )
    }
    await tap(...(await state()).handle)
    await p.waitForFunction((n) => qa.state().bites === n, (group + 1) * 4, {
      timeout: 5000,
    })
  }
  await check((v) => v.bites === 8 && v.phase === 5, 'empty foam box')
  await shot('finishedBox')
  await swipe(2)
  await shot('sugar')
  await tap(-112, -197)
  await wait(750)
  await check((v) => v.phase === 1 && v.flavour === 0, 'berry sugar')
  const circle = Array.from({ length: 39 }, (_, i) => [
    Math.cos((i * Math.PI) / 6) * 116,
    26 + Math.sin((i * Math.PI) / 6) * 74,
  ])
  await drag(circle.slice(0, 15))
  await check((v) => v.amount > 0.17 && v.amount < 1, 'partial wind')
  await shot('wind')
  const partial = (await state()).amount
  await tap(0, -202)
  await check(
    (v) =>
      v.layers.length === 2 &&
      v.layers[1].at === partial &&
      v.amount === partial,
    'keep old flavour on change',
  )
  await drag(circle.slice(0, 15))
  await tap(144, -205)
  await drag(circle)
  await check((v) => v.phase === 2 && v.amount === 1, 'wind sugar')
  await slide(0, -120, 0, 106)
  await wait(530)
  await check((v) => v.phase === 3, 'lift candy')
  await tap(115, -145)
  await p.waitForFunction(
    () => qa.state().toppings > 0 && !qa.state().sprinkling,
  )
  await check(
    (v) => v.bites === 0 && v.toppings > 20 && v.layers.length === 3,
    'sprinkles on three layers',
  )
  await check(
    (v) => v.byJar[3] > 20 && !v.byJar.slice(0, 3).some(Boolean),
    'rainbow only',
  )
  for (const [i, x] of [-126, -46, 46].entries()) {
    await tap(x, -183)
    await p.waitForFunction(
      (i) => qa.state().byJar[i] > 0 && !qa.state().sprinkling,
      i,
    )
    await check((v) => v.byJar[i] > 10 && !v.bites, 'add shaker ' + i)
  }
  await check(
    (v) => v.byJar.every((n) => n > 10) && v.layers.length === 3,
    'four toppings on three flavours',
  )
  await shot('candy')
  for (let i = 0; i < 5; i++) await tap(0, 45)
  await check((v) => v.phase === 4, 'floss eaten')
  await tap(0, 0)
  await tap(112, -196)
  await check(
    (v) => v.flavour === 4 && !v.toppings && v.layers.length === 1,
    'choose mango',
  )
  await swipe(3)
  await shot('stove')
  for (let i = 0; i < 5; i++) {
    await slide((i - 2) * 63, -110, i % 2 ? 80 : -80, 80)
    await check(
      (v) => v.count === i + 1 && v.phase === (i === 4 ? 1 : 0),
      'batch ' + i,
    )
  }
  await p.waitForFunction(() => qa.state().temp > 0.46)
  await shot('broth')
  await tap(0, 80)
  await wait(620)
  await check((v) => v.phase === 2, 'batch lifted')
  await slide(-140, 76, -59, 76)
  await tap(0, -163)
  await tap(0, 76)
  await check(
    (v) => v.seasoning.join() === '0,0,1,-1,-1',
    'garlic and sweet chilli',
  )
  await check((v) => v.season === 3, 'partial brush')
  await shot('brush')
  await tap(115, -158)
  await tap(128, 65)
  await tap(0, -164)
  await tap(128, 65)
  await tap(-115, -164)
  await tap(128, 65)
  await tap(128, 65)
  await check(
    (v) =>
      v.phase === 2 &&
      v.layers[4].join() === '2,1,0' &&
      v.season === 4 &&
      !v.pack,
    'three layers, no duplicate or early packing',
  )
  await shot('multiple')
  await tap(115, -158)
  await slide(61, 67, 145, 67)
  await check(
    (v) => v.phase === 3 && v.season === 5 && v.layers[4].join() === '2,1,0',
    'auto pack on fifth first coat, stop brush',
  )
  await p.waitForFunction(() => qa.state().pack === 1)
  await shot('sauce')
  await check((v) => v.phase === 3 && v.season === 5, 'cup')
  await check(
    (v) =>
      v.drops === 5 &&
      v.handles.every(([x, y, b, c]) => y > c + 160 && Math.abs(x) < 185),
    'upright handles',
  )
  await check((v) => v.soup === 'available' && !v.level, 'no forced decision')
  await tap(0, -140)
  await check((v) => v.picked === -1, 'paper cup does not eat food')
  for (const i of [3, 0, 4, 2, 1]) {
    const [x, y] = (await state()).handles[i]
    await tap(x, y)
    await check((v) => v.picked === i, 'pick ' + i)
    await p.waitForFunction(() => qa.state().ready)
    await shot('taste' + i)
    for (let b = 0; b < 3; b++) {
      await tap(0, 90)
      await check((v) => v.eaten[i] === b + 1, 'bite ' + i + ' ' + b)
    }
    await p.waitForFunction(() => qa.state().picked < 0)
  }
  await shot('empty')
  await check((v) => v.done === 5 && v.phase === 4, 'empty cup')
  const endings = await p.evaluate(() => window.endings)
  assert.equal(endings.length, 3, 'one ending per stall')
  assert.equal(new Set(endings).size, 3, 'three distinct recordings')
  await swipe(1)
  await check((v) => v.phase === 5, 'progress preserved')
  await p.locator('#reset').tap()
  await check((v) => v.phase === 0 && !v.n, 'reset')
  await p.locator('#back').tap()
  await check((v) => v.done === 5, 'back to skewers')
  await tap(0, 0)
  await check((v) => v.done === 0, 'restock')
  console.log(hits, 'checks', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
