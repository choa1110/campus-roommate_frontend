import { useState, useCallback } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { FreeStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

interface Post {
  id: number
  title: string
  userName: string
  createdAt: string
}

type NavProp = NativeStackNavigationProp<FreeStackParamList>

export default function FreeListScreen() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)         // 처음 화면 켤 때 로딩
  const [loadingMore, setLoadingMore] = useState(false) // 밑으로 스크롤 할 때 로딩
  const [hasNextPage, setHasNextPage] = useState(true)  // 다음 페이지가 더 있는지 여부

  const { user } = useAuth()
  const navigation = useNavigation<NavProp>()

  // ✅ 데이터를 불러오는 핵심 함수 (첫 로딩 vs 스크롤 로딩을 구분합니다)
  const fetchPosts = async (isLoadMore = false) => {
    // 더 이상 불러올 데이터가 없거나, 이미 불러오는 중이면 무시!
    if (isLoadMore && (!hasNextPage || loadingMore)) return;

    try {
      if (isLoadMore) setLoadingMore(true)
      else setLoading(true)

      // 스크롤 로딩이라면, 현재 화면에 있는 가장 마지막 글의 id를 찾습니다 (커서)
      const lastId = isLoadMore && posts.length > 0 ? posts[posts.length - 1].id : null
      
      // 커서가 있으면 주소에 붙여서 다음 10개를 요청합니다!
      const url = lastId 
        ? `/api/free-posts?cursor=${lastId}&size=10` 
        : `/api/free-posts?size=10`

      const res = await api.get(url)
      const newData = res.data

      // 백엔드에서 10개보다 적게 줬다면? -> 아, 이게 진짜 마지막이구나!
      if (newData.length < 10) {
        setHasNextPage(false)
      }

      if (isLoadMore) {
        // 기존 데이터 밑에 새로운 데이터를 찰싹 이어 붙입니다!
        setPosts((prev) => [...prev, ...newData])
      } else {
        // 첫 로딩이면 그냥 덮어씌웁니다.
        setPosts(newData)
        setHasNextPage(newData.length === 10) // 딱 10개면 다음 페이지가 있을 확률이 높음
      }
    } catch (error) {
      console.error("데이터 불러오기 실패:", error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  // 화면에 포커스가 올 때마다 무조건 첫 페이지로 초기화!
  useFocusEffect(
    useCallback(() => {
      fetchPosts(false)
    }, [])
  )

  // 밑바닥에서 뺑글뺑글 도는 로딩 스피너
  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 20 }} />
    return <ActivityIndicator size="small" color={COLORS.navy} style={{ marginVertical: 20 }} />
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        {/* 더미 데이터가 많아질 테니 총 개수 텍스트는 빼거나 유지해도 됩니다 */}
        <Text style={styles.countText}>자유게시판</Text>
        <TouchableOpacity
          style={[styles.createBtn, !user && styles.createBtnDisabled]}
          onPress={() => user ? navigation.navigate('FreeCreate') : null}
          activeOpacity={user ? 0.8 : 1}
        >
          <Ionicons name="create-outline" size={14} color={user ? '#fff' : '#9ca3af'} />
          <Text style={[styles.createBtnText, !user && styles.createBtnTextDisabled]}>
            {user ? '글 작성' : '로그인 후 작성'}
          </Text>
        </TouchableOpacity>
      </View>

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
          data={posts}
          keyExtractor={(item) => String(item.id)}
          
          // ✅ 핵심 1: 바닥에 닿을 즈음 발동하는 함수
          onEndReached={() => fetchPosts(true)}
          
          // ✅ 핵심 2: 바닥에서 얼마나 떨어져 있을 때 발동할지 (0.5는 절반쯤 왔을 때 미리 로딩!)
          onEndReachedThreshold={0.5} 
          
          // ✅ 핵심 3: 로딩 중일 때 바닥에 스피너 보여주기
          ListFooterComponent={renderFooter}
          
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📋</Text>
              <Text style={styles.emptyText}>등록된 글이 없습니다.</Text>
            </View>
          }
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={[styles.listRow, index % 2 === 1 && styles.listRowAlt]}
              onPress={() => navigation.navigate('FreeDetail', { id: item.id })}
              activeOpacity={0.7}
            >
              <Text style={[styles.listCell, { width: 36, textAlign: 'center', color: '#9ca3af' }]}>{item.id}</Text>
              <Text style={[styles.listCell, { flex: 1 }, styles.postTitle]} numberOfLines={1}>{item.title}</Text>
              <Text style={[styles.listCell, { width: 60, textAlign: 'center', color: '#6b7280' }]} numberOfLines={1}>{item.userName}</Text>
              <Text style={[styles.listCell, { width: 48, textAlign: 'center', color: '#9ca3af' }]}>{formatDate(item.createdAt)}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  countText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  createBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.navy, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  createBtnDisabled: { backgroundColor: '#f3f4f6' },
  createBtnText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  createBtnTextDisabled: { color: '#9ca3af' },
  listHeader: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.light, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  listHeaderCell: { fontSize: 12, fontWeight: '700', color: COLORS.navy },
  listRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', backgroundColor: '#fff' },
  listRowAlt: { backgroundColor: '#fafafa' },
  listCell: { fontSize: 12 },
  postTitle: { fontSize: 13, fontWeight: '500', color: '#1f2937' },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: 10 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
})