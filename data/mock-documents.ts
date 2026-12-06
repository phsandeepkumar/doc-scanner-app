import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type DocumentCategory = 'Scan' | 'Photo' | 'PDF' | 'Receipt' | 'Invoice' | 'Notes' | 'ID Card' | 'Contract';

// 'saved' = a real capture/upload whose text hasn't been read yet (or the read was interrupted).
// 'processing' = AI is reading the text right now. 'failed' = reading the text didn't work (see extractError).
export type ScanStatus = 'extracted' | 'processing' | 'saved' | 'failed';

export type ScannedDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  pages: number;
  sizeKb: number;
  scannedAt: string; // ISO date
  status: ScanStatus;
  /** The text in the document (read by AI for your own documents). */
  previewText: string;
  /** Why reading the text failed, shown on the detail page when status is 'failed'. */
  extractError?: string;
  /** Images of each page (camera scans and imported photos). */
  pageUris?: string[];
  /** The original file for uploaded PDFs. */
  fileUri?: string;
  fileName?: string;
  mimeType?: string;
  /** True for the built-in example documents. */
  isSample?: boolean;
};

export const CATEGORY_STYLES: Record<DocumentCategory, { icon: IconName; color: string; bg: string }> = {
  Scan: { icon: 'scan-outline', color: '#4F46E5', bg: '#EEF2FF' },
  Photo: { icon: 'image-outline', color: '#0284C7', bg: '#F0F9FF' },
  PDF: { icon: 'document-attach-outline', color: '#DB2777', bg: '#FDF2F8' },
  Receipt: { icon: 'receipt-outline', color: '#D97706', bg: '#FFFBEB' },
  Invoice: { icon: 'document-text-outline', color: '#4F46E5', bg: '#EEF2FF' },
  Notes: { icon: 'create-outline', color: '#059669', bg: '#ECFDF5' },
  'ID Card': { icon: 'card-outline', color: '#DB2777', bg: '#FDF2F8' },
  Contract: { icon: 'briefcase-outline', color: '#0284C7', bg: '#F0F9FF' },
};

// Dates are relative to "now" so Today / Yesterday groups always have items.
const daysAgo = (days: number, hour: number, minute = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

const SAMPLE_DOCUMENTS: Omit<ScannedDocument, 'isSample'>[] = [
  {
    id: '1',
    title: 'Grocery receipt - FreshMart',
    category: 'Receipt',
    pages: 1,
    sizeKb: 420,
    scannedAt: daysAgo(0, 10, 24),
    status: 'extracted',
    previewText:
      'FRESHMART SUPERSTORE\nOrganic milk 1L ........ $3.49\nWhole wheat bread ...... $2.99\nAvocados (3) ........... $4.50\nTOTAL .................. $10.98',
  },
  {
    id: '2',
    title: 'Client invoice #1042',
    category: 'Invoice',
    pages: 2,
    sizeKb: 860,
    scannedAt: daysAgo(0, 8, 5),
    status: 'processing',
    previewText: 'INVOICE #1042\nBill to: Acme Corp\nDesign services (40 hrs) ... $3,200.00\nDue date: 30 days from issue',
  },
  {
    id: '3',
    title: 'Lecture notes - Chapter 4',
    category: 'Notes',
    pages: 5,
    sizeKb: 2310,
    scannedAt: daysAgo(1, 16, 40),
    status: 'extracted',
    previewText:
      'Chapter 4: Neural Networks\n- A perceptron takes weighted inputs\n- Activation functions add non-linearity\n- Backpropagation updates the weights',
  },
  {
    id: '4',
    title: 'Driver license',
    category: 'ID Card',
    pages: 2,
    sizeKb: 640,
    scannedAt: daysAgo(1, 9, 12),
    status: 'extracted',
    previewText: 'DRIVER LICENSE\nName: J. SAMPLE\nClass: C\nExpires: 08/2031',
  },
  {
    id: '5',
    title: 'Apartment lease agreement',
    category: 'Contract',
    pages: 12,
    sizeKb: 5120,
    scannedAt: daysAgo(4, 14, 0),
    status: 'extracted',
    previewText:
      'RESIDENTIAL LEASE AGREEMENT\nThis agreement is made between the Landlord and the Tenant for the premises located at...',
  },
  {
    id: '6',
    title: 'Coffee shop receipt',
    category: 'Receipt',
    pages: 1,
    sizeKb: 210,
    scannedAt: daysAgo(6, 7, 45),
    status: 'extracted',
    previewText: 'BEAN THERE CAFE\nFlat white ......... $4.20\nCroissant .......... $3.10\nTOTAL .............. $7.30',
  },
  {
    id: '7',
    title: 'Electricity bill - November',
    category: 'Invoice',
    pages: 3,
    sizeKb: 1180,
    scannedAt: daysAgo(9, 19, 30),
    status: 'extracted',
    previewText: 'CITY POWER & LIGHT\nBilling period: Nov 1 - Nov 30\nUsage: 412 kWh\nAmount due: $68.21',
  },
];

// Example documents shown alongside your own scans so the app never looks empty.
export const MOCK_DOCUMENTS: ScannedDocument[] = SAMPLE_DOCUMENTS.map((d) => ({ ...d, isSample: true }));

export const CATEGORIES: ('All' | DocumentCategory)[] = [
  'All',
  'Scan',
  'Photo',
  'PDF',
  'Receipt',
  'Invoice',
  'Notes',
  'ID Card',
  'Contract',
];

export function formatSize(kb: number) {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function dayLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOf(today) - startOf(date)) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return 'This week';
  return 'Earlier';
}
