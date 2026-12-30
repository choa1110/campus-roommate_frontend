import { View, Text, TouchableOpacity } from 'react-native'

export default function Retry({ onPress }: { onPress: () => void }) {
  return <View style={{ alignItems: 'center', padding: 24 }}>
    <Text accessibilityRole="alert" style={{ color: '#475569' }}>목록을 불러오지 못했어요.</Text>
    <TouchableOpacity accessibilityRole="button" onPress={onPress} style={{ padding: 14 }}>
      <Text style={{ fontWeight: '700', color: '#104C49' }}>다시 시도</Text>
    </TouchableOpacity>
  </View>
}
