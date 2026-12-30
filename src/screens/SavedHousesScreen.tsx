import {useBoardSignal} from '../api/boardLive'
import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View, StyleSheet } from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { ProfileStackParamList } from '../navigation/AppNavigator'
import Ionicons from '@expo/vector-icons/Ionicons'
import api from '../api/axios'
import { historyFor,removeRecent } from '../api/history'
import { formatPrice } from '../api/price'
import { useAuth } from '../contexts/AuthContext'
import Retry from '../components/Retry'

type House = { id: number; title: string; houseType?: string; rent: number; deposit: number; isLiked: boolean }
type Props = NativeStackScreenProps<ProfileStackParamList, 'SavedHouses'>

export default function SavedHousesScreen({ route, navigation }: Props) {
  const { user } = useAuth()
  const favorites = route.params.kind === 'favorites'
  const [items, setItems] = useState<House[]>([])
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  async function remove(id:number){
    if(!user||busy)return
    setNotice('');setBusy(true)
    try{
      if(favorites) await api.delete('/api/houses/'+id+'/like')
      else await removeRecent(user.id,id)
      setItems(old=>old.filter(h=>h.id!==id))
    }catch{setNotice('삭제하지 못했어요. 다시 시도해 주세요.')}finally{setBusy(false)}
  }
  const [loading, setLoading] = useState(true)
  const [disabled, setDisabled] = useState(false)
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)

  const [revision,bump]=useState(0)
  useBoardSignal(()=>bump(v=>v+1),!!user)
  useFocusEffect(useCallback(() => {
    if (!user) return
    const controller = new AbortController()
    const signal = controller.signal
    if(!revision)setLoading(true)
    setFailed(false)
    async function load(userId: number) {
      if (favorites) return (await api.get<House[]>('/api/my/favorites', { signal })).data
      const history = await historyFor(userId)
      if (signal.aborted) return []
      setDisabled(!history.enabled)
      if (!history.ids.length) return []
      const { data } = await api.get<House[]>('/api/houses', { signal })
      const available = new Map(data.map(item => [item.id, item]))
      return history.ids.flatMap(id => available.get(id) ?? [])
    }
    load(user.id).then(result => { if (!signal.aborted) setItems(result) })
      .catch(() => { if (!signal.aborted) setFailed(true) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [user?.id, favorites, retry,revision]))

  if (loading) return <ActivityIndicator style={{ margin: 40 }} color="#104C49" />
  if (failed) return <Retry onPress={() => setRetry(n => n + 1)} />
  return <FlatList style={{ backgroundColor: '#f4f7fb' }} contentContainerStyle={{ padding: 16,width:"100%",alignSelf:"center",maxWidth:760 }}
    data={items} keyExtractor={item => String(item.id)}
    ListHeaderComponent={<View>{!!notice&&<Text accessibilityRole="alert">{notice}</Text>}<Text style={styles.caption}>{favorites ? '최근에 찜한 순서' : '이 기기에서 최근 본 우리 학교 매물 · 최대 20개'}</Text></View>}
    ListEmptyComponent={<Text style={styles.empty}>{favorites ? '매물 상세 화면에서 하트를 눌러 저장해 보세요.' :
      disabled ? '앱 설정에서 최근 본 매물 저장을 켤 수 있어요.' : '최근 본 매물이 없어요.'}</Text>}
    renderItem={({ item }) => <View style={styles.row}><TouchableOpacity accessibilityRole="button" style={{flex:1}}
      onPress={() => navigation.navigate('HouseDetail', { id: item.id })}>
      <View style={{ flex: 1 }}>
        <Text style={styles.caption}>{item.houseType || '매물'}</Text>
        <Text numberOfLines={2} style={styles.title}>{item.title}</Text>
        <Text style={styles.price}>월세 {formatPrice(item.rent)} · 보증금 {formatPrice(item.deposit)}</Text>
      </View>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={item.title+(favorites?' 관심 해제':' 기록 삭제')} disabled={busy} style={{padding:10}} onPress={()=>void remove(item.id)}>
        <Ionicons name={favorites?'heart':'close-circle-outline'} size={24} color={favorites?'#bd3051':'#526B70'}/>
        <Text style={{color:'#526B70',fontSize:12}}>{favorites?'해제':'삭제'}</Text>
      </TouchableOpacity>
    </View>} />
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 18, marginTop: 12, gap: 12 },
  title: { color: '#132b4d', fontSize: 17, fontWeight: '700', marginVertical: 6 },
  caption: { color: '#53627b', fontSize: 13 },
  price: { color: '#194c89', fontSize: 14, fontWeight: '600' },
  empty: { color: '#53627b', textAlign: 'center', marginVertical: 48 }
})
