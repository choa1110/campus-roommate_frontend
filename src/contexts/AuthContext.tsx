import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Platform } from 'react-native'
import api from '../api/axios'

interface User {
  id: number
  name: string
  email: string
  gender?: string
  campus?: string
  profileImageUrl?: string
  createdAt: string
}

interface AuthContextType {
  user: User | null
  loading: boolean
  login: (token: string, keepLoggedIn?: boolean) => Promise<void>
  logout: () => Promise<void>
  updateProfile: (gender: string, campus: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
  updateProfile: async () => {},
})

let webExtractedToken: string | null = null;
if (Platform.OS === 'web') {
  const currentUrl = window.location.href;
  if (currentUrl.includes('token=')) {
    webExtractedToken = currentUrl.split('token=')[1].split('&')[0].split('#')[0];
    const cleanUrl = currentUrl.split('?token=')[0].split('&token=')[0];
    window.history.replaceState({}, document.title, cleanUrl);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initializeAuth = async () => {
      let tokenToUse: string | null = null;

      if (Platform.OS === 'web') {
        if (webExtractedToken) {
          tokenToUse = webExtractedToken;
          
          const keepLoggedIn = window.sessionStorage.getItem('keepLoggedIn') === 'true';
          if (keepLoggedIn) {
            await AsyncStorage.setItem('token', tokenToUse);
          } else {
            window.sessionStorage.setItem('token', tokenToUse);
          }
          
          window.sessionStorage.removeItem('keepLoggedIn');
          webExtractedToken = null;
        } 
        else {
          tokenToUse = window.sessionStorage.getItem('token');
          if (!tokenToUse) {
            tokenToUse = await AsyncStorage.getItem('token');
          }
        }
      } else {
        tokenToUse = await AsyncStorage.getItem('token');
      }

      if (tokenToUse) {
        try {
          const res = await api.get(`/api/members/me`);
          setUser(res.data);
        } catch {
          console.log("토큰이 사라짐");
          if (Platform.OS === 'web') window.sessionStorage.removeItem('token');
          await AsyncStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initializeAuth();
  }, [])

  const login = async (token: string, keepLoggedIn: boolean = false) => {
    if (Platform.OS === 'web') {
      if (keepLoggedIn) {
        await AsyncStorage.setItem('token', token);
      } else {
        window.sessionStorage.setItem('token', token);
      }
    } else {
      await AsyncStorage.setItem('token', token);
    }

    try {
      const res = await api.get(`/api/members/me`);

      setUser(res.data);
    } catch {
      if (Platform.OS === 'web') window.sessionStorage.removeItem('token');
      await AsyncStorage.removeItem('token');
      setUser(null);
    }
  }

  const logout = async () => {
    if (Platform.OS === 'web') {
      window.sessionStorage.removeItem('token');
    }
    await AsyncStorage.removeItem('token');
    setUser(null);
  }

  const updateProfile = async (gender: string, campus: string) => {
    try {
      await api.put('/api/members/profile', { gender, campus });
      
      const res = await api.get('/api/members/me');
      setUser(res.data);
    } catch (error) {
      console.error("프로필 업데이트 실패:", error);
      throw error;
    }
  }
  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}