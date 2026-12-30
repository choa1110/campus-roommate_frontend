import {useState} from 'react'
import {Text,View,TextInput,TouchableOpacity} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import api from '../api/axios'
import {labels,libraryKey} from '../api/library'
import {useAuth} from '../contexts/AuthContext'
import {Chip,ui,color} from './Campus'

type Notice={id:number;title:string;body:string;published:boolean}
type Ops={metrics:Record<string,number>;campuses:{campus:string;members:number}[]
  content:{id:number;title:string;hidden:boolean}[];notices:Notice[]}
const path='/api/safety/'
const measures:Record<string,string>={activeToday:'오늘 활동 회원',requests:'요청',slow:'1초 초과',errors:'서버 오류',limited:'요청 제한',heapMB:'힙 MB',uptime:'가동 초'}
function Button({label,run,busy=false}:{label:string;run:()=>void;busy?:boolean}){
  return <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={run} style={[ui.action,{opacity:busy?0.5:1}]}><Text style={ui.label}>{label}</Text></TouchableOpacity>
}
export function Announcements(){
  const list=useQuery({queryKey:['notices'],queryFn:async()=>(await api.get<Notice[]>(path+'notices')).data,refetchInterval:120000})
  const [expanded,set]=useState(0)
  if(!list.data?.length)return null
  return <View style={[ui.card,{padding:14,gap:8}]}>
    {list.data.slice(0,3).map(n=><TouchableOpacity key={n.id} accessibilityRole="button" accessibilityState={{expanded:expanded===n.id}} style={{paddingVertical:10}} onPress={()=>set(expanded===n.id?0:n.id)}>
      <Text style={ui.tag}>공지  ·  {n.title}  {expanded===n.id?'−':'＋'}</Text>
      {expanded===n.id&&<Text style={ui.body}>{n.body}</Text>}
    </TouchableOpacity>)}
  </View>
}

function Usage(){
  const {user}=useAuth()
  const key=libraryKey(user?.id??0,'usage')
  const [service,set]=useState('Render')
  const [value,change]=useState('')
  const [failed,fail]=useState(false)
  const query=useQuery({queryKey:[key],queryFn:async():Promise<Record<string,{pct:number;date:string}>>=>JSON.parse(await AsyncStorage.getItem(key)??'{}')})
  async function save(){
    if(!value.trim()||!Number.isFinite(Number(value))||Number(value)<0||!query.data)return
    try{
      await AsyncStorage.setItem(key,JSON.stringify({...query.data,[service]:{pct:Number(value),date:new Date().toLocaleDateString()}}))
      await query.refetch();change('');fail(false)
    }catch{fail(true)}
  }
  return <View style={{gap:10}}>
    <Text style={ui.body}>무료 한도 점검</Text>
    <Text style={ui.note}>각 콘솔에서 가장 많이 사용한 항목의 한도 대비 비율을 입력하세요. 이 기기에만 기록하며 실제 청구액과 자동 연동되지 않아요.</Text>
    {['Render','Neon','Firebase','AWS'].map(s=>{
      const row=query.data?.[s]
      return <View key={s} style={ui.row}><Chip label={s} selected={s===service} press={()=>{set(s);change('')}}/>
        <Text style={[ui.note,{flex:1,color:(row?.pct??0)>=80?'#9D3A16':color.teal}]}>{row?row.date+' · '+row.pct+'%'+(row.pct>=80?' · 한도 확인':''):'미입력'}</Text>
      </View>
    })}
    <TextInput style={ui.input} placeholder={service+' 사용률 (%)'} keyboardType="decimal-pad" value={value} onChangeText={change}/>
    <Button label="사용률 기록" busy={!query.data||!value.trim()||!Number.isFinite(+value)||+value<0} run={()=>void save()}/>
    {(failed||query.isError)&&<Text>기기 저장 공간을 확인해 주세요.</Text>}
  </View>
}

