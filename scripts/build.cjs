const { spawnSync } = require('node:child_process')
const { readFileSync, writeFileSync } = require('node:fs')
const path = require('node:path')

function validateOrigin(value) {
  let parsed
  try { parsed = new URL(value) } catch {}
  if (!parsed || parsed.protocol !== 'https:' || ![parsed.origin, parsed.origin + '/'].includes(value))
    throw new Error('EXPO_PUBLIC_API_URL must be an HTTPS origin without credentials, path or query')
  return parsed.origin
}

if (require.main === module) {
  const platform = process.argv[2]
  if (!['web', 'android'].includes(platform)) throw new Error('Unknown platform')
  const output = 'dist/' + platform
  const origin = validateOrigin(process.env.EXPO_PUBLIC_API_URL)
  const result = spawnSync(process.execPath, [path.resolve('node_modules/expo/bin/cli'),
    'export', '--platform', platform, '--output-dir', output], {
    stdio: 'inherit',
    env: { ...process.env, EXPO_NO_DOTENV: '1', EXPO_PUBLIC_API_URL: origin }
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
  if (platform === 'web') {
    const index = output + '/index.html'
    const html = readFileSync(index, 'utf8').replace('<html lang="en">', '<html lang="ko">')
      .replace('<head>', '<head>\n    <meta name="referrer" content="no-referrer">')
    writeFileSync(index, html)
    writeFileSync(output + '/_headers', readFileSync('deploy/pages-headers'))
  }
}
module.exports = { validateOrigin }
