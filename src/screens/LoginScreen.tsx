// import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
// import * as WebBrowser from 'expo-web-browser'
// import * as Linking from 'expo-linking'
// import { useEffect } from 'react'
// import { Ionicons } from '@expo/vector-icons'
// import { useAuth } from '../contexts/AuthContext'

// WebBrowser.maybeCompleteAuthSession()

// const COLORS = {
//   navy: '#1d3461',
//   blue: '#4a90d9',
//   light: '#e8f0fb',
// }

// const BACKEND_URL = 'http://localhost:8080'

// export default function LoginScreen() {
//   const { login } = useAuth()
//   const redirectUri = Linking.createURL('oauth2/callback')

//   useEffect(() => {
//     const subscription = Linking.addEventListener('url', ({ url }) => {
//       const parsed = Linking.parse(url)
//       const token = parsed.queryParams?.token
//       if (token && typeof token === 'string') {
//         login(token)
//       }
//     })
//     return () => subscription.remove()
//   }, [])

//   const handleGoogleLogin = async () => {
//     try {
//       const authUrl = `${BACKEND_URL}/oauth2/authorization/google?redirect_uri=${encodeURIComponent(redirectUri)}`
//       await WebBrowser.openAuthSessionAsync(authUrl, redirectUri)
//     } catch {
//       Alert.alert('오류', '로그인 중 오류가 발생했습니다.')
//     }
//   }

//   return (
//     <View style={styles.container}>
//       {/* 로고 */}
//       <View style={styles.logoArea}>
//         <View style={styles.iconWrapper}>
//           <Ionicons name="home" size={48} color={COLORS.navy} />
//         </View>
//         <Text style={styles.logoText}>UniHouse</Text>
//         <Text style={styles.tagline}>대학생을 위한 캠퍼스 주변 부동산 플랫폼</Text>
//       </View>

//       {/* 로그인 카드 */}
//       <View style={styles.card}>
//         <Text style={styles.cardTitle}>로그인</Text>

//         <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleLogin} activeOpacity={0.8}>
//           <Ionicons name="logo-google" size={20} color="#DB4437" />
//           <Text style={styles.googleBtnText}>Google 계정으로 로그인</Text>
//         </TouchableOpacity>

//         <Text style={styles.notice}>
//           로그인 시 매물 등록, 룸메이트 구인 글 작성 등{'\n'}모든 서비스를 이용할 수 있습니다.
//         </Text>
//       </View>

