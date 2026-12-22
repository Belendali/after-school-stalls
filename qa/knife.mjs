import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  const js = await build({
    stdin: {
      contents:
        "export {cart} from './src/cart.js';export {T,group} from './src/kit.js'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'iife',
    write: false,
    globalName: 'parts',
  })
  await p.addScriptTag({ content: js.outputFiles[0].text })
  const result = await p.evaluate(() => {
    const { cart, T, group } = parts
    const g = group(),
      noop = () => {},
      game = cart({ g, hint: noop, emit: noop, reset: noop })
    const stage = g.children[0]
    const blade = stage.children.find((o) =>
      o.children.some((c) => c.geometry?.type === 'ExtrudeGeometry'),
    )
    const bounds = new T.Box3(),
      world = new T.Matrix4()
    let t = 0,
      frames = 0,
      spoutGap = Infinity,
      barrelGap = Infinity,
      cutGap = Infinity
    function tick(dt) {
      game.tick(dt, (t += dt))
      blade.updateMatrix()
      bounds.makeEmpty()
      for (const o of blade.children) {
        o.updateMatrix()
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        bounds.union(
          o.geometry.boundingBox
            .clone()
            .applyMatrix4(world.multiplyMatrices(blade.matrix, o.matrix)),
        )
      }
      // Conservative separators in stage space: lip Y>=43, outlet X>=40, drum Y>=88
      const gap = Math.max(43 - bounds.max.y, 40 - bounds.max.x)
      spoutGap = Math.min(spoutGap, gap)
      barrelGap = Math.min(barrelGap, 88 - bounds.max.y)
      if (game.state().phase === 0) cutGap = Math.min(cutGap, gap)
      if (!(gap > 0 && barrelGap > 0))
        throw Error(JSON.stringify({ bounds, t }))
      frames++
    }
    tick(0)
    const [x, y] = game.state().blade
    for (let j = 0; j < 12; j++) {
      let p = { x, y, d: 0, path: 0 }
      game.down(p)
      if (!j) for (let k = 0; k < 30; k++) tick(1 / 60)
      if (game.state().n !== j) throw Error('Unexpected cut on hold')
      game.up(p, false)
      for (let k = 0; k < 56; k++) tick(1 / 120)
      if (game.state().n !== j + 1) throw Error('Expected one piece per tap')
    }
    for (let x of [-190, 180, -110, 60, 80, -80, 0, 190, -110]) {
      const p = { x, y: 235, path: 36, d: 36 }
      game.down(p)
      for (let j = 0; j < 32; j++) tick(j % 4 === 0 ? 0.067 : 1 / 120)
      game.up(p, false)
    }
    const hand = { x: 80, y: 44, d: 0, path: 0 }
    game.down(hand)
    for (let j = 0; j < 250; j++) {
      hand.dx = 8 * Math.cos(j / 8)
      hand.dy = 8 * Math.sin(j / 8)
      hand.x += hand.dx
      hand.y += hand.dy
      hand.path += 8
      game.move(hand)
      tick(1 / 60)
    }
    game.up(hand, false)
    const skimmer = stage.children.find(
      (o) =>
        o.children.filter((c) => c.geometry?.type === 'TorusGeometry').length >=
        13,
    )
    const point = new T.Vector3(),
      matrix = new T.Matrix4()
    let rimGap = Infinity,
      at = null,
      initialGap = Infinity,
      caught = 0,
      liftFrames = 0
    const checkRim = () => {
      skimmer.updateMatrix()
      for (const part of skimmer.children) {
        part.updateMatrix()
        matrix.multiplyMatrices(skimmer.matrix, part.matrix)
        const positions = part.geometry.attributes.position
        for (let i = 0; i < positions.count; i++) {
          point.fromBufferAttribute(positions, i).applyMatrix4(matrix)
          const x = Math.abs(point.x),
            y = Math.abs(point.y)
          if (
            (Math.abs(x - 153) <= 4.6 && y < 154) ||
            (Math.abs(y - 148) <= 4.6 && x < 159)
          ) {
            if (point.z - 67.5 < rimGap) {
              rimGap = point.z - 67.5
              at = { d: game.state().delay, pt: point.toArray() }
            }
          }
        }
      }
      liftFrames++
    }
    checkRim()
    initialGap = rimGap
    const tap = { x: -135, y: -98, d: 0, path: 0 }
    game.down(tap)
    game.up(tap, false)
    for (let j = 0; j < 193; j++) {
      tick(1 / 120)
      checkRim()
      const state = game.state()
      if (
        state.caught < caught ||
        (state.delay < 0.535 && state.caught) ||
        (state.delay > 0.74 && state.caught !== 12)
      )
        throw Error('Unexpected lift: ' + JSON.stringify(state))
      caught = state.caught
    }
    return {
      rimGap,
      at,
      initialGap,
      caught,
      liftFrames,
      frames,
      cutGap,
      spoutGap,
      barrelGap,
      n: game.state().n,
      phase: game.state().phase,
    }
  })
  console.log('Blade clearance', result)
  assert(result.rimGap > 0 && result.caught === 12)
  assert(result.phase === 2 && result.n === 12 && result.cutGap > 10)
} finally {
  await browser.close()
}
