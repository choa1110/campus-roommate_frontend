;(() => {
  if (location.hostname === 'unihouse-example-project.firebaseapp.com') {
    // Start the login flow on the origin holding the verifier. Never forward an incoming code.
    location.replace('https://unihouse-example-project.web.app/')
    return
  }
  const api = "__API_ORIGIN__"
  const button = document.getElementById('enter')
  const age = document.getElementById('age')
  const status = document.getElementById('status')
  const hex = bytes => Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('')
  const session = 'unihouse.session'
  const pending = 'unihouse.pending'
  function retry(message) {
    status.textContent = message
    button.disabled = false
  }
  let pendingProbe, readyUntil=0
  function probe(limit=25000) {
    if(Date.now()<readyUntil)return Promise.resolve(204)
    if(pendingProbe)return pendingProbe
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),limit)
    pendingProbe=Promise.resolve().then(()=>fetch(api+'/login/ready',{
      signal:controller.signal,redirect:'error',cache:'no-store',credentials:'omit'
    })).then(res=>{
      if(res.status===204)readyUntil=Date.now()+10000
      return res.status
    }).catch(()=>0).finally(()=>{clearTimeout(timer);pendingProbe=null})
    return pendingProbe
  }
  // Keep the public page idle until the visitor confirms eligibility.
  if(age)age.onchange=()=>{if(age.checked)void probe()}
  button.onclick = async () => {
    if (!age.checked) {
      age.focus()
      return retry('만 19세 이상 대학생만 참여할 수 있어요. 해당하시면 위 항목에 체크해 주세요.')
    }
    button.disabled = true
    const started = Date.now()
    const progress = () => {
      const elapsed = Math.floor((Date.now()-started)/1000)
      button.textContent = '서버 연결 중 · ' + elapsed + '초'
      status.textContent = elapsed < 10 ? '준비되면 Google 로그인 화면이 열려요.'
        : elapsed < 90 ? '서버를 깨우고 있어요. 이 탭을 열어 두세요.'
        : '첫 연결에 몇 분 걸릴 수 있어요. 자동으로 다시 확인하고 있어요.'
    }
    progress()
    const timer = setInterval(progress,1000)
    try {
      const deadline = Date.now() + 240000
      let delay=1000
      while (true) {
        const remaining=deadline-Date.now()
        if(remaining<=0)return retry('연결이 오래 걸려요. 인터넷 연결을 확인하고 다시 시도해 주세요.')
        const result=await probe(Math.min(25000,remaining))
        if(result===204)break
        if(result===403)return retry('지금은 비공개 테스트가 닫혀 있어요.')
        await new Promise(resolve=>setTimeout(resolve,Math.max(0,Math.min(delay,deadline-Date.now()))))
        delay=Math.min(5000,delay*2)
      }
    } finally {
      clearInterval(timer)
      button.textContent = 'Google 계정으로 로그인'
    }
    if(!age.checked)return retry('로그인 전에 참여 조건을 다시 확인해 주세요.')
    status.textContent = 'Google 로그인으로 이동하고 있어요.'
    try {
      const verifier = hex(crypto.getRandomValues(new Uint8Array(32)))
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
      sessionStorage.setItem(pending, verifier)
      location.assign(api + '/oauth2/authorization/google?challenge=' + hex(new Uint8Array(digest)))
    } catch { retry('브라우저에서 세션 저장을 허용해 주세요.') }
  }
  async function start() {
    const url = new URL(location.href)
    const code = url.searchParams.get('code')
    const callback = ['code','error','token'].some(k => url.searchParams.has(k))
    if (callback) history.replaceState(null, '', '/')
    let token = sessionStorage.getItem(session)
    if (callback) {
      const verifier = sessionStorage.getItem(pending)
      sessionStorage.removeItem(pending)
      sessionStorage.removeItem(session)
      if (url.searchParams.has('error'))
        return retry('로그인이 완료되지 않았어요. 계정 선택 화면에서 초대받은 가천대 Google 계정을 선택해 주세요. 운영자는 기존 Gmail을 사용하세요. 학교 인증 메일은 로그인 후 직접 요청할 수 있어요.')
      if (!/^[a-f0-9]{64}$/.test(verifier || '') || !/^[a-f0-9]{64}$/.test(code || '') ||
          url.searchParams.has('token'))
        return retry('로그인 정보를 확인하지 못했어요. 같은 탭에서 다시 로그인해 주세요.')
      status.textContent = '로그인 확인 중…'
      const result = await fetch(api + '/login/exchange', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({code,verifier}), redirect:'error', cache:'no-store'
      })
      if (!result.ok) return retry('로그인이 만료됐어요. 다시 시도해 주세요.')
      token = (await result.json()).token
      if (typeof token !== 'string' || !token) throw Error()
    }
    if (!token) return retry('')
    status.textContent = '초대 계정을 확인하고 있어요…'
    const app = await fetch(api + '/api/staging/app', {
      headers:{Authorization:'Bearer ' + token}, redirect:'error', cache:'no-store'
    })
    if (!app.ok && ![401,403].includes(app.status)) throw Error('Temporary service error')
    if (!app.ok || !app.headers.get('content-type')?.startsWith('application/javascript')) {
      sessionStorage.removeItem(session)
      return retry('앱을 열 수 없어요. 초대 계정과 서버 상태를 확인해 주세요.')
    }
    const script = document.createElement('script')
    const src = URL.createObjectURL(await app.blob())
    sessionStorage.setItem(session, token)
    script.src = src
    script.onload = () => { URL.revokeObjectURL(src); document.getElementById('gate').remove() }
    script.onerror = () => { URL.revokeObjectURL(src); retry('앱을 다시 열어 주세요.') }
    document.head.append(script)
  }
  start().catch(() => retry('연결에 실패했어요. 잠시 후 다시 시도해 주세요.'))
})()
