import { useState } from 'react'
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'
import { HomeStackParamList } from '../navigation/AppNavigator'
import ProfileSetupModal from '../components/ProfileSetupModal'
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  '원룸': { bg: '#dbeafe', text: '#1d4ed8' },
  '투룸': { bg: '#d1fae5', text: '#065f46' },
  '오피스텔': { bg: '#ede9fe', text: '#5b21b6' },
  '아파트': { bg: '#ffedd5', text: '#9a3412' },
  '빌라': { bg: '#ccfbf1', text: '#134e4a' },
}

const TYPE_BG: Record<string, string[]> = {
  '원룸': [COLORS.blue, '#2d6fb5'],
  '투룸': ['#4ade80', '#16a34a'],
  '오피스텔': ['#a78bfa', '#7c3aed'],
  '아파트': ['#fb923c', '#ea580c'],
  '빌라': ['#2dd4bf', '#0d9488'],
}

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

function formatPrice(price?: number) {
  if (!price) return '-';
  if (price < 10000) return `${price}만`;
  return `${Math.floor(price / 10000)}만`;
}

type NavProp = NativeStackNavigationProp<HomeStackParamList>

interface Listing {
  id: number
  title: string
  houseType: string
  rent: number
  deposit: number
  address: string
  area: number
}

interface RoommatePost {
  id: number
  title: string
  createdDate: string
  writerName: string
}

interface FreePost {
  id: number
  title: string
  createdAt: string
  userName: string
}

