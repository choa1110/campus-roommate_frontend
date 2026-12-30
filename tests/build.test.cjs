const test = require('node:test')
const assert = require('node:assert/strict')
const { validateOrigin } = require('../scripts/build.cjs')
const vm = require('node:vm')
const source = require('node:fs').readFileSync(require.resolve('../deploy/viewer-request.js'), 'utf8')
const rewrite = vm.runInNewContext(source + '\nhandler')

test('production builds require a clean HTTPS API origin', () => {
  assert.equal(validateOrigin('https://example.invalid/'), 'https://example.invalid')
  for (const value of [undefined, '', 'http://example.invalid', 'https://user@example.invalid',
    'https://example.invalid/api', 'https://example.invalid/?a', 'https://example.invalid/#a'])
    assert.throws(() => validateOrigin(value))
})
test('SPA routes preserve query and leave assets, media and backend paths alone', () => {
  for (const uri of ['/', '/login', '/chat/42', '/chat/42/room.title']) {
    const querystring = { sample: { value: 'test' } }
    const result = rewrite({ request: { method: 'GET', uri, querystring } })
    assert.equal(result.uri, '/index.html')
    assert.equal(result.querystring, querystring)
  }
  for (const uri of ['/api/houses', '/ws-chat', '/hls/4/index.m3u8', '/_expo/static/app.js', '/chat/no', '/assets/file.png'])
    assert.equal(rewrite({ request: { method: 'HEAD', uri } }).uri, uri)
  assert.equal(rewrite({ request: { method: 'POST', uri: '/login' } }).uri, '/login')
})
