const fs = require('node:fs')
const path = require('node:path')
const { validateOrigin } = require('./build.cjs')
const { check, publicFile } = require('./verify-firebase.cjs')

function bundle(root, origin) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  const entries = Array.from(html.matchAll(/<script src="\/(\_expo\/static\/js\/web\/index-[a-f0-9]+\.js)"/g))
  if (entries.length !== 1) throw Error('Expected exactly one Expo entry')
  const source = fs.readFileSync(path.join(root,entries[0][1]),'utf8')
  // Check the executable source before binary fonts and images are converted to base64.
  if (!source.includes(origin) || /preview-account|preview-inbox|UNIHOUSE_APP_PASS|BEGIN [A-Z ]*PRIVATE KEY|X-Amz-Signature=|GOCSPX-|AKIA[A-Z0-9]{16}|AIza[\w-]{35}|\.apps\.googleusercontent\.com/.test(source))
    throw Error('Incorrect export or preview data')
  const types = {'.ttf':'font/ttf','.png':'image/png'}
  // Keep all application assets behind the same authenticated Spring endpoint.
  const result = source.replace(/"\/(assets\/[a-zA-Z0-9_./@-]+\.(?:ttf|png))"/g, (_,file) => {
    if (file.includes('..')) throw Error('Unexpected asset path')
    const data = fs.readFileSync(path.join(root,file))
    return JSON.stringify('data:'+types[path.extname(file)]+';base64,'+data.toString('base64'))
  })
  if (result.includes('"/assets/')) throw Error('Unexpected external asset')
  return result
}

function prepare(project, env) {
  const origin = validateOrigin(env.EXPO_PUBLIC_API_URL)
  const app = env.UNIHOUSE_LOCKED === '1' ? null : bundle(path.join(project,'dist/web'),origin)
  const target = path.join(project,'dist/firebase-staging')
  const privateDir = path.join(project,'dist/private-web')
  for (const dir of [target,privateDir]) {
    fs.mkdirSync(dir,{recursive:true})
    if (fs.realpathSync(dir) !== dir) throw Error('Unexpected output path')
  }
  for (const name of ['index.html','login.css','login.js','mail-privacy.html','mail-terms.html']) {
    const text = publicFile(name,origin,env)
    const dest = path.join(target,name)
    if (fs.existsSync(dest) && !fs.lstatSync(dest).isFile()) throw Error('Unexpected file')
    fs.writeFileSync(dest,text)
  }
  check({...env,GCLOUD_PROJECT:'unihouse-example-project',RESOURCE_DIR:target},project)
  if (app !== null) fs.writeFileSync(path.join(privateDir,'app.js'),app)
}
if (require.main === module) prepare(path.resolve(__dirname,'..'),process.env)
module.exports = {bundle,prepare}
