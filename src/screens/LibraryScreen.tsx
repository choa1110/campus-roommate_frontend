import {useCallback,useState} from 'react'
import {Text,View,ScrollView,TextInput,TouchableOpacity,ActivityIndicator} from 'react-native'
import {useFocusEffect} from '@react-navigation/native'
import Ionicons from '@expo/vector-icons/Ionicons'
import {useQuery} from '@tanstack/react-query'
import {Board,useBoardSignal} from '../api/boardLive'
import {useAuth} from '../contexts/AuthContext'
import {useInbox,useLocalList,labels,routes,searchBoard} from '../api/library'
import {ui,color,Chip} from '../components/Campus'
import Retry from '../components/Retry'

export function InboxScreen({navigation}:any){
  const {rooms,notices,unread,count,seen,loading,failed,refresh}=useInbox()
  useFocusEffect(useCallback(()=>{void refresh()},[refresh]))
  return <ScrollView style={ui.page} contentContainerStyle={ui.column}>
    <Text style={ui.title}>읽지 않은 채팅 {unread}개</Text>
    {loading&&<ActivityIndicator/>}
    {failed&&<Retry onPress={()=>void refresh()}/>}
    {rooms.map(r=><TouchableOpacity key={r.roomId} style={[ui.card,ui.row,{padding:16}]}
      onPress={()=>navigation.navigate('ChatRoom',{roomId:r.roomId,roomTitle:r.otherUserName})}>
      <Ionicons name="chatbubble-ellipses-outline" color={color.teal} size={22}/>
      <Text style={[ui.body,{flex:1}]}>{r.otherUserName}</Text><Text style={ui.title}>{r.unreadCount}</Text>
    </TouchableOpacity>)}
    <View style={[ui.row,{marginTop:14}]}><Text style={[ui.title,{flex:1}]}>내 글의 새 반응 {count}개</Text>
      <Chip selected={false} label="모두 읽음" press={()=>void seen.save(notices.map(n=>n.key))}/></View>
    <Text style={ui.note}>읽음 표시는 이 기기에 저장돼요. 채팅은 대화방을 열면 읽음으로 바뀌어요.</Text>
    {seen.failed&&<Text style={ui.note}>읽음 상태를 저장하지 못했어요.</Text>}
    {!notices.length&&!loading&&!failed&&<Text style={ui.body}>아직 댓글이나 좋아요가 없어요.</Text>}
    {notices.map(n=><TouchableOpacity key={n.key} onPress={()=>{
      void seen.save([n.key,...seen.list]);navigation.navigate(routes[n.board],{id:n.id})
    }} style={[ui.card,{padding:16,gap:6,backgroundColor:seen.list.includes(n.key)?'white':color.pale}]}>
      <Text style={ui.note}>{labels[n.board]} · {n.kind==='comment'?'새 댓글':n.board==='houses'?'새 찜':'새 좋아요'}</Text>
      <Text numberOfLines={2} style={ui.body}>{n.title}</Text>
    </TouchableOpacity>)}
  </ScrollView>
}

export default function LibraryScreen({route,navigation}:any){
  const savedOnly=route.name==='Bookmarks'
  const id=useAuth().user!.id
  const saved=useLocalList('saved')
  const history=useLocalList('history')
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState<Board>()
  const result=useQuery({queryKey:['library',id],retry:1,queryFn:async({signal})=>{
    const rows=await Promise.all((Object.keys(labels) as Board[]).map(board=>searchBoard(board,signal)))
    return rows.flat()
  }})
  useBoardSignal(()=>void result.refetch())
  const q=query.trim().toLowerCase()
  const items=(result.data??[]).filter(item=>(!filter||item.board===filter)&&(!savedOnly||saved.list.includes(item.key))
    &&q.split(/\s+/).every(t=>(item.title+' '+item.detail).toLowerCase().includes(t)))
  const remember=()=>{if(q&&!savedOnly&&!history.loading)void history.save([query.trim(),...history.list])}
  return <ScrollView style={ui.page} contentContainerStyle={ui.column} keyboardShouldPersistTaps="handled">
    <View style={[ui.input,ui.row]}>
      <Ionicons name="search" size={20} color={color.teal}/>
      <TextInput style={{flex:1,fontSize:16,minHeight:44}} maxLength={60} accessibilityLabel="검색어"
        placeholder="제목, 내용, 위치로 검색" value={query} onChangeText={setQuery} onSubmitEditing={remember} returnKeyType="search"/>
      {!!query&&<TouchableOpacity accessibilityLabel="검색어 지우기" onPress={()=>setQuery('')}><Ionicons name="close-circle" size={22} color={color.teal}/></TouchableOpacity>}
    </View>
    <View style={ui.wrap}>
      <Chip selected={!filter} label="전체" press={()=>setFilter(undefined)}/>
      {(Object.keys(labels) as Board[]).map(b=><Chip key={b} selected={filter===b} label={labels[b]} press={()=>setFilter(b)}/>)}
    </View>
    {!savedOnly&&!q&&history.list.length>0&&<>
      <View style={ui.row}><Text style={[ui.body,{flex:1}]}>최근 검색 · 이 기기</Text>
      <Chip selected={false} label="기록 삭제" press={()=>void history.save([])}/></View>
      <View style={ui.wrap}>{history.list.map(t=><Chip key={t} label={t} selected={false} press={()=>setQuery(t)}/>)}</View></>}
    {savedOnly?<Text style={ui.note}>이 기기에 저장한 글 중 현재 볼 수 있는 글만 표시해요.</Text>:
      <Text style={ui.note}>검색을 제출하거나 결과를 열면 이 기기에 검색어가 최대 8개 저장돼요.</Text>}
    {(saved.failed||history.failed)&&<Text style={ui.note}>이 기기의 저장 공간을 확인해 주세요.</Text>}
    {result.isLoading?<ActivityIndicator/>:result.isError?<Retry onPress={()=>void result.refetch()}/>:<>
      <Text style={ui.title}>{items.length?items.length+'건':savedOnly?'저장한 글이 없어요.':'검색 결과가 없어요.'}</Text>
      {items.map(r=><View key={r.key} style={[ui.card,ui.row,{padding:14}]}>
        <TouchableOpacity style={{flex:1,gap:5}} onPress={()=>{remember();navigation.navigate(routes[r.board],{id:r.id})}}>
          <Text style={ui.note}>{labels[r.board]}</Text><Text style={ui.body} numberOfLines={2}>{r.title}</Text>
          {!!r.detail&&<Text style={ui.note} numberOfLines={1}>{r.detail}</Text>}
        </TouchableOpacity>
        <TouchableOpacity accessibilityLabel={saved.list.includes(r.key)?'저장 해제':'관심 글 저장'} disabled={saved.loading} style={{padding:10}}
          onPress={()=>void saved.save(saved.list.includes(r.key)?saved.list.filter(k=>k!==r.key):[r.key,...saved.list])}>
          <Ionicons name={saved.list.includes(r.key)?'bookmark':'bookmark-outline'} color={color.teal} size={23}/>
        </TouchableOpacity>
      </View>)}
    </>}
  </ScrollView>
}
