import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDocFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { STARTER_DEALS } from '../data/starterDeals';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  AffiliateSettings,
  ContactMessage,
  DealCategory,
  DealItem,
  PricingMode,
  StorePlatform,
} from '../types/deal';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function subscribePublicDeals(
  onData: (deals: DealItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const dealsPath = 'deals';
  const q = query(collection(db, dealsPath), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: DealItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          brand: String(d.brand ?? ''),
          store: (d.store === 'Flipkart' ? 'Flipkart' : 'Amazon') as StorePlatform,
          category: (d.category ?? 'Electronics') as DealCategory,
          highlight: String(d.highlight ?? ''),
          description: String(d.description ?? ''),
          imageUrl: String(d.imageUrl ?? ''),
          pricingMode: (d.pricingMode === 'live_check' ? 'live_check' : 'verified') as PricingMode,
          dealPrice: typeof d.dealPrice === 'number' ? d.dealPrice : undefined,
          mrp: typeof d.mrp === 'number' ? d.mrp : undefined,
          affiliateUrl: String(d.affiliateUrl ?? ''),
          isBestDeal: Boolean(d.isBestDeal),
          isLatest: Boolean(d.isLatest),
          isTrending: Boolean(d.isTrending),
          lastChecked: String(d.lastChecked ?? 'Dec 2026'),
          createdBy: typeof d.createdBy === 'string' ? d.createdBy : undefined,
          createdAt: timestampToIso(d.createdAt),
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      else handleFirestoreError(error, OperationType.LIST, dealsPath);
    }
  );
}

export function subscribePublicSettings(
  onData: (settings: AffiliateSettings) => void
): () => void {
  const settingsPath = 'settings/affiliate';
  return onSnapshot(
    doc(db, 'settings', 'affiliate'),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData({ amazonTag: '', flipkartAffId: '', catalogInitialized: false });
        return;
      }
      const d = docSnap.data();
      onData({
        amazonTag: typeof d.amazonTag === 'string' ? d.amazonTag : '',
        flipkartAffId: typeof d.flipkartAffId === 'string' ? d.flipkartAffId : '',
        catalogInitialized: Boolean(d.catalogInitialized),
      });
    },
    (error) => {
      console.warn('Settings read warning:', error);
      onData({ amazonTag: '', flipkartAffId: '', catalogInitialized: false });
    }
  );
}

