import Policies from '../components/Policies'
import { Withdrawal } from '../components/Account'
import { SafetySettings } from '../components/Safety'
import { useEffect, useState } from 'react'
import { Platform, ScrollView, Switch, Text, TouchableOpacity, View } from 'react-native'
import { isSessionSaved, setSessionPersistence } from '../api/session'
import { useAuth } from '../contexts/AuthContext'
import { historyFor, clearHistory, setHistoryEnabled } from '../api/history'

function SessionPreference() {
  const [saved, setSaved] = useState<boolean>()
  const [pending, setPending] = useState(true)
  const [failed, setFailed] = useState(false)
  async function check(next?: boolean) {
    setPending(true)
    setFailed(false)
    try {
      if (next !== undefined) await setSessionPersistence(next)
      setSaved(await isSessionSaved())
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }
  useEffect(() => { void check() }, [])
  return <>
    <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between' }}>
      <Text style={{ fontSize:17, color:'#104C49', fontWeight:'700' }}>로그인 상태 유지</Text>
      <Switch accessibilityLabel="로그인 상태 유지" value={!!saved} disabled={pending || failed}
        onValueChange={next => void check(next)} />
    </View>
    {failed ? <TouchableOpacity onPress={() => void check()}><Text>저장 상태를 확인하지 못했어요. 다시 확인하기</Text></TouchableOpacity> :
      <Text style={{color:'#475569',lineHeight:22}}>{pending ? '확인 중…' : saved ?
        '이 기기에 안전하게 저장했어요. 로그인 기간이 만료되면 다시 로그인해 주세요.' :
        '앱이 완전히 종료되면 다시 로그인해야 해요.'}</Text>}
  </>
}

export default function SettingsScreen() {
  const { user } = useAuth()
  const [state, setState] = useState<Awaited<ReturnType<typeof historyFor>>>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [confirm, setConfirm] = useState<'off' | 'clear' | null>(null)
  async function update(task: ReturnType<typeof historyFor>) {
    setBusy(true)
    setError(false)
    try { setState(await task); setConfirm(null) }
    catch { setError(true) }
    finally { setBusy(false) }
  }
  useEffect(() => { if (user) void update(historyFor(user.id)) }, [user?.id])
  if (!user) return null
  return <ScrollView style={{backgroundColor:"white"}} contentContainerStyle={{padding:16,gap:18,width:"100%",maxWidth:760,alignSelf:"center"}}>
    {Platform.OS !== 'web' && <SessionPreference key={user.id} />}
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 17, color: '#104C49', fontWeight: '700' }}>최근 본 매물 저장</Text>
      <Switch accessibilityLabel="최근 본 매물 저장" value={!!state?.enabled} disabled={busy || !state}
        onValueChange={on => on ? update(setHistoryEnabled(user.id, true)) : setConfirm('off')} />
    </View>
    <Text style={{ color: '#475569', lineHeight: 22 }}>이 계정으로 본 매물 번호를 기기에 최대 20개 저장해요. 저장을 끄면 이 기기의 기록도 지워져요.</Text>
    {error && <TouchableOpacity onPress={() => update(historyFor(user.id))}><Text>기록을 확인할 수 없어요. 다시 시도하기</Text></TouchableOpacity>}
    {confirm ? <>
      <Text>{confirm === 'off' ? '저장을 끄고 기록을 지울까요?' : '이 기기의 최근 기록을 모두 지울까요?'}</Text>
      <View style={{ flexDirection: 'row', gap: 32 }}>
        <TouchableOpacity disabled={busy} onPress={() => setConfirm(null)}><Text>취소</Text></TouchableOpacity>
        <TouchableOpacity disabled={busy} onPress={() => update(confirm === 'off' ? setHistoryEnabled(user.id, false) : clearHistory(user.id))}>
          <Text style={{ color: '#ae2532' }}>기록 지우기</Text>
        </TouchableOpacity>
      </View>
    </> : <TouchableOpacity disabled={busy || !state?.ids.length} onPress={() => setConfirm('clear')}>
      <Text style={{ color: state?.ids.length ? '#ae2532' : '#64748b' }}>최근 기록 지우기 ({state?.ids.length ?? 0}개)</Text>
    </TouchableOpacity>}
    <SafetySettings />
    <Policies />
    <Withdrawal />
  </ScrollView>
}
