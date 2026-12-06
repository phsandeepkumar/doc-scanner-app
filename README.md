# DocScan AI (front end)

A document scanner app UI built with **React Native + Expo SDK 54** and Expo Router.
This is design only: every screen uses mock data from `data/mock-documents.ts`, and buttons
that would scan, import or run AI show a "Coming soon" message.

## Screens

- **Dashboard** (`app/(tabs)/index.tsx`): scan call-to-action, quick actions, stats, recent scans.
- **History** (`app/(tabs)/history.tsx`): search, category filters, scans grouped by day.
- **Document detail** (`app/document/[id].tsx`): page preview, actions, AI-extracted text.

## Run it

Requires Node.js 20.19+ (LTS recommended).

```bash
npm install
npx expo start
```

Then scan the QR code with the **Expo Go** app (SDK 54) on your phone, or press
`a` for an Android emulator, `i` for the iOS simulator (macOS), or `w` for the web.

## Useful commands

```bash
npx tsc --noEmit   # type-check
npx expo lint      # lint
```
