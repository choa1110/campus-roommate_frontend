import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { RoommateStackParamList } from '../../navigation/AppNavigator'
import Discover from '../../components/Discover'

export default function RoommateListScreen({ navigation }: NativeStackScreenProps<RoommateStackParamList, 'RoommateList'>) {
  return <Discover roommate open={id => navigation.navigate('RoommateDetail', { id })}
    create={() => navigation.navigate('RoommateCreate')} />
}
