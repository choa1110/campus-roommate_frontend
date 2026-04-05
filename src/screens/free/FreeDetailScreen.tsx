import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Platform } from 'react-native'
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { FreeStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

interface Post {
  id: number
  title: string
  content: string
  userName: string
  writerEmail: string
  createdAt: string
}

type RouteProps = RouteProp<FreeStackParamList, 'FreeDetail'>
type NavProp = NativeStackNavigationProp<FreeStackParamList>

export default function FreeDetailScreen() {
  const route = useRoute<RouteProps>()
  const navigation = useNavigation<NavProp>()
  const { user } = useAuth()
  const { id } = route.params
  const [post, setPost] = useState<Post | null>(null)

  useEffect(() => {
    // ✅ 주소 변경
    api.get(`/api/free-posts/${id}`)
      .then((res) => setPost(res.data))
      .catch(() => navigation.goBack())
  }, [id])

  const handleDelete = () => {
    // ✅ 웹/앱 Alert 호환 코드 적용
    const performDelete = async () => {
      try {
        await api.delete(`/api/free-posts/${id}`)
        if (Platform.OS === 'web') window.alert("삭제되었습니다.");
        navigation.goBack()
      } catch (error) {
        if (Platform.OS === 'web') window.alert("삭제에 실패했습니다.");
      }
    };

    if (Platform.OS === 'web') {
      const confirmDelete = window.confirm("정말 삭제하시겠습니까?");
      if (confirmDelete) performDelete();
    } else {
      Alert.alert('삭제', '정말 삭제하시겠습니까?', [
        { text: '취소', style: 'cancel' },
        { text: '삭제', style: 'destructive', onPress: performDelete },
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

  // ✅ userId 대신 writerEmail로 본인 확인
  const isOwner = user && user.email === post.writerEmail

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 헤더 */}
      <View style={styles.postHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{post.title}</Text>
          {isOwner && (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
              <Text style={styles.deleteBtnText}>삭제</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaName}>{post.userName}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaDate}>
            {post.createdAt && new Date(post.createdAt).toLocaleDateString('ko-KR')}
          </Text>
        </View>
      </View>

      {/* 본문 */}
      <View style={styles.body}>
        <Text style={styles.bodyText}>{post.content}</Text>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  postHeader: { backgroundColor: COLORS.light, padding: 16, borderBottomWidth: 1, borderBottomColor: '#dbeafe' },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: '700', color: COLORS.navy },
  deleteBtn: { borderWidth: 1, borderColor: '#fca5a5', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  deleteBtnText: { fontSize: 12, color: '#ef4444' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaName: { fontSize: 13, fontWeight: '600', color: COLORS.navy },
  metaDot: { fontSize: 13, color: '#9ca3af' },
  metaDate: { fontSize: 13, color: '#6b7280' },
  body: { padding: 16 },
  bodyText: { fontSize: 14, color: '#374151', lineHeight: 22 },
})