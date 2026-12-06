import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Copies a captured or picked file somewhere it will survive app restarts and
 * returns the new URI.
 *
 * - Phone (Expo Go / app): the camera and pickers put files in a temporary cache
 *   folder that the system can clear, so we copy them into the app's own
 *   "documents" folder.
 * - Web: browsers only give us a temporary `blob:` link, so we turn the file into
 *   a `data:` URL that can be saved in the browser's local storage.
 */
export async function persistFile(uri: string, fileName: string): Promise<string> {
  if (Platform.OS === 'web') {
    return toDataUrl(uri);
  }

  try {
    const folder = new Directory(Paths.document, 'scans');
    if (!folder.exists) folder.create({ intermediates: true });

    const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const target = new File(folder, `${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName}`);
    new File(uri).copy(target);
    return target.uri;
  } catch (error) {
    // If copying fails for any reason, keep using the original file.
    console.warn('Could not copy file into app storage', error);
    return uri;
  }
}

/** Size of a stored file in bytes (0 if unknown). */
export function storedFileSize(uri: string): number {
  if (uri.startsWith('data:')) {
    const base64 = uri.slice(uri.indexOf(',') + 1);
    return Math.round((base64.length * 3) / 4);
  }
  if (Platform.OS === 'web') return 0;
  try {
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}

/** Deletes files that `persistFile` saved. Ignores anything it can't delete. */
export function deleteStoredFiles(uris: string[]) {
  if (Platform.OS === 'web') return;
  for (const uri of uris) {
    try {
      if (!uri.startsWith('file:')) continue;
      const file = new File(uri);
      if (file.exists) file.delete();
    } catch {
      // Nothing to do: the file may already be gone.
    }
  }
}

async function toDataUrl(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return uri;
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
