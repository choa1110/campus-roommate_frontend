const test=require('node:test')
const assert=require('node:assert/strict')
const ts=require('typescript')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')

test('board socket reconciles changes without inserting pending posts or losing the read window',async()=>{
  const state=[],cleanup=[],focus=[]
  let client,sub,notice,offline
  let rows=Array.from({length:20},(_,i)=>({id:20-i}))
  const modules={
    react:{useRef:current=>({current}),useCallback:f=>f,useState:v=>{
      const i=state.push(v)-1
      return [v,x=>{state[i]=typeof x==='function'?x(state[i]):x}]
    }},
    '@react-navigation/native':{useFocusEffect:f=>{focus.push(f);cleanup.push(f())}},
    'react-native':{AppState:{currentState:'active',addEventListener:()=>({remove(){}})}},
    '@stomp/stompjs':{Client:class{
      constructor(cfg){client=this;Object.assign(this,cfg)}
      activate(){this.connected=true;this.onConnect()}
      subscribe(topic,fn){assert.equal(topic,'/sub/boards');sub=fn}
      deactivate(){this.connected=false}
    }},
    './chatTransport':{},
    './axios':{default:{get:async(url,opts)=>({data:url.endsWith('/counts')?
      {19:{likes:1,comments:2,liked:false}}:rows.filter(r=>!opts.params.cursor||r.id<opts.params.cursor).slice(0,opts.params.size)})}}
  }
  const source=fs.readFileSync(path.resolve(__dirname,'../src/api/boardLive.ts'),'utf8')
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  const api={}
  vm.runInNewContext(js,{require:id=>modules[id],exports:api,AbortController,
    setTimeout:f=>{notice=f;return 1},clearTimeout(){},setInterval:f=>{offline=f;return 2},clearInterval(){}})
  const tick=()=>new Promise(r=>setImmediate(r))
  const feed=api.useBoard('free-posts')
  await tick()
  const ids=i=>Array.from(state[i],r=>r.id)
  const first=ids(0)
  assert.equal(first.length,10)
  rows.unshift({id:22},{id:21})
  sub();sub();notice();await tick()
  assert.deepEqual(ids(0),first)
  assert.deepEqual(ids(1),[22,21])
  assert.equal(state[0][1].activity.comments,2)
  rows=rows.filter(r=>r.id!==20&&r.id!==22)
  sub();notice();await tick()
  assert.equal(ids(0).includes(20),false)
  assert.deepEqual(ids(1),[21])
  feed.accept()
  assert.equal(ids(0)[0],21)
  assert.deepEqual(ids(1),[])
  client.connected=false
  rows.unshift({id:23});offline();notice();await tick()
  assert.deepEqual(ids(1),[23])
  rows.unshift({id:24});client.onConnect();notice();await tick()
  assert.deepEqual(ids(1),[24,23])
  cleanup[0]()
  const refocus=focus[0]()
  assert.equal(state[2],false)
  assert.equal(ids(0)[0],21)
  await tick()
  assert.equal(ids(0)[0],24)
  refocus()
  cleanup.forEach(fn=>fn())
  assert.equal(client.connected,false)
})
