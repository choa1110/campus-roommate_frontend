import {useInbox,useLocalList} from '../api/library'
import { Criteria } from '../components/Matching'
import CampusEmail from '../components/CampusEmail'
import PhotoField from '../components/PhotoField'
import api from '../api/axios'
import appConfig from '../../app.json'
import { useState } from 'react'
import ProfileSetupModal from '../components/ProfileSetupModal'
import { View, Text, Image, StyleSheet, TouchableOpacity, Alert, Platform, ScrollView, Linking } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { useAuth } from '../contexts/AuthContext'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { ProfileStackParamList } from '../navigation/AppNavigator'

const COLORS = {
  navy: '#104C49',
  blue: '#087567',
  light: '#DDF4E9',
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
  const {unread,count}=useInbox()
  const saved=useLocalList('saved')
  const [editing, setEditing] = useState(false)
  const { user, logout, updateProfile, refreshUser } = useAuth()

  const navigation = useNavigation<ProfileNavProp>()

  if (!user) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="person-circle-outline" size={80} color="#d1d5db" />
        <Text style={styles.emptyText}>로그인이 필요합니다.</Text>
      </View>
    )
  }

  const notices = process.env.EXPO_PUBLIC_NOTICES_URL
  const support = process.env.EXPO_PUBLIC_SUPPORT_URL
  const openPage = (url: string) => {
    void Linking.openURL(url).catch(() => {
      if (Platform.OS === 'web') window.alert('페이지를 열 수 없어요.')
      else Alert.alert('페이지를 열 수 없어요.')
    })
  }

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('로그아웃 하시겠습니까?')) void logout()
      return
    }
    Alert.alert('로그아웃', '로그아웃 하시겠습니까?', [
      { text: '취소', style: 'cancel' },
      { text: '로그아웃', style: 'destructive', onPress: logout },
    ])
  }

  return (
    <ScrollView contentContainerStyle={{width:'100%',maxWidth:760,alignSelf:'center'}} style={styles.container} showsVerticalScrollIndicator={false}>
      {editing && <ProfileSetupModal visible verified={user.campusVerified} initialGender={user.gender} initialCampus={user.campus}
        onCancel={() => setEditing(false)}
        onSubmit={async (gender, campus) => {
          await updateProfile(gender, campus)
          setEditing(false)
        }} />}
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
          <Text numberOfLines={1} style={styles.email}>{user.campusVerified?'학교 인증 완료':'학교 인증 필요'} · 내 프로필</Text>
          {user.campus && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{user.campus}</Text>
            </View>
          )}
        </View>
        <TouchableOpacity accessibilityRole="button" style={styles.editProfileBtn} onPress={() => setEditing(true)}>
          <Text style={styles.editProfileText}>수정</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <PhotoField avatar photo={user.profileImageUrl} change={async photo=>{
          await api.put('/api/members/photo',{photo})
          await refreshUser()
        }}/>
        <CampusEmail key={user.campus}/>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>생활패턴과 월세 예산</Text>
        <Criteria after={()=>{}}/>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>나의 활동</Text>
        <View style={styles.menuCard}>
          <MenuRow icon="notifications-outline" title="알림 센터" value={String(unread+count)} onPress={()=>navigation.navigate('Inbox')}/>
          <View style={styles.divider}/>
          <MenuRow icon="bookmark-outline" title="관심 글" value={String(saved.list.length)} onPress={()=>navigation.navigate('Bookmarks')}/>
          <View style={styles.divider}/>
          <MenuRow
             icon="document-text-outline" 
             title="내가 쓴 글" 
             onPress={() => navigation.navigate('MyPosts')} 
          />
          <View style={styles.divider} />
          <MenuRow icon="heart-outline" title="관심 매물" onPress={() => navigation.navigate('SavedHouses', {kind: 'favorites'})} />
          <View style={styles.divider} />
          <MenuRow icon="time-outline" title="최근 본 매물" onPress={() => navigation.navigate('SavedHouses', {kind: 'recent'})} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>이용 안내 및 설정</Text>
        <View style={styles.menuCard}>
          {notices?.startsWith('https://') && <>
            <MenuRow icon="megaphone-outline" title="공지사항" onPress={() => openPage(notices)} />
            <View style={styles.divider} />
          </>}
          {support?.startsWith('https://') && <>
            <MenuRow icon="chatbubble-ellipses-outline" title="고객센터 / 문의하기" onPress={() => openPage(support)} />
            <View style={styles.divider} />
          </>}
          <MenuRow icon="settings-outline" title="앱 설정" onPress={() => navigation.navigate('Settings')} />
          <View style={styles.divider} />
          <MenuRow icon="information-circle-outline" title="버전 정보" value={'v' + appConfig.expo.version} />
        </View>
      </View>

      <View style={styles.footer}>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
          <Text style={styles.logoutText}>로그아웃</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F8F7' },
  emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F5F8F7', gap: 12 },
  emptyText: { fontSize: 15, color: '#9ca3af' },
  
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    paddingTop: 24,
    margin: 16,
    borderRadius: 20,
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

  section: { paddingHorizontal: 16, paddingTop: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textSub, marginBottom: 10, marginLeft: 4 },
  menuCard: { backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#f3f4f6' },
  
  menuRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, backgroundColor: '#fff' },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuTitle: { fontSize: 15, color: COLORS.textMain, fontWeight: '500' },
  menuRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  menuValue: { fontSize: 14, color: '#9ca3af' },
  divider: { height: 1, backgroundColor: COLORS.gray, marginHorizontal: 16 },

  footer: { padding: 24, alignItems: 'center', marginTop: 10 },
  joinDate: { fontSize: 12, color: '#9ca3af', marginBottom: 16 },
  logoutBtn: { width: '100%', paddingVertical: 14, borderRadius: 12, backgroundColor: '#fef2f2', alignItems: 'center' },
  logoutText: { fontSize: 15, fontWeight: '600', color: '#ef4444' },
})