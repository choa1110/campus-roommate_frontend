import { chatTransport } from '../../api/chatTransport'
import Retry from '../../components/Retry'
import React, { useState, useEffect, useRef } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator, Platform } from 'react-native'
import { useNavigation, useIsFocused } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import Ionicons from '@expo/vector-icons/Ionicons'
import { RootStackParamList } from '../../navigation/AppNavigator'
import { Client } from '@stomp/stompjs'
import api, { WS_URL, readToken } from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'

type NavigationProp = NativeStackNavigationProp<RootStackParamList>

interface ChatRoomItem {
  roomId: number
  otherUserName: string
  postType: string
  lastMessage: string
  lastMessageTime: string
  unreadCount: number
}

const TYPE_LABELS: Record<string, { text: string; bg: string; color: string }> = {
  'HOUSE': { text: '매물', bg: '#DDF4E9', color: '#087567' },
  'ROOMMATE': { text: '룸메이트', bg: '#e0f2fe', color: '#0284c7' },
  'FREE': { text: '자유', bg: '#f3f4f6', color: '#4b5563' },
}

export default function ChatListScreen() {
  const navigation = useNavigation<NavigationProp>()
  const isFocused = useIsFocused()
  const [chatRooms, setChatRooms] = useState<ChatRoomItem[]>([])
  const [loading, setLoading] = useState(true)
  const [unreadOnly,setUnreadOnly] = useState(false)
  const [connected,setConnected] = useState(false)
  const unread = chatRooms.reduce((sum,r)=>sum+r.unreadCount,0)
  const { user } = useAuth();

  const [failed, setFailed] = useState(false)
  const generation = useRef(0)
  const fetchChatRooms = async (silent = false) => {
    const request = ++generation.current
    try {
      if (!silent) setLoading(true)
      const res = await api.get('/api/chats')
      if (request !== generation.current) return
      setFailed(false)
      setChatRooms([...res.data].sort((a, b) => (b.lastMessageTime || '').localeCompare(a.lastMessageTime || '')))

    } catch (error) {
      if (request === generation.current) setFailed(true)
    } finally {
      if (request === generation.current) setLoading(false)
    }
  }

  const stompClient = useRef<Client | null>(null);

  useEffect(() => {
  let active=true
  if (isFocused && user) {
    setConnected(false)
    fetchChatRooms();
    
    stompClient.current = new Client({
      ...chatTransport,
      brokerURL: WS_URL,
      beforeConnect: async (client) => {
        const token = await readToken()
        if (!token) throw new Error('Login required')
        client.connectHeaders = { Authorization: 'Bearer ' + token }
      },
      onConnect: () => {
        if(!active)return
        setConnected(true)
        stompClient.current?.subscribe(`/sub/user/${user.id}/list`, () => {
          if(active)void fetchChatRooms(true)
        });
        void fetchChatRooms(true)
      },
      onWebSocketClose:()=>{if(active)setConnected(false)},
    });
    stompClient.current.activate();
  }

  return () => {
    active=false
    generation.current++
    stompClient.current?.deactivate();
  };
}, [isFocused, user]);

  const renderItem = ({ item }: { item: ChatRoomItem }) => {
    const typeInfo = TYPE_LABELS[item.postType] || TYPE_LABELS['FREE']

    return (
      <TouchableOpacity 
        style={styles.chatItem} 
        activeOpacity={0.7}
        onPress={() => navigation.navigate('ChatRoom', { roomId: item.roomId, roomTitle: item.otherUserName })}
      >
        <View style={styles.avatar}>
          <Text style={{fontSize:20,fontWeight:'800',color:'#087567'}}>{item.otherUserName?.trim().charAt(0) || '·'}</Text>
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.topRow}>
            <View style={styles.nameRow}>
              <Text numberOfLines={1} style={styles.userName}>{item.otherUserName}</Text>
              <View style={[styles.badge, { backgroundColor: typeInfo.bg }]}>
                <Text style={[styles.badgeText, { color: typeInfo.color }]}>{typeInfo.text}</Text>
              </View>
            </View>
            <Text style={styles.timeText}>{item.lastMessageTime ? new Date(item.lastMessageTime).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}) : ''}</Text>
          </View>
          
          <View style={styles.bottomRow}>
            <Text style={styles.lastMessage} numberOfLines={1}>
              {item.lastMessage}
            </Text>
            {item.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{item.unreadCount}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    )
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={[styles.header,{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}]}>
        <View>
          <Text style={styles.headerTitle}>대화 {chatRooms.length}</Text>
          {connected && <Text style={{color:'#087567', fontSize:12}}>실시간 연결됨</Text>}
        </View>
        <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:unreadOnly}}
          onPress={()=>setUnreadOnly(v=>!v)} style={{backgroundColor:unreadOnly?'#087567':'#E1F5EF',borderRadius:18,paddingHorizontal:14,paddingVertical:12}}>
          <Text accessibilityLiveRegion="polite" style={{color:unreadOnly?'white':'#087567',fontWeight:'700'}}>안 읽음 {unread}</Text>
        </TouchableOpacity>
      </View>
      {!connected&&!failed&&!loading&&<TouchableOpacity accessibilityRole="button" onPress={()=>fetchChatRooms(true)} style={{padding:14,backgroundColor:'#FFF5DE'}}>
        <Text style={{color:'#745424'}}>실시간 연결 중 · 눌러서 목록 새로고침</Text>
      </TouchableOpacity>}
      
      {failed ? <Retry onPress={() => fetchChatRooms()} /> : loading ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#087567" />
        </View>
      ) : (
        <FlatList
          data={unreadOnly?chatRooms.filter(r=>r.unreadCount>0):chatRooms}
          keyExtractor={(item) => item.roomId.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <Text style={styles.emptyText}>{unreadOnly?'모두 읽었어요. 안 읽음 버튼을 다시 누르면 전체 대화가 보여요.':'매물이나 구인 글에서 대화를 시작해 보세요.'}</Text>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#111827' },
  listContainer: { flexGrow: 1 },
  chatItem: { flexDirection: 'row', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  chatInfo: { flex: 1, justifyContent: 'center' },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  nameRow: { flex: 1, marginRight: 6, flexDirection: 'row', alignItems: 'center' },
  userName: { flexShrink: 1, fontSize: 16, fontWeight: '700', color: '#111827', marginRight: 8 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  timeText: { fontSize: 11, color: '#526B70' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lastMessage: { flex: 1, fontSize: 14, color: '#6b7280', marginRight: 16 },
  unreadBadge: { backgroundColor: '#ef4444', minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#9ca3af', fontSize: 15 },
})
