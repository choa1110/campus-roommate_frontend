import {Discussion} from '../../components/BoardLive'
import {useFocusEffect} from '@react-navigation/native'
import { SafetyActions } from '../../components/Safety'
import { useState, useCallback } from 'react'
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Platform } from 'react-native'
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { useAuth } from '../../contexts/AuthContext'
import { FreeStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9' }

interface Post {
  id: number
  title: string
  content: string
  campusVerified?: boolean
  userName: string
  writerId: number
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

  const [draft, setDraft] = useState<{ title: string; content: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    if (!draft || !post || saving || user?.id !== post.writerId) return
    const updated = { title: draft.title.trim(), content: draft.content.trim() }
    if (!updated.title || !updated.content) {
      setError('제목과 내용을 모두 입력해 주세요.')
      return
    }
    setSaving(true)
    setError('')
    try {
      await api.put('/api/free-posts/' + id, updated)
      setPost({ ...post, ...updated })
      setDraft(null)
    } catch {
      setError('수정하지 못했어요. 입력한 내용은 그대로 남아 있어요.')
    } finally {
      setSaving(false)
    }
  }

  useFocusEffect(useCallback(() => {
    let active=true
    api.get(`/api/free-posts/${id}`)
      .then((res) => {if(active)setPost(res.data)})
      .catch(() => {if(active)navigation.goBack()})
    return ()=>{active=false}
  }, [id,navigation]))

  const handleDelete = () => {
    const performDelete = async () => {
      try {
        await api.delete(`/api/free-posts/${id}`)
        if (Platform.OS === 'web') window.alert("삭제되었습니다.");
        navigation.goBack()
      } catch (error) {
        if (Platform.OS === 'web') window.alert("삭제에 실패했습니다.");
        else Alert.alert("삭제에 실패했습니다.")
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

  const isOwner = user && user.id === post.writerId
  if (isOwner && draft) {
    return <ScrollView contentContainerStyle={{padding: 20, gap: 14}} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>글 수정</Text>
      <Text>제목</Text>
      <TextInput accessibilityLabel="제목" style={styles.input} maxLength={255} editable={!saving}
        value={draft.title} onChangeText={title => setDraft({...draft, title})} />
      <Text>내용</Text>
      <TextInput accessibilityLabel="내용" style={[styles.input, {minHeight: 180, textAlignVertical: 'top'}]}
        multiline editable={!saving} value={draft.content} onChangeText={content => setDraft({...draft, content})} />
      {!!error && <Text accessibilityRole="alert" style={{color:'#a32020'}}>{error}</Text>}
      <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={save}
        style={{backgroundColor: COLORS.navy, padding: 15, borderRadius: 12}}>
        <Text style={{textAlign:'center',color:'white',fontWeight:'700'}}>{saving ? '저장 중…' : '수정 저장'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" disabled={saving} onPress={() => setDraft(null)}>
        <Text style={{textAlign:'center',padding: 10}}>취소</Text>
      </TouchableOpacity>
    </ScrollView>
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 헤더 */}
      <View style={styles.postHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{post.title}</Text>
          {isOwner && <TouchableOpacity accessibilityRole="button" style={{padding: 8}} onPress={() => {
            setError('')
            setDraft({title: post.title, content: post.content ?? ''})
          }}><Text style={{color: COLORS.navy, fontWeight:'600'}}>수정</Text></TouchableOpacity>}
          {isOwner && (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
              <Text style={styles.deleteBtnText}>삭제</Text>
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaName}>{post.userName}{post.campusVerified?'  ✓ 학교 이메일 인증':''}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaDate}>
            {post.createdAt && new Date(post.createdAt).toLocaleDateString('ko-KR')}
          </Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.bodyText}>{post.content}</Text>
      </View>
      <Discussion key={id} board="free-posts" id={id} update={setPost} removed={()=>{if(navigation.isFocused())navigation.goBack()}}/>
      {!isOwner && <SafetyActions kind="FREE" id={id} />}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 12, padding: 14, fontSize: 16 },
  container: { flex: 1, backgroundColor: '#F5F8F7' },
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