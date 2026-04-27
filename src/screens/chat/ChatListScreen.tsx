import React, { useState, useEffect, useRef } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator, Platform } from 'react-native'
import { useNavigation, useIsFocused } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { RootStackParamList } from '../../navigation/AppNavigator'
import { Client } from '@stomp/stompjs'
import api from '../../api/axios'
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
  'HOUSE': { text: '매물', bg: '#e8f0fb', color: '#4a90d9' },
  'ROOMMATE': { text: '룸메이트', bg: '#e0f2fe', color: '#0284c7' },
  'FREE': { text: '자유', bg: '#f3f4f6', color: '#4b5563' },
}

export default function ChatListScreen() {
  const navigation = useNavigation<NavigationProp>()
  const isFocused = useIsFocused()
  const [chatRooms, setChatRooms] = useState<ChatRoomItem[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth();

  const fetchChatRooms = async () => {
    try {
      setLoading(true)
      const res = await api.get('/api/chats')
      setChatRooms(res.data)
      console.log('불러온 채팅방 목록:', res.data)
    } catch (error) {
      console.error('채팅 목록 로드 실패:', error)
    } finally {
      setLoading(false)
    }
  }

  const stompClient = useRef<Client | null>(null);

  useEffect(() => {
  if (isFocused && user) {
    fetchChatRooms();
    
    stompClient.current = new Client({
      brokerURL: Platform.OS === 'web' ? 'ws://localhost:8080/ws-chat' : 'ws://10.0.2.2:8080/ws-chat',
      onConnect: () => {
        stompClient.current?.subscribe(`/sub/user/${user.id}/list`, () => {
          fetchChatRooms(); 
        });
      },
    });
    stompClient.current.activate();
  }

  return () => {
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
          <Ionicons name="person" size={24} color="#9ca3af" />
        </View>

        <View style={styles.chatInfo}>
          <View style={styles.topRow}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{item.otherUserName}</Text>
              <View style={[styles.badge, { backgroundColor: typeInfo.bg }]}>
                <Text style={[styles.badgeText, { color: typeInfo.color }]}>{typeInfo.text}</Text>
              </View>
            </View>
            <Text style={styles.timeText}>{item.lastMessageTime?.split('T')[0]}</Text>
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
      <View style={styles.header}>
        <Text style={styles.headerTitle}>채팅</Text>
      </View>
      
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#4a90d9" />
        </View>
      ) : (
        <FlatList
          data={chatRooms}
          keyExtractor={(item) => item.roomId.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <Text style={styles.emptyText}>참여 중인 대화가 없습니다.</Text>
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
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  userName: { fontSize: 16, fontWeight: '700', color: '#111827', marginRight: 8 },
  badge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  timeText: { fontSize: 12, color: '#9ca3af' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  lastMessage: { flex: 1, fontSize: 14, color: '#6b7280', marginRight: 16 },
  unreadBadge: { backgroundColor: '#ef4444', minWidth: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#9ca3af', fontSize: 15 },
})