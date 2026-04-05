import { useState, useEffect } from 'react'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Platform } from 'react-native'
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { RoommateStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

interface Post {
  id: number
  title: string
  content: string
  writerName: string
  writerEmail: string
  createdDate: string
  campus?: string
  location?: string
  budget?: number
  rent?: number
  deposit?: number
  moveInDate?: string
  smokingOk?: boolean | null
}

type RouteProps = RouteProp<RoommateStackParamList, 'RoommateDetail'>
type NavProp = NativeStackNavigationProp<RoommateStackParamList>

export default function RoommateDetailScreen() {
  const route = useRoute<RouteProps>()
  const navigation = useNavigation<NavProp>()
  const { user } = useAuth()
  const { id } = route.params
  const [post, setPost] = useState<Post | null>(null)

  useEffect(() => {
    api.get(`/api/roommates/${id}`)
      .then((res) => setPost(res.data))
      .catch(() => {
        Alert.alert("오류", "게시글을 불러올 수 없습니다.")
        navigation.goBack()
    })
  }, [id])

  const handleDelete = () => {
    console.log("🚀 handleDelete 발동");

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
        console.error("❌ 삭제 실패 원인:", error.response?.data || error.message);
        console.error("❌ 실패한 상태 코드:", error.response?.status);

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
  const isOwner = user && user.email === post.writerEmail
  
  const hasConditions = post.location || post.rent || post.budget || post.moveInDate
  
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
                  console.log("🚀 [수정버튼 누름] 넘겨주는 데이터:", post);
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
          <Text style={styles.metaName}>{post.writerName}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaDate}>
            {post.createdDate && new Date(post.createdDate).toLocaleDateString('ko-KR')}
          </Text>
        </View>
      </View>

      {hasConditions && (
        <View style={styles.conditionSection}>
          <Text style={styles.conditionLabel}>룸메이트 조건</Text>
          <View style={styles.conditionGrid}>
            {post.location && (
              <View style={styles.conditionCard}>
                <Text style={styles.conditionCardLabel}>위치</Text>
                <Text style={styles.conditionCardValue}>{post.location.replace('서울 ', '')}</Text>
              </View>
            )}
            {(post.rent || post.budget) && (
              <View style={styles.conditionCard}>
                <Text style={styles.conditionCardLabel}>예산(월세)</Text>
                <Text style={[styles.conditionCardValue, { color: COLORS.blue }]}>
                  월 {Math.floor((post.rent || post.budget || 0) / 10000)}만원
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
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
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