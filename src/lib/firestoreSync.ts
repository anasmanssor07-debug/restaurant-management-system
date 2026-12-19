import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  onSnapshot,
  deleteDoc,
  query,
  where
} from 'firebase/firestore';
import { db } from './firebase';
import { RestaurantAccount } from '../types';
import { INITIAL_RESTAURANT_ACCOUNTS } from '../data/restaurantAccounts';

const ESTABLISHMENTS_COLLECTION = 'establishments';
const RESTAURANT_DATA_COLLECTION = 'restaurant_data';

const LEGACY_IDS = new Set([
  'rest-1',
  'rest-2',
  'rest-6eme',
  'rest-atlas',
  'rest-bistro',
  'rest-tagine',
  '6eme_cafe',
  'atlas_grill'
]);

function isLegacyAccount(acc: Partial<RestaurantAccount> | null | undefined): boolean {
  if (!acc) return true;
  const id = (acc.id || '').toLowerCase().trim();
  const u = (acc.username || '').toLowerCase().trim();
  const name = (acc.restaurantName || '').toLowerCase().trim();
  return (
    LEGACY_IDS.has(id) ||
    LEGACY_IDS.has(u) ||
    name.includes('6ème café') ||
    name.includes('6eme cafe') ||
    name.includes('atlas grill') ||
    name.includes("bistro de l'océan") ||
    name.includes("bistro de l'ocean")
  );
}

function deduplicateEstablishments(rawList: RestaurantAccount[]): RestaurantAccount[] {
  const map = new Map<string, RestaurantAccount>();
  for (const item of rawList) {
    if (!item || isLegacyAccount(item)) continue;
    const cleanId = (item.id || '').trim();
    if (!cleanId) continue;

    // Use document ID as the unique key
    const key = cleanId;

    if (map.has(key)) {
      const existing = map.get(key)!;
      const isApproved = existing.status === 'approved' || item.status === 'approved';
      const isRejected = !isApproved && (existing.status === 'rejected' || item.status === 'rejected');
      const status: 'approved' | 'rejected' | 'pending' = isApproved ? 'approved' : isRejected ? 'rejected' : 'pending';
      map.set(key, {
        ...existing,
        ...item,
        id: cleanId,
        username: (item.username || existing.username || cleanId).trim().toLowerCase(),
        restaurantName: (item.restaurantName || existing.restaurantName || '').trim(),
        status,
        submittedAt: item.submittedAt || existing.submittedAt || item.createdAt || existing.createdAt,
        createdAt: item.createdAt || existing.createdAt || new Date().toISOString(),
        approvedAt: isApproved ? (item.approvedAt || existing.approvedAt || new Date().toISOString()) : undefined,
        rejectionReason: finalStatusReason(isApproved, item.rejectionReason, existing.rejectionReason)
      });
    } else {
      map.set(key, {
        ...item,
        id: cleanId,
        status: item.status || 'pending',
        submittedAt: item.submittedAt || item.createdAt || new Date().toISOString(),
        createdAt: item.createdAt || new Date().toISOString()
      });
    }
  }

  const result = Array.from(map.values());
  result.sort((a, b) => {
    const timeA = new Date(a.submittedAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.submittedAt || b.createdAt || 0).getTime();
    return timeB - timeA;
  });
  return result;
}

function finalStatusReason(isApproved: boolean, r1?: string, r2?: string): string | undefined {
  if (isApproved) return undefined;
  return r1 || r2;
}

// Do NOT auto-seed default establishments without explicit creation by the user
export async function seedInitialEstablishmentsIfEmpty(): Promise<void> {
  return;
}

// Real-time listener for all establishments (demandes + active restaurants) across all devices
export function subscribeToEstablishments(
  onUpdate: (accounts: RestaurantAccount[]) => void,
  onError?: (error: Error) => void
): () => void {
  try {
    const q = query(collection(db, ESTABLISHMENTS_COLLECTION));
    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        const rawList: RestaurantAccount[] = [];
        snapshot.forEach(docSnap => {
          const data = docSnap.data() as RestaurantAccount;
          const candidateId = data.id || docSnap.id;
          if (isLegacyAccount({ ...data, id: candidateId })) {
            // Delete legacy demo record from Firestore in the background
            deleteDoc(docSnap.ref).catch(() => {});
            return;
          }
          rawList.push({
            ...data,
            id: candidateId,
            status: data.status || 'pending'
          });
        });

        const list = deduplicateEstablishments(rawList);
        onUpdate(list);
      },
      err => {
        console.warn('Firestore establishments subscription error:', err);
        if (onError) onError(err);
      }
    );
    return unsubscribe;
  } catch (err: any) {
    console.warn('Firestore subscribe error:', err);
    return () => {};
  }
}

