const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {check} = require('../scripts/verify-firebase.cjs')
const {prepare} = require('../scripts/prepare-firebase.cjs')
const vm = require('node:vm')

test('the login button waits for the private server before redirecting', async () => {
  const src = fs.readFileSync(path.join(__dirname,'../deploy/firebase/login.js'),'utf8')
    .replace('__API_ORIGIN__','https://fixture-only.onrender.com')
  for (const status of [204,403]) {
    let calls=0, redirects=0, timers=0
    const elements={enter:{},status:{},age:{checked:false,focus(){}}}
    vm.runInNewContext(src,{
      URL,AbortController,TextEncoder,crypto:require('node:crypto').webcrypto,
      setInterval:()=>++timers,clearInterval:()=>timers--,
      clearTimeout,setTimeout:(f,ms)=>{if(ms<=5000)queueMicrotask(f)},
      document:{getElementById:id=>elements[id]},
      location:{href:'https://example.invalid/',assign:()=>redirects++},
      sessionStorage:{getItem:()=>null,setItem:()=>{}},
      fetch:async url=>{
        calls++
        if (calls===1) throw Error('cold start')
        return {status:url.endsWith('/login/ready') ? status : 403}
      }
    })
    await elements.enter.onclick()
    assert.equal(calls,0)
    assert.match(elements.status.textContent,/19세/)
    elements.age.checked=true
    elements.age.onchange()
    await elements.enter.onclick()
    assert.equal(calls,2)
    assert.equal(timers,0)
    assert.equal(elements.enter.textContent,'Google 계정으로 로그인')
    assert.equal(redirects,status===204?1:0)
  }
})

test('locked hosting cannot start OAuth or load a private bundle', t => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'unihouse-locked-')))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const pub=path.join(dir,'dist/firebase-staging')
  const env={UNIHOUSE_LOCKED:'1',EXPO_PUBLIC_API_URL:'https://fixture-only.onrender.com',
    GCLOUD_PROJECT:'unihouse-example-project',RESOURCE_DIR:pub}
  prepare(dir,env)
  check(env,dir)
  assert.throws(()=>check({...env,UNIHOUSE_LOCKED:'0'},dir))
  assert.equal(fs.existsSync(path.join(dir,'dist/private-web/app.js')),false)
  assert.match(fs.readFileSync(path.join(pub,'index.html'),'utf8'),/id="enter" disabled/)
  let status={}
  vm.runInNewContext(fs.readFileSync(path.join(pub,'login.js'),'utf8'),{
    history:{replaceState:(_,__,url)=>assert.equal(url,'/')},
    document:{getElementById:id=>{assert.equal(id,'status');return status}}
  })
  assert.match(status.textContent,/준비 중/)
})

async function loginFixture(allowed, withVerifier=true, rejected=false) {
  const app = fs.readFileSync(path.join(__dirname,'../deploy/firebase/login.js'),'utf8')
    .replace('__API_ORIGIN__','https://fixture-only.onrender.com')
  const storage = new Map()
  if (withVerifier) storage.set('unihouse.pending','a'.repeat(64))
  let cleared=false, scripts=0, requests=0
  const elements={enter:{},status:{}}
  const location={href:rejected?'https://example.invalid/?error=auth_failed':'https://example.invalid/?code='+'f'.repeat(64)}
  await vm.runInNewContext(app,{
    URL,location,
    history:{replaceState:(_,__,next)=>{cleared=next==='/'}},
    document:{getElementById:id=>elements[id],createElement:()=>({}),head:{append:s=>{scripts++;URL.revokeObjectURL(s.src)}}},
    sessionStorage:{
      getItem:k=>storage.get(k),removeItem:k=>storage.delete(k),setItem:(k,v)=>storage.set(k,v)
    },
    fetch:async (url,options)=>{
      requests++
      if (!cleared || options.redirect!=='error' || options.cache!=='no-store') throw Error()
      if (url.endsWith('/login/exchange')) return Response.json({token:'fixture'})
      if (!url.endsWith('/api/staging/app') || options.headers.Authorization!=='Bearer fixture') throw Error()
      return new Response('fixture',{status:allowed?200:401,headers:{'Content-Type':'application/javascript'}})
    }
  })
  await new Promise(resolve=>setImmediate(resolve))
  if (rejected) {
    assert.match(elements.status.textContent,/초대받은 가천대 Google 계정/)
    assert.match(elements.status.textContent,/학교 인증 메일은 로그인 후/)
    assert.equal(elements.enter.disabled,false)
  }
  return {cleared,requests,scripts,saved:storage.has('unihouse.session'),pending:storage.has('unihouse.pending')}
}

