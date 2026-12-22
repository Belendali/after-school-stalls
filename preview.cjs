// Standalone same-Wi-Fi preview. Serve only the game and only under a random path.
const http = require('node:http'),
  os = require('node:os'),
  fs = require('node:fs')
const path = require('node:path'),
  { randomBytes } = require('node:crypto'),
  { deflateSync } = require('node:zlib')
const QRCode = require('qrcode-terminal/vendor/QRCode/index.js')
const localBuild = path.join(__dirname, 'index.html')
const base = fs.existsSync(localBuild)
    ? __dirname
    : path.resolve(__dirname, '..'),
  page = fs.existsSync(localBuild)
    ? localBuild
    : path.join(base, '校门口的小商贩.html'),
  qrFile = path.join(base, '手机试玩二维码.png')
const ip = Object.entries(os.networkInterfaces())
  .sort(([a], [b]) => (a === 'en0' ? -1 : b === 'en0' ? 1 : 0))
  .flatMap(([name, ifaces]) => (/^en[0-9]+$/.test(name) ? ifaces : []))
  .find(
    (a) =>
      a.family === 'IPv4' &&
      !a.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
  )?.address
if (!ip || !fs.existsSync(page)) {
  console.error('请连接 Wi-Fi 并确认网页和工程在同一文件夹。')
  process.exit(1)
}
function u32(n) {
  let b = Buffer.alloc(4)
  b.writeUInt32BE(n >>> 0)
  return b
}
function chunk(name, data) {
  let content = Buffer.concat([Buffer.from(name), data]),
    crc = -1
  for (let n of content) {
    crc ^= n
    for (let i = 0; i < 8; i++)
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
  }
  return Buffer.concat([u32(data.length), content, u32(~crc)])
}
function writeQR(url) {
  let qr = new QRCode(-1, 0)
  qr.addData(url)
  qr.make()
  const n = qr.getModuleCount(),
    scale = 8,
    size = (n + 8) * scale,
    rows = Buffer.alloc(size * (size + 1), 255)
  for (let y = 0; y < size; y++) rows[y * (size + 1)] = 0
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (qr.isDark(y, x))
        for (let k = 0; k < scale; k++) {
          const i = ((4 + y) * scale + k) * (size + 1) + 1 + (4 + x) * scale
          rows.fill(0, i, i + scale)
        }
  fs.writeFileSync(
    qrFile,
    Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk(
        'IHDR',
        Buffer.concat([u32(size), u32(size), Buffer.from([8, 0, 0, 0, 0])]),
      ),
      chunk('IDAT', deflateSync(rows)),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  )
}
const route = '/' + randomBytes(10).toString('hex'),
  port = Number(process.env.SNACK_PORT || 0)
let closeTimer
function expire() {
  clearTimeout(closeTimer)
  closeTimer = setTimeout(() => server.close(), 3 * 3600000)
}
const server = http.createServer((req, res) => {
  if (
    req.url.split('?')[0] !== route ||
    !['GET', 'HEAD'].includes(req.method)
  ) {
    res.writeHead(404)
    res.end()
    return
  }
  expire()
  fs.readFile(page, (e, html) => {
    if (e) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    })
    res.end(req.method === 'HEAD' ? null : html)
  })
})
server.listen(port, ip, () => {
  const url = 'http://' + ip + ':' + server.address().port + route
  writeQR(url)
  console.log(url)
  console.log(
    '手机和电脑连同一个 Wi-Fi，扫码即可试玩。三个小时没有新访问后自动停止。',
  )
  expire()
  if (process.argv.includes('--show'))
    require('node:child_process').spawn('open', [qrFile], { stdio: 'ignore' })
})
