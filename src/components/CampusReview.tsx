import { useState } from 'react'
import { Text, TextInput, View, ScrollView, TouchableOpacity } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import api from '../api/axios'
import { Chip, ui } from './Campus'

const route='/api/members/campus/admin'
type Entry={school:string;domain:string;evidence:string;enabled:boolean}
const empty={school:'',domain:'',evidence:'',enabled:true}

export default function CampusReview(){
  const [open,setOpen]=useState(false)
  const [entry,setEntry]=useState(empty)
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const {data,refetch,isError}=useQuery({queryKey:['campus-review'],enabled:open,
    queryFn:async()=>(await api.get<{entries:Entry[];pending:string[]}>(route)).data})
  const save=async(enabled:boolean)=>{
    setBusy(true)
    try {
      await api.put(route,{...entry,enabled})
      await refetch()
      setEntry(empty)
      setNotice('저장했어요.')
    } catch {setNotice('학교명, 도메인 중복 여부와 공식 안내 주소를 확인하세요.')}
    finally {setBusy(false)}
  }
  return <View style={[ui.card,{padding:16,gap:12}]}>
    <Chip label={open?'학교 관리 닫기':'학교 인증 관리'} selected={open} press={()=>setOpen(!open)}/>
    {open&&<>
      <Text style={ui.note}>학교가 발급하는 학생 메일인지 공식 안내에서 확인하세요. 공용 메일과 교직원 전용 주소는 허용하지 마세요.</Text>
      {isError&&<Text style={ui.note}>목록을 불러오지 못했어요.</Text>}
      <Text style={ui.body}>검토 요청 · {data?.pending.length??0}</Text>
      <View style={ui.wrap}>{data?.pending.map(s=><Chip key={s} label={s} selected={false} press={()=>setEntry({...empty,school:s})}/>)}</View>
      <ScrollView nestedScrollEnabled style={{maxHeight:155}}>
        {data?.entries.map(e=><TouchableOpacity key={e.domain} style={{paddingVertical:8}} onPress={()=>{setEntry(e);setNotice('')}}>
          <Text style={ui.note}>{e.enabled?'사용':'중지'} · {e.school} · @{e.domain}</Text>
        </TouchableOpacity>)}
      </ScrollView>
      {(['school','domain','evidence'] as const).map((k,i)=><TextInput key={k} autoCapitalize="none" style={ui.input}
        value={entry[k]} placeholder={['학교 정식 명칭','학생 이메일 도메인 (@ 제외)','공식 안내 https://'][i]}
        onChangeText={s=>setEntry({...entry,[k]:s})}/>)}
      <Text style={ui.note}>도메인 중지 시 해당 인증이 모두 해제됩니다.</Text>
      {!busy&&<View style={ui.wrap}>
        <Chip label="등록 또는 활성화" selected press={()=>void save(true)}/>
        {data?.entries.some(e=>e.domain===entry.domain&&e.enabled)&&<Chip label="인증 중지" selected={false} press={()=>void save(false)}/>}
        <Chip label="새로 작성" selected={false} press={()=>setEntry(empty)}/>
      </View>}
      {!!notice&&<Text style={ui.body}>{notice}</Text>}
    </>}
  </View>
}
