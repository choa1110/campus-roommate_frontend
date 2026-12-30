import {useState} from 'react'
import {View,Text,TouchableOpacity} from 'react-native'
import {ui} from './Campus'

export default function DealCheck(){
  const [checked,setChecked]=useState<string[]>([])
  const items=['직접 방문해 사진과 실제 방을 비교했어요','계약 상대방의 신원과 권한을 확인했어요','보증금·월세·관리비를 서면으로 확인했어요']
  return <View style={{backgroundColor:'#FFF5E6',borderRadius:16,padding:16,gap:8,marginVertical:12}}>
    <Text style={ui.body}>송금 전 확인  {checked.length} / {items.length}</Text>
    <Text style={ui.note}>학교 이메일 인증은 매물의 안전을 보증하지 않아요. 방문 전 입금을 재촉하면 거래를 멈추고 신고하세요.</Text>
    {items.map(t=><TouchableOpacity key={t} accessibilityRole="checkbox" accessibilityState={{checked:checked.includes(t)}}
      style={{minHeight:40,justifyContent:'center'}} onPress={()=>setChecked(prev=>prev.includes(t)?prev.filter(v=>v!==t):[...prev,t])}>
      <Text style={ui.body}>{checked.includes(t)?'☑':'☐'}  {t}</Text>
    </TouchableOpacity>)}
  </View>
}
