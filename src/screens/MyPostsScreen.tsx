import { formatPrice } from '../api/price'
import { useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useList } from '../api/useList'
import Retry from '../components/Retry'
import { ProfileStackParamList } from '../navigation/AppNavigator'

const COLORS = { navy: '#104C49', blue: '#087567', light: '#DDF4E9', gray: '#f3f4f6', textMain: '#111827', textSub: '#6b7280' }
const TABS = ['룸메이트', '자유게시판', '매물']

type ProfileNavProp = NativeStackNavigationProp<ProfileStackParamList>

function formatDate(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

export default function MyPostsScreen() {
  const navigation = useNavigation<ProfileNavProp>()
  const [activeTab, setActiveTab] = useState('룸메이트')
  const { items: posts, loading, failed, retry } = useList<any>(activeTab === '룸메이트' ? '/api/my/roommates' :
    activeTab === '자유게시판' ? '/api/my/free-posts' : '/api/my/houses')


  const renderItem = ({ item }: { item: any }) => {
    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.7}
        onPress={() => {
          if (activeTab === '룸메이트') navigation.navigate('RoommateDetail', { id: item.id })
          else if (activeTab === '자유게시판') navigation.navigate('FreeDetail', { id: item.id })
          else if (activeTab === '매물') navigation.navigate('HouseDetail', { id: item.id })
        }}
      >
        <View style={styles.cardHeader}>
          {/* 매물일 경우 집 종류를 뱃지로 보여줍니다 */}
          {activeTab === '매물' && item.houseType && (
             <View style={styles.badge}><Text style={styles.badgeText}>{item.houseType}</Text></View>
          )}
          <Text style={styles.date}>{formatDate(item.createdAt || item.createdDate)}</Text>
        </View>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        
        {activeTab === '매물' && (
           <Text style={styles.price}>월 {formatPrice(item.rent)} / 보증 {formatPrice(item.deposit)}</Text>
        )}
      </TouchableOpacity>
    )
  }

  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>{tab}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {failed ? <Retry onPress={retry} /> : loading ? (
        <ActivityIndicator size="large" color={COLORS.navy} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={posts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyEmoji}>📝</Text>
              <Text style={styles.emptyText}>작성한 글이 없습니다.</Text>
            </View>
          }
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F8F7' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  tabBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabBtnActive: { borderBottomColor: COLORS.navy },
  tabText: { fontSize: 14, fontWeight: '500', color: '#9ca3af' },
  tabTextActive: { color: COLORS.navy, fontWeight: '700' },
  listContent: { padding: 16, gap: 12 },
  card: { backgroundColor: '#fff', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#f3f4f6', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 2 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { backgroundColor: COLORS.light, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  badgeText: { fontSize: 11, fontWeight: '600', color: COLORS.navy },
  date: { fontSize: 12, color: '#9ca3af', marginLeft: 'auto' },
  title: { fontSize: 15, fontWeight: '600', color: COLORS.textMain, marginBottom: 4 },
  price: { fontSize: 13, fontWeight: '500', color: COLORS.blue, marginTop: 4 },
  emptyContainer: { alignItems: 'center', marginTop: 60 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 14, color: '#9ca3af' },
})