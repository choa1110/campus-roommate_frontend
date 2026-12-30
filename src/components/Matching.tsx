import {useState} from 'react'
import {Text,View,TouchableOpacity} from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {useAuth} from '../contexts/AuthContext'
import {compare,emptyPreference,groups,pick,Preference} from '../api/matching'
import {Listing} from '../api/discover'
import {Chip,ui,color} from './Campus'

export function usePreference(){
  const {user}=useAuth()
  const key='unihouse.match.'+user?.id
  const cache=useQueryClient()
  const query=useQuery({queryKey:[key],enabled:!!user,queryFn:async()=>{
    const stored=await AsyncStorage.getItem(key)
    if(!stored)return emptyPreference
    const data=JSON.parse(stored)
    return Array.isArray(data?.tags)&&Number.isFinite(data?.budget)?data as Preference:emptyPreference
  }})
  return {pref:query.data||emptyPreference,save:async(p:Preference)=>{
    await AsyncStorage.setItem(key,JSON.stringify(p))
    cache.setQueryData([key],p)
  }}
}

export function HabitFields({draft,setDraft}:{draft:Preference;setDraft:(next:Preference)=>void}){
  return <View style={{gap:14}}>
      {groups.map(([name,...opts])=><View key={name} style={{gap:6}}><Text style={ui.body}>{name}</Text><View style={ui.wrap}>
        {opts.map(t=><Chip key={t} label={t} selected={draft.tags.includes(t)} press={()=>setDraft({...draft,tags:pick(draft.tags,t)})}/>)}
      </View></View>)}
      <Text style={ui.body}>월세 예산</Text>
      <View style={ui.wrap}>{[0,30,40,50,60,80,100].map(n=><Chip key={n} label={n?n+'만원':'무관'} selected={n*10000===draft.budget} press={()=>setDraft({...draft,budget:n*10000})}/>)}</View>
  </View>
}

export function Criteria({after}:{after:(enabled:boolean)=>void}){
  const {pref,save}=usePreference()
  const [draft,setDraft]=useState<Preference|null>(null)
  const [error,setError]=useState(false)
  const count=pref.tags.length+Number(!!pref.budget)
  async function commit(p:Preference){
    try {await save(p);setDraft(null);after(!!(p.tags.length||p.budget));setError(false)}
    catch{setError(true)}
  }
  return <View style={{borderRadius:18,padding:16,backgroundColor:color.pale,gap:10}}>
    <TouchableOpacity accessibilityRole="button" onPress={()=>setDraft(draft?null:pref)} style={ui.row}>
      <Text style={[ui.body,{flex:1}]}>{count?'내 매칭 조건 '+count+'개':'어떤 룸메이트를 찾으세요?'}</Text>
      <Text style={{color:color.teal,fontWeight:'700'}}>{draft?'닫기':count?'조건 수정':'궁합 설정 ›'}</Text>
    </TouchableOpacity>
    {draft&&<>
      <Text style={ui.note}>이 기기에만 저장해요. 선택한 조건을 다시 누르면 해제돼요.</Text>
      <HabitFields draft={draft} setDraft={setDraft}/>
      <Text style={ui.note}>둘 다 입력한 조건 중 일치하는 비율이에요. 모든 조건의 비중은 같고 미입력 항목은 계산에서 제외해요.</Text>
      <View style={ui.row}><Chip label="초기화" selected={false} press={()=>void commit(emptyPreference)}/>
        <TouchableOpacity style={[ui.action,{flex:1}]} onPress={()=>void commit(draft)}><Text style={ui.label}>적용하기</Text></TouchableOpacity></View>
      {error&&<Text accessibilityRole="alert">저장할 수 없어요. 기기 저장 공간을 확인해 주세요.</Text>}
    </>}
  </View>
}

export function Match({item,detail=false}:{item:Listing;detail?:boolean}){
  const {pref}=usePreference()
  const {user}=useAuth()
  if(item.writerId===user?.id||(!pref.tags.length&&!pref.budget))return null
  const result=compare(pref,item)
  return <View style={{padding:12,borderRadius:12,backgroundColor:color.paper,gap:5}}>
    <Text style={[ui.body,{color:color.teal}]}>{result.score===null?'비교할 정보가 부족해요':'생활 궁합 '+result.score+'%  ·  '+result.yes.length+'/'+result.total+'개 일치'}</Text>
    {!!result.yes.length&&<Text style={ui.note}>✓ {result.yes.join(' · ')}</Text>}
    {!!result.no.length&&<Text style={[ui.note,{color:'#91471F'}]}>조율 필요  {result.no.join(' / ')}</Text>}
    {!!result.unknown.length&&<Text style={ui.note}>미입력  {result.unknown.join(' · ')}</Text>}
    {detail&&<Text style={ui.note}>서로 입력한 조건만 같은 비중으로 비교했어요.</Text>}
  </View>
}
