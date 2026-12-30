// Inspect the production export without logging any matching text or bundle contents.
const fs = require('node:fs')
const path = require('node:path')
const {createHash} = require('node:crypto')
const {validateOrigin} = require('./build.cjs')
const root = path.resolve('dist/web')
const origin = validateOrigin(process.env.EXPO_PUBLIC_API_URL)
const files = []
const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8')
if (headers !== fs.readFileSync('deploy/pages-headers', 'utf8')) throw Error('Pages headers mismatch')
let foundOrigin = false
function inspect(dir) {
  for (const item of fs.readdirSync(dir,{withFileTypes:true})) {
    const file = path.join(dir,item.name)
    if (item.isSymbolicLink() || item.name.startsWith('.') || /[.](map|pem|p12|key|jar|dump|sql|zip)$/i.test(item.name))
      throw Error('Unexpected deployment artifact')
    if (item.isDirectory()) {inspect(file); continue}
    const bytes = fs.readFileSync(file)
    if (bytes.length > 25*1024*1024) throw Error('Pages file size limit exceeded')
    if (/[.](js|html|json|css)$/i.test(item.name)) {
      const content = bytes.toString()
      if (/preview-account|preview-inbox|UNIHOUSE_APP_PASS|BEGIN [A-Z ]*PRIVATE KEY|X-Amz-Signature=|127[.]0[.]0[.]1:184(38|40|50)/i.test(content))
        throw Error('Private preview marker or credential in export')
      if (item.name.endsWith('.js') && content.includes(origin)) foundOrigin = true
    }
    files.push(createHash('sha256').update(bytes).digest('hex')+'  '+path.relative(root,file).split(path.sep).join('/'))
  }
}
inspect(root)
if (files.length > 1000) throw Error('Pages direct upload file count exceeded')
if (!foundOrigin || !fs.existsSync(path.join(root,'index.html'))) throw Error('Missing API origin or HTML')
fs.writeFileSync('dist/web.sha256',files.sort().join('\n')+'\n')
console.log('Verified '+files.length+' files, manifest in dist/web.sha256')
