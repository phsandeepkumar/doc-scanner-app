import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import type { ScanStatus } from '@/data/mock-documents';

export function StatusBadge({ status }: { status: ScanStatus }) {
  const extracted = status === 'extracted';
  const color = extracted ? Colors.success : Colors.warning;

  return (
    <View style={[styles.badge, { backgroundColor: extracted ? Colors.successSoft : Colors.warningSoft }]}>
      <Ionicons name={extracted ? 'sparkles' : 'time-outline'} size={12} color={color} />
      <Text style={[styles.label, { color }]}>{extracted ? 'Text ready' : 'Reading'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
});
