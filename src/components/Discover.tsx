import {Criteria,Match,usePreference} from './Matching'
import {compare} from '../api/matching'
import {useAuth} from '../contexts/AuthContext'
import { useState,useRef } from 'react'
import { View, Text, TextInput, FlatList, TouchableOpacity, ActivityIndicator, useWindowDimensions } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import {useBoard} from '../api/boardLive'
import {NewPosts} from './BoardLive'
import { Listing, discover, habits, toggle, types } from '../api/discover'
import { Chip, ListingCard, color, ui } from './Campus'
import Retry from './Retry'

export default function Discover({roommate=false,open,create}:{roommate?:boolean;open:(id:number)=>void;create:()=>void}) {
  const list=useRef<FlatList<Listing>>(null)
  const {items,pending,accept,loading,failed,retry}=useBoard<Listing>(roommate?'roommates':'houses')
  const [query,setQuery] = useState('')
  const [tags,setTags] = useState<string[]>([])
  const [max,setMax] = useState(0)
  const [sort,setSort] = useState('최신순')
  const [expanded,setExpanded] = useState(false)
  const [showAllTags,setShowAllTags] = useState(false)
  const {width} = useWindowDimensions()
  const columns = width >= 690 ? 2 : 1
  const {pref}=usePreference()
  const {user}=useAuth()
  const [deposit,setDeposit]=useState(0)
  const [minArea,setArea]=useState(0)
  const [photos,setPhotos]=useState(false)
  const filterRows=(rows:Listing[])=>discover(rows,roommate,query,tags,max,sort).filter(r=>
    (!deposit || (r.deposit!=null&&r.deposit<=deposit))&&(!minArea||(r.area||0)>=minArea)&&(!photos||r.hasPhoto))
  const results=filterRows(items)
  if(roommate&&sort==='궁합순'){
    const rank=(r:Listing)=>r.writerId===user?.id?-2:(compare(pref,r).score??-1)
    results.sort((a,b)=>rank(b)-rank(a)||compare(pref,b).total-compare(pref,a).total)
  }
  function reset(){ setPhotos(false);setDeposit(0);setArea(0); setTags([]);setMax(0);setQuery('');setSort('최신순') }
  function choose(tag:string) {
    const exclusive = roommate ? ['흡연 가능','비흡연'] : types
    setTags(toggle(exclusive.includes(tag) ? tags.filter(t=>t===tag||!exclusive.includes(t)) : tags,tag))
  }
  const filters = roommate ? ['비흡연','흡연 가능',...habits] : ['관심 매물', ...types]
  const compact = width < 600
  const visibleTags = filters.filter((tag,i)=>!compact || showAllTags || i<2 || tags.includes(tag))
  const remaining = filters.length-visibleTags.length
  return <View style={ui.page}>
    <NewPosts count={filterRows(pending).length} show={()=>{accept();list.current?.scrollToOffset({offset:0,animated:true})}}/>
    <FlatList ref={list} key={columns} numColumns={columns} keyboardShouldPersistTaps="handled"
      style={{width:'100%',maxWidth:900,alignSelf:'center'}} contentContainerStyle={{padding:16,paddingBottom:40}}
      data={loading||failed?[]:results} keyExtractor={item=>String(item.id)}
      ListHeaderComponent={<View style={{gap:12,marginBottom:16}}>
        {roommate&&<Criteria after={enabled=>setSort(enabled?"궁합순":"최신순")}/>}
        <View style={ui.row}>
          <View style={[ui.input,ui.row,{flex:1}]}>
            <Ionicons name="search" size={19} color={color.sub}/>
            <TextInput style={{flex:1,minWidth:0,minHeight:46,color:color.ink,fontSize:16}} accessibilityLabel="검색" placeholderTextColor={color.sub}
              placeholder={width<375?'검색':roommate?'지역, 제목, 소개 검색':'주소, 매물명 검색'} value={query} onChangeText={setQuery}/>
            {!!query && <TouchableOpacity accessibilityRole="button" hitSlop={8} style={{minHeight:44,justifyContent:"center"}} accessibilityLabel="검색어 지우기" onPress={()=>setQuery('')}><Ionicons name="close-circle" size={18} color={color.sub}/></TouchableOpacity>}
          </View>
          <TouchableOpacity accessibilityRole="button" onPress={create} style={ui.action}><Text style={ui.label}>{roommate?'구인 글쓰기':'매물 등록'}</Text></TouchableOpacity>
        </View>
        <View style={ui.wrap}>
          <Chip label="전체" selected={!tags.length&&!max&&!query&&!deposit&&!minArea&&!photos} press={reset}/>
          {visibleTags.map(t=><Chip key={t} label={t} selected={tags.includes(t)} press={()=>choose(t)}/>)}
          {compact && (showAllTags || remaining>0) &&
            <Chip label={showAllTags?'접기 ↑':('+'+remaining+' 더보기')} selected={false} press={()=>setShowAllTags(v=>!v)}/>}
        </View>
        {(!!minArea||!!deposit||photos)&&<View style={ui.wrap}>
          {!!minArea&&<Chip label={minArea+'㎡ 이상 ×'} selected press={()=>setArea(0)}/>}
          {!!deposit&&<Chip label={'보증금 '+deposit/10000+'만원 이하 ×'} selected press={()=>setDeposit(0)}/>}
          {photos&&<Chip label="사진 있음 ×" selected press={()=>setPhotos(false)}/>}
        </View>}
        <View style={ui.row}>
          <Text style={[ui.body,{flex:1}]}>{loading?'조회 중':failed?'조회 실패':results.length+'건'}</Text>
          <Chip label={(max ? max/10000+'만원 이하' : '필터')+' · '+sort+' ⌄'} selected={expanded||!!max} press={()=>setExpanded(!expanded)}/>
        </View>
        {expanded && <View style={[ui.card,{padding:14,gap:10}]}>
          <Text style={ui.body}>월세 상한</Text>
          <View style={ui.wrap}>{[0,30,40,50,60,80,100].map(n=><Chip key={n} label={n?n+'만원':'제한 없음'} selected={max===n*10000} press={()=>setMax(n*10000)}/>)}</View>
          {!roommate&&<>
            <Text style={ui.body}>보증금 상한</Text>
            <View style={ui.wrap}>{[0,100,300,500,1000,2000].map(n=><Chip key={n} label={n?n+'만원':'무관'} selected={deposit===n*10000} press={()=>setDeposit(n*10000)}/>)}</View>
            <Text style={ui.body}>최소 면적과 사진</Text>
            <View style={ui.wrap}>{[0,15,20,30,40].map(n=><Chip key={n} label={n?n+'㎡':'무관'} selected={minArea===n} press={()=>setArea(n)}/>)}
              <Chip label="사진 있음" selected={photos} press={()=>setPhotos(!photos)}/></View>
          </>}
          <Text style={ui.body}>정렬</Text>
          <View style={ui.wrap}>{['최신순','낮은순','높은순',...(roommate&&(pref.budget||pref.tags.length)?['궁합순']:[])].map(t=><Chip key={t} label={t} selected={sort===t} press={()=>setSort(t)}/>)}</View>
          <View style={ui.row}>
            <Chip label="초기화" selected={false} press={reset}/>
            <TouchableOpacity accessibilityRole="button" style={[ui.action,{flex:1}]} onPress={()=>setExpanded(false)}><Text style={ui.label}>{results.length}건 보기</Text></TouchableOpacity>
          </View>
        </View>}
      </View>}
      ListEmptyComponent={loading?<ActivityIndicator color={color.teal}/>:failed?<Retry onPress={retry}/>:
        <View style={[ui.card,{padding:28,gap:12,alignItems:'center'}]}>
          <Ionicons name="search-outline" size={30} color={color.teal}/>
          <Text style={ui.body}>{items.length?'조건에 맞는 결과가 없어요.':'우리 학교에 아직 등록된 글이 없어요.'}</Text>
          <Chip selected={false} label={items.length?'검색 조건 지우기':'첫 글 작성하기'} press={items.length?reset:create}/>
        </View>}
      renderItem={({item,index})=><View style={{width:columns===1?'100%':'50%',paddingRight:columns===2&&index%2===0?7:0,paddingLeft:columns===2&&index%2?7:0,marginBottom:14}}>
        <ListingCard item={item} roommate={roommate} open={()=>open(item.id)} extra={roommate?<Match item={item}/>:undefined}/>
      </View>}/>
  </View>
}
