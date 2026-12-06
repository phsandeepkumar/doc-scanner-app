import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

import { newDocumentId } from './documents-store';
import { persistFile, storedFileSize } from './file-storage';
import { formatDate, formatTime, type DocumentCategory, type ScannedDocument } from './mock-documents';

/** Shows a simple message box on both phone and web. */
export function showMessage(title: string, message: string) {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

function defaultTitle(prefix: string) {
  const now = new Date().toISOString();
  return `${prefix} ${formatDate(now)}, ${formatTime(now)}`;
}

/** Turns one or more page images into a saved document. */
export async function buildImageDocument(
  images: { uri: string; fileName?: string | null }[],
  options: { category: DocumentCategory; titlePrefix: string },
): Promise<ScannedDocument> {
  const pageUris = await Promise.all(
    images.map((img, i) => persistFile(img.uri, img.fileName ?? `page-${i + 1}.jpg`)),
  );
  const totalBytes = pageUris.reduce((sum, uri) => sum + storedFileSize(uri), 0);

  return {
    id: newDocumentId(),
    title: defaultTitle(options.titlePrefix),
    category: options.category,
    pages: pageUris.length,
    sizeKb: Math.max(1, Math.round(totalBytes / 1024)),
    scannedAt: new Date().toISOString(),
    status: 'saved',
    previewText: '',
    pageUris,
    mimeType: 'image/jpeg',
  };
}

/**
 * Lets the person choose one or more photos from their gallery (phone) or
 * computer (web). Returns null if they cancel.
 */
export async function importPhotos(): Promise<ScannedDocument | null> {
  // The system photo picker doesn't need a permission prompt: the person only
  // shares the photos they pick.
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: 20,
    quality: 0.8,
  });
  if (result.canceled || result.assets.length === 0) return null;

  return buildImageDocument(result.assets, { category: 'Photo', titlePrefix: 'Photo import' });
}

/** Lets the person choose a PDF file. Returns null if they cancel. */
export async function importPdf(): Promise<ScannedDocument | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'application/pdf',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  const fileUri = await persistFile(asset.uri, asset.name);

  return {
    id: newDocumentId(),
    title: asset.name.replace(/\.pdf$/i, ''),
    category: 'PDF',
    pages: 1, // We can't count PDF pages without a PDF library; shown as 1 for now.
    sizeKb: Math.max(1, Math.round((asset.size ?? storedFileSize(fileUri)) / 1024)),
    scannedAt: new Date().toISOString(),
    status: 'saved',
    previewText: '',
    fileUri,
    fileName: asset.name,
    mimeType: asset.mimeType ?? 'application/pdf',
  };
}
