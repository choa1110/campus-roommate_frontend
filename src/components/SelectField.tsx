import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native'

const COLORS = { navy: '#1d3461', blue: '#4a90d9', light: '#e8f0fb' }

interface SelectFieldProps {
  options: { label: string; value: string }[]
  value: string
  onChange: (value: string) => void
}

export default function SelectField({ options, value, onChange }: SelectFieldProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
      {options.map((opt) => (
        <TouchableOpacity
          key={opt.value}
          onPress={() => onChange(opt.value)}
          style={[styles.chip, value === opt.value && styles.chipActive]}
          activeOpacity={0.7}
        >
          <Text style={[styles.chipText, value === opt.value && styles.chipTextActive]}>
            {opt.label || '선택 안 함'}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 6, paddingVertical: 4 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1, borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  chipActive: { backgroundColor: COLORS.navy, borderColor: COLORS.navy },
  chipText: { fontSize: 13, color: '#4b5563', fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
})
