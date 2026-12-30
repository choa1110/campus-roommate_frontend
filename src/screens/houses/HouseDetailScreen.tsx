import {Discussion} from '../../components/BoardLive'
import {useFocusEffect} from '@react-navigation/native'
import DealCheck from '../../components/DealCheck'
import { SafetyActions } from '../../components/Safety'
import { Cover } from '../../components/Campus'
import { recordView } from '../../api/history'
import { useState, useCallback } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, Platform, ActivityIndicator } from 'react-native'
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import Ionicons from '@expo/vector-icons/Ionicons'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { HouseStackParamList } from '../../navigation/AppNavigator'
import * as Picker from 'expo-image-picker'
import {uploadVideo} from '../../api/video'
import VideoPlayer from '../../components/VideoPlayer'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9' }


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
  campusVerified?: boolean
  userName: string
  createdAt: string
  likeCount?: number
  isLiked?: boolean
  hasPhoto?: boolean
  videoUrl?: string
  videoStatus?: string
}

type RouteProps = RouteProp<HouseStackParamList, 'HouseDetail'>
type NavProp = NativeStackNavigationProp<HouseStackParamList>

export default function HouseDetailScreen() {
  const route = useRoute<RouteProps>()
  const navigation = useNavigation<NavProp>()
  const { user } = useAuth()
  const { id } = route.params
  const [listing, setListing] = useState<Listing | null>(null)

  const [checking, setChecking] = useState(false)
  const [videoNote, setVideoNote] = useState("")
  async function changeVideo(remove:boolean) {
    if(checking) return
    setChecking(true)
    setVideoNote('')
    try {
      if(remove) await api.delete('/api/houses/'+id+'/video')
      else {
        const file=await Picker.launchImageLibraryAsync({mediaTypes:['videos']})
        if(file.canceled) return
        await uploadVideo(id,file.assets[0].uri,setVideoNote)
      }
    } catch {
      setVideoNote(remove?'영상을 삭제하지 못했어요.':'업로드를 확인하지 못했어요. 50 MiB 이하의 MP4인지 확인해 주세요.')
    } finally {
      try {setListing((await api.get('/api/houses/'+id)).data)}
      catch {setVideoNote('매물을 다시 열어 상태를 확인해 주세요.')}
      setChecking(false)
    }
  }
  function confirmRemoval(){
    const question='매물은 유지하고 영상만 삭제할까요?'
    if(Platform.OS==='web'){if(window.confirm(question)) void changeVideo(true);return}
    Alert.alert('영상 삭제',question,[{text:'취소',style:'cancel'},{text:'삭제',style:'destructive',onPress:()=>void changeVideo(true)}])
  }
  async function refreshVideo() {
    setChecking(true)
    try {
      const result = await api.post("/api/houses/" + id + "/video-refresh")
      if (result.data === "COMPLETED") {setVideoNote("");setListing((await api.get("/api/houses/" + id)).data)}
      else setVideoNote("아직 재생할 수 없어요. 잠시 후 다시 확인해 주세요.")
    } catch { setVideoNote("영상 상태를 확인할 수 없어요.") }
    finally { setChecking(false) }
  }
  const [saving, setSaving] = useState(false)
  const [likeError, setLikeError] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  useFocusEffect(useCallback(() => {
    let active = true
    api.get(`/api/houses/${id}`)
      .then((res) => {
        if (!active) return
        if (user) void recordView(user.id, res.data.id).catch(() => {})
        setListing(res.data)
        setLikeCount(res.data.likeCount || 0)
        setIsLiked(res.data.isLiked || false)
  })
      .catch(() => { if (active) navigation.goBack() })
    return () => { active = false }
  }, [id, user?.id,navigation]))

  const handleDelete = () => {
    async function remove() {
      try {
        await api.delete('/api/houses/' + id)
        navigation.goBack()
      } catch {
        if (Platform.OS === 'web') window.alert('매물을 삭제하지 못했어요.')
        else Alert.alert('매물을 삭제하지 못했어요.')
      }
    }
    if (Platform.OS === 'web') {
      if (window.confirm('이 매물을 삭제할까요?')) void remove()
      return
    }
    Alert.alert('매물 삭제', '이 매물을 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      { text: '삭제', style: 'destructive', onPress: remove },
    ])
  }

  const toggleLike = async () => {
    if (!user) {
      Alert.alert('알림', '로그인 후 찜하기 기능을 사용할 수 있습니다.')
      return
    }
    if (saving) return
    setSaving(true)
    setLikeError(false)
    try {
      const { data } = await api.post<boolean>('/api/houses/' + id + '/like')
      if (data !== isLiked) setLikeCount(Math.max(0, likeCount + (data ? 1 : -1)))
      setIsLiked(data)
    } catch {
      setLikeError(true)
    } finally {
      setSaving(false)
    }
  }

  const handleContact = async () => {


    if (!user) {
      Alert.alert('알림', '로그인 후 이용 가능합니다.')
      return
    }


    if (user.id === listing?.userId) {
      Alert.alert('알림', '자신이 올린 매물에는 연락할 수 없습니다.')
      return
    }

    try {

      const reqData = {
        postId: listing?.id,
        postType: 'HOUSE',
        sellerId: listing?.userId,
      }
      const res = await api.post('/api/chats/room', reqData)
      const roomId = res.data

      navigation.navigate('ChatRoom', { 
        roomId: roomId, 
        roomTitle: listing?.title
      })
    } catch (error) {
      console.warn('채팅방 입장 실패:')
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

return (
    <View style={styles.container}> 
      <ScrollView showsVerticalScrollIndicator={false}>
        {(listing.hasPhoto || !listing.videoUrl) && <Cover id={listing.id} hasPhoto={listing.hasPhoto} height={240}/>}
        {isOwner && listing.videoStatus === "PROCESSING" && process.env.EXPO_PUBLIC_VIDEO_ENABLED === "true" &&
          <TouchableOpacity accessibilityRole="button" disabled={checking} onPress={refreshVideo} style={{padding:16}}>
            <Text style={{color:"#086458",fontWeight:"700"}}>{checking ? "확인 중…" : "영상 변환 상태 확인"}</Text>
          </TouchableOpacity>}
          {isOwner && process.env.EXPO_PUBLIC_VIDEO_ENABLED==='true' && <View style={{paddingHorizontal:16}}>
            <TouchableOpacity accessibilityRole="button" disabled={checking}
              onPress={()=>listing.videoUrl || listing.videoStatus==='PROCESSING'?confirmRemoval():void changeVideo(false)}
              style={{minHeight:44,justifyContent:'center'}}>
              <Text style={{fontWeight:'700',color:COLORS.navy}}>{listing.videoUrl?'영상 삭제':listing.videoStatus==='PROCESSING'?'업로드 취소 및 영상 삭제':'영상 추가 · MP4 최대 50 MiB'}</Text>
            </TouchableOpacity>
            {!!videoNote && <Text accessibilityLiveRegion="polite">{videoNote}</Text>}
          </View>}
        {listing.videoUrl && <VideoPlayer url={listing.videoUrl}/>}
        <View style={styles.content}>
          {!!listing.houseType && <Text style={{color:'#087567',fontWeight:'700'}}>{listing.houseType}</Text>}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{listing.title}</Text>
            {isOwner && (
              <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
                <Text style={styles.deleteBtnText}>삭제</Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.meta}>
            {listing.userName}{listing.campusVerified?'  ✓ 학교 이메일 인증':''} · {listing.createdAt && new Date(listing.createdAt).toLocaleDateString('ko-KR')}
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
        {!isOwner && <DealCheck key={listing.id}/>}
        <Discussion key={id} board="houses" id={id} update={v=>{setListing(v);setLikeCount(v.likeCount||0);setIsLiked(!!v.isLiked)}} removed={()=>{if(navigation.isFocused())navigation.goBack()}}/>
      {!isOwner && <SafetyActions kind="HOUSE" id={listing.id} />}
    </ScrollView>

      {likeError && <Text accessibilityRole="alert" style={{textAlign:'center', color:'#ac2535'}}>관심 매물을 저장하지 못했어요. 다시 시도해 주세요.</Text>}
      <View style={styles.bottomBar}>
        <TouchableOpacity disabled={saving} accessibilityRole="button" accessibilityLabel={isLiked ? "관심 매물 해제" : "관심 매물 저장"} style={styles.likeBtn} onPress={toggleLike} activeOpacity={0.7}>
          <Ionicons name={isLiked ? "heart" : "heart-outline"} size={28} color={isLiked ? "#ef4444" : "#536B70"} />
          <Text style={styles.likeCount}>{likeCount}</Text>
        </TouchableOpacity>
        
        {!isOwner && <TouchableOpacity style={styles.contactBtn} activeOpacity={0.8} onPress={handleContact}>
          <Text style={styles.contactBtnText}>작성자에게 연락하기</Text>
        </TouchableOpacity>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F8F7' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 18 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 4 },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: '#111827' },
  deleteBtn: {
    borderWidth: 1, borderColor: '#fca5a5',
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
  },
  deleteBtnText: { fontSize: 12, color: '#ef4444' },
  meta: { fontSize: 13, color: '#536B70', marginBottom: 16 },
  infoCard: {
    backgroundColor: COLORS.light,
    borderRadius: 12, padding: 16, marginBottom: 16,
    flexDirection: 'row', flexWrap: 'wrap', gap: 16,
    borderWidth: 1, borderColor: '#BDE3D1',
  },
  infoItem: { minWidth: '40%' },
  infoLabel: { fontSize: 11, color: '#536B70', marginBottom: 2 },
  infoValueLg: { fontSize: 20, fontWeight: '700', color: COLORS.navy },
  infoValue: { fontSize: 15, fontWeight: '600', color: '#374151' },
  addressRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F5F8F7', borderRadius: 8, padding: 12, marginBottom: 16,
    borderWidth: 1, borderColor: '#f3f4f6',
  },
  addressText: { fontSize: 13, color: '#4b5563', flex: 1 },
  descSection: { marginBottom: 32 },
  descLabel: { fontSize: 13, fontWeight: '700', color: COLORS.navy, marginBottom: 8 },
  descBox: { backgroundColor: '#F5F8F7', borderRadius: 12, padding: 14 },
  descText: { fontSize: 13, color: '#374151', lineHeight: 20 },

  bottomBar: { flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 24, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e5e7eb' },
  likeBtn: { alignItems: 'center', justifyContent: 'center', paddingRight: 16, borderRightWidth: 1, borderRightColor: '#e5e7eb', marginRight: 16 },
  likeCount: { fontSize: 12, fontWeight: '600', color: '#6b7280', marginTop: 2 },
  contactBtn: { flex: 1, backgroundColor: COLORS.navy, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  contactBtnText: { fontSize: 16, fontWeight: '700', color: '#fff' },
})
