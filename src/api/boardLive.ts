import {useCallback, useRef, useState} from 'react'
import {useFocusEffect} from '@react-navigation/native'
import {AppState} from 'react-native'
import {Client} from '@stomp/stompjs'
import api,{readToken,WS_URL} from './axios'
import {chatTransport} from './chatTransport'

export type Board = 'houses'|'roommates'|'free-posts'
export type Counts = {likes:number;comments:number;liked:boolean}
type Row = {id:number;likeCount?:number;isLiked?:boolean;activity?:Counts}

const listeners = new Set<(changes:Set<string>)=>void>()
let pendingSignals=new Set<string>()
let connection:Client|undefined
let timer:ReturnType<typeof setTimeout>|undefined
function notify(scope='refresh'){
  pendingSignals.add(scope)
  if(timer)return
  timer=setTimeout(()=>{
    timer=undefined
    const changes=pendingSignals
    pendingSignals=new Set()
    listeners.forEach(fn=>fn(changes))
  },300)
}
let inbox:{id:number;refresh:()=>void}|undefined
export function watchInbox(id:number,refresh:()=>void){
  inbox={id,refresh}
  let channel=connection?.connected?connection.subscribe('/sub/user/'+id+'/list',refresh):undefined
  const off=subscribe(changes=>{if(changes.size)refresh()})
  return ()=>{inbox=undefined;if(connection?.connected)channel?.unsubscribe();off()}
}
function subscribe(fn:(changes:Set<string>)=>void){
  listeners.add(fn)
  if(!connection){
    const client:Client=new Client({
      ...chatTransport,brokerURL:WS_URL,
      beforeConnect:async c=>{
        const token=await readToken()
        if(!token){void c.deactivate();return}
        c.connectHeaders={Authorization:'Bearer '+token}
      },
      onConnect:()=>{
        if(connection!==client)return
        if(inbox)client.subscribe('/sub/user/'+inbox.id+'/list',inbox.refresh)
        client.subscribe('/sub/boards',m=>notify(m?.body||'refresh'))
        notify()
      }
    })
    connection=client
    client.activate()
  }
  return ()=>{
    listeners.delete(fn)
    if(!listeners.size){
      const client=connection
      connection=undefined
      if(timer)clearTimeout(timer)
      timer=undefined
      void client?.deactivate()
    }
  }
}

// Only the visible screen listens. A reconnect or return from the background
// refreshes the authoritative HTTP snapshot, including missed deletions.
export function useBoardSignal(refresh:()=>void,enabled=true,scope?:Board){
  const action=useRef(refresh)
  action.current=refresh
  useFocusEffect(useCallback(()=>{
    if(!enabled)return
    const off=subscribe(changes=>{if(!scope||changes.has('refresh')||changes.has(scope))action.current()})
    const state=AppState.addEventListener('change',s=>{if(s==='active')notify()})
    const retry=setInterval(()=>{if(!connection?.connected&&AppState.currentState==='active')notify()},30000)
    return ()=>{off();state.remove();clearInterval(retry)}
  },[enabled,scope]))
}

export async function withCounts<T extends Row>(board:Board,rows:T[],signal:AbortSignal){
  const totals:Record<number,Counts>={}
  for(let i=0;i<rows.length;i+=100){
    const ids=rows.slice(i,i+100).map(x=>x.id).join(',')
    const {data}=await api.get('/api/boards/'+board+'/counts',{params:{ids},signal})
    Object.assign(totals,data)
  }
  return rows.map(row=>{
    const activity=totals[row.id]??{comments:0,likes:0,liked:false}
    if(board==='houses'){activity.likes=row.likeCount??0;activity.liked=!!row.isLiked}
    return {...row,activity}
  })
}