// Fetch all establishments from cloud
export async function fetchAllEstablishmentsFromCloud(): Promise<RestaurantAccount[]> {
  try {
    const snap = await getDocs(collection(db, ESTABLISHMENTS_COLLECTION));
    const rawList: RestaurantAccount[] = [];
    snap.forEach(docSnap => {
      const data = docSnap.data() as RestaurantAccount;
      const candidateId = data.id || docSnap.id;
      if (isLegacyAccount({ ...data, id: candidateId })) {
        deleteDoc(docSnap.ref).catch(() => {});
        return;
      }
      rawList.push({
        ...data,
        id: candidateId,
        status: data.status || 'pending'
      });
    });
    return deduplicateEstablishments(rawList);
  } catch (e) {
    console.warn('Error fetching establishments from Firestore:', e);
    return [];
  }
}

// Helper to sanitize payload and remove undefined values before Firestore writes
function sanitizeForFirestore<T>(data: T): T {
  try {
    return JSON.parse(
      JSON.stringify(data, (key, value) => (value === undefined ? null : value))
    );
  } catch {
    return data;
  }
}

// Save or submit a new establishment / demande in Firestore
export async function saveEstablishmentToCloud(account: RestaurantAccount): Promise<void> {
  const id = account.id || `rest-${Date.now()}`;
  const docRef = doc(db, ESTABLISHMENTS_COLLECTION, id);
  const cleanAccount = sanitizeForFirestore({
    ...account,
    id,
    reportsPin: account.reportsPin || '4321',
    ordersStockPin: account.ordersStockPin || '1212',
    stockPin: account.stockPin || account.ordersStockPin || '1212',
    updatedAt: new Date().toISOString()
  });

  await setDoc(docRef, cleanAccount, { merge: true });
}

// Super Admin: approve establishment in Firestore with resilient cross-device lookup
export async function approveEstablishmentInCloud(
  establishmentId: string,
  accountData?: RestaurantAccount
): Promise<void> {
  const now = new Date().toISOString();
  const cleanTargetId = (establishmentId || '').trim();
  if (!cleanTargetId && !accountData) return;

  const docId = cleanTargetId || (accountData?.id) || `rest-${Date.now()}`;
  const targetDocRef = doc(db, ESTABLISHMENTS_COLLECTION, docId);

  // Prepare approved payload
  const updatePayload: Record<string, any> = {
    status: 'approved',
    approvedAt: now,
    updatedAt: now
  };

  if (accountData) {
    Object.assign(
      updatePayload,
      sanitizeForFirestore({
        ...accountData,
        id: accountData.id || docId,
        status: 'approved',
        approvedAt: now,
        updatedAt: now
      })
    );
  }

  // 1. Direct write with merge so it never throws if document was missing
  try {
    await setDoc(targetDocRef, updatePayload, { merge: true });
  } catch (err) {
    console.warn('Direct setDoc error, attempting query fallback:', err);
  }

  // 2. Also search if an existing document had matching id or username to ensure no duplicate pending records
  try {
    const q1 = query(collection(db, ESTABLISHMENTS_COLLECTION), where('id', '==', cleanTargetId));
    const snap1 = await getDocs(q1);
    for (const d of snap1.docs) {
      if (d.id !== docId) {
        await setDoc(d.ref, { status: 'approved', approvedAt: now, updatedAt: now }, { merge: true });
      }
    }

    if (accountData?.username) {
      const q2 = query(collection(db, ESTABLISHMENTS_COLLECTION), where('username', '==', accountData.username));
      const snap2 = await getDocs(q2);
      for (const d of snap2.docs) {
        await setDoc(d.ref, { status: 'approved', approvedAt: now, updatedAt: now }, { merge: true });
      }
    }
  } catch (qErr) {
    console.warn('Query lookup fallback notice:', qErr);
  }
}

