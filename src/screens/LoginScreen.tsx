import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Platform, ScrollView } from 'react-native'
import Policies from '../components/Policies'
import { startLogin } from '../api/signIn'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { BACKEND_URL } from '../api/axios'
import { prepareLogin, waitForLogin } from '../api/loginReady'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useAuth } from '../contexts/AuthContext'
const COLORS = {
  navy: '#104C49',
  blue: '#087567',
  light: '#DDF4E9',
}

export default function LoginScreen() {
  const { login, error } = useAuth()
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)
  const [eligible, setEligible] = useState(false)
  const needsConfirmation = Platform.OS !== 'web' && !eligible
  const [busy, setBusy] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!connecting) return
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [connecting])
  const attempt = useRef(0)
  useEffect(() => {
    if(Platform.OS!=='web' && AppState.currentState!=='background')void prepareLogin(BACKEND_URL)
    return () => { attempt.current++ }
  }, [])
  const [failure, setFailure] = useState<string | null>(null)

  const handleGoogleLogin = async () => {
    if (busy || needsConfirmation) return
    const id = ++attempt.current
    setBusy(true)
    setFailure(null)
    try {
      if (Platform.OS !== 'web') {
        setSeconds(0)
        setConnecting(true)
        const result = await waitForLogin(BACKEND_URL, () => attempt.current !== id)
        if (attempt.current !== id) return
        setConnecting(false)
        if (result === 'closed') return setFailure('지금은 비공개 테스트가 닫혀 있어요.')
        if (result !== 'ready') return setFailure('서버 연결이 지연되고 있어요. 잠시 후 다시 시도해 주세요.')
        if (AppState.currentState !== 'active') return setFailure('앱으로 돌아와 로그인 버튼을 다시 눌러 주세요.')
      }
      const token = await startLogin()
      if (token) await login(token, keepLoggedIn)
    } catch {
      setFailure('로그인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
    } finally {
      if (attempt.current === id) {
        setConnecting(false)
        setBusy(false)
      }
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.logoArea}>
        <View style={styles.iconWrapper}>
          <Ionicons name="home" size={48} color={COLORS.navy} />
        </View>
        <Text style={styles.logoText}>UniHouse</Text>
        <Text style={styles.tagline}>우리 학교 근처에서 집과 룸메이트를 찾아보세요</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>로그인</Text>
        {Platform.OS !== 'web' && <>
          <Text style={styles.notice}>초대받은 가천대 Google 계정으로 로그인하고 같은 주소로 인증하세요. 운영자는 기존 Gmail로 로그인하세요.</Text>
          <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{ checked: eligible }}
            disabled={busy} style={styles.checkboxRow} onPress={() => setEligible(value => !value)}>
            <Ionicons name={eligible ? 'checkbox' : 'square-outline'} size={22}
              color={eligible ? COLORS.blue : '#64748b'} />
            <Text style={styles.checkboxText}>만 19세 이상 대학생입니다.</Text>
          </TouchableOpacity>
        </>}

        {Platform.OS !== 'web' && <TouchableOpacity
          accessibilityRole="checkbox"
          accessibilityState={{ checked: keepLoggedIn }}
          disabled={busy}
          style={styles.checkboxRow}
          onPress={() => setKeepLoggedIn(!keepLoggedIn)}
          activeOpacity={0.7}
        >
          <Ionicons
            name={keepLoggedIn ? "checkbox" : "square-outline"}
            size={22}
            color={keepLoggedIn ? COLORS.blue : "#9ca3af"}
          />
          <Text style={styles.checkboxText}>로그인 상태 유지</Text>
        </TouchableOpacity>}

        {!busy && (failure || error) && <Text accessibilityRole="alert" style={styles.error}>{failure || error}</Text>}
        <TouchableOpacity accessibilityRole="button" disabled={busy || needsConfirmation}
          accessibilityState={{ busy, disabled: busy || needsConfirmation }}
          style={[styles.googleBtn, needsConfirmation && { opacity: 0.55 }]} onPress={handleGoogleLogin} activeOpacity={0.8}>
          {busy ? <ActivityIndicator color={COLORS.navy} /> : <Ionicons name="logo-google" size={20} color="#DB4437" />}
          <Text style={styles.googleBtnText}>{connecting ? `서버 연결 중 · ${seconds}초` : busy ? '로그인 중…' : 'Google 계정으로 로그인'}</Text>
        </TouchableOpacity>
        {connecting && <>
          <Text accessibilityLiveRegion="polite" style={styles.notice}>{seconds < 10 ? '준비되면 Google 로그인 화면이 열려요.' : seconds < 90 ? '서버를 깨우고 있어요. 이 화면을 열어 두세요.' : '첫 연결에 몇 분 걸릴 수 있어요. 자동으로 다시 확인하고 있어요.'}</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => {
            attempt.current++
            setConnecting(false)
            setBusy(false)
          }}><Text style={styles.notice}>연결 취소</Text></TouchableOpacity>
        </>}

        <Text style={styles.notice}>
          {Platform.OS === 'web' ? '이 탭을 닫으면 로그인이 종료돼요.' : '공용 기기에서는 로그인 상태 유지를 꺼 주세요.'}
        </Text>
      </View>

      <Policies />
      <View style={styles.colorBar}>
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.navy }]} />
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue }]} />
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue, opacity: 0.4 }]} />
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingVertical: 36,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    color: COLORS.navy,
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 13,
    color: '#6b7280',
    textAlign: 'center',
  },
  error: { color: '#a32020', textAlign: 'center', marginBottom: 16 },
  card: {
    maxWidth: 420,
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.navy,
    textAlign: 'center',
    marginBottom: 20,
  },

  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  checkboxText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#4b5563',
  },

  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  notice: {
    fontSize: 12,
    color: '#536277',
    textAlign: 'center',
    lineHeight: 18,
  },
  colorBar: {
    flexDirection: 'row',
    gap: 4,
    width: '100%',
  },
  colorBarSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
})