export function useBoard<T extends Row>(board:Board,enabled=true,preview=false){
  const [items,setItems]=useState<T[]>([])
  const [pending,setPending]=useState<T[]>([])
  const [loading,setLoading]=useState(true)
  const [failed,setFailed]=useState(false)
  const [more,setMore]=useState(false)
  const [moreFailed,setMoreFailed]=useState(false)
  const [loadingMore,setLoadingMore]=useState(false)
  const [attempt,retryNow]=useState(0)
  const retry=()=>retryNow(v=>v+1)
  const run=useRef<(next?:boolean)=>void>(()=>{})
  // Reuse only a short-lived first page in the same authenticated screen.
  const snapshot=useRef<{board:Board;rows:T[];expires:number}|null>(null)
  const accept=useRef(()=>{})
  useFocusEffect(useCallback(()=>{
    if(!enabled){snapshot.current=null;setItems([]);setPending([]);return}
    let active=true, running=false, queued=false, initialized=false
    let limit=10, high=0
    let latest:T[]=[]
    const controller=new AbortController()
    const {signal}=controller
    const saved=snapshot.current
    const cached=saved?.board===board && saved.expires>Date.now()?saved.rows:null
    setLoading(!cached);setFailed(false);setPending([]);setItems(cached??[]);setMore(false)
    setMoreFailed(false);setLoadingMore(false)
    const publish=()=>{
      const visible=latest.filter(r=>r.id<=high)
      setPending(latest.filter(r=>r.id>high))
      const displayed=preview?visible.slice(0,5):visible
      snapshot.current={board,rows:displayed.slice(0,10),expires:Date.now()+15000}
      setItems(displayed)
    }
    accept.current=()=>{
      if(!active)return
      high=latest.reduce((m,r)=>Math.max(m,r.id),high)
      limit=Math.max(limit,latest.length)
      publish()
    }
    const load=async(next=false)=>{
      if(!active)return
      if(running){if(!next)queued=true;return}
      running=true
      const size=limit+(next?10:0)
      if(next)setLoadingMore(true)
      try{
        const page=board==='free-posts'
        let rows:T[]=[]
        if(!page) rows=(await api.get<T[]>('/api/'+board,{signal})).data
        else {
          let needed=size+1
          for(;;){
            const amount=Math.min(100,Math.max(11,needed-rows.length))
            const cursor=rows.length?rows[rows.length-1].id:undefined
            const batch=(await api.get<T[]>('/api/'+board,{signal,params:{size:amount,cursor}})).data
            if(cursor!=null && batch.some(row=>row.id>=cursor))break
            rows.push(...batch)
            if(batch.length<amount)break
            needed=size+1+(initialized?rows.filter(r=>r.id>high).length:0)
            if(rows.length>=needed)break
          }
        }
        const fresh=initialized?rows.filter(r=>r.id>high).length:0
        const end=page?size+fresh:rows.length
        const slice=rows.slice(0,end)
        const data=await withCounts(board,slice,signal)
        if(!active)return
        latest=data
        limit=size
        if(!initialized)high=latest.reduce((m,r)=>Math.max(m,r.id),0)
        initialized=true
        setMore(page&&rows.length>end);setFailed(false);setMoreFailed(false)
        publish()
      }catch(error:any){
        if(active && (!initialized||[401,403,404].includes(error?.response?.status))){
          snapshot.current=null
          latest=[]
          initialized=false
          setItems([]);setPending([]);setFailed(true)
        }
        if(active && next)setMoreFailed(true)
      }finally{
        running=false
        if(active){
          setLoading(false);setLoadingMore(false)
          if(queued){queued=false;void load()}
        }
      }
    }
    run.current=load
    void load()
    return ()=>{active=false;controller.abort()}
  },[board,enabled,preview,attempt]))
  useBoardSignal(()=>run.current(),enabled,board)
  return {items,pending,loading,failed,retry,accept:()=>accept.current(),moreFailed,loadingMore,
    loadMore:()=>{if(more&&!loadingMore)run.current(true)}}
}
