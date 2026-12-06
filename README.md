# DocScan AI

A document scanner app built with **React Native + Expo SDK 54** and Expo Router.

You can scan documents with the camera and import photos or PDFs. Everything you add is saved on
your device and shows up on the Dashboard and in History. As soon as you add a document, the app
reads its text with AI (Claude) and shows it on the document's page, where you can copy it. The
example documents (mock data in `data/mock-documents.ts`) are built in and are not sent to the AI.

## What works

| Feature | Phone (Expo Go) | Web browser |
| --- | --- | --- |
| **Scan a document** (camera, one or more pages) | Yes, uses the back camera | Yes, uses your webcam (on `localhost` or `https` only) |
| **Scan ID** (camera with a card-shaped frame) | Yes | Yes |
| **Import photo** (one or more images) | Yes, from your photo gallery | Yes, opens a file picker |
| **Import PDF** | Yes, from Files / Downloads | Yes, opens a file picker |
| **Read text with AI** (photos, scans and PDFs) | Yes, while `npx expo start` runs on your computer | Yes |
| **Copy text** | Yes | Yes |
| Search History by the text inside documents | Yes | Yes |
| Open an imported PDF | Not yet (shows "Coming soon") | Yes, opens in a new tab |
| Delete your own documents | Yes | Yes |
| Saved after closing the app | Yes, files are kept in the app's storage | Yes, kept in the browser's local storage (limited to about 5 MB, so a few photos) |

The first time you scan, the app asks for camera permission. If you said no, the scan screen shows a
button to open your settings.

## Set up AI text reading (one time)

The app uses Claude, Anthropic's AI, to read text. That needs an Anthropic API key, which is like a
password for your Anthropic account. Using it costs a small amount per page, billed to that account.

1. Sign in or create an account at [platform.claude.com](https://platform.claude.com), add some
   credits under **Billing**, then create a key under **Settings > API keys**.
2. In the project folder, make a copy of the file `.env.example` and name the copy `.env.local`.
3. Open `.env.local` and paste your key after the `=` sign, like this:
   `ANTHROPIC_API_KEY=sk-ant-...`
4. Save the file and restart `npx expo start` (press `Ctrl+C`, then run it again).

`.env.local` stays on your computer and is never uploaded to GitHub. The key is only used by the
small server part of the app (`app/api/extract-text+api.ts`), which runs inside `npx expo start`.
The app on your phone or in the browser sends pages to that server, so the key is never inside the
app itself. If the key is missing or wrong, the document's page says so and shows **Try again**.

## Screens

- **Dashboard** (`app/(tabs)/index.tsx`): scan button, quick actions (import photo, import PDF, scan ID), stats, recent scans.
- **Scanner** (`app/scan.tsx`): camera with a frame guide, capture several pages, then tap **Done**.
- **History** (`app/(tabs)/history.tsx`): search, category filters, scans grouped by day.
- **Document detail** (`app/document/[id].tsx`): page images or PDF, actions, extracted text.

Saving lives in `data/documents-store.tsx` (list of documents) and `data/file-storage.ts` (copies
files into the app's storage). Importing lives in `data/import-documents.ts`. Reading text lives in
`data/extract-text.ts` (prepares the pages in the app) and `app/api/extract-text+api.ts` (the server
part that calls Claude, model `claude-opus-5-5`).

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
