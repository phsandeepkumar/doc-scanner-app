import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import type { IconName, ScanStatus } from '@/data/mock-documents';

const LOOKS: Record<ScanStatus, { label: string; icon: IconName; color: string; bg: string }> = {
  extracted: { label: 'Text ready', icon: 'sparkles', color: Colors.success, bg: Colors.successSoft },
  processing: { label: 'Reading', icon: 'time-outline', color: Colors.warning, bg: Colors.warningSoft },
  failed: { label: 'Not read', icon: 'alert-circle', color: '#DC2626', bg: '#FEF2F2' },
  saved: { label: 'Saved', icon: 'checkmark-circle', color: Colors.primary, bg: Colors.primarySoft },
};

export function StatusBadge({ status }: { status: ScanStatus }) {
  const look = LOOKS[status];

  return (
    <View style={[styles.badge, { backgroundColor: look.bg }]}>
      <Ionicons name={look.icon} size={12} color={look.color} />
      <Text style={[styles.label, { color: look.color }]}>{look.label}</Text>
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
