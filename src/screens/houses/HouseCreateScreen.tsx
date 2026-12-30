import { isAxiosError } from 'axios'
import PhotoField from '../../components/PhotoField'
import { validAmount, parseAmount } from '../../api/price'
import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, KeyboardAvoidingView, Platform,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import * as ImagePicker from 'expo-image-picker'
import SelectField from '../../components/SelectField'
import api from '../../api/axios'
import {uploadVideo} from '../../api/video'
import { HouseStackParamList } from '../../navigation/AppNavigator'
import Ionicons from '@expo/vector-icons/Ionicons'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9' }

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
  const [photo,setPhoto] = useState<string|null>(null)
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
  const [videoUri, setVideoUri] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')

  const set = (key: string, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  const notice = (title: string, detail: string) => {
    if (Platform.OS === "web") window.alert(title + "\n" + detail)
    else Alert.alert(title, detail)
  }
  const handlePickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      allowsEditing: true,
      quality: 1,
    })

    if (!result.canceled) {
      const asset = result.assets[0]
      if ((asset.fileSize ?? 0) > 50 * 1024 * 1024 || (asset.mimeType && asset.mimeType !== "video/mp4")) {
        notice("영상 선택", "50 MiB 이하의 MP4 파일을 선택해 주세요.")
        return
      }
      setVideoUri(asset.uri)
    }
  }

  const [amountError, setAmountError] = useState(false)
  const handleSubmit = async () => {
    const invalid = !validAmount(form.rent) || !validAmount(form.deposit)
    setAmountError(invalid)
    if (invalid || submitting) return
    if (/(01[016789][ .-]?[0-9]{3,4}[ .-]?[0-9]{4}|[\w.+-]+@[\w.-]+[.][a-z]{2,})/i.test([form.title,form.address,form.description].join(' '))){
      notice('개인정보 확인','연락처나 이메일을 지워 주세요. 대화는 앱 안에서 시작할 수 있어요.')
      return
    }
    if (!form.title.trim() || !form.description.trim()) {
      notice('오류', '제목과 상세 설명은 필수입니다.')
      return
    }
    try {
      setSubmitting(true)

      // 1. 매물 정보 먼저 생성

      const res = await api.post('/api/houses', {
        ...form,
        photo,
        rent: form.rent ? parseAmount(form.rent) : null,
        deposit: form.deposit ? parseAmount(form.deposit) : null,
        rooms: form.rooms ? parseInt(form.rooms) : null,
        area: form.area ? parseFloat(form.area) : null,
      })

      // [수정 포인트] 백엔드 응답 형태에 따라 ID 추출
      const houseId = typeof res.data === 'number' ? res.data : res.data.id;


      if (!houseId) {
        throw new Error("House ID 생성에 실패했습니다.");
      }

      // 2. 비디오가 있으면 업로드 시작
      if (videoUri) {
        try {
          await uploadVideo(houseId,videoUri,setUploadProgress)
        } catch {
          notice('매물 등록 완료', '영상 업로드를 확인하지 못했어요. 매물은 이미 등록되어 다시 작성할 필요가 없어요.')
          navigation.replace('HouseDetail',{id:houseId})
          return
        }
      }

      if(videoUri){navigation.replace('HouseDetail',{id:houseId});return}
      notice('성공', '매물이 등록되었습니다.')
      navigation.goBack()
    } catch (error) {
      if(isAxiosError(error)&&error.response?.status===409){
        notice('중복 매물','같은 주소와 제목으로 등록한 매물이 있어요. 내 매물에서 확인해 주세요.')
        return
      }
      notice('오류', '등록하지 못했어요. 제목 길이와 가격, 본문에 포함된 개인정보를 확인해 주세요.')
    } finally {
      setSubmitting(false)
      setUploadProgress('')
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

        <Field label="대표 사진 (선택)">
          <PhotoField photo={photo} change={setPhoto}/>
        </Field>
        {process.env.EXPO_PUBLIC_VIDEO_ENABLED === 'true' && <Field label="매물 영상 (선택 · MP4 최대 50 MiB)">
          <TouchableOpacity style={styles.videoPicker} onPress={handlePickVideo}>
            {videoUri ? (
              <View style={styles.videoPlaceholder}>
                <Ionicons name="videocam" size={40} color={COLORS.navy} />
                <Text style={styles.videoPlaceholderText}>비디오 선택됨</Text>
                <TouchableOpacity style={styles.removeVideo} onPress={() => setVideoUri(null)}>
                  <Ionicons name="close-circle" size={24} color="#ef4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.videoPlaceholder}>
                <Ionicons name="add-circle-outline" size={40} color="#9ca3af" />
                <Text style={styles.videoPlaceholderText}>비디오 추가하기</Text>
              </View>
            )}
          </TouchableOpacity>
          {uploadProgress ? <Text style={styles.uploadProgressText}>{uploadProgress}</Text> : null}
        </Field>}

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

        {amountError && <Text accessibilityRole="alert" style={{color: "#a32020"}}>금액은 원 단위 숫자로 입력해 주세요. 예) 500,000</Text>}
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
            placeholder="YYYY-MM-DD" placeholderTextColor="#9ca3af"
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
  videoPicker: {
    borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12,
    borderStyle: 'dashed', height: 120, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#F5F8F7',
  },
  videoPlaceholder: { alignItems: 'center' },
  videoPlaceholderText: { fontSize: 13, color: '#9ca3af', marginTop: 4 },
  removeVideo: { position: 'relative', top: -10, right: -40 },
  uploadProgressText: { fontSize: 12, color: COLORS.blue, marginTop: 8, fontWeight: '600', textAlign: 'center' },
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