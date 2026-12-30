import {ActivityCounts} from './BoardLive'
import { View, Text, TouchableOpacity, StyleSheet, Image } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useQuery } from '@tanstack/react-query'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'
import { attributes, Listing } from '../api/discover'
import { formatPrice } from '../api/price'

export const color = { ink:'#142F37', teal:'#087567', pale:'#DDF4E9', sub:'#526B70', line:'#DCE6E5', paper:'#F5F8F7' }
export const ui = StyleSheet.create({
  page:{ flex:1, backgroundColor:color.paper },
  column:{ width:'100%', maxWidth:900, alignSelf:'center', padding:18, gap:14, paddingBottom:40 },
  row:{ flexDirection:'row', alignItems:'center', gap:10 },
  wrap:{ flexDirection:'row', flexWrap:'wrap', gap:7 },
  title:{ fontSize:19, fontWeight:'800', color:color.ink, letterSpacing:-0.6 },
  body:{ fontSize:15, fontWeight:'600', color:color.ink, lineHeight:22 },
  note:{ fontSize:13, color:color.sub, lineHeight:20 },
  card:{ backgroundColor:'white', borderRadius:18, borderWidth:1, borderColor:color.line, overflow:'hidden' },
  input:{ backgroundColor:'white', borderRadius:13, borderWidth:1, borderColor:color.line, paddingHorizontal:14, minHeight:48, color:color.ink, fontSize:15 },
  action:{ backgroundColor:color.teal, minHeight:44, paddingHorizontal:16, alignItems:'center', justifyContent:'center', borderRadius:13 },
  label:{ color:'white', fontWeight:'700', fontSize:15 },
  chip:{ minHeight:44, justifyContent:"center", borderRadius:22, paddingHorizontal:13, paddingVertical:9, borderWidth:1, backgroundColor:'white', borderColor:color.line },
  tag:{ fontSize:12, fontWeight:'600', color:color.teal, backgroundColor:color.pale, paddingHorizontal:9, paddingVertical:5, borderRadius:8, overflow:'hidden' },
})
export function Chip({label,selected,press}:{label:string;selected:boolean;press:()=>void}) {
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{selected}} onPress={press}
    style={[ui.chip, selected && {backgroundColor:color.ink,borderColor:color.ink}]}>
    <Text style={{fontSize:13,fontWeight:'600',color:selected?'white':color.sub}}>{label}</Text>
  </TouchableOpacity>
}

export function Skyline() {
  return <View pointerEvents="none" accessible={false} style={{position:'absolute',right:0,bottom:0,width:140,height:130,overflow:'hidden'}}>
    <View style={{position:'absolute',right:19,top:6,width:55,height:55,borderRadius:28,backgroundColor:'#FFCF78'}} />
    {[52,96,70].map((height,i)=><View key={height} style={{position:'absolute',bottom:-4,left:i*46,width:52,height,
      backgroundColor:['#7DD9B8','#F6F0D8','#9BDFCC'][i],borderTopLeftRadius:6,borderTopRightRadius:6,padding:9,flexDirection:'row',gap:5,flexWrap:'wrap'}}>
      {Array.from({length:[4,10,6][i]},(_,n)=><View key={n} style={{width:11,height:10,borderRadius:2,backgroundColor:n%3?'#428B82':'#FFC461'}} />)}
    </View>)}
  </View>
}

export function Cover({id,hasPhoto,height=130}:{id:number;hasPhoto?:boolean;height?:number}) {
  const {user} = useAuth()
  const {data,isError} = useQuery({queryKey:['cover',user?.id,id], enabled:!!hasPhoto && !!user,
    queryFn: async ({signal}) => (await api.get<string>('/api/houses/'+id+'/photo',{signal})).data,
    staleTime: 300000, retry:1})
  if (data && hasPhoto) return <Image accessibilityLabel="매물 대표 사진" source={{uri:'data:image/jpeg;base64,'+data}} style={{width:'100%',height}} />
  return <View style={{height,alignItems:'center',justifyContent:'center',backgroundColor:['#DFEEE9','#FBEDD5','#E3EBF7'][id%3]}}>
    <Ionicons name="business-outline" size={38} color="#517773"/>
    <Text style={[ui.note,{marginTop:4}]}>{isError?'사진을 열 수 없어요':hasPhoto?'사진 불러오는 중':'사진 미등록'}</Text>
  </View>
}

export function ListingCard({item,roommate=false,open,extra}:{item:Listing;extra?:React.ReactNode;roommate?:boolean;open:()=>void}) {
  return <TouchableOpacity accessibilityRole="button" activeOpacity={0.8} onPress={open} style={ui.card}>
    {!roommate && <View>
      <Cover id={item.id} hasPhoto={item.hasPhoto}/>
      {!!item.houseType && <Text style={[ui.tag,{position:'absolute',left:10,top:10,backgroundColor:'white'}]}>{item.houseType}</Text>}
      {item.isLiked && <Ionicons name="heart" size={20} color="#CC4558" style={{position:'absolute',right:10,top:10,padding:5,backgroundColor:'white',borderRadius:18}} />}
    </View>}
    <View style={{padding:15,gap:6}}>
      {roommate && <View style={ui.row}>
        <Text style={[ui.note,{flex:1}]} numberOfLines={1}>{item.writerName} · {item.location || '지역 미정'}</Text>
        {!!item.rent && <Text style={{color:color.teal,fontWeight:'700'}}>월 {formatPrice(item.rent)}</Text>}
      </View>}
      {!roommate && <Text style={ui.title}>월세 {formatPrice(item.rent)}</Text>}
      <Text style={ui.body} numberOfLines={1}>{item.title}</Text>
      <Text style={ui.note} numberOfLines={1}>{roommate ? (item.moveInDate ? item.moveInDate+' 입주 희망' : item.content) :
        [item.deposit ? '보증금 '+formatPrice(item.deposit) : '', item.area ? item.area+'㎡' : '', item.address].filter(Boolean).join(' · ')}</Text>
      {item.campusVerified&&<Text style={[ui.note,{color:color.teal}]}>✓ 학교 이메일 인증</Text>}
      <ActivityCounts activity={item.activity}/>
      {extra}
      {roommate && <View style={ui.wrap}>{attributes(item,true).map(tag=><Text style={ui.tag} key={tag}>{tag}</Text>)}</View>}
    </View>
  </TouchableOpacity>
}
