import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { HouseStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

const TYPE_BG_COLOR: Record<string, string> = {
  '원룸': '#4a90d9',
  '투룸': '#4ade80',
  '오피스텔': '#a78bfa',
  '아파트': '#fb923c',
  '빌라': '#2dd4bf',
}

interface Listing {
  id: number
  title: string
  houseType: string
  rent: number
  deposit: number
  address: string
  area: number
  rooms: number
  availableFrom: string
  description: string
  userId: number
  userName: string
  createdAt: string
  likeCount?: number
  isLiked?: boolean
}

type RouteProps = RouteProp<HouseStackParamList, 'HouseDetail'>
type NavProp = NativeStackNavigationProp<HouseStackParamList>

export default function HouseDetailScreen() {
  const route = useRoute<RouteProps>()
  const navigation = useNavigation<NavProp>()
  const { user } = useAuth()
  const { id } = route.params
  const [listing, setListing] = useState<Listing | null>(null)

  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  useEffect(() => {
    api.get(`/api/houses/${id}`)
      .then((res) => {
        setListing(res.data)
        setLikeCount(res.data.likeCount || 0)
        setIsLiked(res.data.isLiked || false)
  })
      .catch(() => navigation.goBack())
  }, [id])

  const handleDelete = () => {
    Alert.alert('삭제', '정말 삭제하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          await api.delete(`/api/houses/${id}`)
          navigation.goBack()
        },
      },
    ])
  }

  const toggleLike = async () => {
    if (!user) {
      Alert.alert('알림', '로그인 후 찜하기 기능을 사용할 수 있습니다.')
      return
    }
    try {
      // 1. 화면에 먼저 하트를 채워줍니다 (빠른 반응속도)
      const newIsLiked = !isLiked
      setIsLiked(newIsLiked)
      setLikeCount((prev) => newIsLiked ? prev + 1 : prev - 1)

      // 2. 백엔드에 찜했다고 알림
      const res = await api.post(`/api/houses/${id}/like`)
      
      // 3. 서버 결과랑 다르면 보정
      if (res.data !== newIsLiked) {
        setIsLiked(res.data)
        setLikeCount((prev) => res.data ? prev + 1 : prev - 1)
      }
    } catch (error) {
      console.error('찜하기 실패:', error)
      setIsLiked(!isLiked) // 실패하면 원상복구
      setLikeCount((prev) => isLiked ? prev + 1 : prev - 1)
    }
  }

  const handleContact = async () => {
    console.log('1. 버튼이 눌렸습니다!');

    if (!user) {
      Alert.alert('알림', '로그인 후 이용 가능합니다.')
      return
    }
    const sellerId = listing?.userId; 
    console.log('2. 현재 로그인 유저 ID:', user.id, '작성자 ID:', sellerId);

    if (user.id === listing?.userId) {
      Alert.alert('알림', '자신이 올린 매물에는 연락할 수 없습니다.')
      return
    }

    try {
      console.log('3. 백엔드로 방 생성 요청 보냄!');
      const reqData = {
        postId: listing?.id,
        postType: 'HOUSE',
        sellerId: listing?.userId,
      }
      const res = await api.post('/api/chats/room', reqData)
      const roomId = res.data
      console.log('4. 방 생성 성공! 방 번호:', res.data);
      // 2. 받아온 방 번호를 들고 채팅방 화면으로 이동!
      navigation.navigate('ChatRoom', { 
        roomId: roomId, 
        roomTitle: listing?.title // 채팅방 상단에 띄워줄 제목
      })
    } catch (error) {
      console.error('채팅방 입장 실패:', error)
      Alert.alert('오류', '채팅방에 입장할 수 없습니다.')
    }
  }

  if (!listing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.navy} />
      </View>
    )
  }

  const isOwner = user && user.id === listing.userId
  const bannerColor = TYPE_BG_COLOR[listing.houseType] ?? COLORS.blue