export default function HomeScreen() {
  const { user, updateProfile } = useAuth()
  const navigation = useNavigation<NavProp>()
  const [listings, setListings] = useState<Listing[]>([])
  
  const [roommatePosts, setRoommatePosts] = useState<RoommatePost[]>([])
  const [freePosts, setFreePosts] = useState<FreePost[]>([])
  const [loading, setLoading] = useState(true)

  const showProfileModal = user !== null && (!user.campus || !user.gender)

  useFocusEffect(
    useCallback(() => {
      if (!user || showProfileModal) return;
      setLoading(true);
      const campusQuery = encodeURIComponent(user.campus || '');
      const genderQuery = user.gender || '';
      
      Promise.all([
        api.get(`/api/roommates?type=ROOMMATE&campus=${campusQuery}&gender=${genderQuery}`),
        api.get(`/api/free-posts`),
        api.get(`/api/houses`),
      ]).then(([ roommateRes, freeRes, houseRes]) => {
        setRoommatePosts(roommateRes.data.slice(0, 5))
        setFreePosts(freeRes.data.slice(0, 5))
        setListings(houseRes.data.slice(0, 5))
      }).catch(console.error)
        .finally(() => setLoading(false))
    }, [user?.campus, showProfileModal])
  );

  return (
    <View style={{ flex: 1 }}>
      <ProfileSetupModal
        visible={showProfileModal} 
        onSubmit={async (gender, campus) => {
          await updateProfile(gender, campus)
        }} 
      />

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroIconWrap}>
            <Ionicons name="home" size={44} color={COLORS.navy} />
          </View>
          <Text style={styles.heroTitle}>UniHouse</Text>
          <Text style={styles.heroSub}>{user?.campus ? `${user.campus} 학우들을 위한 공간` : '대학생을 위한 캠퍼스 주변 방 찾기'}</Text>
          <Text style={styles.heroDesc}>매물 정보, 룸메이트 구하기, 자취 생활 정보까지</Text>
        </View>

        <View style={styles.content}>
          
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={[styles.accent, { backgroundColor: COLORS.navy }]} />
                <Text style={styles.sectionTitle}>최신 매물</Text>
              </View>
            </View>

            {loading ? (
              <ActivityIndicator size="small" color={COLORS.navy} style={{ marginTop: 16 }} />
            ) : listings.length === 0 ? (
              <Text style={styles.emptyText}>등록된 매물이 없습니다.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
                {listings.map((listing) => {
                  const colors = TYPE_BG[listing.houseType] ?? [COLORS.blue, '#1d3461']
                  const typeColor = TYPE_COLORS[listing.houseType]
                  return (
                    <TouchableOpacity
                      key={listing.id}
                      style={styles.houseCard}
                      onPress={() => navigation.navigate('HouseDetail', { id: listing.id })}
                      activeOpacity={0.85}
                    >
                      <View style={[styles.houseCardBanner, { backgroundColor: colors[0] }]}>
                        <Text style={styles.houseCardEmoji}>🏠</Text>
                      </View>
                      <View style={styles.houseCardBody}>
                        {typeColor && (
                          <View style={[styles.typeBadge, { backgroundColor: typeColor.bg }]}>
                            <Text style={[styles.typeBadgeText, { color: typeColor.text }]}>{listing.houseType}</Text>
                          </View>
                        )}
                        <Text style={styles.houseRent}>
                          월 {formatPrice(listing.rent)}
                        </Text>
                        {listing.deposit > 0 && (
                          <Text style={styles.houseDeposit}>보증 {Math.floor(listing.deposit / 10000)}만</Text>
                        )}
                        <Text style={styles.houseAddr} numberOfLines={1}>{listing.address}</Text>
                      </View>
                    </TouchableOpacity>
                  )
                })}
              </ScrollView>
            )}
          </View>

          {/* 룸메이트 구인 */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={[styles.accent, { backgroundColor: COLORS.blue }]} />
                <Text style={styles.sectionTitle}>룸메이트 구인</Text>
              </View>
            </View>
            <View style={styles.boardCard}>
              <View style={styles.boardHeader}>
                <Text style={styles.boardHeaderText}>제목</Text>
                <Text style={styles.boardHeaderDate}>날짜</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color={COLORS.navy} style={{ margin: 12 }} />
              ) : roommatePosts.length === 0 ? (
                <Text style={styles.emptyText}>등록된 글이 없습니다.</Text>
              ) : (
                roommatePosts.map((post) => (
                  <TouchableOpacity
                    key={post.id}
                    style={styles.boardRow}
                    onPress={() => navigation.navigate('RoommateDetail', { id: post.id })}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.boardRowTitle} numberOfLines={1}>{post.title}</Text>
                    {/* 룸메이트는 createdDate */}
                    <Text style={styles.boardRowDate}>{formatDate(post.createdDate)}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>

          {/* 자유게시판 */}
          <View style={[styles.section, { marginBottom: 32 }]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleRow}>
                <View style={[styles.accent, { backgroundColor: COLORS.blue }]} />
                <Text style={styles.sectionTitle}>자유게시판</Text>
              </View>
            </View>
            <View style={styles.boardCard}>
              <View style={styles.boardHeader}>
                <Text style={styles.boardHeaderText}>제목</Text>
                <Text style={styles.boardHeaderDate}>날짜</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color={COLORS.navy} style={{ margin: 12 }} />
              ) : freePosts.length === 0 ? (
                <Text style={styles.emptyText}>등록된 글이 없습니다.</Text>
              ) : (
                freePosts.map((post) => (
                  <TouchableOpacity
                    key={post.id}
                    style={styles.boardRow}
                    onPress={() => navigation.navigate('FreeDetail', { id: post.id })}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.boardRowTitle} numberOfLines={1}>{post.title}</Text>
                    {/* ✅ 자유게시판은 createdAt! */}
                    <Text style={styles.boardRowDate}>{formatDate(post.createdAt)}</Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          </View>

        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  hero: { backgroundColor: COLORS.light, paddingTop: 40, paddingBottom: 28, alignItems: 'center', paddingHorizontal: 16 },
  heroIconWrap: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 3 },
  heroTitle: { fontSize: 28, fontWeight: '900', color: COLORS.navy, marginBottom: 4 },
  heroSub: { fontSize: 14, color: '#4b5563', marginBottom: 2 },
  heroDesc: { fontSize: 12, color: '#9ca3af' },
  content: { padding: 16 },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  accent: { width: 3, height: 20, borderRadius: 2 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#111827' },
  hScroll: { marginHorizontal: -4 },
  houseCard: { width: 140, backgroundColor: '#fff', borderRadius: 12, marginHorizontal: 4, overflow: 'hidden', borderWidth: 1, borderColor: '#f3f4f6', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  houseCardBanner: { height: 80, alignItems: 'center', justifyContent: 'center' },
  houseCardEmoji: { fontSize: 32 },
  houseCardBody: { padding: 8 },
  typeBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginBottom: 4 },
  typeBadgeText: { fontSize: 11, fontWeight: '600' },
  houseRent: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  houseDeposit: { fontSize: 11, color: '#6b7280' },
  houseAddr: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  boardCard: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#e5e7eb' },
  boardHeader: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.light, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  boardHeaderText: { fontSize: 12, fontWeight: '600', color: COLORS.navy },
  boardHeaderDate: { fontSize: 12, fontWeight: '600', color: COLORS.navy },
  boardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  boardRowTitle: { flex: 1, fontSize: 13, fontWeight: '500', color: '#1f2937', marginRight: 8 },
  boardRowDate: { fontSize: 11, color: '#9ca3af', minWidth: 36, textAlign: 'right' },
  emptyText: { fontSize: 13, color: '#9ca3af', textAlign: 'center', marginTop: 12 },
})