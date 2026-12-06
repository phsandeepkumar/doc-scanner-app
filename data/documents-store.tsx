import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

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
  addDocument: (doc: ScannedDocument) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  getDocument: (id: string) => ScannedDocument | undefined;
};

const DocumentsContext = createContext<DocumentsContextValue | null>(null);

export function DocumentsProvider({ children }: { children: ReactNode }) {
  const [userDocuments, setUserDocuments] = useState<ScannedDocument[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Load saved documents once when the app starts.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setUserDocuments(JSON.parse(raw));
      })
      .catch((error) => console.warn('Could not load saved documents', error))
      .finally(() => setLoaded(true));
  }, []);

  const save = useCallback(async (docs: ScannedDocument[]) => {
    setUserDocuments(docs);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(docs));
    } catch (error) {
      // Most likely the browser's storage is full (web keeps images inside local storage).
      console.warn('Could not save documents', error);
      throw new Error('There is not enough storage space to keep this document after a restart.');
    }
  }, []);

  const addDocument = useCallback(
    async (doc: ScannedDocument) => {
      await save([doc, ...userDocuments]);
    },
    [save, userDocuments],
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      const doc = userDocuments.find((d) => d.id === id);
      if (!doc) return;
      deleteStoredFiles([...(doc.pageUris ?? []), ...(doc.fileUri ? [doc.fileUri] : [])]);
      await save(userDocuments.filter((d) => d.id !== id));
    },
    [save, userDocuments],
  );

  const value = useMemo<DocumentsContextValue>(() => {
    const documents = [...userDocuments, ...MOCK_DOCUMENTS];
    return {
      documents,
      userDocuments,
      loaded,
      addDocument,
      deleteDocument,
      getDocument: (id) => documents.find((d) => d.id === id),
    };
  }, [userDocuments, loaded, addDocument, deleteDocument]);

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