export default function Operations(){
  const [tab,select]=useState('현황')
  const [board,setBoard]=useState('free-posts')
  const [page,setPage]=useState(0)
  const [title,setTitle]=useState(''),[body,setBody]=useState('')
  const cache=useQueryClient()
  const [busy,lock]=useState(false),[failed,fail]=useState(false)
  const query=useQuery({queryKey:['operations',board,page],refetchInterval:30000,queryFn:async()=>(await api.get<Ops>(path+'operations',{params:{board,page}})).data})
  async function update(route?:string){
    lock(true);fail(false)
    try{
      if(route)await api.put(path+route)
      else{await api.post(path+'notices',{title,body});setTitle('');setBody('')}
      await Promise.all(['operations','notices','moderation'].map(k=>cache.invalidateQueries({queryKey:[k]})))
    }catch{fail(true)}finally{lock(false)}
  }
  const data=query.data
  return <View style={[ui.card,{padding:16,gap:14}]}>
    <Text style={ui.title}>관리자 도구</Text>
    <View style={ui.wrap}>{['현황','게시글','공지','사용량'].map(s=><Chip key={s} label={s} selected={tab===s} press={()=>select(s)}/>)}</View>
    {query.isError&&<Button label="현황 다시 불러오기" run={()=>void query.refetch()}/>}
    {failed&&<Text accessibilityRole="alert">처리되지 않았어요. 권한과 입력 내용을 확인하세요.</Text>}
    {tab==='현황'&&data&&<>
      <Text style={ui.body}>학교별 인증 회원</Text>
      {data.campuses.map(c=><Text key={c.campus} style={ui.note}>{c.campus}  ·  {c.members}명</Text>)}
      <View style={ui.wrap}>{Object.entries(measures).map(([k,label])=><View key={k} style={{flexBasis:'45%',flexGrow:1,padding:12,borderRadius:12,backgroundColor:color.pale}}>
        <Text style={ui.note}>{label}</Text><Text style={ui.title}>{data.metrics[k]}</Text>
      </View>)}</View>
      <Text style={ui.note}>서버 재시작 시 초기화됩니다. 오늘 활동 회원은 한국 시간 기준으로 이 서버에서 인증 요청에 성공한 회원 수예요.</Text>
    </>}
    {tab==='사용량'&&<Usage/>}
    {tab==='게시글'&&<>
      <View style={ui.wrap}>{Object.entries(labels).map(([key,label])=><Chip key={key} label={label} selected={key===board} press={()=>{setBoard(key);setPage(0)}}/>)}</View>
      {data?.content.map(p=><View key={p.id} style={ui.row}>
        <Text style={[ui.body,{flex:1}]}>#{p.id}  {p.title}</Text>
        <Button busy={busy} label={p.hidden?'복구':'숨김'} run={()=>void update('content/'+board+'/'+p.id+'?hide='+!p.hidden)}/>
      </View>)}
      {!data?.content.length&&<Text style={ui.note}>{query.isFetching?'불러오는 중':'표시할 글이 없습니다.'}</Text>}
      <View style={ui.row}><Button label="이전" busy={!page} run={()=>setPage(page-1)}/><Text>{page+1}</Text><Button label="다음" busy={data?.content.length!==10} run={()=>setPage(page+1)}/></View>
    </>}
    {tab==='공지'&&<>
      <Text style={ui.note}>공개한 공지 중 최근 작성한 3건을 회원 홈에 표시합니다.</Text>
      <TextInput maxLength={120} style={ui.input} placeholder="공지 제목" value={title} onChangeText={setTitle}/>
      <TextInput multiline maxLength={1000} style={[ui.input,{minHeight:100}]} placeholder="내용" value={body} onChangeText={setBody}/>
      <Button busy={busy||!title.trim()||!body.trim()} label="초안 저장" run={()=>void update()}/>
      {data?.notices.map(n=><View key={n.id} style={{gap:8}}>
        <Text style={ui.body}>{n.published?'게시 중':'비공개'} · {n.title}</Text>
        <Text style={ui.note}>{n.body}</Text>
        <Button busy={busy} label={n.published?'내리기':'회원에게 게시'} run={()=>void update('notices/'+n.id+'?publish='+!n.published)}/>
      </View>)}
    </>}
  </View>
}
