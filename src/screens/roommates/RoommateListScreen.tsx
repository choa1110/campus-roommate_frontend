import { useState, useCallback } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { Ionicons } from '@expo/vector-icons'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { RoommateStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

interface Post {
  id: number
  title: string
  writerName: string
  createdDate: string 
  location?: string
}

type NavProp = NativeStackNavigationProp<RoommateStackParamList>

export default function RoommateListScreen() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const { user } = useAuth()
  const navigation = useNavigation<NavProp>()

  useFocusEffect(
    useCallback(() => {
      setLoading(true)
      api.get('/api/roommates?type=ROOMMATE')
        .then((res) => setPosts(res.data))
        .catch(console.error)
        .finally(() => setLoading(false))
    }, [])
  )

  return (
    <View style={styles.container}>
      {/* 헤더 행 */}
      <View style={styles.headerRow}>
        {/* ✅ filtered 대신 posts.length 로 바로 표시합니다 */}
        <Text style={styles.countText}>총 {posts.length}개</Text>
        <TouchableOpacity
          style={[styles.createBtn, !user && styles.createBtnDisabled]}
          onPress={() => user ? navigation.navigate('RoommateCreate') : null}
          activeOpacity={user ? 0.8 : 1}
        >
          <Ionicons name="create-outline" size={14} color={user ? '#fff' : '#9ca3af'} />
          <Text style={[styles.createBtnText, !user && styles.createBtnTextDisabled]}>
            {user ? '글 작성' : '로그인 후 작성'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 목록 헤더 */}
      <View style={styles.listHeader}>
        <Text style={[styles.listHeaderCell, { width: 36 }]}>번호</Text>
        <Text style={[styles.listHeaderCell, { flex: 1 }]}>제목</Text>
        <Text style={[styles.listHeaderCell, { width: 60 }]}>작성자</Text>
        <Text style={[styles.listHeaderCell, { width: 48 }]}>날짜</Text>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.navy} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          // ✅ 필터 기능이 사라졌으니 posts 전체를 그냥 보여줍니다.
          data={posts}
          keyExtractor={(item) => String(item.id)}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyText}>등록된 글이 없습니다.</Text>
            </View>
          }
          renderItem={({ item, index }) => {
            return (
              <TouchableOpacity
                style={[styles.listRow, index % 2 === 1 && styles.listRowAlt]}
                onPress={() => navigation.navigate('RoommateDetail', { id: item.id })}
                activeOpacity={0.7}
              >
                <Text style={[styles.listCell, { width: 36, textAlign: 'center', color: '#9ca3af' }]}>{item.id}</Text>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  {/* ✅ 에러가 났던 뱃지(catStyle) 부분도 완전히 제거했습니다! */}
                  <Text style={styles.postTitle} numberOfLines={1}>{item.title}</Text>
                </View>
                <Text style={[styles.listCell, { width: 60, textAlign: 'center', color: '#6b7280' }]} numberOfLines={1}>{item.writerName}</Text>
                <Text style={[styles.listCell, { width: 48, textAlign: 'center', color: '#9ca3af' }]}>{formatDate(item.createdDate)}</Text>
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
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#fff',
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6',
  },
  countText: { fontSize: 13, color: '#6b7280' },
  createBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: COLORS.navy, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8,
  },
  createBtnDisabled: { backgroundColor: '#f3f4f6' },
  createBtnText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  createBtnTextDisabled: { color: '#9ca3af' },
  listHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.light, paddingHorizontal: 12, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: '#e5e7eb',
  },
  listHeaderCell: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  listRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#f3f4f6', backgroundColor: '#fff',
  },
  listRowAlt: { backgroundColor: '#fafafa' },
  listCell: { fontSize: 12 },
  postTitle: { flex: 1, fontSize: 13, fontWeight: '500', color: '#1f2937' },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: 10 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
})