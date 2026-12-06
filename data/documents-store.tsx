import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ExtractError, extractDocumentText } from './extract-text';
import { deleteStoredFiles } from './file-storage';
import { MOCK_DOCUMENTS, type ScannedDocument } from './mock-documents';

// Where the list of your own documents is saved on the device (or in the browser).
const STORAGE_KEY = 'docscan.documents.v1';

type DocumentsContextValue = {
  /** Your own documents first (newest at the top), then the example documents. */
  documents: ScannedDocument[];
  /** Only the documents you scanned or uploaded. */
  userDocuments: ScannedDocument[];
  loaded: boolean;
  /** Saves a new document and starts reading its text with AI in the background. */
  addDocument: (doc: ScannedDocument) => Promise<void>;
  /** Reads (or re-reads) a document's text with AI. */
  readText: (id: string) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  getDocument: (id: string) => ScannedDocument | undefined;
};

const DocumentsContext = createContext<DocumentsContextValue | null>(null);

export function DocumentsProvider({ children }: { children: ReactNode }) {
  const [userDocuments, setUserDocuments] = useState<ScannedDocument[]>([]);
  const [loaded, setLoaded] = useState(false);
  // Always holds the latest list, so background updates (like AI text arriving) never
  // overwrite each other with an old copy of the list.
  const docsRef = useRef<ScannedDocument[]>([]);

  // Load saved documents once when the app starts.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const docs: ScannedDocument[] = JSON.parse(raw);
        // If the app was closed while AI was reading a document, that read was lost.
        const restored = docs.map((d) => (d.status === 'processing' ? { ...d, status: 'saved' as const } : d));
        docsRef.current = restored;
        setUserDocuments(restored);
      })
      .catch((error) => console.warn('Could not load saved documents', error))
      .finally(() => setLoaded(true));
  }, []);

  const save = useCallback(async (docs: ScannedDocument[]) => {
    docsRef.current = docs;
    setUserDocuments(docs);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    } catch (error) {
      // Most likely the browser's storage is full (web keeps images inside local storage).
      console.warn('Could not save documents', error);
      throw new Error('There is not enough storage space to keep this document after a restart.');
    }
  }, []);

  /** Changes one document. Does nothing if it has been deleted in the meantime. */
  const update = useCallback(
    async (id: string, changes: Partial<ScannedDocument>) => {
      if (!docsRef.current.some((d) => d.id === id)) return;
      await save(docsRef.current.map((d) => (d.id === id ? { ...d, ...changes } : d)));
    },
    [save],
  );

  const readText = useCallback(
    async (id: string) => {
      const doc = docsRef.current.find((d) => d.id === id);
      if (!doc || doc.status === 'processing') return;
      try {
        await update(id, { status: 'processing', extractError: undefined });
        const result = await extractDocumentText(doc);
        if (result.noText) {
          await update(id, { status: 'failed', previewText: '', extractError: 'No readable text was found in this document.' });
        } else {
          await update(id, { status: 'extracted', previewText: result.text, extractError: undefined });
        }
      } catch (error) {
        console.warn('Reading text failed', error);
        const message =
          error instanceof ExtractError ? error.message : 'Something went wrong while reading the text. Please try again.';
        await update(id, { status: 'failed', extractError: message }).catch(() => {});
      }
    },
    [update],
  );

  const addDocument = useCallback(
    async (doc: ScannedDocument) => {
      await save([doc, ...docsRef.current]);
      // Start reading the text right away, without making the person wait for it.
      readText(doc.id);
    },
    [save, readText],
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      const doc = docsRef.current.find((d) => d.id === id);
      if (!doc) return;
      deleteStoredFiles([...(doc.pageUris ?? []), ...(doc.fileUri ? [doc.fileUri] : [])]);
      await save(docsRef.current.filter((d) => d.id !== id));
    },
    [save],
  );

  const value = useMemo<DocumentsContextValue>(() => {
    const documents = [...userDocuments, ...MOCK_DOCUMENTS];
    return {
      documents,
      userDocuments,
      loaded,
      addDocument,
      readText,
      deleteDocument,
      getDocument: (id) => documents.find((d) => d.id === id),
    };
  }, [userDocuments, loaded, addDocument, readText, deleteDocument]);

  return <DocumentsContext.Provider value={value}>{children}</DocumentsContext.Provider>;
}

export function useDocuments() {
  const ctx = useContext(DocumentsContext);
  if (!ctx) throw new Error('useDocuments must be used inside <DocumentsProvider>');
  return ctx;
}

export function newDocumentId() {
  return `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
