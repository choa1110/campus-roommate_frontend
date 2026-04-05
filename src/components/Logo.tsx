import { View, Text, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

const COLORS = {
  navy: '#1d3461',
  blue: '#4a90d9',
}

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
}

export default function Logo({ size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 24 : size === 'lg' ? 48 : 36
  const textSize = size === 'sm' ? 18 : size === 'lg' ? 32 : 24

  return (
    <View style={styles.container}>
      <View style={[styles.iconWrapper, { width: iconSize + 12, height: iconSize + 12, borderRadius: (iconSize + 12) / 2 }]}>
        <Ionicons name="home" size={iconSize} color={COLORS.navy} />
      </View>
      <Text style={[styles.text, { fontSize: textSize }]}>UniHouse</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconWrapper: {
    backgroundColor: '#e8f0fb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontWeight: '900',
    color: '#1d3461',
    letterSpacing: -0.5,
  },
})