// Super Admin: reject establishment in Firestore with resilient lookup
export async function rejectEstablishmentInCloud(establishmentId: string, reason?: string): Promise<void> {
  const now = new Date().toISOString();
  const cleanTargetId = (establishmentId || '').trim();
  if (!cleanTargetId) return;

  const docRef = doc(db, ESTABLISHMENTS_COLLECTION, cleanTargetId);
  const rejectPayload = {
    status: 'rejected',
    rejectionReason: reason || 'Demande non validée',
    updatedAt: now
  };

  try {
    await setDoc(docRef, rejectPayload, { merge: true });
  } catch (e) {
    console.warn('Direct setDoc reject error:', e);
  }

  try {
    const q1 = query(collection(db, ESTABLISHMENTS_COLLECTION), where('id', '==', cleanTargetId));
    const snap1 = await getDocs(q1);
    for (const d of snap1.docs) {
      await setDoc(d.ref, rejectPayload, { merge: true });
    }
  } catch {}
}

// Super Admin: delete establishment in Firestore
export async function deleteEstablishmentInCloud(establishmentId: string, username?: string): Promise<void> {
  const cleanTargetId = (establishmentId || '').trim();
  const cleanUsername = (username || '').trim().toLowerCase();
  if (!cleanTargetId && !cleanUsername) return;

  if (cleanTargetId) {
    try {
      const docRef = doc(db, ESTABLISHMENTS_COLLECTION, cleanTargetId);
      await deleteDoc(docRef);
    } catch (e) {}

    try {
      const q1 = query(collection(db, ESTABLISHMENTS_COLLECTION), where('id', '==', cleanTargetId));
      const snap1 = await getDocs(q1);
      for (const d of snap1.docs) {
        await deleteDoc(d.ref);
      }
    } catch {}
  }

  if (cleanUsername) {
    try {
      const q2 = query(collection(db, ESTABLISHMENTS_COLLECTION), where('username', '==', cleanUsername));
      const snap2 = await getDocs(q2);
      for (const d of snap2.docs) {
        await deleteDoc(d.ref);
      }
    } catch {}
  }
}

// Super Admin: delete all establishments in Firestore (Hard Reset)
export async function clearAllEstablishmentsInCloud(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, ESTABLISHMENTS_COLLECTION));
    const promises = snap.docs.map(docSnap => deleteDoc(docSnap.ref));
    await Promise.all(promises);
  } catch (e) {
    console.warn('Error clearing establishments in cloud:', e);
  }
}

// Real-time listener for active restaurant operational data and statistics
export function subscribeToRestaurantData(
  username: string,
  onUpdate: (data: any) => void,
  options?: {
    onStatus?: (status: 'live' | 'reconnecting' | 'offline') => void;
    onError?: (err: any) => void;
  }
): () => void {
  if (!username) return () => {};
  const cleanUsername = username.toLowerCase().trim();
  const docRef = doc(db, RESTAURANT_DATA_COLLECTION, cleanUsername);

  options?.onStatus?.('reconnecting');

  try {
    const unsubscribe = onSnapshot(
      docRef,
      { includeMetadataChanges: false },
      snapshot => {
        options?.onStatus?.('live');
        if (snapshot.exists()) {
          onUpdate(snapshot.data());
        }
      },
      err => {
        console.warn('Firestore restaurant data sync error:', err);
        options?.onStatus?.('reconnecting');
        options?.onError?.(err);
      }
    );
    return unsubscribe;
  } catch (e) {
    console.warn('Error subscribing to restaurant data:', e);
    options?.onStatus?.('offline');
    options?.onError?.(e);
    return () => {};
  }
}

// Direct one-shot fetch of restaurant operational data (used on reconnect/resync)
export async function fetchRestaurantDataFromCloud(username: string): Promise<any | null> {
  if (!username) return null;
  try {
    const cleanUsername = username.toLowerCase().trim();
    const snap = await getDoc(doc(db, RESTAURANT_DATA_COLLECTION, cleanUsername));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    console.warn('Firestore restaurant data fetch note:', e);
    return null;
  }
}

// Push non-order restaurant business data (menu, stock, tables) to Firestore with merge
export async function pushRestaurantDataToCloud(username: string, dataPayload: any): Promise<void> {
  if (!username) return;
  try {
    const cleanUsername = username.toLowerCase().trim();
    const docRef = doc(db, RESTAURANT_DATA_COLLECTION, cleanUsername);

    const cleanPayload = sanitizeForFirestore({
      ...dataPayload,
      username: cleanUsername,
      lastUpdated: dataPayload?.updatedAt || new Date().toISOString()
    });

    await setDoc(docRef, cleanPayload, { merge: true });
  } catch (err: any) {
    if (err?.code !== 'resource-exhausted') {
      console.warn('Firestore cloud push note:', err?.message || err);
    }
  }
}
