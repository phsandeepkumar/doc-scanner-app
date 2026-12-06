# DocScan AI

A document scanner app built with **React Native + Expo SDK 54** and Expo Router.

You can scan documents with the camera and import photos or PDFs. Everything you add is saved on
your device and shows up on the Dashboard and in History. Reading text with AI is not built yet:
new documents show a "Saved" badge, and the example documents (mock data in
`data/mock-documents.ts`) show what the AI results will look like.

## What works

| Feature | Phone (Expo Go) | Web browser |
| --- | --- | --- |
| **Scan a document** (camera, one or more pages) | Yes, uses the back camera | Yes, uses your webcam (on `localhost` or `https` only) |
| **Scan ID** (camera with a card-shaped frame) | Yes | Yes |
| **Import photo** (one or more images) | Yes, from your photo gallery | Yes, opens a file picker |
| **Import PDF** | Yes, from Files / Downloads | Yes, opens a file picker |
| Open an imported PDF | Not yet (shows "Coming soon") | Yes, opens in a new tab |
| Delete your own documents | Yes | Yes |
| Saved after closing the app | Yes, files are kept in the app's storage | Yes, kept in the browser's local storage (limited to about 5 MB, so a few photos) |

The first time you scan, the app asks for camera permission. If you said no, the scan screen shows a
button to open your settings.

## Screens

- **Dashboard** (`app/(tabs)/index.tsx`): scan button, quick actions (import photo, import PDF, scan ID), stats, recent scans.
- **Scanner** (`app/scan.tsx`): camera with a frame guide, capture several pages, then tap **Done**.
- **History** (`app/(tabs)/history.tsx`): search, category filters, scans grouped by day.
- **Document detail** (`app/document/[id].tsx`): page images or PDF, actions, extracted text.

Saving lives in `data/documents-store.tsx` (list of documents) and `data/file-storage.ts` (copies
files into the app's storage). Importing lives in `data/import-documents.ts`.

## Run it

Requires Node.js 20.19+ (LTS recommended).

```bash
npm install
npx expo start
```

- **On your phone:** install **Expo Go** (SDK 54) from the App Store or Play Store, then scan the QR
  code shown in the terminal (iPhone: use the Camera app; Android: use the scanner inside Expo Go).
  Your phone and computer must be on the same Wi-Fi.
- **In the browser:** press `w` in the terminal. Allow camera access when the browser asks.

## Useful commands

```bash
npx tsc --noEmit   # type-check
npx expo lint      # lint
```
