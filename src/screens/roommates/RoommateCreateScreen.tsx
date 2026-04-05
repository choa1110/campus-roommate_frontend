import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform, Switch,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import api from '../../api/axios'
import { RoommateStackParamList } from '../../navigation/AppNavigator'
import { useAuth } from '../../contexts/AuthContext'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }


type NavProp = NativeStackNavigationProp<RoommateStackParamList>

export default function RoommateCreateScreen() {
  const { user } = useAuth()
  const navigation = useNavigation<NavProp>()
  const [form, setForm] = useState({
    title: '',
    content: '',
    location: '',
    budget: '',
    moveInDate: '',
    smokingOk: false,
  })
  const [submitting, setSubmitting] = useState(false)

  const set = (key: string, value: string | boolean) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.content.trim()) {
      Alert.alert('오류', '제목과 내용은 필수입니다.')
      return
    }
    try {
      setSubmitting(true)
      const payload = {
        title: form.title,
        content: form.content,
        location: form.location,
        rent: form.budget ? parseInt(form.budget) : 0,
        deposit: 0,
        moveInDate: form.moveInDate,
        smokingOk: form.smokingOk
      };
      console.log("🚀 [글쓰기 전송 데이터]:", payload);

      await api.post('/api/roommates', payload)

      navigation.goBack()
    } catch(error: any) {
      console.error("❌ 글쓰기 에러:", error.response?.data || error.message);
      Alert.alert('오류', '글 등록에 실패했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Field label="제목 *">
          <TextInput
            style={styles.input} value={form.title} onChangeText={(v) => set('title', v)}
            placeholder="제목을 입력하세요" placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="위치">
          <TextInput
            style={styles.input} value={form.location} onChangeText={(v) => set('location', v)}
            placeholder="예: 서울 관악구" placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="예산 (월세, 원)">
          <TextInput
            style={styles.input} value={form.budget} onChangeText={(v) => set('budget', v)}
            placeholder="500000" keyboardType="numeric" placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="입주 희망일 (YYYY-MM-DD)">
          <TextInput
            style={styles.input} value={form.moveInDate} onChangeText={(v) => set('moveInDate', v)}
            placeholder="2025-04-01" placeholderTextColor="#9ca3af"
          />
        </Field>

        <View style={styles.toggleSection}>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>흡연 가능</Text>
            <Switch
              value={form.smokingOk}
              onValueChange={(v) => set('smokingOk', v)}
              trackColor={{ false: '#e5e7eb', true: COLORS.blue }}
              thumbColor="#fff"
            />
          </View>
        </View>

        <Field label="내용 *">
          <TextInput
            style={[styles.input, styles.textarea]}
            value={form.content} onChangeText={(v) => set('content', v)}
            placeholder="상세 내용을 입력하세요"
            multiline numberOfLines={6}
            placeholderTextColor="#9ca3af"
            textAlignVertical="top"
          />
        </Field>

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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
    </View>
  )
}
const fieldStyles = StyleSheet.create({ label: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 6 } })

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, paddingBottom: 40 },
  input: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8,
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#111827',
  },
  textarea: { minHeight: 120, paddingTop: 10 },
  toggleSection: {
    backgroundColor: '#f9fafb', borderRadius: 10, padding: 4,
    marginBottom: 14, borderWidth: 1, borderColor: '#e5e7eb',
  },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 12, paddingVertical: 10,
  },
  toggleLabel: { fontSize: 14, color: '#374151' },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  submitBtn: {
    flex: 1, backgroundColor: COLORS.navy,
    paddingVertical: 14, borderRadius: 10, alignItems: 'center',
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  cancelBtn: {
    flex: 0.5, backgroundColor: '#f3f4f6',
    paddingVertical: 14, borderRadius: 10, alignItems: 'center',
  },
  cancelBtnText: { color: '#4b5563', fontWeight: '600', fontSize: 15 },
})
