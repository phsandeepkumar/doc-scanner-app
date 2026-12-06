import Ionicons from '@expo/vector-icons/Ionicons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Radius } from '@/constants/theme';
import { useDocuments } from '@/data/documents-store';
import { buildImageDocument, showMessage } from '@/data/import-documents';

type Page = { uri: string; width: number; height: number };

export default function ScanScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isIdScan = mode === 'id';

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pages, setPages] = useState<Page[]>([]);
  const [area, setArea] = useState({ width: 0, height: 0 });
  const { addDocument } = useDocuments();

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  // 1. Permission still loading.
  if (!permission) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color="#FFFFFF" />
      </View>
    );
  }

  // 2. Camera permission not granted yet: explain and ask.
  if (!permission.granted) {
    const blocked = !permission.canAskAgain;
    return (
      <SafeAreaView style={[styles.permissionScreen]}>
        <Pressable style={styles.permissionClose} onPress={close} hitSlop={12}>
          <Ionicons name="close" size={26} color={Colors.text} />
        </Pressable>
        <View style={styles.permissionBody}>
          <View style={styles.permissionIcon}>
            <Ionicons name="camera" size={36} color={Colors.primary} />
          </View>
          <Text style={styles.permissionTitle}>Allow camera access</Text>
          <Text style={styles.permissionText}>
            DocScan AI uses your camera to take pictures of your documents. Photos stay on this device.
          </Text>
          <Pressable
            style={({ pressed }) => [styles.permissionButton, pressed && { opacity: 0.85 }]}
            onPress={() => (blocked && Platform.OS !== 'web' ? Linking.openSettings() : requestPermission())}>
            <Text style={styles.permissionButtonLabel}>{blocked ? 'Open settings' : 'Allow camera'}</Text>
          </Pressable>
          {blocked && (
            <Text style={styles.permissionHint}>
              {Platform.OS === 'web'
                ? 'Camera access is blocked for this site. Allow it from the camera icon in your browser’s address bar, then reload.'
                : 'Camera access was turned off. Turn it on for this app in your phone’s settings.'}
            </Text>
          )}
        </View>
      </SafeAreaView>
    );
  }

  // 3. Camera is available.
  const takePicture = async () => {
    if (!cameraRef.current || !ready || capturing) return;
    setCapturing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (photo) setPages((prev) => [...prev, { uri: photo.uri, width: photo.width, height: photo.height }]);
    } catch (error) {
      console.warn('Could not take picture', error);
      showMessage('Could not take picture', 'Something went wrong with the camera. Please try again.');
    } finally {
      setCapturing(false);
    }
  };

  const removePage = (index: number) => setPages((prev) => prev.filter((_, i) => i !== index));

  const finish = async () => {
    if (pages.length === 0 || saving) return;
    setSaving(true);
    try {
      const doc = await buildImageDocument(
        pages.map((p, i) => ({ uri: p.uri, fileName: `scan-page-${i + 1}.jpg` })),
        isIdScan ? { category: 'ID Card', titlePrefix: 'ID scan' } : { category: 'Scan', titlePrefix: 'Scan' },
      );
      await addDocument(doc);
      router.replace({ pathname: '/document/[id]', params: { id: doc.id } });
    } catch (error) {
      console.warn('Could not save scan', error);
      showMessage('Could not save scan', error instanceof Error ? error.message : 'Please try again.');
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        onCameraReady={() => setReady(true)}
        onMountError={(e) => showMessage('Camera unavailable', e.message)}
      />

      <SafeAreaView style={styles.overlay} pointerEvents="box-none">
        {/* Top bar */}
        <View style={styles.topBar}>
          <Pressable style={styles.roundButton} onPress={close} hitSlop={8}>
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.topTitle}>{isIdScan ? 'Scan ID card' : 'Scan document'}</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Frame guide */}
        <View
          style={styles.frameArea}
          pointerEvents="none"
          onLayout={(e) => setArea({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
          <View style={frameSize(area, isIdScan ? ID_RATIO : PAGE_RATIO)}>
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />
          </View>
          <Text style={styles.hint}>
            {pages.length === 0
              ? 'Fit the page inside the frame and hold steady'
              : `${pages.length} ${pages.length === 1 ? 'page' : 'pages'} captured. Add another or tap Done.`}
          </Text>
        </View>

        {/* Captured pages */}
        {pages.length > 0 && (
          <ScrollView
            horizontal
            style={styles.thumbsScroll}
            contentContainerStyle={styles.thumbs}
            showsHorizontalScrollIndicator={false}>
            {pages.map((p, i) => (
              <View key={p.uri + i} style={styles.thumbWrap}>
                <Image source={{ uri: p.uri }} style={styles.thumb} contentFit="cover" />
                <Pressable style={styles.thumbRemove} onPress={() => removePage(i)} hitSlop={6}>
                  <Ionicons name="close" size={12} color="#FFFFFF" />
                </Pressable>
                <Text style={styles.thumbLabel}>{i + 1}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Bottom controls */}
        <View style={styles.controls}>
          <View style={styles.sideSlot} />
          <Pressable
            accessibilityLabel="Take picture"
            style={({ pressed }) => [styles.shutter, (pressed || capturing) && { transform: [{ scale: 0.92 }] }]}
            onPress={takePicture}
            disabled={!ready || capturing || saving}>
            <View style={[styles.shutterInner, !ready && { opacity: 0.4 }]} />
          </Pressable>
          <View style={styles.sideSlot}>
            {pages.length > 0 && (
              <Pressable
                style={({ pressed }) => [styles.doneButton, pressed && { opacity: 0.85 }]}
                onPress={finish}
                disabled={saving}>
                {saving ? (
                  <ActivityIndicator color={Colors.primary} size="small" />
                ) : (
                  <Text style={styles.doneLabel}>Done</Text>
                )}
              </Pressable>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}

const CORNER = 28;
const PAGE_RATIO = 1 / 1.35; // portrait sheet of paper
const ID_RATIO = 1.586; // credit-card shape

// Largest frame of the given shape that fits the free space above the controls.
function frameSize(area: { width: number; height: number }, ratio: number) {
  const maxWidth = Math.min(area.width - 64, 360);
  const maxHeight = area.height - 70; // leave room for the hint text
  if (maxWidth <= 0 || maxHeight <= 0) return { width: 0, height: 0 };
  const width = Math.min(maxWidth, maxHeight * ratio);
  return { width, height: width / ratio };
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  frameArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  corner: {
    position: 'absolute',
    width: CORNER,
    height: CORNER,
    borderColor: '#FFFFFF',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 12 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 12 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 12 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 12 },
  hint: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  thumbsScroll: {
    flexGrow: 0,
  },
  thumbs: {
    paddingHorizontal: 16,
    gap: 10,
    paddingBottom: 12,
  },
  thumbWrap: {
    width: 54,
    height: 72,
  },
  thumb: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.sm,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  thumbRemove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbLabel: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 5,
    borderRadius: 4,
    overflow: 'hidden',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 24,
    paddingTop: 8,
  },
  sideSlot: {
    width: 80,
    alignItems: 'center',
  },
  shutter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
  },
  doneButton: {
    minWidth: 72,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  doneLabel: {
    color: Colors.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  permissionScreen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  permissionClose: {
    alignSelf: 'flex-start',
    padding: 16,
  },
  permissionBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  permissionIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  permissionText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.textMuted,
    textAlign: 'center',
  },
  permissionButton: {
    marginTop: 12,
    backgroundColor: Colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: Radius.md,
  },
  permissionButtonLabel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  permissionHint: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});
