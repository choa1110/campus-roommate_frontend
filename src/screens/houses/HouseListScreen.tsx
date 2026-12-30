import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { HouseStackParamList } from '../../navigation/AppNavigator'
import Discover from '../../components/Discover'

export default function HouseListScreen({ navigation }: NativeStackScreenProps<HouseStackParamList, 'HouseList'>) {
  return <Discover open={id => navigation.navigate('HouseDetail', { id })}
    create={() => navigation.navigate('HouseCreate')} />
}
