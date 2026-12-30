import {Announcements} from '../components/Operations'
import {useInbox} from '../api/library'
import {useRef,ReactNode} from 'react'
import {useBoard,Counts} from '../api/boardLive'
import {NewPosts,ActivityCounts} from '../components/BoardLive'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, RefreshControl, useWindowDimensions } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useAuth } from '../contexts/AuthContext'
import ProfileSetupModal from '../components/ProfileSetupModal'
import { ListingCard, Skyline, color, ui } from '../components/Campus'
import type { Listing } from '../api/discover'
import type { HomeStackParamList } from '../navigation/AppNavigator'

type News = {activity?:Counts; id:number; title:string; userName:string }
type Feed = {houses?:Listing[]; people?:Listing[]; posts?:News[]}

export default function HomeScreen({navigation}: NativeStackScreenProps<HomeStackParamList,'Home'>) {
  const { user, updateProfile } = useAuth()
  const {count,unread}=useInbox()
  const setup = !user?.gender || !user.campus
  const {width}=useWindowDimensions()
  const scroll=useRef<ScrollView>(null)
  const houses=useBoard<Listing>('houses',!setup,true)
  const people=useBoard<Listing>('roommates',!setup,true)
  const posts=useBoard<News>('free-posts',!setup,true)
  const feeds=[houses,people,posts]
  const busy=feeds.some(b=>b.loading)
  const refresh=()=>feeds.forEach(b=>b.retry())
  const data:Feed={
    houses:houses.loading||houses.failed?undefined:houses.items,
    people:people.loading||people.failed?undefined:people.items,
    posts:posts.loading||posts.failed?undefined:posts.items
  }
  const tab = (name:string) => navigation.getParent()?.navigate(name)
  function section(title:string, route:string, rows:unknown[]|undefined, children:ReactNode) {
    return <View style={{gap:12,marginTop:9}}>
      <View style={ui.row}>
        <Text style={[ui.title,{flex:1}]}>{title}</Text>
        <TouchableOpacity accessibilityLabel={title+' 전체 보기'} onPress={()=>tab(route)} style={{paddingVertical:8}}>
          <Text style={{color:color.teal,fontWeight:'700'}}>전체 보기  ›</Text>
        </TouchableOpacity>
      </View>
      {busy && !rows ? <ActivityIndicator color={color.teal}/> : !rows ?
        <TouchableOpacity style={[ui.card,{padding:18}]} onPress={refresh}><Text style={ui.note}>불러오지 못했어요. 다시 시도하기</Text></TouchableOpacity> :
        !rows.length ? <TouchableOpacity style={[ui.card,ui.row,{padding:19}]} onPress={()=>tab(route)}>
          <Ionicons name="add-circle-outline" size={23} color={color.teal}/>
          <Text style={ui.note}>{route==='매물'?'첫 매물을 등록해 보세요.':route==='룸메이트'?'어떤 룸메이트를 찾고 있나요?':'첫 이야기를 남겨 보세요.'}</Text>
        </TouchableOpacity> : children}
    </View>
  }
  return <View style={ui.page}>
    <ProfileSetupModal visible={setup} initialCampus={user?.campus} initialGender={user?.gender} onSubmit={updateProfile}/>
    <NewPosts count={feeds.reduce((n,b)=>n+b.pending.length,0)} show={()=>{
      feeds.forEach(b=>b.accept());scroll.current?.scrollTo({y:0,animated:true})
    }}/>
    <ScrollView ref={scroll} contentContainerStyle={ui.column} refreshControl={<RefreshControl refreshing={busy&&!setup} onRefresh={refresh}/>}>
      <View style={ui.row}>
        <TouchableOpacity style={[ui.input,ui.row,{flex:1,minHeight:48}]} onPress={()=>navigation.navigate('Search')}>
          <Ionicons name="search-outline" size={20} color={color.teal}/><Text style={ui.note}>모든 게시판 검색</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityLabel="관심 글" style={{padding:10}} onPress={()=>navigation.navigate('Bookmarks')}>
          <Ionicons name="bookmark-outline" size={23} color={color.teal}/></TouchableOpacity>
        <TouchableOpacity accessibilityLabel="알림 센터" style={[ui.row,{padding:9}]} onPress={()=>navigation.navigate('Inbox')}>
          <Ionicons name="notifications-outline" size={24} color={color.teal}/>
          {count+unread>0&&<Text style={{color:color.teal,fontWeight:'800'}}>{count+unread}</Text>}</TouchableOpacity>
      </View>
      <View style={{backgroundColor:'#104C49',padding:22,borderRadius:24,overflow:'hidden',minHeight:166}}>
        {width>=355 && <Skyline/>}
        <View style={{maxWidth:width>=355?'66%':'100%',gap:10}}>
          <View style={[ui.row,{gap:5}]}>
            <Ionicons name="location" color="#9CEBCB" size={15}/>
            <Text numberOfLines={1} style={{color:'#BCF5DF',fontWeight:'700',flex:1}}>{user?.campus || '우리 학교'}</Text>
          </View>
          <Text style={{color:'white',fontSize:24,lineHeight:32,fontWeight:'800',letterSpacing:-0.8}}>학교 근처에서{'\n'}내 방 찾기</Text>
          <TouchableOpacity onPress={()=>tab('매물')} style={[ui.row,{backgroundColor:'white',paddingHorizontal:13,minHeight:40,alignSelf:'flex-start',borderRadius:13}]}>
            <Ionicons name="search" color={color.teal} size={17}/><Text style={{fontWeight:'700',color:color.teal}}>매물 검색</Text>
          </TouchableOpacity>
        </View>
      </View>
      {!setup&&<Announcements/>}
      {section('새로 올라온 매물','매물',data.houses,
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12}}>
          {data.houses?.map(item=><View key={item.id} style={{width:Math.min(260,width*0.71)}}>
            <ListingCard item={item} open={()=>navigation.navigate('HouseDetail',{id:item.id})}/>
          </View>)}
        </ScrollView>)}
      {section('룸메이트를 구해요','룸메이트',data.people,data.people?.slice(0,3).map(item=>
        <ListingCard key={item.id} roommate item={item} open={()=>navigation.navigate('RoommateDetail',{id:item.id})}/>))}
      {section('자유게시판','자유게시판',data.posts,<View style={ui.card}>{data.posts?.map((post,i)=>
        <TouchableOpacity key={post.id} onPress={()=>navigation.navigate('FreeDetail',{id:post.id})}
          style={[ui.row,{padding:16,borderTopWidth:i?1:0,borderColor:color.line}]}>
          <Text style={[ui.body,{flex:1}]} numberOfLines={1}>{post.title}</Text>
          <ActivityCounts activity={post.activity}/>
          <Text numberOfLines={1} style={[ui.note,{maxWidth:'30%'}]}>{post.userName}</Text>
        </TouchableOpacity>)}</View>)}
    </ScrollView>
  </View>
}
