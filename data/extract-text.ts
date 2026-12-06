import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';

import type { ScannedDocument } from './mock-documents';

/** Longest side, in pixels, of page images sent to the AI. Bigger photos are scaled down first. */
const MAX_IMAGE_SIDE = 2000;

export type ExtractResult = { text: string; noText?: boolean; truncated?: boolean };

/** An error with a message that is safe to show to the person using the app. */
export class ExtractError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

/**
 * Reads the text in a saved document with AI.
 *
 * The app never talks to the AI service directly. It sends the pages to the app's
 * own server endpoint (`app/api/extract-text+api.ts`), which holds the API key.
 * In development that server is the computer running `npx expo start`, for both
 * the browser and Expo Go on the phone.
 */
export async function extractDocumentText(doc: ScannedDocument): Promise<ExtractResult> {
  const pages = await preparePages(doc);

  let response: Response;
  try {
    response = await fetch('/api/extract-text', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pages }),
    });
  } catch {
    throw new ExtractError(
      'Could not reach the text reader. Make sure "npx expo start" is still running on your computer and your phone is on the same Wi-Fi.',
      'network',
    );
  }

  let body: any = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON: most likely the server isn't set up for API routes.
  }

  if (!response.ok || !body) {
    throw new ExtractError(
      body?.error ?? `The text reader is not available (error ${response.status}). Restart "npx expo start" and try again.`,
      body?.code ?? 'server_error',
    );
  }

  return { text: body.text ?? '', noText: body.noText, truncated: body.truncated };
}

type PagePayload = { mediaType: string; data: string };

async function preparePages(doc: ScannedDocument): Promise<PagePayload[]> {
  if (doc.fileUri) {
    return [{ mediaType: 'application/pdf', data: await readBase64(doc.fileUri) }];
  }
  const uris = doc.pageUris ?? [];
  if (uris.length === 0) throw new ExtractError('This document has no pages to read.', 'no_pages');
  return Promise.all(uris.map(prepareImage));
}

/** Scales a page image down (if it is very large) and returns it as JPEG base64. */
async function prepareImage(uri: string): Promise<PagePayload> {
  try {
    const context = ImageManipulator.manipulate(uri);
    let image = await context.renderAsync();
    const longest = Math.max(image.width, image.height);
    if (longest > MAX_IMAGE_SIDE) {
      const scale = MAX_IMAGE_SIDE / longest;
      context.resize({ width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
      image = await context.renderAsync();
    }
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85, base64: true });
    if (saved.base64) return { mediaType: 'image/jpeg', data: stripDataUrlPrefix(saved.base64) };
  } catch (error) {
    console.warn('Could not resize page image, sending the original', error);
  }
  return { mediaType: mediaTypeOf(uri), data: await readBase64(uri) };
}

async function readBase64(uri: string): Promise<string> {
  if (uri.startsWith('data:')) return stripDataUrlPrefix(uri);
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    return stripDataUrlPrefix(dataUrl);
  }
  try {
    return await new File(uri).base64();
  } catch {
    throw new ExtractError('The saved file could not be opened. It may have been deleted.', 'file_missing');
  }
}

function stripDataUrlPrefix(value: string) {
  const comma = value.indexOf(',');
  return value.startsWith('data:') && comma >= 0 ? value.slice(comma + 1) : value;
}

function mediaTypeOf(uri: string) {
  const match = /^data:([^;,]+)/.exec(uri);
  if (match) return match[1];
  const lower = uri.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}
