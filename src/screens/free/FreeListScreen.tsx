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
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasNextPage, setHasNextPage] = useState(true) 

  const { user } = useAuth()
  const navigation = useNavigation<NavProp>()

  const fetchPosts = async (isLoadMore = false) => {
    if (isLoadMore && (!hasNextPage || loadingMore)) return;

    try {
      if (isLoadMore) setLoadingMore(true)
      else setLoading(true)

      const lastId = isLoadMore && posts.length > 0 ? posts[posts.length - 1].id : null
      
      const url = lastId 
        ? `/api/free-posts?cursor=${lastId}&size=10` 
        : `/api/free-posts?size=10`

      const res = await api.get(url)
      const newData = res.data

      if (newData.length < 10) {
        setHasNextPage(false)
      }

      if (isLoadMore) {
        setPosts((prev) => [...prev, ...newData])
      } else {
        setPosts(newData)
        setHasNextPage(newData.length === 10)
      }
    } catch (error) {
      console.error("데이터 불러오기 실패:", error)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchPosts(false)
    }, [])
  )

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 20 }} />
    return <ActivityIndicator size="small" color={COLORS.navy} style={{ marginVertical: 20 }} />
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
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
          
          onEndReached={() => fetchPosts(true)}
          
          onEndReachedThreshold={0.5} 
          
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