import {useState} from 'react'
import {Text,View,TouchableOpacity} from 'react-native'
import {useQuery} from '@tanstack/react-query'
import api from '../api/axios'
import {ui,color} from './Campus'

const labels={pending:'대기 신고',fraud:'사기 의심',hidden:'숨긴 매물',suspended:'정지 계정',members:'인증 회원',cleanup:'영상 정리 대기'}
type Flagged={id:number;title:string;hidden:boolean}
export default function ReviewBoard(){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState(false)
  const board=useQuery({queryKey:['moderation'],refetchInterval:30000,queryFn:async()=>{
    const [summary,flagged]=await Promise.all([api.get<Record<string,number>>('/api/safety/dashboard'),api.get<Flagged[]>('/api/safety/flagged')])
    return {stats:summary.data,items:flagged.data}
  }})
  async function toggle(item:Flagged){
    setBusy(true);setError(false)
    try{await api.put('/api/safety/flagged/'+item.id,null,{params:{hide:!item.hidden}});await board.refetch()}
    catch{setError(true)}finally{setBusy(false)}
  }
  return <View style={[ui.card,{gap:14,padding:16}]}>
    <View style={ui.row}><Text style={[ui.title,{flex:1}]}>운영 현황</Text>
      <TouchableOpacity onPress={()=>void board.refetch()}><Text style={ui.tag}>{board.isFetching?'갱신 중':'새로고침'}</Text></TouchableOpacity></View>
    {board.data&&<>
      <View style={ui.wrap}>{Object.entries(labels).map(([key,title])=><View key={key} style={{flexGrow:1,flexBasis:'30%',minWidth:92,padding:12,borderRadius:14,backgroundColor:key==='fraud'?'#FFF2E1':color.paper}}>
        <Text style={ui.note}>{title}</Text><Text style={[ui.title,{marginTop:4,color:key==='fraud'?'#984300':color.teal}]}>{board.data.stats[key]}</Text>
      </View>)}</View>
      <Text style={ui.body}>신고 및 숨김 매물</Text>
      {!board.data.items.length&&<Text style={ui.note}>검토할 매물이 없습니다.</Text>}
      {board.data.items.map(h=><View key={h.id} style={ui.row}>
        <Text style={[ui.body,{flex:1}]}>#{h.id} · {h.title}</Text>
        <TouchableOpacity disabled={busy} style={ui.action} onPress={()=>void toggle(h)}><Text style={ui.label}>{h.hidden?'복구':'숨기기'}</Text></TouchableOpacity>
      </View>)}
      <Text style={ui.note}>숨긴 매물은 목록과 상세에서 제외됩니다. 신고 검토를 마쳐도 직접 복구하기 전까지 숨김 상태를 유지합니다.</Text>
    </>}
    {(board.isError||error)&&<Text accessibilityRole="alert">처리할 수 없어요. 신고 상태와 권한을 확인해 주세요.</Text>}
  </View>
}
