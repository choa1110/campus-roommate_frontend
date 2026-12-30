import {Discussion} from '../../components/BoardLive'
import {Match} from '../../components/Matching'
import { SafetyActions } from '../../components/Safety'
import { ui } from '../../components/Campus'
import { formatPrice } from '../../api/price'
import { useState, useCallback } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Platform } from 'react-native'
import { useFocusEffect, useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { RoommateStackParamList, RootStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9' }

interface Post {
  id: number
  title: string
  content: string
  campusVerified?: boolean
  writerName: string
  writerId: number
  createdDate: string
  campus?: string
  location?: string
  budget?: number
  rent?: number
  deposit?: number
  moveInDate?: string
  lifestyle?: string
  smokingOk?: boolean | null
}

type RouteProps = RouteProp<RoommateStackParamList, 'RoommateDetail'>
type NavProp = NativeStackNavigationProp<RoommateStackParamList>

export default function RoommateDetailScreen() {
  const root = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const [contacting, setContacting] = useState(false)
  const [chatError, setChatError] = useState(false)
  const route = useRoute<RouteProps>()
  const navigation = useNavigation<NavProp>()
  const { user } = useAuth()
  const { id } = route.params
  const [post, setPost] = useState<Post | null>(null)

  useFocusEffect(useCallback(() => {
    const controller = new AbortController()
    api.get(`/api/roommates/${id}`, { signal: controller.signal })
      .then((res) => setPost(res.data))
      .catch(() => {
        if (controller.signal.aborted) return
        Alert.alert("오류", "게시글을 불러올 수 없습니다.")
        navigation.goBack()
    })
    return () => controller.abort()
  }, [id, navigation]))

  const contact = async () => {
    if (!post || contacting) return
    setContacting(true)
    setChatError(false)
    try {
      const { data } = await api.post<number>('/api/chats/room', {
        postType: 'ROOMMATE', postId: post.id, sellerId: post.writerId,
      })
      root.navigate('ChatRoom', {roomId: data, roomTitle: post.title})
    } catch {
      setChatError(true)
    } finally {
      setContacting(false)
    }
  }

  const handleDelete = () => {


    const performDelete = async () => {
      try {
        await api.delete(`/api/roommates/${id}`)

        if (Platform.OS === 'web') {
          window.alert("삭제되었습니다.");
        } else {
          Alert.alert("알림", "삭제되었습니다.");
        }
        navigation.goBack()

      } catch (error: any) {

        if (Platform.OS === 'web') {
          window.alert(`삭제에 실패했습니다. (코드: ${error.response?.status})`);
        } else {
          Alert.alert("오류", `삭제에 실패했습니다. (코드: ${error.response?.status})`);
        }
      }
    };

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm("정말 삭제하시겠습니까?");
      if (confirmDelete) {
        performDelete();
      }
    } else {
      Alert.alert('삭제', '정말 삭제하시겠습니까?', [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: performDelete,
        },
      ])
    }
  }

  if (!post) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.navy} />
      </View>
    )
  }
  const isOwner = user && user.id === post.writerId

  const hasConditions = post.lifestyle || post.smokingOk != null || post.location || post.rent || post.budget || post.moveInDate

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.postHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{post.title}</Text>
          {isOwner && (
            <View style={styles.actionBtnRow}>
              <TouchableOpacity
                style={styles.editBtn}
                onPress={() => {

                  navigation.navigate('RoommateEdit', { post });
                }}
              >
                <Text style={styles.editBtnText}>수정</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                <Text style={styles.deleteBtnText}>삭제</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaName}>{post.writerName}{post.campusVerified?'  ✓ 학교 이메일 인증':''}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaDate}>
            {post.createdDate && new Date(post.createdDate).toLocaleDateString('ko-KR')}
          </Text>
        </View>
      </View>

      {hasConditions && (
        <View style={styles.conditionSection}>
          <Text style={styles.conditionLabel}>룸메이트 조건</Text>
          <View style={ui.wrap}>{post.lifestyle?.split(',').filter(Boolean).map(t=><Text style={ui.tag} key={t}>{t}</Text>)}</View>
          <View style={styles.conditionGrid}>
            {post.location && (
              <View style={styles.conditionCard}>
                <Text style={styles.conditionCardLabel}>위치</Text>
                <Text style={styles.conditionCardValue}>{post.location.replace('서울 ', '')}</Text>
              </View>
            )}
            {!!(post.rent || post.budget) && (
              <View style={styles.conditionCard}>
                <Text style={styles.conditionCardLabel}>예산(월세)</Text>
                <Text style={[styles.conditionCardValue, { color: COLORS.blue }]}>
                  월 {formatPrice(post.rent || post.budget)}
                </Text>
              </View>
            )}
            {post.moveInDate && (
              <View style={styles.conditionCard}>
                <Text style={styles.conditionCardLabel}>입주 희망일</Text>
                <Text style={styles.conditionCardValue}>{post.moveInDate}</Text>
              </View>
            )}
          </View>

          {post.smokingOk !== null && post.smokingOk !== undefined && (
            <View style={styles.tagRow}>
              <View style={[styles.tag, { backgroundColor: post.smokingOk ? '#fef9c3' : '#f3f4f6' }]}>
                <Text style={[styles.tagText, { color: post.smokingOk ? '#854d0e' : '#6b7280' }]}>
                  {post.smokingOk ? '✓ 흡연 가능' : '✗ 흡연 불가'}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      <View style={styles.body}>
        <Text style={styles.bodyText}>{post.content}</Text>
      </View>
      {chatError && <Text accessibilityRole="alert" style={{textAlign:'center',color:'#a32020'}}>채팅방을 열지 못했어요. 다시 시도해 주세요.</Text>}
      {!isOwner && <TouchableOpacity accessibilityRole="button" disabled={contacting} onPress={contact}
        style={{margin: 16, padding: 16, borderRadius: 12, backgroundColor: COLORS.navy}}>
        <Text style={{color: 'white', fontWeight: '700', textAlign: 'center'}}>{contacting ? '연결 중…' : '작성자와 채팅하기'}</Text>
      </TouchableOpacity>}
      {!isOwner && <Match item={post} detail/>}
      <Discussion key={id} board="roommates" id={id} update={setPost} removed={()=>{if(navigation.isFocused())navigation.goBack()}}/>
      {!isOwner && <SafetyActions kind="ROOMMATE" id={post.id} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F8F7' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  postHeader: {
    backgroundColor: COLORS.light,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#dbeafe',
  },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: '700', color: COLORS.navy },

  actionBtnRow: { flexDirection: 'row', gap: 8 },
  editBtn: {
    borderWidth: 1, borderColor: '#9ca3af',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  editBtnText: { fontSize: 12, color: '#4b5563' },
  deleteBtn: {
    borderWidth: 1, borderColor: '#fca5a5',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8,
  },
  deleteBtnText: { fontSize: 12, color: '#ef4444' },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaName: { fontSize: 13, fontWeight: '600', color: COLORS.navy },
  metaDot: { fontSize: 13, color: '#9ca3af' },
  metaDate: { fontSize: 13, color: '#6b7280' },
  conditionSection: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  conditionLabel: { fontSize: 11, fontWeight: '700', color: COLORS.navy, letterSpacing: 0.5, marginBottom: 10 },
  conditionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  conditionCard: {
    backgroundColor: COLORS.light,
    borderRadius: 12, padding: 12, minWidth: '45%',
    alignItems: 'center',
    borderWidth: 1, borderColor: '#bfdbfe',
  },
  conditionCardLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 4 },
  conditionCardValue: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  tagRow: { flexDirection: 'row', gap: 8 },
  tag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  tagText: { fontSize: 12, fontWeight: '600' },
  body: { padding: 16 },
  bodyText: { fontSize: 14, color: '#374151', lineHeight: 22 },
})