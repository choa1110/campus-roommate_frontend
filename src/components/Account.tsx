import {forgetLibrary} from '../api/library'
import { useState } from 'react'
import { Pressable, ScrollView, Text, TextInput, View, Platform, Alert } from 'react-native'
import { useAuth } from '../contexts/AuthContext'
import { clearAccountMessages } from '../database/db'
import { forgetHistory } from '../api/history'
import api from '../api/axios'
import Policies from './Policies'

export const reasons = { FRAUD: '사기 의심', HARASSMENT: '욕설·괴롭힘', SPAM: '스팸·광고', OTHER: '기타 부적절한 이용' }

export function Withdrawal() {
  const { user, logout } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const ready = confirmation === '회원 탈퇴' && !busy
  async function withdraw() {
    if (!user || !ready) return
    setBusy(true)
    setFailed(false)
    try {
      await api.delete('/api/members/me', { data: { memberId: user.id, confirmation } })
    } catch {
      setBusy(false)
      setFailed(true)
      return
    }
    const cleanup = await Promise.allSettled([forgetLibrary(user.id),forgetHistory(user.id), Promise.resolve().then(() => clearAccountMessages(user.id))])
    await logout()
    const note = cleanup.some(result => result.status === 'rejected')
      ? '탈퇴했습니다. 이 기기에 남은 기록은 브라우저 또는 앱 저장 공간에서 지워 주세요.'
      : '탈퇴가 완료되었습니다.'
    if (Platform.OS === 'web') window.alert(note)
    else Alert.alert('UniHouse', note)
  }
  if (!expanded) return <Pressable accessibilityRole="button" onPress={() => setExpanded(true)} style={{ paddingVertical: 16 }}>
    <Text style={{ color: '#A12636', fontWeight: '600' }}>회원 탈퇴</Text>
  </Pressable>
  return <View style={{ backgroundColor: '#FFF5F3', borderRadius: 16, padding: 18, gap: 12 }}>
    <Text style={{ color: '#902437', fontWeight: '700', fontSize: 17 }}>탈퇴하면 복구할 수 없어요</Text>
    <Text style={{ lineHeight: 22 }}>계정과 프로필, 내가 작성한 글과 사진, 찜과 차단, 내가 보낸 메시지를 삭제해요. 상대방이 쓴 메시지와 신고 기록, 내부 번호는 남을 수 있어요. 다른 기기와 백업, 외부 영상 저장소에 있는 사본은 함께 삭제되지 않아요.</Text>
    <Text>계속하려면 아래에 ‘회원 탈퇴’를 입력해 주세요.</Text>
    <TextInput accessibilityLabel="회원 탈퇴 확인 문구" editable={!busy} value={confirmation} onChangeText={setConfirmation}
      style={{ borderWidth: 1, borderColor: '#C9ABAC', padding: 12, borderRadius: 10, backgroundColor: 'white' }} />
    {failed && <Text accessibilityRole="alert">탈퇴 결과를 확인할 수 없어요. 연결 상태와 로그인 정보를 확인해 주세요.</Text>}
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setExpanded(false); setConfirmation(''); setFailed(false) }} style={{ padding: 14 }}><Text>취소</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={!ready} onPress={withdraw} style={{ backgroundColor: ready ? '#A12636' : '#756A6C', padding: 14, borderRadius: 12 }}>
        <Text style={{ color: 'white', fontWeight: '700' }}>{busy ? '처리 중…' : '계정 삭제하기'}</Text>
      </Pressable>
    </View>
  </View>
}

export function Restricted() {
  const { user, logout } = useAuth()
  return <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 72, gap: 18, maxWidth: 560, alignSelf: 'center', width: '100%' }}>
    <Text accessibilityRole="header" style={{ fontWeight: '800', fontSize: 24, color: '#104C49' }}>계정 이용이 정지되었어요</Text>
    <Text>정지 사유 · {reasons[user?.suspensionReason as keyof typeof reasons] ?? '이용약관 위반'}</Text>
    <Text style={{ lineHeight: 23 }}>운영자가 해제하기 전까지 게시판과 채팅을 사용할 수 없어요. 해제 후 다시 로그인해 주세요. 비공개 검증 중에는 테스트 담당자에게 재검토를 요청해 주세요.</Text>
    <Pressable accessibilityRole="button" onPress={logout} style={{ paddingVertical: 14 }}><Text>로그아웃</Text></Pressable>
    <Policies />
    <Withdrawal />
  </ScrollView>
}