test('rejected Google login explains the two accounts without starting enrollment',async()=>{
  assert.deepEqual(await loginFixture(false,true,true),{cleared:true,requests:0,scripts:0,saved:false,pending:false})
})

test('login removes callback parameters and never loads the app for excluded accounts',async()=>{
  assert.deepEqual(await loginFixture(true),{cleared:true,requests:2,scripts:1,saved:true,pending:false})
  assert.deepEqual(await loginFixture(false),{cleared:true,requests:2,scripts:0,saved:false,pending:false})
  assert.deepEqual(await loginFixture(true,false),{cleared:true,requests:0,scripts:0,saved:false,pending:false})
})

test('same-tab reload revalidates the session and only loads an authorized app', async()=>{
  const src=fs.readFileSync(path.join(__dirname,'../deploy/firebase/login.js'),'utf8')
  const storage=new Map([['unihouse.session','fixture']])
  async function reload(status){
    const requests=[]
    let scripts=0
    const elements={enter:{},status:{}}
    vm.runInNewContext(src,{
      URL,location:{href:'https://example.invalid/'},
      sessionStorage:{getItem:k=>storage.get(k),removeItem:k=>storage.delete(k),setItem:(k,v)=>storage.set(k,v)},
      document:{getElementById:id=>elements[id],createElement:()=>({}),
        head:{append:s=>{scripts++;URL.revokeObjectURL(s.src)}}},
      fetch:async(url,opts)=>{
        requests.push([url,opts.headers.Authorization])
        return new Response('fixture',{status,headers:{'Content-Type':'application/javascript'}})
      }
    })
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(requests,[['__API_ORIGIN__/api/staging/app','Bearer fixture']])
    return scripts
  }
  assert.equal(await reload(200),1)
  assert.equal(await reload(503),0)
  assert.equal(storage.get('unihouse.session'),'fixture')
  assert.equal(await reload(200),1)
  assert.equal(await reload(401),0)
  assert.equal(storage.has('unihouse.session'),false)
})

test('Firebase hosts only login and mail policies. Expo and assets remain private', t => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'unihouse-fb-')))
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
  const pub=path.join(dir,'dist/firebase-staging')
  const web=path.join(dir,'dist/web')
  const env={EXPO_PUBLIC_API_URL:'https://fixture-only.onrender.com',GCLOUD_PROJECT:'unihouse-example-project',RESOURCE_DIR:pub}
  fs.cpSync(path.join(__dirname,'../deploy/firebase'),path.join(dir,'deploy/firebase'),{recursive:true})
  fs.mkdirSync(path.join(web,'_expo/static/js/web'),{recursive:true})
  fs.mkdirSync(path.join(web,'assets'))
  fs.writeFileSync(path.join(web,'index.html'),'<script src="/_expo/static/js/web/index-abcdef.js"></script>')
  fs.writeFileSync(path.join(web,'assets/icon.png'),'synthetic')
  fs.writeFileSync(path.join(web,'_expo/static/js/web/index-abcdef.js'),
    JSON.stringify([env.EXPO_PUBLIC_API_URL,'/assets/icon.png']))
  prepare(dir,env)
  check(env,dir)
  assert.deepEqual(fs.readdirSync(pub).sort(),['index.html','login.css','login.js','mail-privacy.html','mail-terms.html'])
  for (const name of ['mail-privacy.html','mail-terms.html']) {
    const policy=fs.readFileSync(path.join(pub,name),'utf8')
    assert.match(policy,/UniHouse Mail/)
    assert.doesNotMatch(policy,/<script|<form|<iframe/i)
  }
  assert.match(fs.readFileSync(path.join(dir,'dist/private-web/app.js'),'utf8'),/data:image\/png;base64,/)
  assert.throws(()=>check({...env,GCLOUD_PROJECT:'other'},dir))
  assert.throws(()=>check({...env,EXPO_PUBLIC_API_URL:'https://api.unihouse.invalid'},dir))
  assert.throws(()=>check({...env,RESOURCE_DIR:web},dir))
  fs.appendFileSync(path.join(pub,'login.js'),'unapproved-code')
  assert.throws(()=>check(env,dir))
  prepare(dir,env)
  fs.writeFileSync(path.join(pub,'app.js'),'private')
  assert.throws(()=>check(env,dir))
})
