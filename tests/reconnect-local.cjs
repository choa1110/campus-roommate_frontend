// Standalone integration check: only ephemeral loopback connections, no real credentials.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {once}=require('node:events')
const ts=require('typescript')
const {Client}=require('@stomp/stompjs')
const {WebSocket,WebSocketServer}=require('ws')
const compiled=ts.transpileModule(fs.readFileSync(require.resolve('../src/api/chatTransport.ts'),'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText

async function check(OS){
  const mod={}
  new Function('exports','require',compiled)(mod,()=>({Platform:{OS}}))
  const server=new WebSocketServer({host:'127.0.0.1',port:0})
  await once(server,'listening')
  let subscriptions=0,closes=0,connects=0,recovered,failed,timer
  const result=new Promise((resolve,reject)=>{recovered=resolve;failed=reject})
  const client=new Client({...mod.chatTransport,
    webSocketFactory:()=>new WebSocket('ws://127.0.0.1:'+server.address().port),
    onWebSocketClose:()=>{closes++},
    onConnect:()=>{
      connects++
      client.subscribe('/sub/chat/room/1',m=>{if(m.body==='ok')recovered()})
    }
  })
  server.on('connection',s=>s.on('message',(data,binary)=>{
    const msg=data.toString()
    if(msg.startsWith('CONNECT')){
      if(binary!==(OS==='android'))return failed(new Error('Wrong frame type'))
      s.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0')
    }else if(msg.startsWith('SUBSCRIBE')){
      if(++subscriptions===1)return s.terminate()
      const id=msg.match(/^id:([^\n]+)/m)[1]
      s.send('MESSAGE\nsubscription:'+id+'\nmessage-id:fixture\ndestination:/sub/chat/room/1\n\nok\0')
    }
  }))
  try{
    timer=setTimeout(()=>failed(new Error('No reconnect')),15000)
    client.activate()
    await result
    assert.deepEqual([connects,subscriptions,closes],[2,2,1])
    console.log(OS,'PASS: socket lost, reconnected, subscribed again and received fixture')
  }finally{
    clearTimeout(timer)
    await client.deactivate({force:true})
    for(const s of server.clients)s.terminate()
    server.close()
  }
}
Promise.all(['android','web'].map(check)).catch(e=>{console.error(e.message);process.exitCode=1})
