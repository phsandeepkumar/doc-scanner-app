import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { comingSoon } from '@/components/coming-soon';
import { DocumentRow } from '@/components/document-row';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { useDocuments } from '@/data/documents-store';
import { importPdf, importPhotos, showMessage } from '@/data/import-documents';
import { type IconName, type ScannedDocument } from '@/data/mock-documents';

type QuickActionId = 'photo' | 'pdf' | 'id' | 'ai';

const QUICK_ACTIONS: { id: QuickActionId; label: string; icon: IconName; color: string; bg: string }[] = [
  { id: 'photo', label: 'Import photo', icon: 'images-outline', color: '#0284C7', bg: '#F0F9FF' },
  { id: 'pdf', label: 'Import PDF', icon: 'document-attach-outline', color: '#DB2777', bg: '#FDF2F8' },
  { id: 'id', label: 'Scan ID', icon: 'card-outline', color: '#059669', bg: '#ECFDF5' },
  { id: 'ai', label: 'Ask AI', icon: 'chatbubble-ellipses-outline', color: '#D97706', bg: '#FFFBEB' },
];

export default function DashboardScreen() {
  const { documents, addDocument } = useDocuments();
  const [busy, setBusy] = useState<QuickActionId | null>(null);

  const totalPages = documents.reduce((sum, d) => sum + d.pages, 0);
  const extracted = documents.filter((d) => d.status === 'extracted').length;
  const recent = documents.slice(0, 3);

  // Runs an import (photo or PDF), saves the result and opens it.
  const runImport = async (id: QuickActionId, pick: () => Promise<ScannedDocument | null>) => {
    if (busy) return;
    setBusy(id);
    try {
      const doc = await pick();
      if (!doc) return; // cancelled
      await addDocument(doc);
      router.push({ pathname: '/document/[id]', params: { id: doc.id } });
    } catch (error) {
      console.warn('Import failed', error);
      showMessage('Import failed', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setBusy(null);
    }
  };

  const onQuickAction = (id: QuickActionId) => {
    switch (id) {
      case 'photo':
        return runImport(id, importPhotos);
      case 'pdf':
        return runImport(id, importPdf);
      case 'id':
        return router.push({ pathname: '/scan', params: { mode: 'id' } });
      case 'ai':
        return comingSoon('Ask AI');
    }
  };

  const stats = [
    { label: 'Documents', value: documents.length },
    { label: 'Pages', value: totalPages },
    { label: 'Text extracted', value: extracted },
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good to see you 👋</Text>
            <Text style={styles.heading}>DocScan AI</Text>
          </View>
          <Pressable style={styles.avatar} onPress={() => comingSoon('Profile & settings')}>
            <Ionicons name="person" size={20} color={Colors.primary} />
          </Pressable>
        </View>

        {/* Primary scan card */}
        <Pressable
          style={({ pressed }) => [styles.scanCard, pressed && { opacity: 0.9 }]}
          onPress={() => router.push('/scan')}>
          <View style={styles.scanText}>
            <Text style={styles.scanTitle}>Scan a document</Text>
            <Text style={styles.scanSubtitle}>
              Point your camera at any page. Capture one or more pages and save them as a document.
            </Text>
            <View style={styles.scanButton}>
              <Ionicons name="camera" size={18} color={Colors.primary} />
              <Text style={styles.scanButtonLabel}>Start scanning</Text>
            </View>
          </View>
          <View style={styles.scanIllustration}>
            <Ionicons name="scan-outline" size={72} color="rgba(255,255,255,0.9)" />
          </View>
        </Pressable>

        {/* Quick actions */}
        <View style={styles.quickRow}>
          {QUICK_ACTIONS.map((action) => (
            <Pressable
              key={action.id}
              style={({ pressed }) => [styles.quickItem, pressed && { opacity: 0.7 }]}
              disabled={busy !== null}
              onPress={() => onQuickAction(action.id)}>
              <View style={[styles.quickIcon, { backgroundColor: action.bg }]}>
                {busy === action.id ? (
                  <ActivityIndicator color={action.color} />
                ) : (
                  <Ionicons name={action.icon} size={22} color={action.color} />
                )}
              </View>
              <Text style={styles.quickLabel}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Stats */}
        <View style={styles.statsCard}>
          {stats.map((stat, i) => (
            <View key={stat.label} style={[styles.stat, i > 0 && styles.statDivider]}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Recent scans */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent scans</Text>
          <Link href="/history" asChild>
            <Pressable hitSlop={8}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </Link>
        </View>
        <View style={styles.list}>
          {recent.map((doc) => (
            <DocumentRow key={doc.id} document={doc} />
          ))}
        </View>

        {/* AI tip */}
        <View style={styles.tipCard}>
          <Ionicons name="sparkles" size={20} color={Colors.primary} />
          <Text style={styles.tipText}>
            Tip: Scan in good light and keep the page flat for the most accurate text recognition.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 32,
    gap: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greeting: {
    fontSize: 14,
    color: Colors.textMuted,
  },
  heading: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 2,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanCard: {
    flexDirection: 'row',
    backgroundColor: Colors.primary,
    borderRadius: Radius.xl,
    padding: 20,
    overflow: 'hidden',
    ...Shadow,
  },
  scanText: {
    flex: 1,
    gap: 8,
  },
  scanTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  scanSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.85)',
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  scanButtonLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  scanIllustration: {
    justifyContent: 'center',
    paddingLeft: 8,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickItem: {
    alignItems: 'center',
    gap: 8,
    width: '23%',
  },
  quickIcon: {
    width: 56,
    height: 56,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.text,
    textAlign: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    ...Shadow,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: Colors.border,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: -8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  seeAll: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  list: {
    gap: 10,
  },
  tipCard: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.lg,
    padding: 16,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.primaryDark,
  },
});
