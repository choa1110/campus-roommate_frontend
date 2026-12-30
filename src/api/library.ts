import {useEffect,useState} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {useQuery,useQueryClient} from '@tanstack/react-query'
import {useAuth} from '../contexts/AuthContext'
import api from './axios'
import {Board,watchInbox} from './boardLive'

export type Notice={key:string;id:number;board:Board;kind:'like'|'comment';title:string}
type Room={roomId:number;otherUserName:string;unreadCount:number}
export type Found={key:string;board:Board;id:number;title:string;detail:string}
export const labels:Record<Board,string>={'free-posts':'자유게시판',roommates:'룸메이트',houses:'매물'}
export const routes:Record<Board,'FreeDetail'|'RoommateDetail'|'HouseDetail'>={'free-posts':'FreeDetail',roommates:'RoommateDetail',houses:'HouseDetail'}
export const libraryKey=(id:number,kind:string)=>'unihouse.library.'+id+'.'+kind
export function forgetLibrary(id:number){
  return AsyncStorage.multiRemove([...['saved','history','seen','usage'].map(k=>libraryKey(id,k)),'unihouse.match.'+id])
}
export function useLocalList(kind:'saved'|'history'|'seen'){
  const {user}=useAuth()
  const cache=useQueryClient()
  const key=libraryKey(user?.id??0,kind)
  const [failed,setFailed]=useState(false)
  const q=useQuery({queryKey:[key],enabled:!!user,staleTime:Infinity,queryFn:async()=>{
    const list=JSON.parse(await AsyncStorage.getItem(key)??'[]')
    return Array.isArray(list)?list.filter((v):v is string=>typeof v==='string'):[]
  }})
  async function save(next:string[]){
    const unique=Array.from(new Set(next)).slice(0,kind==='history'?8:kind==='seen'?300:150)
    try{await AsyncStorage.setItem(key,JSON.stringify(unique));cache.setQueryData([key],unique);setFailed(false)}
    catch{setFailed(true)}
  }
  return {list:q.data??[],save,failed:failed||q.isError,loading:q.isLoading}
}
export function useInbox(watch=false){
  const id=useAuth().user?.id??0
  const cache=useQueryClient()
  const seen=useLocalList('seen')
  const key=['inbox',id]
  const q=useQuery({queryKey:key,enabled:!!id,staleTime:15000,retry:1,queryFn:async({signal})=>{
    const [activity,chat]=await Promise.all([api.get<Notice[]>('/api/boards/inbox',{signal}),api.get<Room[]>('/api/chats',{signal})])
    return {notices:activity.data,rooms:chat.data.filter(r=>r.unreadCount>0).map(({roomId,otherUserName,unreadCount})=>({roomId,otherUserName,unreadCount}))}
  }})
  useEffect(()=>{
    if(!watch)return
    let timer:ReturnType<typeof setTimeout>|undefined
    const stop=watchInbox(id,()=>{
      if(timer)return
      timer=setTimeout(()=>{timer=undefined;void cache.invalidateQueries({queryKey:['inbox',id]})},350)
    })
    return ()=>{stop();if(timer)clearTimeout(timer)}
  },[watch,id,cache])
  const {notices=[],rooms=[]}=q.data??{}
  const unread=rooms.reduce((n,r)=>n+r.unreadCount,0)
  const count=notices.filter(r=>!seen.list.includes(r.key)).length
  return {notices,rooms,unread,count,seen,loading:q.isLoading,failed:q.isError,refresh:q.refetch}
}

export async function searchBoard(board:Board,signal:AbortSignal){
  const found:Found[]=[]
  let cursor:number|undefined
  for(;;){
    const rows:any[]=(await api.get('/api/'+board,{signal,params:board==='free-posts'?{size:100,cursor}:undefined})).data
    for(const r of rows)found.push({board,key:board+':'+r.id,id:r.id,title:r.title,
      detail:[r.location,r.address,r.content,r.description,r.lifestyle,r.houseType].filter(Boolean).join(' ')})
    if(board!=='free-posts'||rows.length<100||rows.at(-1).id===cursor)break
    cursor=rows.at(-1).id
  }
  return found
}
