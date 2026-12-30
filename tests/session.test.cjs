const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')
const { readFileSync } = require('node:fs')
const ts = require('typescript')

function load(path, deps) {
  const exports = {}
  const source = readFileSync(require.resolve('../src/' + path + '.ts'), 'utf8')
  const js = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022
  }}).outputText
  new Function('exports', 'require', js)(exports, name => deps[name])
  return exports
}

const native = { Platform: { OS: 'android' } }

test('Android inbox resubscribes to the same user and refreshes missed activity after STOMP reconnect', async () => {
  const {setTimeout: wait}=require('node:timers/promises')
  let socket, refreshes=0
  class MockClient {
    constructor(config){this.config=config; this.routes=new Map(); socket=this}
    activate(){}
    connect(){
      this.routes.clear()
      this.connected=true
      this.config.onConnect()
    }
    subscribe(path,handler){
      assert.ok(!this.routes.has(path))
      this.routes.set(path,handler)
      return {unsubscribe:()=>this.routes.delete(path)}
    }
    deactivate(){this.connected=false;this.routes.clear()}
  }
  const {watchInbox}=load('api/boardLive',{
    'react-native':native,'@stomp/stompjs':{Client:MockClient},
    './chatTransport':{chatTransport:{}},'./axios':{WS_URL:'wss://example.invalid'}
  })
  const stop=watchInbox(42,()=>{refreshes++})
  for(const cycle of [1,2]){
    socket.connect()
    assert.deepEqual([...socket.routes.keys()],['/sub/user/42/list','/sub/boards'])
    await wait(360)
    assert.equal(refreshes,3*cycle-2)
    socket.routes.get('/sub/user/42/list')()
    for(let i=0;i<3;i++)socket.routes.get('/sub/boards')({body:'free-posts'})
    await wait(360)
    assert.equal(refreshes,3*cycle)
    socket.deactivate()
  }
  stop()
  socket.config.onConnect()
  assert.equal(socket.routes.size,0)
})

test('Android login exchanges the returned code only on the expected callback', async () => {
  const crypto = require('node:crypto')
  const origin = 'https://example.invalid'
  for (const scheme of ['unihouse','unihouse-beta']) {
    const callback = scheme + '://oauth2/callback'
    const bytes = Buffer.alloc(32, 42)
    const verifier = bytes.toString('hex')
    const challenge = crypto.createHash('sha256').update(verifier).digest('hex')
    const code = 'a'.repeat(64)
    for (const scenario of ['cancel','wrong-app','wrong-path','invalid-code','denied','ok']) {
      let exchanges = 0
      const login = load('api/signIn', {
        'react-native': native,
        '../../app.json': {expo:{scheme}},
        'expo-crypto': {
          getRandomBytesAsync: async size => { assert.equal(size, 32); return bytes },
          CryptoDigestAlgorithm: { SHA256:'sha256' },
          digestStringAsync: async (algo, value) => crypto.createHash(algo).update(value).digest('hex')
        },
        'expo-web-browser': {
          openAuthSessionAsync: async (url, destination) => {
            assert.equal(destination, callback)
            const target = new URL(url)
            assert.equal(target.origin, origin)
            assert.equal(target.pathname, '/oauth2/authorization/google')
            assert.equal(target.searchParams.get('platform'), scheme === 'unihouse' ? 'native' : 'beta')
            assert.equal(target.searchParams.get('challenge'), challenge)
            assert.ok(!url.includes(verifier))
            if (scenario === 'cancel') return {type:'cancel'}
            const base = scenario === 'wrong-app' ? 'other://oauth2/callback'
              : scenario === 'wrong-path' ? callback + '/other' : callback
            const query = scenario === 'denied' ? 'error=denied'
              : 'code=' + (scenario === 'invalid-code' ? 'short' : code)
            return {type:'success',url:base+'?'+query}
          }
        },
        './axios': { BACKEND_URL:origin, default:{post: async (path,data)=>{
          exchanges++
          assert.equal(path,'/login/exchange')
          assert.deepEqual(data,{code,verifier})
          return {data:{token:'fixture'}}
        }}}
      })
      if (scenario === 'ok') assert.equal(await login.startLogin(),'fixture')
      else if (scenario === 'cancel') assert.equal(await login.startLogin(),null)
      else await assert.rejects(login.startLogin(),/Unexpected callback|Invalid login/)
      assert.equal(exchanges,scenario==='ok'?1:0)
    }
  }
})

test('mobile login waits through a cold start and never opens OAuth on an HTML loading page', async () => {
  const {waitForLogin} = load('api/loginReady', {})
  const statuses = [0,502,200,204]
  let elapsed = 0
  const result = await waitForLogin('https://example.invalid',()=>false,async (url, opts)=>{
    assert.equal(url,'https://example.invalid/login/ready')
    assert.equal(opts.credentials,'omit')
    const status = statuses.shift()
    if (!status) throw Error('offline')
    return {status}
  },async ms=>{elapsed+=ms},()=>elapsed)
  assert.equal(result,'ready')
  assert.equal(elapsed,7000)
})