return (
    // ✅ 하단 바를 붙이기 위해 전체를 View로 감쌉니다.
    <View style={styles.container}> 
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* 회원님의 기존 UI 코드 완벽 유지! */}
        <View style={[styles.banner, { backgroundColor: bannerColor }]}>
          <Text style={styles.bannerEmoji}>🏠</Text>
          {listing.houseType && (
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{listing.houseType}</Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {isOwner && (
              <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                <Text style={styles.deleteBtnText}>삭제</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.meta}>
            {listing.userName} · {listing.createdAt && new Date(listing.createdAt).toLocaleDateString('ko-KR')}
          </Text>

          <View style={styles.infoCard}>
            {listing.rent > 0 && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>월세</Text>
                <Text style={styles.infoValueLg}>{listing.rent.toLocaleString()}원</Text>
              </View>
            )}
            {listing.deposit > 0 && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>보증금</Text>
                <Text style={styles.infoValue}>{listing.deposit.toLocaleString()}원</Text>
              </View>
            )}
            {listing.area > 0 && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>면적</Text>
                <Text style={styles.infoValue}>{listing.area}㎡</Text>
              </View>
            )}
            {listing.rooms > 0 && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>방 수</Text>
                <Text style={styles.infoValue}>{listing.rooms}개</Text>
              </View>
            )}
            {listing.availableFrom && (
              <View style={styles.infoItem}>
                <Text style={styles.infoLabel}>입주 가능일</Text>
                <Text style={styles.infoValue}>{listing.availableFrom}</Text>
              </View>
            )}
          </View>

          {listing.address && (
            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={16} color={COLORS.blue} />
              <Text style={styles.addressText}>{listing.address}</Text>
            </View>
          )}

          <View style={styles.descSection}>
            <Text style={styles.descLabel}>상세 설명</Text>
            <View style={styles.descBox}>
              <Text style={styles.descText}>{listing.description}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.likeBtn} onPress={toggleLike} activeOpacity={0.7}>
          <Ionicons name={isLiked ? "heart" : "heart-outline"} size={28} color={isLiked ? "#ef4444" : "#9ca3af"} />
          <Text style={styles.likeCount}>{likeCount}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.contactBtn} activeOpacity={0.8} onPress={handleContact}>
          <Text style={styles.contactBtnText}>작성자에게 연락하기</Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: {
    height: 200, alignItems: 'center', justifyContent: 'center',
  },
  bannerEmoji: { fontSize: 72 },
  typeBadge: {
    position: 'absolute', bottom: 12, left: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  typeBadgeText: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  content: { padding: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: '#111827' },
  deleteBtn: {
    borderWidth: 1, borderColor: '#fca5a5',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  deleteBtnText: { fontSize: 12, color: '#ef4444' },
  meta: { fontSize: 13, color: '#9ca3af', marginBottom: 16 },
  infoCard: {
    backgroundColor: COLORS.light,
    borderRadius: 12, padding: 16, marginBottom: 16,
    flexDirection: 'row', flexWrap: 'wrap', gap: 16,
    borderWidth: 1, borderColor: '#bfdbfe',
  },
  infoItem: { minWidth: '40%' },
  infoLabel: { fontSize: 11, color: '#9ca3af', marginBottom: 2 },
  infoValueLg: { fontSize: 20, fontWeight: '700', color: COLORS.navy },
  infoValue: { fontSize: 15, fontWeight: '600', color: '#374151' },
  addressRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#f9fafb', borderRadius: 8, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#f3f4f6',
  },
  addressText: { fontSize: 13, color: '#4b5563', flex: 1 },
  descSection: { marginBottom: 32 },
  descLabel: { fontSize: 13, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  descBox: { backgroundColor: '#f9fafb', borderRadius: 12, padding: 14 },
  descText: { fontSize: 13, color: '#374151', lineHeight: 20 },

  bottomBar: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 24, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  likeBtn: { alignItems: 'center', justifyContent: 'center', paddingRight: 16, borderRightWidth: 1, borderRightColor: '#e5e7eb', marginRight: 16 },
  likeCount: { fontSize: 12, fontWeight: '600', color: '#6b7280', marginTop: 2 },
  contactBtn: { flex: 1, backgroundColor: COLORS.navy, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  contactBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
})
