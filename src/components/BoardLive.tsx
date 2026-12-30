import {useLocalList} from '../api/library'
import {useCallback,useRef,useState} from 'react'
import {Text,View,TextInput,TouchableOpacity,StyleSheet,Platform} from 'react-native'
import {useFocusEffect} from '@react-navigation/native'
import Ionicons from '@expo/vector-icons/Ionicons'
import api from '../api/axios'
import {Board,Counts,useBoardSignal} from '../api/boardLive'

export function NewPosts({count,show}:{count:number;show:()=>void}){
  if(!count)return null
  return <TouchableOpacity accessibilityRole="button" onPress={show} style={s.pill}>
    <Ionicons name="arrow-up" size={16} color="white"/>
    <Text accessibilityLiveRegion="polite" style={s.white}>새 게시글 {count}개가 있습니다</Text>
  </TouchableOpacity>
}
export function ActivityCounts({activity}:{activity?:Counts}){
  if(!activity)return null
  return <View style={s.row} accessibilityLabel={'좋아요 '+activity.likes+'개, 댓글 '+activity.comments+'개'}>
    <Ionicons name={activity.liked?'heart':'heart-outline'} size={15} color={activity.liked?'#c74d5a':'#526861'}/>
    <Text style={s.small}>{activity.likes}</Text>
    <Ionicons name="chatbubble-outline" size={14} color="#526861"/>
    <Text style={s.small}>{activity.comments}</Text>
  </View>
}

type Thread={counts:Counts;replies:{id:number;name:string;mine:boolean;body:string}[]}
export function Discussion({board,id,update,removed}:{board:Board;id:number;update:(value:any)=>void;removed:()=>void}){
  const saved=useLocalList('saved')
  const key=board+':'+id
  const marked=saved.list.includes(key)
  const [thread,setThread]=useState<Thread>()
  const [text,setText]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [failed,setFailed]=useState(false)
  const handlers=useRef({update,removed})
  handlers.current={update,removed}
  const refresh=useRef<()=>void>(()=>{})
  const path='/api/boards/'+board+'/'+id
  useFocusEffect(useCallback(()=>{
    let active=true
    let request:AbortController|undefined
    const reload=async()=>{
      if(!active)return
      request?.abort()
      request=new AbortController()
      const {signal}=request
      try{
        const comments=await api.get<Thread>(path,{signal})
        const post=await api.get('/api/'+board+'/'+id,{signal})
        if(signal.aborted)return
        setThread(comments.data);setFailed(false)
        handlers.current.update(post.data)
      }catch(e:any){
        if(signal.aborted)return
        if(e.response?.status===404){
          active=false
          handlers.current.removed()
        }else setFailed(true)
      }
    }
    refresh.current=reload
    void reload()
    return ()=>{active=false;request?.abort()}
  },[path]))
  useBoardSignal(()=>refresh.current(),true,board)
  async function write(action:()=>Promise<unknown>,clear=false){
    if(busy)return
    setBusy(true);setError('')
    try{
      await action()
      if(clear)setText('')
      refresh.current()
    }catch(e:any){
      setError(e.response?.status===429?'같은 내용을 반복하거나 너무 빨리 보냈어요. 잠시 후 다시 시도해 주세요.':e.response?.status===422?'연락처 등 개인정보를 지워 주세요.':'저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
      refresh.current()
    }finally{setBusy(false)}
  }
  const counts=thread?.counts
  return <View style={s.card}>
    <View style={s.row}>
      <Text style={[s.title,{flex:1}]}>댓글 {counts?.comments??'…'}</Text>
      <TouchableOpacity accessibilityLabel="관심 글 저장" accessibilityState={{selected:marked}} disabled={saved.loading}
        onPress={()=>void saved.save(marked?saved.list.filter(v=>v!==key):[key,...saved.list])} style={s.like}>
        <Ionicons name={marked?'bookmark':'bookmark-outline'} color="#10695a" size={19}/></TouchableOpacity>
      {board!=='houses'&&counts&&<TouchableOpacity accessibilityRole="button" accessibilityState={{selected:counts.liked}}
        disabled={busy} style={[s.row,s.like]} onPress={()=>write(()=>api.put(path+'/like',null,{params:{active:!counts.liked}}))}>
        <Ionicons name={counts.liked?'heart':'heart-outline'} color={counts.liked?'#c74d5a':'#126457'} size={18}/>
        <Text style={s.action}>좋아요 {counts.likes}</Text>
      </TouchableOpacity>}
    </View>
    {saved.failed&&<Text style={s.small}>저장 공간을 확인해 주세요.</Text>}
    {failed&&<TouchableOpacity onPress={()=>refresh.current()}><Text style={s.action}>연결을 확인하고 다시 불러오기</Text></TouchableOpacity>}
    {thread?.replies.map(reply=><View key={reply.id} style={s.reply}>
      <View style={s.row}><Text style={[s.action,{flex:1}]}>{reply.name}{reply.mine?' · 나':''}</Text>
        {reply.mine&&<TouchableOpacity accessibilityRole="button" disabled={busy} onPress={()=>{
          if(Platform.OS!=='web'||window.confirm('내 댓글을 삭제할까요?'))void write(()=>api.delete(path+'/comments/'+reply.id))
        }}><Text style={s.small}>삭제</Text></TouchableOpacity>}
      </View>
      <Text style={{color:'#203b35',lineHeight:21}}>{reply.body}</Text>
    </View>)}
    {counts?.comments===0&&<Text style={s.small}>첫 댓글을 남겨 보세요.</Text>}
    <View style={s.row}>
      <TextInput accessibilityLabel="댓글 입력" multiline maxLength={500} editable={!busy} value={text} onChangeText={setText}
        placeholder="개인정보 없이 댓글을 작성해 주세요" style={s.input}/>
      <TouchableOpacity accessibilityRole="button" disabled={busy||!text.trim()} style={[s.send,(busy||!text.trim())&&{opacity:0.46}]}
        onPress={()=>write(()=>api.post(path+'/comments',{body:text.trim()}),true)}><Text style={s.white}>등록</Text></TouchableOpacity>
    </View>
    {!!error&&<Text accessibilityRole="alert" style={{color:'#a32020'}}>{error}</Text>}
  </View>
}
const s=StyleSheet.create({
  pill:{position:'absolute',bottom:22,zIndex:12,elevation:5,alignSelf:'center',flexDirection:'row',alignItems:'center',gap:7,
    borderRadius:26,backgroundColor:'#075c50',paddingHorizontal:19,paddingVertical:13,shadowOpacity:0.18,shadowRadius:10,shadowOffset:{width:0,height:4}},
  white:{fontWeight:'700',color:'#fff'},row:{flexDirection:'row',alignItems:'center',gap:6},
  card:{margin:12,padding:16,backgroundColor:'#fff',borderRadius:16,gap:14},
  title:{fontSize:17,fontWeight:'800',color:'#123e36'},action:{color:'#10695a',fontWeight:'700'},
  small:{fontSize:13,color:'#526861'},like:{padding:10,borderRadius:18,backgroundColor:'#eaf5f1'},
  reply:{borderTopWidth:1,borderColor:'#e5ece8',gap:6,paddingTop:12},
  input:{flex:1,minHeight:44,maxHeight:130,padding:10,borderRadius:10,backgroundColor:'#f2f6f5',color:'#173c34'},
  send:{padding:13,borderRadius:12,backgroundColor:'#087567'}
})