//       {/* 브랜드 컬러 바 */}
//       <View style={styles.colorBar}>
//         <View style={[styles.colorBarSegment, { backgroundColor: COLORS.navy }]} />
//         <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue }]} />
//         <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue, opacity: 0.4 }]} />
//       </View>
//     </View>
//   )
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: COLORS.light,
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingHorizontal: 24,
//   },
//   logoArea: {
//     alignItems: 'center',
//     marginBottom: 40,
//   },
//   iconWrapper: {
//     width: 80,
//     height: 80,
//     borderRadius: 40,
//     backgroundColor: '#fff',
//     alignItems: 'center',
//     justifyContent: 'center',
//     marginBottom: 12,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.1,
//     shadowRadius: 8,
//     elevation: 4,
//   },
//   logoText: {
//     fontSize: 32,
//     fontWeight: '900',
//     color: COLORS.navy,
//     letterSpacing: -0.5,
//     marginBottom: 8,
//   },
//   tagline: {
//     fontSize: 13,
//     color: '#6b7280',
//     textAlign: 'center',
//   },
//   card: {
//     width: '100%',
//     backgroundColor: '#fff',
//     borderRadius: 20,
//     padding: 28,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 2 },
//     shadowOpacity: 0.08,
//     shadowRadius: 12,
//     elevation: 4,
//     marginBottom: 24,
//   },
//   cardTitle: {
//     fontSize: 18,
//     fontWeight: '700',
//     color: COLORS.navy,
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   googleBtn: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     gap: 10,
//     borderWidth: 1,
//     borderColor: '#d1d5db',
//     borderRadius: 12,
//     paddingVertical: 14,
//     paddingHorizontal: 20,
//     marginBottom: 16,
//   },
//   googleBtnText: {
//     fontSize: 15,
//     fontWeight: '600',
//     color: '#374151',
//   },
//   notice: {
//     fontSize: 12,
//     color: '#9ca3af',
//     textAlign: 'center',
//     lineHeight: 18,
//   },
//   colorBar: {
//     flexDirection: 'row',
//     gap: 4,
//     width: '100%',
//   },
//   colorBarSegment: {
//     flex: 1,
//     height: 4,
//     borderRadius: 2,
//   },
// })
import { View, Text, TouchableOpacity, StyleSheet, Alert, Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import * as Linking from 'expo-linking'
import { useState, useEffect } from 'react' // useState 추가
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../contexts/AuthContext'

WebBrowser.maybeCompleteAuthSession()

const COLORS = {
  navy: '#1d3461',
  blue: '#4a90d9',
  light: '#e8f0fb',
}

// const BACKEND_URL = 'http://localhost:8080'
const BACKEND_URL = 'http://192.168.0.10.nip.io:8080';

export default function LoginScreen() {
  const { login } = useAuth()
  
  const [keepLoggedIn, setKeepLoggedIn] = useState(false)

  const redirectUri = Linking.createURL('oauth2/callback')

  useEffect(() => {
    const subscription = Linking.addEventListener('url', ({ url }) => {
      const parsed = Linking.parse(url)
      const token = parsed.queryParams?.token
      if (token && typeof token === 'string') {
        login(token, keepLoggedIn) 
      }
    })
    return () => subscription.remove()
  }, [keepLoggedIn])

  const handleGoogleLogin = async () => {
    console.log("📍 [프론트] 백엔드에 보낼 리다이렉트 주소:", redirectUri);
    try {
      if (Platform.OS === 'web') {
        window.sessionStorage.setItem('keepLoggedIn', keepLoggedIn ? 'true' : 'false')
        
        window.location.href = `${BACKEND_URL}/oauth2/authorization/google`
        
      } else {
        const authUrl = `${BACKEND_URL}/oauth2/authorization/google?redirect_uri=${encodeURIComponent(redirectUri)}`
        const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri)
        
        console.log("🛠️ WebBrowser 결과 타입:", result.type);
        if (result.type === 'success' && result.url) {
          console.log("🔗 수신된 전체 URL:", result.url);
          const parsed = Linking.parse(result.url)
          const token = parsed.queryParams?.token
          if (token && typeof token === 'string') {
            console.log("⭐ [성공] login 함수를 호출합니다! 토큰:", token.substring(0, 10) + "...");
             login(token, keepLoggedIn)
             console.log("⭐ [성공] login 함수 호출 완료!");
          }
        }
      }
    } catch {
      Alert.alert('오류', '로그인 중 오류가 발생했습니다.')
    }
  }

  return (
    <View style={styles.container}>
      {/* 로고 */}
      <View style={styles.logoArea}>
        <View style={styles.iconWrapper}>
          <Ionicons name="home" size={48} color={COLORS.navy} />
        </View>
        <Text style={styles.logoText}>UniHouse</Text>
        <Text style={styles.tagline}>대학생을 위한 캠퍼스 주변 부동산 플랫폼</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>로그인</Text>

        <TouchableOpacity 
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
        </TouchableOpacity>

        <TouchableOpacity style={styles.googleBtn} onPress={handleGoogleLogin} activeOpacity={0.8}>
          <Ionicons name="logo-google" size={20} color="#DB4437" />
          <Text style={styles.googleBtnText}>Google 계정으로 로그인</Text>
        </TouchableOpacity>

        <Text style={styles.notice}>
          로그인 시 매물 등록, 룸메이트 구인 글 작성 등{'\n'}모든 서비스를 이용할 수 있습니다.
        </Text>
      </View>

      {/* 브랜드 컬러 바 */}
      <View style={styles.colorBar}>
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.navy }]} />
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue }]} />
        <View style={[styles.colorBarSegment, { backgroundColor: COLORS.blue, opacity: 0.4 }]} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  card: {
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
  
  /* ✅ 체크박스 스타일 추가 */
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
    color: '#9ca3af',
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