import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { restoreSession, saveSession, readToken } from '../api/session'
import { resumeWebLogin } from '../api/signIn'
import api, { BACKEND_URL } from '../api/axios'
import { waitForLogin } from '../api/loginReady'
import { Platform } from 'react-native'

interface User {
  id: number
  name: string
  email: string
  gender?: string
  campus?: string
  suspended?: boolean
  suspensionReason?: string
  campusVerified?: boolean
  campusVerifiedUntil?: string
  profileImageUrl?: string
}

interface AuthContextType {
  user: User | null
  error: string | null
  loading: boolean
  login: (token: string, keepLoggedIn?: boolean) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
  updateProfile: (gender: string, campus: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  error: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  updateProfile: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const cache = useQueryClient()

  const logout = async () => {
    setUser(null)
    cache.clear()
    try {
      await saveSession(null)
    } catch {
      setError('기기에서 로그인 정보를 지우지 못했습니다. 앱 저장 공간을 확인해 주세요.')
    }
  }

  const login = async (token: string, persist = false) => {
    setError(null)
    cache.clear()
    try {
      await saveSession(token, persist)
      const res = await api.get('/api/members/me')
      if (token === await readToken()) setUser(res.data)
    } catch (err) {
      await logout()
      throw err
    }
  }

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, async err => {
      const token = await readToken()
      if (err.response?.data?.code === 'CAMPUS_REQUIRED' && token) {
        cache.clear()
        await refreshUser()
      }
      if (err.response?.status === 401 && token && err.config?.headers?.Authorization === 'Bearer ' + token) {
        await logout()
        setError('로그인 시간이 만료됐어요. 다시 로그인해 주세요.')
      }
      throw err
    })
    let disposed = false
    async function init() {
      try {
        const saved = await restoreSession()
        const incoming = await resumeWebLogin()
        if (incoming) await login(incoming)
        else if (saved) {
          if (Platform.OS !== 'web' && process.env.EXPO_PUBLIC_WAIT_FOR_SERVER === '1') {
            const status = await waitForLogin(BACKEND_URL, () => disposed)
            if (disposed) return
            if (status !== 'ready') throw new Error('Server unavailable')
          }
          const res = await api.get('/api/members/me')
          if (saved === await readToken()) setUser(res.data)
        }
      } catch {
        setError('로그인을 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.')
      } finally {
        setLoading(false)
      }
    }
    void init()
    return () => { disposed = true; api.interceptors.response.eject(interceptor) }
  }, [])

  const updateProfile = async (gender: string, campus: string) => {
    await api.put('/api/members/profile', { gender, campus })
    await refreshUser()
  }

  const refreshUser = async () => {
    const session = await readToken()
    const res = await api.get('/api/members/me')
    if (session && session === await readToken()) setUser(res.data)
  }

  return (
    <AuthContext.Provider value={{ user, error, loading, login, logout, updateProfile, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}