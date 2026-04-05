import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, ScrollView,
} from 'react-native'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { HouseStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

const TYPES = ['전체', '원룸', '투룸', '오피스텔', '빌라', '기숙사']

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  '원룸': { bg: '#dbeafe', text: '#1d4ed8' },
  '투룸': { bg: '#d1fae5', text: '#065f46' },
  '오피스텔': { bg: '#ede9fe', text: '#5b21b6' },
  '빌라': { bg: '#ccfbf1', text: '#134e4a' },
  '기숙사': { bg: '#fef3c7', text: '#b45309' },
}

const TYPE_BG_COLOR: Record<string, string> = {
  '원룸': COLORS.blue,
  '투룸': '#4ade80',
  '오피스텔': '#a78bfa',
  '빌라': '#2dd4bf',
  '기숙사': '#fbbf24',
} 

function formatPrice(price?: number) {
  if (!price) return '-';
  if (price < 10000) return `${price}만`;
  return `${Math.floor(price / 10000)}만`;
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
}

type NavProp = NativeStackNavigationProp<HouseStackParamList>

export default function HouseListScreen() {
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [filterType, setFilterType] = useState('전체')
  const [sortBy, setSortBy] = useState<'latest' | 'price-asc' | 'price-desc'>('latest')
  const { user } = useAuth()
  const navigation = useNavigation<NavProp>()

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      api.get('/api/houses')
        .then((res) => setListings(res.data))
        .catch(console.error)
        .finally(() => setLoading(false))
    }, [])
  )

  const filtered = useMemo(() => {
    let result = filterType === '전체' ? listings : listings.filter((l) => l.houseType === filterType)
    if (sortBy === 'price-asc') result = [...result].sort((a, b) => (a.rent ?? 0) - (b.rent ?? 0))
    else if (sortBy === 'price-desc') result = [...result].sort((a, b) => (b.rent ?? 0) - (a.rent ?? 0))
    return result
  }, [listings, filterType, sortBy])

  return (
    <View style={styles.container}>
      {/* 필터 탭 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterBar} contentContainerStyle={styles.filterContent}>
        {TYPES.map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setFilterType(type)}
            style={[styles.filterChip, filterType === type && styles.filterChipActive]}
          >
            <Text style={[styles.filterChipText, filterType === type && styles.filterChipTextActive]}>{type}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sortRow}>
        <Text style={styles.countText}>
          총 <Text style={styles.countNum}>{filtered.length}</Text>개
        </Text>
        <View style={styles.sortBtns}>
          {(['latest', 'price-asc', 'price-desc'] as const).map((s) => {
            const labels = { latest: '최신순', 'price-asc': '낮은순', 'price-desc': '높은순' }
            return (
              <TouchableOpacity key={s} onPress={() => setSortBy(s)} style={[styles.sortBtn, sortBy === s && styles.sortBtnActive]}>
                <Text style={[styles.sortBtnText, sortBy === s && styles.sortBtnTextActive]}>{labels[s]}</Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      {/* 등록 버튼 */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.createBtn, !user && styles.createBtnDisabled]}
          onPress={() => user ? navigation.navigate('HouseCreate') : null}
          activeOpacity={user ? 0.8 : 1}
        >
          <Ionicons name="add" size={16} color={user ? '#fff' : '#9ca3af'} />
          <Text style={[styles.createBtnText, !user && styles.createBtnTextDisabled]}>
            {user ? '매물 등록' : '로그인 후 등록'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 목록 */}
      {loading ? (
        <ActivityIndicator size="large" color={COLORS.navy} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>🏠</Text>
              <Text style={styles.emptyText}>해당 조건의 매물이 없습니다.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const typeColor = TYPE_COLORS[item.houseType]
            const bannerColor = TYPE_BG_COLOR[item.houseType] ?? COLORS.blue
            const isAvailable = item.availableFrom && new Date(item.availableFrom) <= new Date()
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => navigation.navigate('HouseDetail', { id: item.id })}
                activeOpacity={0.85}
              >
                <View style={[styles.cardBanner, { backgroundColor: bannerColor }]}>
                  <Text style={styles.cardEmoji}>🏠</Text>
                  {isAvailable && (
                    <View style={styles.availableBadge}>
                      <Text style={styles.availableBadgeText}>즉시입주</Text>
                    </View>
                  )}
                </View>
                <View style={styles.cardBody}>
                  {typeColor && (
                    <View style={[styles.typeBadge, { backgroundColor: typeColor.bg }]}>
                      <Text style={[styles.typeBadgeText, { color: typeColor.text }]}>{item.houseType}</Text>
                    </View>
                  )}
                  <Text style={styles.rent}>월 {formatPrice(item.rent)}</Text>
                  {item.deposit > 0 && <Text style={styles.deposit}>보증 {formatPrice(item.deposit)}</Text>}
                  <Text style={styles.titleText} numberOfLines={1}>{item.title}</Text>
                  <Text style={styles.addr} numberOfLines={1}>{item.address}</Text>
                  <View style={styles.metaRow}>
                    {item.area > 0 && <Text style={styles.meta}>{item.area}㎡</Text>}
                    {item.rooms > 0 && <Text style={styles.meta}>{item.rooms}룸</Text>}
                  </View>
                </View>
              </TouchableOpacity>
            )
          }}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  filterBar: { maxHeight: 48, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  filterContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  filterChipActive: { backgroundColor: COLORS.navy },
  filterChipText: { fontSize: 13, fontWeight: '500', color: '#4b5563' },
  filterChipTextActive: { color: '#fff' },
  sortRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 8, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  countText: { fontSize: 13, color: '#6b7280' },
  countNum: { fontWeight: '700', color: COLORS.navy },
  sortBtns: { flexDirection: 'row', gap: 4 },
  sortBtn: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: '#f3f4f6' },
  sortBtnActive: { backgroundColor: COLORS.light },
  sortBtnText: { fontSize: 12, color: '#6b7280' },
  sortBtnTextActive: { color: COLORS.navy, fontWeight: '600' },
  actionRow: { paddingHorizontal: 14, paddingVertical: 10 },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'flex-end',
    backgroundColor: COLORS.navy, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8,
  },
  createBtnDisabled: { backgroundColor: '#f3f4f6' },
  createBtnText: { fontSize: 13, fontWeight: '600', color: '#fff' },
  createBtnTextDisabled: { color: '#9ca3af' },
  listContent: { paddingHorizontal: 10, paddingBottom: 20 },
  row: { justifyContent: 'space-between', marginBottom: 10 },
  card: {
    flex: 0.48, backgroundColor: '#fff', borderRadius: 12,
    overflow: 'hidden', borderWidth: 1, borderColor: '#f3f4f6',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  cardBanner: { height: 90, alignItems: 'center', justifyContent: 'center' },
  cardEmoji: { fontSize: 36 },
  availableBadge: {
    position: 'absolute', top: 6, left: 6,
    backgroundColor: '#ef4444', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2,
  },
  availableBadgeText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  cardBody: { padding: 8 },
  typeBadge: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginBottom: 4 },
  typeBadgeText: { fontSize: 11, fontWeight: '600' },
  rent: { fontSize: 16, fontWeight: '700', color: COLORS.navy },
  deposit: { fontSize: 11, color: '#6b7280', marginBottom: 2 },
  titleText: { fontSize: 12, fontWeight: '500', color: '#374151' },
  addr: { fontSize: 11, color: '#9ca3af', marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  meta: { fontSize: 11, color: '#9ca3af' },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
})
