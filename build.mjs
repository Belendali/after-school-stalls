import { build } from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('out', { recursive: true })
const tpl = fs.readFileSync('src/shell.html', 'utf8')
for (const qa of [true, false]) {
  const {
    outputFiles: [js],
  } = await build({
    entryPoints: ['src/main.js'],
    write: false,
    minify: true,
    bundle: true,
    loader: { '.webp': 'dataurl' },
    define: { TEST: JSON.stringify(qa) },
    legalComments: 'inline',
    target: 'es2020',
  })
  fs.writeFileSync(
    qa ? 'qa/dev.html' : 'out/index.html',
    tpl.replace('/* APP */', () =>
      js.text.replace(/<\/script/gi, '<\\/script'),
    ),
  )
}
// Keep the standalone GitHub Pages entry identical to the tested build.
fs.mkdirSync('docs', { recursive: true })
fs.copyFileSync('out/index.html', 'docs/index.html')
fs.copyFileSync('node_modules/three/LICENSE', 'THREE-LICENSE.txt')
await build({
  entryPoints: ['preview.cjs'],
  outfile: 'out/preview.cjs',
  platform: 'node',
  bundle: true,
  minify: true,
  banner: {
    js: '// QRCode for JavaScript (c) 2009 Kazuhiko Arase. MIT. See QR-LICENSE.txt.',
  },
})
fs.writeFileSync(
  'QR-LICENSE.txt',
  fs
    .readFileSync('node_modules/three/LICENSE', 'utf8')
    .replace('2010-2025 three.js authors', '2009 Kazuhiko Arase'),
)
