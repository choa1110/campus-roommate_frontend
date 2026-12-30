import Operations from './Operations'
import ReviewBoard from './ReviewBoard'
import CampusReview from './CampusReview'
import React, { useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../api/axios'
import { useAuth } from '../contexts/AuthContext'

const categories = { FRAUD: '사기 의심', HARASSMENT: '욕설·괴롭힘', SPAM: '스팸·광고', OTHER: '기타 부적절한 이용' }
const types = { CHAT: '채팅', HOUSE: '매물', FREE: '자유게시판', ROOMMATE: '룸메이트' }
type Reason = keyof typeof categories
type Kind = keyof typeof types
type Report = { id: number; kind: Kind; resourceId: number; subjectId: number; reason: Reason }
type Preferences = { blocked: { id: number; name: string }[]; reviewer: boolean }

function Action({ text, run, disabled, danger }: { text: string; run: () => void; disabled?: boolean; danger?: boolean }) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={run}
    style={({ pressed }) => [s.action, { opacity: disabled || pressed ? 0.55 : 1 }]}>
    <Text style={{ color: danger ? '#A12636' : '#086458', fontWeight: '600' }}>{text}</Text>
  </Pressable>
}

export function SafetyActions({ kind, id }: { kind: Kind; id: number }) {
  const [step, setStep] = useState<'menu' | 'block' | 'done' | Reason | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const navigation = useNavigation()
  const cache = useQueryClient()
  const { user } = useAuth()
  function close() {
    if (!busy) { setStep(null); setError('') }
  }
  async function send(choice: Reason | 'block') {
    setBusy(true)
    setError('')
    try {
      if (choice === 'block') {
        await api.put('/api/safety/rooms/' + id + '/block')
        void cache.invalidateQueries({ queryKey: ['safety', user?.id] })
        cache.removeQueries({ queryKey: ['chatMessages', user?.id] })
        setStep(null)
        if (navigation.canGoBack()) navigation.goBack()
        else navigation.reset({ index: 0, routes: [{ name: 'Main' as never }] })
      } else {
        await api.post('/api/safety/reports/' + kind + '/' + id + '/' + choice)
        setStep('done')
      }
    } catch { setError('처리하지 못했어요. 잠시 후 다시 시도해 주세요.') }
    finally { setBusy(false) }
  }
  return <>
    <Action text={kind === 'CHAT' ? '신고·차단' : '게시글 신고'} run={() => setStep('menu')} />
    <Modal visible={!!step} transparent animationType="fade" onRequestClose={close}>
      <View style={s.shade}><View style={s.panel}><ScrollView contentContainerStyle={{ gap: 10 }}>
        {step === 'menu' ? <>
          <Text style={s.title}>신고 사유를 선택해 주세요</Text>
          {(Object.keys(categories) as Reason[]).map(reason =>
            <Action key={reason} text={categories[reason]} run={() => setStep(reason)} />)}
          {kind === 'CHAT' && <Action danger text="상대방 채팅 차단" run={() => setStep('block')} />}
        </> : step === 'done' ? <>
          <Text style={s.title}>신고를 접수했어요</Text>
          <Text>신고 사유와 대상 번호를 저장했어요. 상대에게 신고자 정보는 표시되지 않아요.</Text>
          {kind === 'CHAT' && <Action danger text="채팅도 차단하기" run={() => setStep('block')} />}
        </> : step && <>
          <Text style={s.title}>{step === 'block' ? '상대방의 채팅을 차단할까요?' : categories[step] + ' 사유로 신고할까요?'}</Text>
          <Text style={{ lineHeight: 22 }}>{step === 'block'
            ? '서로의 모든 대화방이 숨겨지고 새 채팅도 할 수 없어요. 서로의 매물과 게시글도 숨겨져요. 설정에서 차단을 해제할 수 있어요.'
            : '신고에 대화 본문이나 연락처를 첨부하지 않아요.'}</Text>
          <Action danger disabled={busy} text={step === 'block' ? '차단하기' : '신고 보내기'} run={() => send(step)} />
        </>}
        {!!error && <Text accessibilityRole="alert">{error}</Text>}
        <Action text="닫기" disabled={busy} run={close} />
      </ScrollView></View></View>
    </Modal>
  </>
}

