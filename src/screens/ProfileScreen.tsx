import { View, Text, Image, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useAuth } from '../contexts/AuthContext'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ProfileStackParamList } from '../navigation/AppNavigator'

const COLORS = {
  navy: '#1d3461',
  blue: '#4a90d9',
  light: '#e8f0fb',
  gray: '#f3f4f6',
  textMain: '#111827',
  textSub: '#6b7280',
}

function MenuRow({ icon, title, onPress, value }: { icon: keyof typeof Ionicons.glyphMap, title: string, onPress?: () => void, value?: string }) {
  return (
    <TouchableOpacity style={styles.menuRow} onPress={onPress} activeOpacity={0.7} disabled={!onPress}>
      <View style={styles.menuLeft}>
        <Ionicons name={icon} size={20} color={COLORS.navy} />
        <Text style={styles.menuTitle}>{title}</Text>
      </View>
      <View style={styles.menuRight}>
        {value ? <Text style={styles.menuValue}>{value}</Text> : null}
        {onPress && <Ionicons name="chevron-forward" size={18} color="#9ca3af" />}
      </View>
    </TouchableOpacity>
  )
}

type ProfileNavProp = NativeStackNavigationProp<ProfileStackParamList>

export default function ProfileScreen() {
  const { user, logout } = useAuth()

  const navigation = useNavigation<ProfileNavProp>()

  if (!user) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="person-circle-outline" size={80} color="#d1d5db" />
        <Text style={styles.emptyText}>로그인이 필요합니다.</Text>
      </View>
    )
  }

  const handleLogout = () => {
    Alert.alert('로그아웃', '로그아웃 하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '로그아웃', style: 'destructive', onPress: logout },
    ])
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 1. 상단 프로필 카드 */}
      <View style={styles.profileHeader}>
        {user.profileImageUrl ? (
          <Image source={{ uri: user.profileImageUrl }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Ionicons name="person" size={40} color={COLORS.navy} />
          </View>
        )}
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.email}>{user.email}</Text>
          {user.campus && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{user.campus}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.editProfileBtn}>
          <Text style={styles.editProfileText}>수정</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>나의 활동</Text>
        <View style={styles.menuCard}>
          <MenuRow 
             icon="document-text-outline" 
             title="내가 쓴 글" 
             onPress={() => navigation.navigate('MyPosts')} 
          />
          <View style={styles.divider} />
          <MenuRow icon="heart-outline" title="관심 매물" onPress={() => console.log('관심 매물')} />
          <View style={styles.divider} />
          <MenuRow icon="time-outline" title="최근 본 매물" onPress={() => console.log('최근 본 매물')} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>이용 안내 및 설정</Text>
        <View style={styles.menuCard}>
          <MenuRow icon="megaphone-outline" title="공지사항" onPress={() => console.log('공지사항')} />
          <View style={styles.divider} />
          <MenuRow icon="chatbubble-ellipses-outline" title="고객센터 / 문의하기" onPress={() => console.log('고객센터')} />
          <View style={styles.divider} />
          <MenuRow icon="settings-outline" title="앱 설정" onPress={() => console.log('앱 설정')} />
          <View style={styles.divider} />
          <MenuRow icon="information-circle-outline" title="버전 정보" value="v1.0.0" />
        </View>
      </View>

      {/* 4. 로그아웃 버튼 */}
      <View style={styles.footer}>
        <Text style={styles.joinDate}>가입일: {new Date(user.createdAt).toLocaleDateString('ko-KR')}</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafb', gap: 12 },
  emptyText: { fontSize: 15, color: '#9ca3af' },
  
  // 프로필 헤더
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 30,
    marginBottom: 10,
  },
  avatar: { width: 64, height: 64, borderRadius: 32, marginRight: 16 },
  avatarPlaceholder: { width: 64, height: 64, borderRadius: 32, backgroundColor: COLORS.light, alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  profileInfo: { flex: 1 },
  name: { fontSize: 20, fontWeight: '700', color: COLORS.textMain, marginBottom: 4 },
  email: { fontSize: 13, color: COLORS.textSub, marginBottom: 6 },
  badge: { alignSelf: 'flex-start', backgroundColor: COLORS.light, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '600', color: COLORS.navy },
  editProfileBtn: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: COLORS.gray, borderRadius: 20 },
  editProfileText: { fontSize: 12, fontWeight: '600', color: COLORS.textSub },

  // 섹션 (나의 활동, 설정 등)
  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textSub, marginBottom: 10, marginLeft: 4 },
  menuCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#f3f4f6' },
  
  // 메뉴 로우
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuTitle: { fontSize: 15, color: COLORS.textMain, fontWeight: '500' },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuValue: { fontSize: 14, color: '#9ca3af' },
  divider: { height: 1, backgroundColor: COLORS.gray, marginHorizontal: 16 },

  // 푸터 (로그아웃 영역)
  footer: { padding: 24, alignItems: 'center', marginTop: 10 },
  joinDate: { fontSize: 12, color: '#9ca3af', marginBottom: 16 },
  logoutBtn: { width: '100%', paddingVertical: 14, borderRadius: 12, backgroundColor: '#fef2f2', alignItems: 'center' },
  logoutText: { fontSize: 15, fontWeight: '600', color: '#ef4444' },
})