test('mobile login stops on denial, timeout and cancellation during a request', async () => {
  const {waitForLogin} = load('api/loginReady', {})
  let elapsed = 0, stop = false
  assert.equal(await waitForLogin('',()=>false,async()=>({status:403})), 'closed')
  assert.equal(await waitForLogin('',()=>false,async()=>({status:503}),async ms=>{elapsed+=ms},()=>elapsed),'timeout')
  assert.equal(elapsed,240000)
  assert.equal(await waitForLogin('',()=>stop,async()=>{stop=true;return {status:204}}),'cancelled')
})

test('chat history is scoped to account and room', () => {
  const sql = new DatabaseSync(':memory:')
  const db = load('database/db', {
    'react-native': native,
    'expo-sqlite': { openDatabaseSync: () => ({
      execSync: text => sql.exec(text),
      runSync: (text, args) => sql.prepare(text).run(...args),
      getAllSync: (text, args) => sql.prepare(text).all(...args),
      withTransactionSync: fn => fn()
    }) }
  })
  db.initDB()
  const row = { id: 1, senderId: 2, roomId: 7, message: '', isRead: false }
  db.saveMessage(1, row)
  assert.equal(db.getMessagesFromDB(2, 7).length, 0)
  db.saveMessagesBatch(2, [{ ...row, isRead: true }])
  assert.equal(db.getMessagesFromDB(1, 7)[0].isRead, false)
  assert.equal(db.getMessagesFromDB(2, 7)[0].isRead, true)
  assert.equal(db.getMessagesFromDB(2, 8).length, 0)
  db.clearAccountMessages(1)
  assert.equal(db.getMessagesFromDB(1, 7).length, 0)
  assert.equal(db.getMessagesFromDB(2, 7).length, 1)
  sql.close()
})

test('mobile settings verify storage and cannot re-save a signed-out session', async () => {
  let saved = null
  const storage = {
    getItemAsync: async () => saved,
    setItemAsync: async () => {},
    deleteItemAsync: async () => { saved = null }
  }
  const session = load('api/session', { 'react-native': native, 'expo-secure-store': storage })
  await session.saveSession('fixture')
  await assert.rejects(session.setSessionPersistence(true), /storage failed/)
  assert.equal(await session.isSessionSaved(), false)
  storage.setItemAsync = async (_, token) => { saved = token }
  await session.setSessionPersistence(true)
  assert.equal(await session.isSessionSaved(), true)
  await session.setSessionPersistence(false)
  assert.equal(await session.isSessionSaved(), false)
  assert.equal(await session.readToken(), 'fixture')
  await Promise.all([session.setSessionPersistence(true), session.saveSession(null)])
  assert.equal(saved, null)
  await assert.rejects(session.setSessionPersistence(true), /No mobile session/)
})

test('mobile session is ephemeral unless explicitly persisted and clears on logout', async () => {
  const vault = new Map()
  const deps = {
    'react-native': native,
    '@react-native-async-storage/async-storage': { default: { removeItem: async () => {} } },
    'expo-secure-store': {
      setItemAsync: (key, value) => vault.set(key, value),
      getItemAsync: key => vault.get(key) ?? null,
      deleteItemAsync: key => vault.delete(key)
    }
  }
  const session = load('api/session', deps)
  await session.saveSession('test')
  assert.equal(await session.readToken(), 'test')
  assert.equal(await load('api/session', deps).restoreSession(), null)
  await session.saveSession('test', true)
  assert.equal(await load('api/session', deps).restoreSession(), 'test')
  await session.saveSession(null)
  assert.equal(await session.readToken(), null)
  assert.equal(vault.size, 0)
})

test('recent homes are unique, newest first, limited, account scoped and optional', async () => {
  const store = new Map()
  const history = load('api/history', {
    '@react-native-async-storage/async-storage': { default: {
      getItem: async key => store.get(key),
      removeItem: async key => store.delete(key),
      setItem: async (key, value) => store.set(key, value)
    }}
  })
  await Promise.all(Array.from({length: 22}, (_, n) => history.recordView(1, n + 1)))
  await history.recordView(1, 5)
  const {ids} = await history.historyFor(1)
  assert.equal(ids.length, 20)
  assert.deepEqual(ids.slice(0, 3), [5, 22, 21])
  assert.equal(new Set(ids).size, 20)
  assert.deepEqual((await history.historyFor(2)).ids, [])
  await history.setHistoryEnabled(1, false)
  await history.recordView(1, 4)
  assert.deepEqual((await history.historyFor(1)).ids, [])
  await history.setHistoryEnabled(1, true)
  await history.recordView(1, 2)
  await history.clearHistory(1)
  assert.deepEqual(await history.historyFor(1), {enabled: true, ids: []})
  await history.recordView(2, 3)
  await Promise.all([history.recordView(1, 8), history.forgetHistory(1)])
  assert.equal(store.size, 1)
  assert.deepEqual((await history.historyFor(2)).ids, [3])
})

