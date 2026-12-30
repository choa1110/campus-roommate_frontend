import Retry from '../../components/Retry'
import {useRef} from 'react'
import {useBoard,Counts} from '../../api/boardLive'
import {NewPosts,ActivityCounts} from '../../components/BoardLive'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useAuth } from '../../contexts/AuthContext'
import { FreeStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9' }

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

interface Post {
  id: number
  title: string
  userName: string
  activity?: Counts
  createdAt: string
}

type NavProp = NativeStackNavigationProp<FreeStackParamList>

export default function FreeListScreen() {
  const {user}=useAuth()
  const navigation=useNavigation<NavProp>()
  const list=useRef<FlatList<Post>>(null)
  const {items:posts,pending,accept,loading,failed,retry,loadMore,moreFailed,loadingMore}=useBoard<Post>('free-posts')
  const renderFooter = () => {
    if (moreFailed) return <Retry onPress={() => loadMore()} />
    if (!loadingMore) return <View style={{ height: 20 }} />
    return <ActivityIndicator size="small" color={COLORS.navy} style={{ marginVertical: 20 }} />
  }

  return (
    <View style={styles.container}>
      <NewPosts count={pending.length} show={()=>{accept();list.current?.scrollToOffset({offset:0,animated:true})}}/>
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
        <Text style={[styles.listHeaderCell, { width: 68 }]}>반응</Text>
        <Text style={[styles.listHeaderCell, { width: 60 }]}>작성자</Text>
        <Text style={[styles.listHeaderCell, { width: 48 }]}>날짜</Text>
      </View>

      {failed ? <Retry onPress={() => retry()} /> : loading ? (
        <ActivityIndicator size="large" color={COLORS.navy} style={{ marginTop: 40 }} />
      ) : (
        <FlatList ref={list}
          data={posts}
          keyExtractor={(item) => String(item.id)}
          
          onEndReached={() => { if (!moreFailed) void loadMore() }}
          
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
              <View style={{width:68}}><ActivityCounts activity={item.activity}/></View>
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
  container: { flex: 1, backgroundColor: '#F5F8F7' },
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