export async function submitPublicInquiry(
  payload: Omit<ContactMessage, 'id' | 'createdAt' | 'resolved'>
): Promise<void> {
  const inquiryId = `inq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      name: clampString(payload.name, 100),
      email: clampString(payload.email, 160),
      topic: payload.topic,
      message: clampString(payload.message, 2000),
      resolved: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function verifyAdminAccess(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'admin_gate', 'status'));
    return true;
  } catch {
    return false;
  }
}

export function subscribeAdminInquiries(
  onData: (messages: ContactMessage[]) => void
): () => void {
  const path = 'inquiries';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ContactMessage[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          email: String(d.email ?? ''),
          topic: d.topic as ContactMessage['topic'],
          message: String(d.message ?? ''),
          resolved: Boolean(d.resolved),
          createdAt: timestampToIso(d.createdAt),
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export interface DealInputPayload {
  id?: string;
  title: string;
  brand: string;
  store: StorePlatform;
  category: DealCategory;
  highlight: string;
  description: string;
  imageUrl: string;
  pricingMode: PricingMode;
  dealPrice?: number;
  mrp?: number;
  affiliateUrl: string;
  isBestDeal: boolean;
  isLatest: boolean;
  isTrending: boolean;
  lastChecked: string;
}

export async function saveDealToFirestore(
  payload: DealInputPayload,
  adminUid: string
): Promise<void> {
  const dealId = payload.id || `deal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `deals/${dealId}`;

  const baseFields: Record<string, unknown> = {
    title: clampString(payload.title, 180),
    brand: clampString(payload.brand, 80),
    store: payload.store,
    category: payload.category,
    highlight: clampString(payload.highlight, 200),
    description: clampString(payload.description, 1200),
    imageUrl: clampString(payload.imageUrl, 250000),
    pricingMode: payload.pricingMode,
    affiliateUrl: clampString(payload.affiliateUrl, 1000),
    isBestDeal: Boolean(payload.isBestDeal),
    isLatest: Boolean(payload.isLatest),
    isTrending: Boolean(payload.isTrending),
    lastChecked: clampString(payload.lastChecked || 'Dec 2026', 40),
    updatedAt: serverTimestamp(),
  };

  try {
    if (payload.id) {
      if (payload.pricingMode === 'verified' && payload.dealPrice && payload.dealPrice > 0) {
        baseFields.dealPrice = payload.dealPrice;
        if (payload.mrp && payload.mrp >= payload.dealPrice) {
          baseFields.mrp = payload.mrp;
        } else {
          baseFields.mrp = deleteField();
        }
      } else {
        baseFields.dealPrice = deleteField();
        baseFields.mrp = deleteField();
      }
      await updateDoc(doc(db, 'deals', dealId), baseFields);
    } else {
      if (payload.pricingMode === 'verified' && payload.dealPrice && payload.dealPrice > 0) {
        baseFields.dealPrice = payload.dealPrice;
        if (payload.mrp && payload.mrp >= payload.dealPrice) {
          baseFields.mrp = payload.mrp;
        }
      }
      baseFields.createdBy = adminUid;
      baseFields.createdAt = serverTimestamp();
      await setDoc(doc(db, 'deals', dealId), baseFields);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      payload.id ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function toggleDealFlagInFirestore(
  dealId: string,
  field: 'isBestDeal' | 'isLatest' | 'isTrending',
  nextValue: boolean
): Promise<void> {
  const path = `deals/${dealId}`;
  try {
    await updateDoc(doc(db, 'deals', dealId), {
      [field]: nextValue,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDealFromFirestore(dealId: string): Promise<void> {
  const path = `deals/${dealId}`;
  try {
    await deleteDoc(doc(db, 'deals', dealId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterDealsToFirestore(
  adminUid: string,
  existingDealIds: Set<string>,
  currentSettings: AffiliateSettings
): Promise<number> {
  const batch = writeBatch(db);
  let addedCount = 0;

  for (const deal of STARTER_DEALS) {
    if (existingDealIds.has(deal.id)) continue;
    const ref = doc(db, 'deals', deal.id);
    const docData: Record<string, unknown> = {
      title: clampString(deal.title, 180),
      brand: clampString(deal.brand, 80),
      store: deal.store,
      category: deal.category,
      highlight: clampString(deal.highlight, 200),
      description: clampString(deal.description, 1200),
      imageUrl: clampString(deal.imageUrl, 250000),
      pricingMode: deal.pricingMode,
      affiliateUrl: clampString(deal.affiliateUrl, 1000),
      isBestDeal: deal.isBestDeal,
      isLatest: Boolean(deal.isLatest),
      isTrending: deal.isTrending,
      lastChecked: clampString(deal.lastChecked, 40),
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (deal.pricingMode === 'verified' && deal.dealPrice) {
      docData.dealPrice = deal.dealPrice;
      if (deal.mrp && deal.mrp >= deal.dealPrice) {
        docData.mrp = deal.mrp;
      }
    }
    batch.set(ref, docData);
    addedCount += 1;
  }

  batch.set(doc(db, 'settings', 'affiliate'), {
    amazonTag: clampString(currentSettings.amazonTag || '', 80),
    flipkartAffId: clampString(currentSettings.flipkartAffId || '', 80),
    catalogInitialized: true,
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return addedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'deals');
  }
}

export async function saveAffiliateSettingsToFirestore(
  settings: AffiliateSettings,
  adminUid: string
): Promise<void> {
  const path = 'settings/affiliate';
  try {
    await setDoc(doc(db, 'settings', 'affiliate'), {
      amazonTag: clampString(settings.amazonTag, 80),
      flipkartAffId: clampString(settings.flipkartAffId, 80),
      catalogInitialized: true,
      updatedBy: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateInquiryResolvedInFirestore(
  inquiryId: string,
  resolved: boolean
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      resolved,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryFromFirestore(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image format.'));
    el.src = dataUrl;
  });

  const maxWidth = 800;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.round(img.width * scale);
  const height = Math.round(img.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image processing is not supported in this browser.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.82;
  let output = canvas.toDataURL('image/jpeg', quality);
  while (output.length > 220000 && quality > 0.4) {
    quality -= 0.12;
    output = canvas.toDataURL('image/jpeg', quality);
  }

  if (output.length > 245000) {
    throw new Error('Image is still too large after compression. Please choose a smaller image.');
  }
  return output;
}