export function SafetySettings() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const prefs = useQuery({ queryKey: ['safety', user?.id], queryFn: async () => (await api.get<Preferences>('/api/safety')).data })
  const reports = useQuery({ queryKey: ['reports', user?.id], enabled: !!prefs.data?.reviewer,
    queryFn: async () => (await api.get<Report[]>('/api/safety/reports')).data })
  type Change = { type: 'suspend' | 'restore'; memberId: number; reportId?: number }
  const [pending, setPending] = useState<Change | null>(null)
  const restrictions = useQuery({ queryKey: ['suspensions', user?.id], enabled: !!prefs.data?.reviewer,
    queryFn: async () => (await api.get<{memberId: number; reason: Reason; since: string}[]>('/api/safety/suspensions')).data })
  const client=useQueryClient()
  const cacheRefresh=()=>client.invalidateQueries({queryKey:["moderation"]})
  async function confirmChange(change: Change) {
    setBusy(true)
    setFailed(false)
    try {
      if (change.type === 'suspend') await api.put('/api/safety/reports/' + change.reportId + '/suspend')
      else await api.delete('/api/safety/suspensions/' + change.memberId)
      setPending(null)
      await cacheRefresh()
      await Promise.all([reports.refetch(), restrictions.refetch()])
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }
  async function update(id: number, review: boolean) {
    setBusy(true)
    setFailed(false)
    try {
      if (review) await api.put('/api/safety/reports/' + id + '/review')
      else await api.delete('/api/safety/blocks/' + id)
      await cacheRefresh()
      await (review ? reports : prefs).refetch()
    } catch { setFailed(true) }
    finally { setBusy(false) }
  }
  return <View style={{ gap: 12 }}>
    <Text style={s.title}>차단한 회원 관리</Text>
    {prefs.isError ? <Action text="차단 목록 다시 불러오기" run={() => void prefs.refetch()} />
      : prefs.data?.blocked.length === 0 && <Text>차단한 상대가 없어요.</Text>}
    {prefs.data?.blocked.map(person => <View key={person.id} style={s.row}>
      <Text style={{ flex: 1 }}>{person.name} · #{person.id}</Text>
      <Action text="차단 해제" disabled={busy} run={() => update(person.id, false)} />
    </View>)}
    {prefs.data?.reviewer && <>
      <ReviewBoard/>
      <Operations/>
      <CampusReview/>
      <Text style={s.title}>접수된 신고</Text>
      <Action text="새로고침" run={() => { void reports.refetch(); void restrictions.refetch() }} />
      <Text>신고 내용과 사실관계를 별도로 확인한 뒤 처리해 주세요. 정지한 계정은 직접 해제할 때까지 이용이 제한됩니다.</Text>
      {reports.isError ? <Text>신고 목록을 불러오지 못했어요.</Text> : reports.data?.length === 0 && <Text>대기 중인 신고가 없어요.</Text>}
      {reports.data?.map(r => <View key={r.id} style={s.row}>
        <Text style={{ flex: 1 }}>{types[r.kind]} #{r.resourceId} · 대상 #{r.subjectId} · {categories[r.reason]}</Text>
        <View style={{ gap: 6 }}>
          <Action text="검토 완료" disabled={busy} run={() => update(r.id, true)} />
          <Action danger text="이용 정지" disabled={busy} run={() => setPending({type:'suspend', memberId:r.subjectId, reportId:r.id})} />
        </View>
      </View>)}
      <Text style={s.title}>이용 정지 중</Text>
      {restrictions.isError ? <Text>정지 목록을 불러오지 못했어요.</Text> : restrictions.data?.length === 0 && <Text>정지 중인 회원이 없어요.</Text>}
      {restrictions.data?.map(r => <View key={r.memberId} style={s.row}>
        <Text style={{flex:1}}>#{r.memberId} · {categories[r.reason]} · {r.since.slice(0,10)} UTC</Text>
        <Action text="정지 해제" disabled={busy} run={() => setPending({type:'restore', memberId:r.memberId})} />
      </View>)}
      <Modal transparent visible={!!pending} onRequestClose={() => !busy && setPending(null)}>
        <View style={s.shade}><View style={s.panel}>
          <Text style={s.title}>회원 #{pending?.memberId}의 이용을 {pending?.type === 'suspend' ? '정지할까요?' : '다시 허용할까요?'}</Text>
          <Text style={{lineHeight:22,marginBottom:14}}>기존 세션이 종료됩니다. 변경 후에는 회원이 다시 로그인해야 합니다.</Text>
          {failed && <Text accessibilityRole="alert">처리할 수 없습니다. 권한과 신고 상태를 확인하세요.</Text>}
          <Action disabled={busy} danger text="확인" run={() => pending && void confirmChange(pending)} />
          <Action disabled={busy} text="취소" run={() => { setPending(null); setFailed(false) }} />
        </View></View>
      </Modal>
    </>}
    {failed && <Text accessibilityRole="alert">처리하지 못했어요. 권한과 연결을 확인해 주세요.</Text>}
  </View>
}

const s = StyleSheet.create({
  shade: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#102A3280', padding: 20 },
  panel: { maxWidth: 420, maxHeight: '90%', width: '100%', padding: 22, backgroundColor: 'white', borderRadius: 20 },
  title: { fontSize: 18, fontWeight: '700', color: '#104C49', marginVertical: 6 },
  action: { alignItems: 'center', justifyContent: 'center', minHeight: 44, paddingHorizontal: 12, backgroundColor: '#F1F6F6', borderRadius: 12 },
  row: { flexWrap:"wrap", flexDirection: 'row', gap: 10, alignItems: 'center' }
})