test('won inputs preserve amounts and reject partial and overflowing numbers', () => {
  const {validAmount, parseAmount, formatPrice} = load('api/price', {})
  assert.equal(formatPrice(5000), '5,000원')
  assert.equal(formatPrice(505000), '505,000원')
  assert.equal(formatPrice(500000), '50만원')
  assert.equal(validAmount('500,000'), true)
  assert.equal(parseAmount('500,000'), 500000)
  for (const value of ['5,00', '-1', '3.5', '50만원', '2147483648']) assert.equal(validAmount(value), false)
})

test('discovery combines terms and filters without reordering the source', () => {
  const {discover} = load('api/discover', {'./matching':load('api/matching',{})})
  const rows = [
    {id:1, title:'남문', address:'역 앞', houseType:'원룸', rent:500000, smokingOk:false, lifestyle:'아침형,청소 분담', isLiked:true},
    {id:2, title:'남문', address:'역 앞', houseType:'투룸', rent:300000, smokingOk:true},
    {id:3, title:'북문'}
  ]
  assert.deepEqual(discover(rows,true,'남문',['비흡연','아침형'],500000,'최신순'), [rows[0]])
  assert.deepEqual(discover(rows,true,'남문 아침형 비흡연',[],0,'최신순'), [rows[0]])
  assert.deepEqual(discover(rows,false,'역 남문',['관심 매물','원룸'],0,'최신순'), [rows[0]])
  assert.deepEqual(discover(rows,false,'',[],400000,'최신순'), [rows[1]])
  assert.deepEqual(discover(rows,false,'',[],0,'낮은순').map(x=>x.id), [2,1,3])
  assert.equal(rows[0].id,1)
})

test('compatibility ignores unreported data, enforces exclusive habits and explains mismatches',()=>{
  const {pick,compare}=load('api/matching',{})
  assert.deepEqual(pick(['아침형','청소 분담'],'저녁형'),['청소 분담','저녁형'])
  const p={tags:['저녁형','청소 분담','비흡연'],budget:300000}
  const result=compare(p,{lifestyle:'아침형',smokingOk:false,rent:280000})
  assert.equal(result.score,67)
  assert.equal(result.no.length,1)
  assert.deepEqual(result.unknown,['청소'])
  assert.equal(compare(p,{}).score,null)
  assert.equal(compare(p,{rent:310000}).score,0)
})

test('video upload isolates auth, rejects unsafe targets and acknowledges only a successful PUT',async t=>{
  const calls=[]
  let target='https://video.invalid/test', fail=false
  t.mock.method(globalThis,'fetch',async()=>({blob:async()=>new Blob(['abcd'],{type:'video/mp4'})}))
  const {uploadVideo}=load('api/video',{
    './axios':{default:{post:async(path,body,opts)=>{calls.push(path);if(opts)assert.equal(opts.params.bytes,4);return {data:target}}}},
    axios:{default:{put:async(url,blob,opts)=>{calls.push('put');assert.equal(opts.withCredentials,false);assert.deepEqual(opts.headers,{'Content-Type':'video/mp4'});if(fail)throw Error('offline')}}}
  })
  const run=()=>uploadVideo(1,'local',()=>{})
  await run()
  assert.deepEqual(calls,['/api/houses/1/video-upload-url','put','/api/houses/1/video-complete'])
  calls.length=0;fail=true
  await assert.rejects(run)
  assert.deepEqual(calls,['/api/houses/1/video-upload-url','put'])
  calls.length=0;target='http://video.invalid'
  await assert.rejects(run)
  assert.deepEqual(calls,['/api/houses/1/video-upload-url'])
})

test('Android STOMP framing stays isolated from web and iOS', () => {
  for (const OS of ['android', 'web', 'ios']) {
    const {chatTransport} = load('api/chatTransport', {'react-native':{Platform:{OS}}})
    assert.equal(chatTransport.forceBinaryWSFrames, OS === 'android')
    assert.equal(chatTransport.appendMissingNULLonIncoming, OS === 'android')
    assert.ok(chatTransport.connectionTimeout > 0 && chatTransport.reconnectDelay > 0)
  }
})

test('match uses one option per habit and excludes missing fields',()=>{
  const {compare,pick}=load('api/matching',{})
  const tags=pick(['23시 전 취침','매일 청소','생활비 10만원 이하'],'01시 이후 취침')
  assert.equal(tags.length,3)
  const r=compare({tags,budget:0},{lifestyle:'매일 청소,23시 전 취침'})
  assert.equal(r.score,50)
  assert.equal(r.unknown.length,1)
  assert.match(r.no[0],/01시 이후 취침/)
})

test('warmup shares the pending readiness request and forgets success after ten seconds',async()=>{
  const {prepareLogin,waitForLogin}=load('api/loginReady',{})
  let n=0,time=1
  const origin='https://fixture.invalid'
  const request=async()=>({status:++n===1?204:403})
  const ready=()=>waitForLogin(origin,()=>false,request,undefined,()=>time)
  const pending=prepareLogin(origin,request,()=>time)
  assert.equal(await ready(),'ready')
  assert.equal(await pending,204)
  assert.equal(await ready(),'ready')
  assert.equal(n,1)
  time+=10001
  assert.equal(await ready(),'closed')
  assert.equal(n,2)
})
