import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { FreeStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

type NavProp = NativeStackNavigationProp<FreeStackParamList>

export default function FreeCreateScreen() {
  const navigation = useNavigation<NavProp>()
  const [form, setForm] = useState({ title: '', content: '' })
  const [submitting, setSubmitting] = useState(false)

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      Alert.alert('오류', '제목과 내용은 필수입니다.')
      return
    }
    try {
      setSubmitting(true)
      await api.post('/api/free-posts', { 
        title: form.title, 
        content: form.content 
      })
      navigation.goBack()
    } catch {
      Alert.alert('오류', '글 등록에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.field}>
          <Text style={styles.label}>제목 *</Text>
          <TextInput
            style={styles.input} value={form.title} onChangeText={(v) => set('title', v)}
            placeholder="제목을 입력하세요" placeholderTextColor="#9ca3af"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>내용 *</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={form.content} onChangeText={(v) => set('content', v)}
            placeholder="내용을 입력하세요"
            multiline numberOfLines={8}
            placeholderTextColor="#9ca3af"
            textAlignVertical="top"
          />
        </View>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.8}
          >
            <Text style={styles.submitBtnText}>{submitting ? '등록 중...' : '작성 완료'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Text style={styles.cancelBtnText}>취소</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, paddingBottom: 40 },
  field: { marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827' },
  textarea: { minHeight: 160, paddingTop: 10 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  submitBtn: { flex: 1, backgroundColor: COLORS.navy, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: { flex: 0.5, backgroundColor: '#f3f4f6', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtnText: { color: '#4b5563', fontWeight: '600', fontSize: 15 },
})