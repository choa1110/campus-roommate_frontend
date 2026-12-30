const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const rewrite = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../deploy/viewer-request.js'), 'utf8') + '\nhandler')
const base = path.resolve(__dirname, '../dist/web')
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ico': 'image/x-icon', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.wasm': 'application/wasm'
}

function preview() {
  return http.createServer((req, res) => {
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'; object-src 'none'; base-uri 'self'")
    const reject = code => { res.writeHead(code); res.end() }
    if (!['HEAD','GET'].includes(req.method)) return reject(405)
    const request = { method: req.method, uri: req.url.split('?')[0] }
    let file
    try { file = decodeURIComponent(rewrite({ request }).uri) } catch { return reject(400) }
    if (!/^\/(index\.html|favicon\.ico|(?:assets|_expo)\/.+)$/.test(file) ||
        /[\\:\x00]/.test(file) || file.split('/').some(part => part.startsWith('.'))) return reject(404)
    const name = path.join(base, file)
    if (!name.startsWith(base + path.sep)) return reject(404)
    fs.readFile(name, (err, bytes) => {
      if (err) return reject(404)
      res.writeHead(200, { 'Content-Type': mime[path.extname(name)] || 'application/octet-stream' })
      res.end(req.method === 'HEAD' ? undefined : bytes)
    })
  })
}

if (require.main === module) {
  preview().listen(4173, '127.0.0.1', () => console.log('UniHouse preview http://127.0.0.1:4173'))
}
module.exports = { preview }
