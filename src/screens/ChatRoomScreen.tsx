import React, { useState, useEffect, useRef, useMemo } from 'react'
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native'
import { useRoute, RouteProp } from '@react-navigation/native'
import { Client } from '@stomp/stompjs'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../contexts/AuthContext'
import { HouseStackParamList } from '../navigation/AppNavigator'
import api from '../api/axios'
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
  
  const [inputText, setInputText] = useState('')
  const [newMessages, setNewMessages] = useState<Message[]>([])
  const stompClient = useRef<Client | null>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    status
  } = useInfiniteQuery({
    queryKey: ['chatMessages', roomId],
    queryFn: async ({ pageParam }) => {
      console.log(`[요청] 서버에 beforeId=${pageParam} 로 과거 데이터 요청함`);

      // pageParam = beforeId
      const res = await api.get(`/api/chats/room/${roomId}/messages`, {
        params: pageParam ? { beforeId: pageParam } : {}
      });
      console.log(`[응답] 서버가 준 과거 데이터 개수: ${res.data.length}개`);
      if (res.data && res.data.length > 0) {
        saveMessagesBatch(res.data);
      }
      return res.data;
    },
    initialPageParam: undefined as number | undefined,
    getNextPageParam: (lastPage: Message[]) => {
      if (lastPage.length < 20) return undefined; 
      return lastPage[0].id;
    },
    initialData: () => {
      const localData = getMessagesFromDB(roomId);
      if (localData.length > 0) {
        console.log(`[로컬 DB] 방 입장 즉시 로컬 데이터 ${localData.length}개 불러옴`);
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

  useEffect(() => {
    api.patch(`/api/chats/room/${roomId}/read`).catch(() => {});

    stompClient.current = new Client({
      brokerURL: Platform.OS === 'web' 
        ? 'ws://localhost:8080/ws-chat' 
        : 'ws://10.0.2.2:8080/ws-chat',
      onConnect: () => {
        stompClient.current?.subscribe(`/sub/chat/room/${roomId}`, (message) => {
          const receivedMessage = JSON.parse(message.body);
          console.log("서버에서 온 메시지 ID:", receivedMessage.id);

          if (receivedMessage.message === "READ_EVENT") {
            setNewMessages(prev => prev.map(m => ({ ...m, isRead: true })));
            queryClient.setQueryData(['chatMessages', roomId], (oldData: any) => {
              if (!oldData) return oldData;
              return {
                ...oldData,
                pages: oldData.pages.map((page: Message[]) => 
                  page.map(m => ({ ...m, isRead: true }))
                ),
              };
            });
            return;
          }

          if (!receivedMessage.id) {
            console.log("ID 없는 유령 패킷 차단:", receivedMessage);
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
            receivedMessage.isRead = true;
            api.patch(`/api/chats/room/${roomId}/read`).catch(() => {});
            
            setNewMessages((prev) => {
              const isDuplicate = prev.some(m => String(m.id) === String(receivedMessage.id));
              if (isDuplicate) return prev;
              
              return [receivedMessage, ...prev];
            });
          }
          
          saveMessage(receivedMessage);
        });
      },
    });

    stompClient.current.activate();
    
    return () => {
      stompClient.current?.deactivate();
    };
  }, [roomId, user?.id, queryClient]);

  const sendMessage = () => {
    if (!inputText.trim() || !user || !stompClient.current?.connected) return
    const chatMessage = { 
      roomId,
      senderId: user.id,
      message: inputText.trim(),
      isRead: false 
    };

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
    const isMe = item.senderId === user?.id;
    return (
      <View style={[styles.messageRow, isMe ? { justifyContent: 'flex-end' } : { justifyContent: 'flex-start' }]}>
        {isMe && !item.isRead && <Text style={styles.unreadCountText}>1</Text>}
        <View style={[styles.messageBubble, isMe ? styles.myMessage : styles.otherMessage]}>
          <Text style={[styles.messageText, isMe ? styles.myMessageText : styles.otherMessageText]}>{item.message}</Text>
        </View>
        {!isMe && !item.isRead && <Text style={styles.unreadCountText}>1</Text>}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <View style={styles.header}><Text style={styles.headerTitle}>{roomTitle}</Text></View>

      <FlatList
        data={allMessages}
        renderItem={renderMessage}
        keyExtractor={(item, index) => item.id ? item.id.toString() : `msg-${index}`}        
        inverted      
        onEndReached={() => {
          console.log("스크롤 끝 도달! 다음 페이지 있나?", hasNextPage);
          if (hasNextPage && !isFetchingNextPage){
            console.log("과거 데이터 불러오는 중...");
            fetchNextPage();
          } 
        }}
        onEndReachedThreshold={0.5}
        ListFooterComponent={isFetchingNextPage ? (
                  <ActivityIndicator size="small" color="#4a90d9" style={{ marginVertical: 10 }} />
                ) : null}
        contentContainerStyle={styles.chatContainer}
      />

      <View style={styles.inputContainer}>
        <TextInput style={styles.input} value={inputText} onChangeText={setInputText} placeholder="메시지를 입력하세요..." multiline />
        <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}><Text style={styles.sendBtnText}>전송</Text></TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#111827' },
  chatContainer: { padding: 16, gap: 8 },
  messageBubble: { maxWidth: '75%', padding: 12, borderRadius: 16, marginBottom: 4 },
  myMessage: { alignSelf: 'flex-end', backgroundColor: '#4a90d9', borderBottomRightRadius: 4 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  unreadCountText: { color: '#FFD700', fontSize: 12, fontWeight: '700', marginHorizontal: 4, marginBottom: 2 },
  otherMessage: { alignSelf: 'flex-start', backgroundColor: '#e5e7eb', borderBottomLeftRadius: 4 },
  messageText: { fontSize: 15, lineHeight: 20 },
  myMessageText: { color: '#fff' },
  otherMessageText: { color: '#111827' },
  inputContainer: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb', alignItems: 'center', paddingBottom: Platform.OS === 'ios' ? 30 : 12 },
  input: { flex: 1, backgroundColor: '#f3f4f6', borderRadius: 20, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 10, maxHeight: 100, fontSize: 15 },
  sendBtn: { marginLeft: 12, backgroundColor: '#4a90d9', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20 },
  sendBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
})