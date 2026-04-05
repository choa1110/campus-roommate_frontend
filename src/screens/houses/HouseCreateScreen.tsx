import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import SelectField from '../../components/SelectField'
import api from '../../api/axios'
import { HouseStackParamList } from '../../navigation/AppNavigator'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

const HOUSE_TYPE_OPTIONS = [
  { label: '선택 안 함', value: '' },
  { label: '원룸', value: '원룸' },
  { label: '투룸', value: '투룸' },
  { label: '오피스텔', value: '오피스텔' },
  { label: '빌라', value: '빌라' },
  { label: '기숙사', value: '기숙사' },
]

type NavProp = NativeStackNavigationProp<HouseStackParamList>

export default function HouseCreateScreen() {
  const navigation = useNavigation<NavProp>()
  const [form, setForm] = useState({
    title: '',
    description: '',
    address: '',
    rent: '',
    deposit: '',
    houseType: '',
    rooms: '',
    area: '',
    availableFrom: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const handleSubmit = async () => {
    if (!form.title.trim() || !form.description.trim()) {
      Alert.alert('오류', '제목과 상세 설명은 필수입니다.')
      return
    }
    try {
      setSubmitting(true)
      await api.post('/api/houses', {
        ...form,
        rent: form.rent ? parseInt(form.rent) : null,
        deposit: form.deposit ? parseInt(form.deposit) : null,
        rooms: form.rooms ? parseInt(form.rooms) : null,
        area: form.area ? parseFloat(form.area) : null,
      })
      navigation.goBack()
    } catch {
      Alert.alert('오류', '매물 등록에 실패했습니다.')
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
            placeholder="매물 제목" placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="주소">
          <TextInput
            style={styles.input} value={form.address} onChangeText={(v) => set('address', v)}
            placeholder="서울시 관악구 ..." placeholderTextColor="#9ca3af"
          />
        </Field>

        <View style={styles.row2}>
          <Field label="월세 (원)" flex>
            <TextInput
              style={styles.input} value={form.rent} onChangeText={(v) => set('rent', v)}
              placeholder="500000" keyboardType="numeric" placeholderTextColor="#9ca3af"
            />
          </Field>
          <Field label="보증금 (원)" flex>
            <TextInput
              style={styles.input} value={form.deposit} onChangeText={(v) => set('deposit', v)}
              placeholder="5000000" keyboardType="numeric" placeholderTextColor="#9ca3af"
            />
          </Field>
        </View>

        <Field label="유형">
          <SelectField
            options={HOUSE_TYPE_OPTIONS}
            value={form.houseType}
            onChange={(v) => set('houseType', v)}
          />
        </Field>

        <View style={styles.row2}>
          <Field label="방 수" flex>
            <TextInput
              style={styles.input} value={form.rooms} onChangeText={(v) => set('rooms', v)}
              placeholder="1" keyboardType="numeric" placeholderTextColor="#9ca3af"
            />
          </Field>
          <Field label="면적 (㎡)" flex>
            <TextInput
              style={styles.input} value={form.area} onChangeText={(v) => set('area', v)}
              placeholder="20.5" keyboardType="decimal-pad" placeholderTextColor="#9ca3af"
            />
          </Field>
        </View>

        <Field label="입주 가능일 (YYYY-MM-DD)">
          <TextInput
            style={styles.input} value={form.availableFrom} onChangeText={(v) => set('availableFrom', v)}
            placeholder="2025-04-01" placeholderTextColor="#9ca3af"
          />
        </Field>

        <Field label="상세 설명 *">
          <TextInput
            style={[styles.input, styles.textarea]}
            value={form.description} onChangeText={(v) => set('description', v)}
            placeholder="매물에 대한 상세 설명을 입력하세요"
            multiline numberOfLines={5}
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
            <Text style={styles.submitBtnText}>{submitting ? '등록 중...' : '등록 완료'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Text style={styles.cancelBtnText}>취소</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Field({ label, children, flex }: { label: string; children: React.ReactNode; flex?: boolean }) {
  return (
    <View style={[{ marginBottom: 14 }, flex && { flex: 1 }]}>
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
  textarea: { minHeight: 100, paddingTop: 10 },
  row2: { flexDirection: 'row', gap: 10 },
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
