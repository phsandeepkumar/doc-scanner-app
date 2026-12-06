import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { comingSoon } from '@/components/coming-soon';
import { StatusBadge } from '@/components/status-badge';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { useDocuments } from '@/data/documents-store';
import { showMessage } from '@/data/import-documents';
import {
  CATEGORY_STYLES,
  formatDate,
  formatSize,
  formatTime,
  type IconName,
  type ScannedDocument,
} from '@/data/mock-documents';

const ACTIONS: { label: string; icon: IconName }[] = [
  { label: 'Copy text', icon: 'copy-outline' },
  { label: 'Share', icon: 'share-outline' },
  { label: 'Export PDF', icon: 'download-outline' },
  { label: 'Delete', icon: 'trash-outline' },
];

export default function DocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getDocument, deleteDocument, readText, loaded } = useDocuments();
  const doc = getDocument(id);
  const [copied, setCopied] = useState(false);

  // Hide the "Copied" note again after a moment.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  if (!doc && !loaded) return null; // saved documents are still loading

  if (!doc) {
    return (
      <View style={styles.missing}>
        <Text style={styles.missingText}>Document not found.</Text>
      </View>
    );
  }

  const style = CATEGORY_STYLES[doc.category];
  const pageUris = doc.pageUris ?? [];
  const isPdf = !!doc.fileUri;

  const confirmDelete = () => {
    if (doc.isSample) {
      showMessage('Example document', 'This is a built-in example, so it can\u2019t be deleted.');
      return;
    }
    const remove = async () => {
      await deleteDocument(doc.id);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete "${doc.title}"?`)) remove();
    } else {
      Alert.alert('Delete document?', `"${doc.title}" will be removed from this device.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: remove },
      ]);
    }
  };

  const hasText = doc.status === 'extracted' && doc.previewText.trim().length > 0;

  const copyText = async () => {
    if (!hasText) {
      showMessage(
        'No text yet',
        doc.status === 'processing'
          ? 'AI is still reading this document. Try again in a few seconds.'
          : 'This document has no extracted text to copy yet.',
      );
      return;
    }
    try {
      await Clipboard.setStringAsync(doc.previewText);
      setCopied(true);
    } catch {
      showMessage('Could not copy', 'Your device did not allow copying. You can also select the text and copy it.');
    }
  };

  const onAction = (label: string) => {
    if (label === 'Delete') confirmDelete();
    else if (label === 'Copy text') copyText();
    else comingSoon(label);
  };

  const canReadText = !doc.isSample && (doc.status === 'saved' || doc.status === 'failed');

  return (
    <>
      <Stack.Screen options={{ title: doc.category }} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        {/* Page preview */}
        {pageUris.length > 0 ? (
          <PagePreviews uris={pageUris} />
        ) : isPdf ? (
          <PdfPreview doc={doc} />
        ) : (
          <View style={styles.preview}>
            <View style={styles.page}>
              <Ionicons name={style.icon} size={40} color={style.color} />
              <View style={styles.fakeLines}>
                {[90, 70, 80, 55, 75].map((w, i) => (
                  <View key={i} style={[styles.fakeLine, { width: `${w}%` }]} />
                ))}
              </View>
            </View>
            <Text style={styles.pageCount}>Page 1 of {doc.pages}</Text>
          </View>
        )}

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
              onPress={() => onAction(a.label)}>
              <Ionicons
                name={a.icon}
                size={20}
                color={a.label === 'Delete' ? '#DC2626' : Colors.primary}
              />
              <Text style={[styles.actionLabel, a.label === 'Delete' && { color: '#DC2626' }]}>
                {a.label === 'Copy text' && copied ? 'Copied!' : a.label}
              </Text>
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
            <Text style={styles.extracted} selectable>
              {doc.previewText}
            </Text>
          ) : doc.status === 'processing' ? (
            <View style={styles.readingRow}>
              <ActivityIndicator color={Colors.primary} />
              <Text style={[styles.processing, { flex: 1 }]}>
                AI is reading this document. The text will appear here shortly.
              </Text>
            </View>
          ) : doc.status === 'failed' ? (
            <Text style={styles.errorText}>{doc.extractError ?? 'Reading the text did not work.'}</Text>
          ) : (
            <Text style={styles.processing}>Your document is saved. Tap the button below to read its text with AI.</Text>
          )}
          {canReadText && (
            <Pressable
              style={({ pressed }) => [styles.readButton, pressed && { opacity: 0.8 }]}
              onPress={() => readText(doc.id)}>
              <Ionicons name={doc.status === 'failed' ? 'refresh' : 'sparkles'} size={16} color={Colors.primary} />
              <Text style={styles.readButtonLabel}>{doc.status === 'failed' ? 'Try again' : 'Read text with AI'}</Text>
            </Pressable>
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

function PagePreviews({ uris }: { uris: string[] }) {
  return (
    <View style={styles.preview}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pagesRow}
        style={styles.pagesScroll}>
        {uris.map((uri, i) => (
          <View key={uri + i} style={styles.realPageWrap}>
            <Image source={{ uri }} style={styles.realPage} contentFit="contain" />
            <Text style={styles.pageCount}>
              Page {i + 1} of {uris.length}
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function PdfPreview({ doc }: { doc: ScannedDocument }) {
  const open = async () => {
    if (Platform.OS === 'web' && doc.fileUri) {
      // Browsers block opening data: links directly, so turn it into a temporary file link.
      const blob = await (await fetch(doc.fileUri)).blob();
      window.open(URL.createObjectURL(blob), '_blank');
    } else {
      comingSoon('Viewing PDFs on the phone');
    }
  };

  return (
    <View style={styles.preview}>
      <View style={[styles.page, styles.pdfPage]}>
        <Ionicons name="document-attach" size={48} color="#DB2777" />
        <Text style={styles.pdfName} numberOfLines={3}>
          {doc.fileName ?? doc.title}
        </Text>
      </View>
      <Pressable style={({ pressed }) => [styles.openPdf, pressed && { opacity: 0.8 }]} onPress={open}>
        <Ionicons name="open-outline" size={16} color={Colors.primary} />
        <Text style={styles.openPdfLabel}>Open PDF</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pagesScroll: {
    alignSelf: 'stretch',
  },
  pagesRow: {
    paddingHorizontal: 24,
    gap: 16,
  },
  realPageWrap: {
    alignItems: 'center',
    gap: 12,
  },
  realPage: {
    width: 220,
    height: 300,
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
  },
  pdfPage: {
    justifyContent: 'center',
  },
  pdfName: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text,
    textAlign: 'center',
  },
  openPdf: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  openPdfLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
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
  readingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#B91C1C',
  },
  readButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  readButtonLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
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
