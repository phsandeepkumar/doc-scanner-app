import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '@/constants/theme';
import { CATEGORY_STYLES, formatTime, type ScannedDocument } from '@/data/mock-documents';

import { StatusBadge } from './status-badge';

type Props = {
  document: ScannedDocument;
  subtitle?: string;
};

export function DocumentRow({ document, subtitle }: Props) {
  const style = CATEGORY_STYLES[document.category];

  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={() => router.push({ pathname: '/document/[id]', params: { id: document.id } })}>
      {document.pageUris?.[0] ? (
        <Image source={{ uri: document.pageUris[0] }} style={styles.thumb} contentFit="cover" />
      ) : (
        <View style={[styles.thumb, { backgroundColor: style.bg }]}>
          <Ionicons name={style.icon} size={22} color={style.color} />
        </View>
      )}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          {document.title}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {subtitle ??
            `${document.pages} ${document.pages === 1 ? 'page' : 'pages'} · ${formatTime(document.scannedAt)}`}
        </Text>
      </View>
      <StatusBadge status={document.status} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
  },
  pressed: {
    opacity: 0.7,
  },
  thumb: {
    width: 44,
    height: 52,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  meta: {
    fontSize: 13,
    color: Colors.textMuted,
  },
});
