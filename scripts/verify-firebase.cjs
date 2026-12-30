const fs = require('node:fs')
const path = require('node:path')
const { validateOrigin } = require('./build.cjs')
const { hosting } = require('../firebase.staging.json')

function publicFile(name, origin, env) {
  if (name === 'login.js' && env.UNIHOUSE_LOCKED === '1') {
    return `// Staging API: ${JSON.stringify(origin)}
history.replaceState(null, '', '/')
document.getElementById('status').textContent = '비공개 테스트 준비 중입니다. 아직 로그인할 수 없어요.'
`
  }
  return fs.readFileSync(path.join(__dirname, '../deploy/firebase', name),'utf8')
    .replace('"__API_ORIGIN__"',JSON.stringify(origin))
}

function check(env, projectDir) {
  if (env.GCLOUD_PROJECT !== 'unihouse-example-project' || hosting.site !== env.GCLOUD_PROJECT)
    throw Error('Wrong Firebase staging project')
  const root = path.resolve(projectDir, hosting.public)
  if (hosting.public !== 'dist/firebase-staging' || path.resolve(env.RESOURCE_DIR || '.') !== root)
    throw Error('Unexpected Hosting directory')
  const origin = validateOrigin(env.EXPO_PUBLIC_API_URL)
  if (!/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(origin))
    throw Error('Expected the assigned Render HTTPS origin')
  for (const dir of [path.dirname(root), root]) {
    if (fs.lstatSync(dir).isSymbolicLink()) throw Error('Linked deployment directory')
  }
  const files = fs.readdirSync(root, { withFileTypes: true })
  const allowed = new Set(['index.html', 'login.js', 'login.css', 'mail-privacy.html', 'mail-terms.html'])
  if (files.length !== allowed.size) throw Error('Missing or unexpected public file')
  for (const file of files) {
    if (!file.isFile() || !allowed.has(file.name)) throw Error('Unexpected public file')
    const bytes = fs.readFileSync(path.join(root, file.name))
    const approved = publicFile(file.name, origin, env)
    if (!bytes.equals(Buffer.from(approved))) throw Error('Public file differs from login template')
    if (bytes.length > 65536 || /preview-inbox|preview-account|localhost|127\.0\.0\.1|\.invalid\b|GOCSPX-|PRIVATE KEY|_expo\/static|X-Amz-Signature=/i.test(bytes.toString()))
      throw Error('Unsafe public asset')
  }
  if (!files.some(f => f.name === 'index.html') ||
      !fs.readFileSync(path.join(root, 'login.js'), 'utf8').includes(JSON.stringify(origin)))
    throw Error('Missing entry point or API origin mismatch')
}
if (require.main === module) check(process.env, path.resolve(__dirname, '..'))
module.exports = { check, publicFile }
