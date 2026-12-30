import { useEffect, useState } from 'react'
import { ScrollView, Text, View, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'
import { color, ui, Chip, Skyline } from './Campus'
import { HabitFields, usePreference } from './Matching'
import { Preference } from '../api/matching'
import { Withdrawal } from './Account'

const base = '/api/members/campus/'
const pad = (n:number) => String(n).padStart(2,'0')

export default function CampusEmail() {
  const { user, refreshUser } = useAuth()
  const [change,setChange] = useState(false)
  const [message,setMessage] = useState('')
  const [busy,setBusy] = useState(false)
  const cache = useQueryClient()
  if (!user) return null
  return <View style={[ui.card,{padding:18,gap:12}]}>
    <Text style={ui.body}>✓ 학교 이메일 인증 완료 · {user.campus}</Text>
    <Text style={ui.note}>{user.campusVerifiedUntil?.slice(0,10)}까지 유효해요. 재학 여부를 보증하지 않아요.</Text>
    {change && <><Text style={ui.note}>다른 학교를 선택하면 현재 인증이 해제되고 새 학교 인증 전까지 이용이 제한돼요.</Text>
      <Schools busy={busy} run={async task=>{
        setBusy(true)
        try { await task() } catch { setMessage('학교 변경에 실패했어요.') } finally {setBusy(false)}
      }} select={async school=>{
        if(school===user.campus){setMessage('현재 학교와 같아요.');return}
        await api.post(base+'select',{school})
        cache.clear()
        await refreshUser()
      }} notice={setMessage}/>
      <Text style={ui.note}>{message}</Text></>}
    <Chip label={change?'취소':'학교 변경'} selected={false} press={()=>setChange(!change)}/>
  </View>
}

type Run = (task:()=>Promise<void>)=>Promise<void>
function Schools({busy,run,select,notice}:{busy:boolean;run:Run;select:(s:string,d:string[])=>Promise<void>;notice:(s:string)=>void}) {
  const [q,setQ] = useState('')
  const schools = useQuery({queryKey:['schools'],queryFn:async()=>(await api.get<Record<string,string[]>>(base+'schools')).data})
  if (schools.isError) return <Chip label="학교 목록 다시 불러오기" selected={false} press={()=>void schools.refetch()}/>
  if (!schools.data) return <ActivityIndicator/>
  const data = schools.data
  if (!Object.values(data).some(domains=>domains.length)) return <View style={{gap:10}}>
    <Text accessibilityRole="alert" style={ui.body}>지금은 학교 인증 메일을 보낼 수 없어요. 잠시 후 다시 확인하거나 담당자에게 문의해 주세요.</Text>
    <Chip label="발송 상태 다시 확인" selected={false} press={()=>void schools.refetch()}/>
  </View>
  const matches = Object.keys(data).filter(s=>s.includes(q.trim())).sort((a,b)=>
    Number(b===q.trim())-Number(a===q.trim()) ||
    Number(!!data[b].length)-Number(!!data[a].length))
  const suggest = (school:string)=>run(async()=>{
    await api.post(base+'suggest',{school})
    notice('검토 요청을 접수했어요. 계정당 가장 최근 요청 한 건이 남아요.')
  })
  return <>
    <TextInput style={ui.input} value={q} maxLength={100} onChangeText={s=>{setQ(s);notice('')}} placeholder="학교명 검색" accessibilityLabel="학교명 검색"/>
    {matches.slice(0,6).map(s=><TouchableOpacity key={s} accessibilityRole="button" disabled={busy}
      style={[ui.row,{minHeight:46,borderBottomWidth:1,borderColor:color.line}]}
      onPress={()=>data[s].length?run(()=>select(s,data[s])):suggest(s)}>
      <Text style={[ui.body,{flex:1}]}>{s}</Text>
      <Text style={data[s].length?ui.tag:ui.note}>{data[s].length?'인증하기  ›':'검토 요청'}</Text>
    </TouchableOpacity>)}
    {!matches.length && <Text style={ui.note}>검색 결과가 없어요. 학교 정식 명칭으로 등록을 요청해 주세요.</Text>}
    {q.trim().length>1 && <TouchableOpacity disabled={busy} onPress={()=>suggest(q.trim())}><Text style={ui.note}>‘{q.trim()}’ 학교 또는 메일 도메인 추가 요청</Text></TouchableOpacity>}
  </>
}

export function Enrollment() {
  const {user,refreshUser,logout} = useAuth()
  const [school,setSchool] = useState('')
  const [domains,setDomains] = useState<string[]>([])
  const [domain,setDomain] = useState('')
  const [id,setId] = useState('')
  const [sent,setSent] = useState(0)
  const [now,setNow] = useState(Date.now())
  const [code,setCode] = useState('')
  const {pref,save}=usePreference()
  const [draft,setDraft]=useState<Preference|null>(null)
  const [expanded,setExpanded]=useState(false)
  const habits=draft??pref
  const selected=habits.tags.length+Number(!!habits.budget)
  const [nickname,setNickname] = useState('')
  const [gender,setGender] = useState('')
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  useEffect(()=>{
    if(!sent)return
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[sent])
  if(!user)return null
  const step=user.campusVerified?3:school?2:1
  const remaining=Math.max(0,300-Math.floor((now-sent)/1000))
  const loginEmail=user.email?.trim().toLowerCase() || ''
  const schoolLogin=loginEmail.endsWith('@gachon.ac.kr')
  const address=schoolLogin ? loginEmail : id.trim().toLowerCase()+'@'+domain
  const run:Run=async task=>{
    if(busy)return
    setBusy(true); setNotice('')
    try {await task()} catch(e){
      const status=isAxiosError(e)?e.response?.status:0
      setNotice(status===429?'발송 간격은 1분이고 최근 1시간 동안 최대 5회까지 받을 수 있어요.':
        status===403&&step===2?'초대 신청 때 등록한 본인 학교 이메일을 사용해 주세요.':
        status===409?'이미 사용 중인 학교 이메일이에요.':status===503?'메일을 보내지 못했어요. 잠시 후 다시 시도해 주세요.':
        status===400&&step===2&&sent?'번호가 틀렸거나 만료됐어요. 5회 오류 시 재발송이 필요해요.':'입력 내용과 연결 상태를 확인한 뒤 다시 시도해 주세요.')
    } finally {setBusy(false)}
  }
  const send=()=>run(async()=>{
    await api.post(base+'request',{address})
    setSent(Date.now());setNow(Date.now());setCode('')
  })
  const button=(label:string,action:()=>void,disabled=false)=><TouchableOpacity accessibilityRole="button"
    disabled={disabled||busy} onPress={action} style={[ui.action,(disabled||busy)&&{opacity:0.5}]}><Text style={ui.label}>{label}</Text></TouchableOpacity>
  return <ScrollView style={ui.page} keyboardShouldPersistTaps="handled">
    <View style={[ui.column,{maxWidth:520,paddingTop:48}]}>
      <View style={{backgroundColor:color.pale,borderRadius:22,padding:22,minHeight:134,overflow:'hidden'}}>
        <Skyline/><Text style={{color:color.teal,fontWeight:'800'}}>UniHouse    0{step} / 03</Text>
        <Text style={[ui.title,{fontSize:23,marginTop:12}]}>{['','학교를 찾아주세요','학교 이메일 인증','프로필 만들기'][step]}</Text>
        <View style={[ui.row,{marginTop:18}]}>{[1,2,3].map(n=><View key={n} style={{width:42,height:4,borderRadius:4,backgroundColor:step>=n?color.teal:'white'}}/>)}</View>
      </View>
      <View style={[ui.card,{padding:20,gap:14}]}>
        {step===1&&<>
          <Text style={ui.body}>{user.campus?user.campus+' · 학교 이메일을 인증해 주세요.':'학교 이메일을 인증해야 가입이 완료돼요.'}</Text>
          <Schools busy={busy} run={run} notice={setNotice} select={async (s,d)=>{
            await api.post(base+'select',{school:s})
            setSchool(s);setDomains(d);setDomain(d[0]);setId('')
          }}/>
          <Text style={ui.note}>학교 목록은 대학정보 공공데이터 기준이며, 학생 메일 주소를 확인한 학교부터 지원해요. 인증은 1년간 유효해요.</Text>
        </>}
        {step===2&&<>
          <Text style={ui.title}>{school}</Text>
          {!sent && schoolLogin ? (domains.includes('gachon.ac.kr') ? <>
            <Text style={ui.note}>로그인한 가천대 이메일로 인증번호를 보내요.</Text>
            <Text style={ui.body}>{address}</Text>
            {button('인증번호 받기',send)}
          </> : <Text style={ui.note}>아래에서 학교를 변경해 가천대학교를 선택해 주세요.</Text>) : !sent?<><Text style={ui.note}>이메일에서 @ 앞부분을 입력하고 도메인을 선택하세요.</Text>
            <TextInput style={ui.input} value={id} onChangeText={setId} autoCapitalize="none" maxLength={64} placeholder="학교 이메일 아이디" accessibilityLabel="학교 이메일 아이디"/>
            <View style={ui.wrap}>{domains.map(d=><Chip key={d} label={'@'+d} selected={d===domain} press={()=>setDomain(d)}/>)}</View>
            {!!id.trim() && <Text style={ui.note}>{id.includes('@')?'@ 앞의 아이디만 입력해 주세요.':'받을 주소  '+address}</Text>}
            {button('인증번호 받기',send,!id.trim()||id.includes('@'))}</>:<>
            <Text style={ui.body}>{address}</Text>
            <Text style={ui.note}>{remaining?'메일로 보낸 6자리 번호를 입력해 주세요. 남은 시간 '+pad(Math.floor(remaining/60))+':'+pad(remaining%60):'인증 시간이 지났어요. 다시 보내기를 눌러 새 번호를 받아 주세요.'}</Text>

            <TextInput style={[ui.input,{letterSpacing:5,textAlign:'center'}]} keyboardType="number-pad" placeholder="인증번호 6자리"
              accessibilityLabel="인증번호" value={code} onChangeText={s=>setCode(s.replace(/\D/g,'').slice(0,6))} maxLength={6}/>
            {button('인증 완료',()=>run(async()=>{await api.post(base+'confirm',{code});await refreshUser()}),!remaining||code.length!==6)}
            {button(remaining>240?(remaining-240)+'초 후 재발송':'다시 보내기',send,remaining>240)}
          </>}
          <TouchableOpacity disabled={busy} onPress={()=>{setSchool('');setSent(0);setCode('');setNotice('')}}><Text style={ui.note}>‹ 학교 또는 이메일 변경</Text></TouchableOpacity>
        </>}
        {step===3&&<>
          <Text style={ui.body}>✓ {user.campus} 이메일 인증 완료</Text>
          <TextInput style={ui.input} accessibilityLabel="닉네임" placeholder="공개 닉네임 (최대 24자)" value={nickname} onChangeText={setNickname} maxLength={24}/>
          <Text style={ui.note}>룸메이트 찾기에 사용할 성별</Text>
          <View style={ui.row}>{['FEMALE','MALE'].map(g=><Chip key={g} label={g==='MALE'?'남성':'여성'} selected={gender===g} press={()=>setGender(g)}/>)}</View>
          <View style={{padding:14,gap:10,borderRadius:16,backgroundColor:color.paper}}>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)}>
              <Text style={[ui.body,{fontWeight:'700'}]}>생활패턴과 월세 예산 · 선택</Text>
              <Text style={[ui.note,{marginVertical:6}]}>룸메이트 글에서 나와 맞는 조건을 비교해요. 이 기기에만 저장되며 프로필에서 바꿀 수 있어요.</Text>
              <Text style={{color:color.teal,fontWeight:'700'}}>{selected?selected+'개 선택  ·  ':''}{expanded?'접기  −':'조건 고르기  ＋'}</Text>
            </TouchableOpacity>
            {expanded&&<HabitFields draft={habits} setDraft={setDraft}/>}
          </View>
          {button('UniHouse 시작하기',()=>run(async()=>{
            if(draft) {
              try { await save(draft) }
              catch { setDraft(null);setNotice('이 기기에 저장할 수 없어 선택을 해제했어요. 조건 없이 시작하거나 다시 선택해 주세요.');return }
            }
            await api.put('/api/members/profile',{nickname:nickname.trim(),gender,campus:user.campus})
            await refreshUser()
          }),!nickname.trim()||!gender)}
        </>}
        {!!notice&&<Text accessibilityRole="alert" style={ui.body}>{notice}</Text>}
        {busy&&<ActivityIndicator/>}
      </View>
      <TouchableOpacity onPress={logout}><Text style={[ui.note,{textAlign:'center',padding:8}]}>로그아웃</Text></TouchableOpacity>
      <Withdrawal/>
    </View>
  </ScrollView>
}
