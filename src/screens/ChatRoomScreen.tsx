import { chatTransport } from '../api/chatTransport'
import { SafetyActions } from '../components/Safety'
import Ionicons from '@expo/vector-icons/Ionicons'
import Retry from '../components/Retry'
import React, { useState, useEffect, useRef, useMemo } from 'react'
import { AppState, View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native'
import { useIsFocused, useRoute, RouteProp } from '@react-navigation/native'
import { Client } from '@stomp/stompjs'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { HouseStackParamList } from '../navigation/AppNavigator'
import api, { WS_URL, readToken } from '../api/axios'
import { saveMessage, saveMessagesBatch, getMessagesFromDB } from '../database/db'

type ChatRouteProps = RouteProp<HouseStackParamList, 'ChatRoom'>

interface Message {
  id: number
  senderId: number
  message: string
  isRead: boolean;
  createdDate?: string
  isOptimistic?: boolean;
}

export default function ChatRoomScreen() {
  const route = useRoute<ChatRouteProps>()
  const { user } = useAuth()
  const { roomId, roomTitle } = route.params
  const queryClient = useQueryClient();
  
  const focused=useIsFocused()
  const visible=()=>Platform.OS==='web'? document.visibilityState==='visible' : AppState.currentState==='active'
  const [active,setActive]=useState(visible)
  const [atBottom,setAtBottom]=useState(true)
  const [syncError,setSyncError]=useState(false)
  const [retryRead,setRetryRead]=useState(0)
  useEffect(()=>{
    const update=()=>setActive(visible())
    const sub=AppState.addEventListener('change',update)
    if(Platform.OS==='web')document.addEventListener('visibilitychange',update)
    return ()=>{sub.remove();if(Platform.OS==='web')document.removeEventListener('visibilitychange',update)}
  },[])
  const [connected, setConnected] = useState(false)
  const [inputText, setInputText] = useState('')
  const [newMessages, setNewMessages] = useState<Message[]>([])
  const stompClient = useRef<Client | null>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status, refetch, isFetchedAfterMount
  } = useInfiniteQuery({
    queryKey: ['chatMessages', user?.id, roomId],
    refetchOnMount: "always",
    queryFn: async ({ pageParam }) => {


      // pageParam = beforeId
      const res = await api.get(`/api/chats/room/${roomId}/messages`, {
        params: pageParam ? { beforeId: pageParam } : {}
      });

      if (res.data && res.data.length > 0) {
        if (user) saveMessagesBatch(user.id, res.data);
      }
      return res.data;
    },
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage: Message[]) => {
      if (lastPage.length < 20) return undefined; 
      return lastPage[0].id;
    },
    initialData: () => {
      const localData = user ? getMessagesFromDB(user.id, roomId) : [];
      if (localData.length > 0) {

        return {
          pages: [localData],
          pageParams: [undefined],
        };
      }
      return undefined;
    }
  });

  const allMessages = useMemo(() => {
    const flatMessages = data?.pages.flatMap(page => page) || [];
    const combined = [...newMessages, ...flatMessages];

    const uniqueMap = new Map();
    combined.forEach(msg => {
      const key = msg.id ? String(msg.id) : `temp-${msg.message}-${msg.createdDate}`;
      uniqueMap.set(key, msg);
    });

      const uniqueMessages = Array.from(uniqueMap.values());

      return uniqueMessages.sort((a, b) => {
      const idA = Number(a.id) || 0;
      const idB = Number(b.id) || 0;
      return idB - idA;
    });
  }, [data, newMessages]);

  const allowed = isFetchedAfterMount && status === "success"
  const latestIncoming=allMessages.find(m=>!m.isOptimistic && m.senderId!==user?.id)?.id
  useEffect(()=>{
    if(!focused||!allowed||!active||!atBottom||!latestIncoming)return
    let cancelled=false
    const timer=setTimeout(()=>{
      if(!visible()) return
      api.patch('/api/chats/room/'+roomId+'/read',null,{params:{through:latestIncoming}})
        .then(()=>{if(!cancelled)setSyncError(false)})
        .catch(()=>{if(!cancelled)setSyncError(true)})
    },300)
    return ()=>{cancelled=true;clearTimeout(timer)}
  },[focused,allowed,active,atBottom,latestIncoming,roomId,retryRead])
  useEffect(() => {
    if (!allowed || !focused) return
    let live=true
    setConnected(false)
    const client:Client = new Client({
      ...chatTransport,
      brokerURL: WS_URL,
      beforeConnect: async (client) => {
        const token = await readToken()
        if (!token) throw new Error('Login required')
        client.connectHeaders = { Authorization: 'Bearer ' + token }
      },
      onWebSocketClose: () => {if(live)setConnected(false)},
      onConnect: () => {
        if(!live)return
        setConnected(true)
        client.subscribe(`/sub/chat/room/${roomId}`, (message) => {
          if(!live)return
          const receivedMessage = JSON.parse(message.body);


          if (!receivedMessage.id && receivedMessage.message === "READ_EVENT") {
            if (receivedMessage.senderId !== user?.id) {
              // Fetch persisted receipts so our own read action cannot mark outgoing messages read.
              void queryClient.invalidateQueries({queryKey:['chatMessages', user?.id, roomId]})
              setNewMessages(prev => prev.map(m => m.senderId === user?.id && !m.isOptimistic && m.id <= receivedMessage.readThrough
                ? {...m, isRead: true} : m))
            }
            return;
          }

          if (!receivedMessage.id) {

            return;
          }

          if (String(receivedMessage.senderId) === String(user?.id)) {
            setNewMessages(prev => {
              const tempIndex = prev.findIndex(m => 
                m.message === receivedMessage.message && 
                m.isOptimistic === true
              );

              if (tempIndex !== -1) {
                const newArray = [...prev];
                newArray[tempIndex] = receivedMessage;
                return newArray;
              }
              
              const isDuplicate = prev.some(m => String(m.id) === String(receivedMessage.id));
              if (isDuplicate) return prev;
              
              return [receivedMessage, ...prev];
            });
          } else {
            
            setNewMessages((prev) => {
              const isDuplicate = prev.some(m => String(m.id) === String(receivedMessage.id));
              if (isDuplicate) return prev;
              
              return [receivedMessage, ...prev];
            });
          }
          
          if (user) saveMessage(user.id, receivedMessage);
        });
        void queryClient.invalidateQueries({ queryKey: ['chatMessages', user?.id, roomId] })
      },
    });

    stompClient.current=client
    client.activate()
    
    return () => {
      live=false
      setConnected(false)
      void client.deactivate()
    };
  }, [roomId, user?.id, queryClient, allowed, focused]);

  const sendMessage = () => {
    if (!allowed || !inputText.trim() || !user || !stompClient.current?.connected) return
    const chatMessage = { roomId, message: inputText.trim() };

    const optimisticMessage: Message = {
      id: Date.now(),
      senderId: user.id,
      message: inputText.trim(),
      isRead: false,
      createdDate: new Date().toISOString(),
      isOptimistic: true
    };

    setNewMessages((prev) => [optimisticMessage, ...prev]);
    setInputText('');

    stompClient.current.publish({ 
      destination: `/pub/chat/message`, 
      body: JSON.stringify(chatMessage) 
    });
  }

  const renderMessage = ({ item }: { item: Message }) => {
    const isMe = item.senderId === user?.id
    const time = item.createdDate && new Date(item.createdDate).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})
    const meta = <View style={{alignItems:isMe?'flex-end':'flex-start',paddingHorizontal:5,gap:3}}>
      {isMe && <Text style={styles.unreadCountText}>{item.isOptimistic?'전송 중':item.isRead?'읽음':'전송됨'}</Text>}
      {!!time && <Text style={{fontSize:11,color:'#526B70'}}>{time}</Text>}
    </View>
    return (
      <View style={[styles.messageRow, isMe ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}>
        {isMe && meta}
        <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.otherMessage]}>
          <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.otherMessageText]}>{item.message}</Text>
        </View>
        {!isMe && meta}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={[styles.header,{flexDirection:'row',alignItems:'center',gap:9}]}>
        <Ionicons name="chatbubbles-outline" size={20} color="#087567"/>
        <Text numberOfLines={1} style={[styles.headerTitle,{flex:1}]}>{roomTitle || '대화'}</Text>
        <Text style={{fontSize:12,color:connected?'#087567':'#7C5226'}}>{connected?'● 연결됨':'연결 중'}</Text>
        <SafetyActions kind="CHAT" id={roomId} />
      </View>

      {allowed && !connected && <Text accessibilityRole="alert" style={{textAlign:'center',padding:8}}>채팅 서버에 연결 중…</Text>}
      {status === 'error' && <Retry onPress={() => void refetch()} />}
      {syncError && <TouchableOpacity onPress={()=>setRetryRead(n=>n+1)}><Text style={{textAlign:'center',padding:10}}>읽음 동기화 실패 · 다시 시도</Text></TouchableOpacity>}
      <FlatList
        onScroll={e=>setAtBottom(Math.abs(e.nativeEvent.contentOffset.y)<50)} scrollEventThrottle={120}
        data={allowed ? allMessages : []}
        renderItem={renderMessage}
        keyExtractor={(item, index) => item.id ? item.id.toString() : `msg-${index}`}        
        inverted
        ListEmptyComponent={allowed ? <Text style={{textAlign:'center',color:'#526B70',margin:16}}>첫 인사를 건네보세요.</Text> : null}
        onEndReached={() => {

          if (hasNextPage && !isFetchingNextPage){

            fetchNextPage();
          } 
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isFetchingNextPage ? (
                  <ActivityIndicator size="small" color="#087567" style={{ marginVertical: 10 }} />
                ) : null}
        contentContainerStyle={styles.chatContainer}
      />

      <View style={styles.inputContainer}>
        <TextInput style={styles.input} maxLength={2000} accessibilityLabel="메시지" value={inputText} onChangeText={setInputText} placeholder="메시지를 입력하세요..." multiline />
        <TouchableOpacity disabled={!allowed || !connected || !inputText.trim()} style={[styles.sendBtn, (!connected || !inputText.trim()) && {opacity: 0.5}]} onPress={sendMessage}><Text style={styles.sendBtnText}>전송</Text></TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F8F7' },
  header: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  chatContainer: { padding: 16, gap: 8 },
  messageBubble: { maxWidth: '70%', padding: 12, borderRadius: 16, marginBottom: 4 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#087567', borderBottomRightRadius: 4 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  unreadCountText: { color: '#087567', fontSize: 12, fontWeight: '700', marginHorizontal: 4, marginBottom: 2 },
  otherMessage: { alignSelf: 'flex-start', backgroundColor: '#E3EEEB', borderBottomLeftRadius: 4 },
  messageText: { fontSize: 15, lineHeight: 20 },
  myMessageText: { color: '#fff' },
  otherMessageText: { color: '#111827' },
  inputContainer: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb', alignItems: 'center', paddingBottom: Platform.OS === 'ios' ? 30 : 12 },
  input: { flex: 1, backgroundColor: '#f3f4f6', borderRadius: 20, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, maxHeight: 100, fontSize: 15 },
  sendBtn: { marginLeft: 12, backgroundColor: '#087567', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})