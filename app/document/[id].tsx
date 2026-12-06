import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { comingSoon } from '@/components/coming-soon';
import { StatusBadge } from '@/components/status-badge';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { CATEGORY_STYLES, formatDate, formatSize, formatTime, getDocument, type IconName } from '@/data/mock-documents';

const ACTIONS: { label: string; icon: IconName }[] = [
  { label: 'Copy text', icon: 'copy-outline' },
  { label: 'Share', icon: 'share-outline' },
  { label: 'Export PDF', icon: 'download-outline' },
  { label: 'Delete', icon: 'trash-outline' },
];

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = getDocument(id);

  if (!doc) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>Document not found.</Text>
      </View>
    );
  }

  const style = CATEGORY_STYLES[doc.category];

  return (
    <>
      <Stack.Screen options={{ title: doc.category }} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {/* Page preview placeholder */}
        <View style={styles.preview}>
          <View style={styles.page}>
            <Ionicons name={style.icon} size={40} color={style.color} />
            <View style={styles.fakeLines}>
              {[90, 70, 80, 55, 75].map((w, i) => (
                <View key={i} style={[styles.fakeLine, { width: `${w}%` }]} />
              ))}
            </View>
          </View>
          <Text style={styles.pageCount}>
            Page 1 of {doc.pages}
          </Text>
        </View>

        {/* Title and meta */}
        <View style={styles.titleRow}>
          <Text style={styles.title}>{doc.title}</Text>
          <StatusBadge status={doc.status} />
        </View>
        <Text style={styles.meta}>
          {formatDate(doc.scannedAt)} at {formatTime(doc.scannedAt)} · {doc.pages}{' '}
          {doc.pages === 1 ? 'page' : 'pages'} · {formatSize(doc.sizeKb)}
        </Text>

        {/* Actions */}
        <View style={styles.actions}>
          {ACTIONS.map((a) => (
            <Pressable
              key={a.label}
              style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}
              onPress={() => comingSoon(a.label)}>
              <Ionicons
                name={a.icon}
                size={20}
                color={a.label === 'Delete' ? '#DC2626' : Colors.primary}
              />
              <Text style={[styles.actionLabel, a.label === 'Delete' && { color: '#DC2626' }]}>{a.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Extracted text */}
        <View style={styles.textCard}>
          <View style={styles.textHeader}>
            <Ionicons name="sparkles" size={18} color={Colors.primary} />
            <Text style={styles.textTitle}>Extracted text</Text>
          </View>
          {doc.status === 'extracted' ? (
            <Text style={styles.extracted}>{doc.previewText}</Text>
          ) : (
            <Text style={styles.processing}>AI is still reading this document. The text will appear here shortly.</Text>
          )}
        </View>

        {/* AI summary placeholder */}
        <Pressable
          style={({ pressed }) => [styles.aiButton, pressed && { opacity: 0.9 }]}
          onPress={() => comingSoon('AI summary')}>
          <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
          <Text style={styles.aiButtonLabel}>Summarize with AI</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
    gap: 16,
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missingText: {
    color: Colors.textMuted,
  },
  preview: {
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    borderRadius: Radius.xl,
    paddingVertical: 24,
    gap: 12,
  },
  page: {
    width: 170,
    height: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.sm,
    padding: 18,
    alignItems: 'center',
    gap: 16,
    ...Shadow,
  },
  fakeLines: {
    alignSelf: 'stretch',
    gap: 10,
  },
  fakeLine: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
  },
  pageCount: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
    color: Colors.text,
  },
  meta: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: -8,
  },
  actions: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    paddingVertical: 12,
    ...Shadow,
  },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.text,
  },
  textCard: {
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    padding: 16,
    gap: 12,
    ...Shadow,
  },
  textHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  textTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  extracted: {
    fontSize: 14,
    lineHeight: 22,
    color: Colors.text,
    fontFamily: 'monospace',
  },
  processing: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textMuted,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
  },
  aiButtonLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
