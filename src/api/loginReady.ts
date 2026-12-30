// Cache only anonymous readiness, never credentials or an invitation decision.
let probe: {origin:string; result:Promise<number>} | undefined
let ready: {origin:string; until:number} | undefined
export function prepareLogin(origin:string, request=fetch, now=Date.now, limit=25000) {
  if(ready?.origin===origin && ready.until>now())return Promise.resolve(204)
  if(probe?.origin===origin)return probe.result
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),limit)
  const result=Promise.resolve().then(()=>request(origin+'/login/ready',{
    signal:controller.signal, credentials:'omit', cache:'no-store', redirect:'error'
  })).then(r=>{
    if(r.status===204)ready={origin,until:now()+10000}
    return r.status
  }).catch(()=>0).finally(()=>{
    clearTimeout(timer)
    if(probe?.result===result)probe=undefined
  })
  probe={origin,result}
  return result
}

export async function waitForLogin(
  origin: string,
  cancelled: () => boolean,
  request = fetch,
  pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
  now = Date.now,
): Promise<'ready' | 'closed' | 'timeout' | 'cancelled'> {
  const deadline = now() + 240000
  let delay=1000
  while (!cancelled() && now()<deadline) {
    const status=await prepareLogin(origin,request,now,Math.min(25000,deadline-now()))
    if (cancelled()) return 'cancelled'
    if (status===204)return 'ready'
    if (status===403)return 'closed'
    await pause(Math.max(0,Math.min(delay,deadline-now())))
    delay=Math.min(5000,delay*2)
  }
  return cancelled() ? 'cancelled' : 'timeout'
}
