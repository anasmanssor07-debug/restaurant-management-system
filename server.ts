import express from 'express';
import path from 'path';
import fs from 'fs';
import dns from 'dns';
import crypto from 'crypto';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
  runTransaction,
  query,
  where
} from 'firebase/firestore';
import { INITIAL_MENU_ITEMS, MENU_CATEGORIES } from './src/data/menuData';
import { INITIAL_TABLES } from './src/data/initialData';

const resolvedDir =
  typeof __dirname !== 'undefined' ? __dirname : process.cwd();

const isBundledServer =
  typeof __filename !== 'undefined' && __filename.endsWith('server.cjs');
const isCloudRunProd = Boolean(
  process.env.K_SERVICE && !process.env.K_SERVICE.startsWith('ais-dev-')
);
const isProductionMode =
  process.env.NODE_ENV === 'production' || isBundledServer || isCloudRunProd;

const app = express();
app.set('trust proxy', 1);
const PORT = isProductionMode ? Number(process.env.PORT) || 3000 : 3000;

app.use(express.json({ limit: '25mb' }));

// Set aggressive no-cache headers on all API responses so mobile devices (iOS Safari / Android Chrome) never serve stale cached data
app.use('/api', (req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'Surrogate-Control': 'no-store'
  });
  next();
});

// Initialize Central Cloud Database (Firebase Firestore)
let firestoreDb: any = null;
try {
  const candidateConfigs = [
    path.join(process.cwd(), 'firebase-applet-config.json'),
    path.join(resolvedDir, 'firebase-applet-config.json'),
    path.join(resolvedDir, '..', 'firebase-applet-config.json')
  ];
  const firebaseConfigPath = candidateConfigs.find(p => fs.existsSync(p));
  if (firebaseConfigPath) {
    const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    const firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
    console.log('Central Cloud Database (Firestore) connected in server. Database ID:', firebaseConfig.firestoreDatabaseId);
  }
} catch (err) {
  console.warn('Central Cloud Database initialization notice in server:', err);
}

// Data storage directory & file
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'restaurants_db.json');

// Ensure data folder exists
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch (err) {
  console.warn('Data directory initialization notice:', err);
}

// Initial seed accounts if db doesn't exist (Kept empty: do not auto-add active establishments)
const DEFAULT_ACCOUNTS: any[] = [];

function generateDefaultRestaurantData(restaurantName: string = 'Restaurant') {
  return {
    menuItems: INITIAL_MENU_ITEMS.map(item => ({ ...item })),
    orders: [],
    stockMovements: [],
    tables: INITIAL_TABLES.map(t => ({
      ...t,
      section:
        t.section === 'Main Hall'
          ? 'Salle Principale'
          : t.section === 'Terrace'
          ? 'Terrasse'
          : t.section === 'VIP Lounge'
          ? 'Salon VIP'
          : t.section,
      status: 'available' as const
    })),
    inventory: [
      { id: 'inv-1', name: 'Café Arabica Grains', category: 'Beverages & Coffee', quantity: 18.5, unit: 'kg', minThreshold: 5.0, unitCost: 140, lastRestocked: '2026-08-10' },
      { id: 'inv-2', name: 'Lait Entier Pasteurisé', category: 'Dairy & Cheese', quantity: 42, unit: 'L', minThreshold: 15, unitCost: 11, lastRestocked: '2026-08-12' },
      { id: 'inv-3', name: 'Filet de Bœuf Frais', category: 'Meat & Seafood', quantity: 12.0, unit: 'kg', minThreshold: 8.0, unitCost: 160, lastRestocked: '2026-08-11' },
      { id: 'inv-4', name: 'Poulet Fermier Découpé', category: 'Meat & Seafood', quantity: 24.0, unit: 'kg', minThreshold: 10.0, unitCost: 55, lastRestocked: '2026-08-12' },
      { id: 'inv-5', name: 'Saumon Atlantique Pavés', category: 'Meat & Seafood', quantity: 6.5, unit: 'kg', minThreshold: 5.0, unitCost: 180, lastRestocked: '2026-08-11' },
      { id: 'inv-6', name: 'Crevettes Roses Fraîches', category: 'Meat & Seafood', quantity: 10.0, unit: 'kg', minThreshold: 6.0, unitCost: 120, lastRestocked: '2026-08-12' },
      { id: 'inv-7', name: 'Viande Séchée Khlii', category: 'Meat & Seafood', quantity: 8.0, unit: 'kg', minThreshold: 3.0, unitCost: 220, lastRestocked: '2026-08-08' },
      { id: 'inv-8', name: 'Oranges Marocaines', category: 'Produce', quantity: 85.0, unit: 'kg', minThreshold: 20.0, unitCost: 6, lastRestocked: '2026-08-12' },
      { id: 'inv-9', name: 'Avocats Hass', category: 'Produce', quantity: 14.0, unit: 'kg', minThreshold: 8.0, unitCost: 28, lastRestocked: '2026-08-11' },
      { id: 'inv-10', name: 'Nutella Pot 3kg', category: 'Dry Goods & Pastry', quantity: 5, unit: 'units', minThreshold: 2, unitCost: 240, lastRestocked: '2026-08-05' },
      { id: 'inv-11', name: 'Fromage Mozzarella Râpé', category: 'Dairy & Cheese', quantity: 15.0, unit: 'kg', minThreshold: 5.0, unitCost: 75, lastRestocked: '2026-08-10' },
      { id: 'inv-12', name: 'Beurre Doux', category: 'Dairy & Cheese', quantity: 8.0, unit: 'kg', minThreshold: 4.0, unitCost: 85, lastRestocked: '2026-08-09' },
      { id: 'inv-13', name: 'Semoule de Couscous', category: 'Dry Goods & Pastry', quantity: 30.0, unit: 'kg', minThreshold: 10.0, unitCost: 14, lastRestocked: '2026-08-08' },
      { id: 'inv-14', name: 'Eau Minérale Sidi Ali 50cl', category: 'Beverages & Coffee', quantity: 120, unit: 'units', minThreshold: 40, unitCost: 3.5, lastRestocked: '2026-08-10' },
    ],
    financialSummary: {
      dailyRevenue: 0,
      monthlyRevenue: 0,
      totalOrdersToday: 0,
      averageTicketDH: 0,
      topSellingItems: [],
      categorySales: [
        { category: 'Petit Déjeuner', amount: 0 },
        { category: 'Le Coin Marocain', amount: 0 },
        { category: 'Plats & Brochettes', amount: 0 },
        { category: 'Entrées & Pâtes', amount: 0 },
        { category: 'Jus & Cocktails', amount: 0 },
        { category: 'Cafés & Boissons', amount: 0 },
        { category: 'Desserts & Crêpes', amount: 0 },
      ],
      paymentBreakdown: [
        { method: 'Carte Bancaire', amount: 0 },
        { method: 'Espèces (DH)', amount: 0 },
        { method: 'Paiement Mobile', amount: 0 },
      ],
      monthlyData: [
        { month: 'Mars', revenue: 0, orders: 0 },
        { month: 'Avril', revenue: 0, orders: 0 },
        { month: 'Mai', revenue: 0, orders: 0 },
        { month: 'Juin', revenue: 0, orders: 0 },
        { month: 'Juillet', revenue: 0, orders: 0 },
        { month: 'Août (Encours)', revenue: 0, orders: 0 },
      ],
      dailyHourlyData: [
        { hour: '08:00', revenue: 0, orders: 0 },
        { hour: '10:00', revenue: 0, orders: 0 },
        { hour: '12:00', revenue: 0, orders: 0 },
        { hour: '14:00', revenue: 0, orders: 0 },
        { hour: '16:00', revenue: 0, orders: 0 },
        { hour: '18:00', revenue: 0, orders: 0 },
        { hour: '20:00', revenue: 0, orders: 0 },
      ],
    },
    updatedAt: new Date().toISOString()
  };
}

interface RestaurantDB {
  accounts: any[];
  restaurantData: Record<string, any>;
}

function loadDB(): RestaurantDB {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.accounts)) {
        if (!data.restaurantData) {
          data.restaurantData = {};
        }
        // Ensure default accounts have data and reportsPin is initialized
        for (const acc of data.accounts) {
          if (!acc.reportsPin || acc.reportsPin === '1212') {
            acc.reportsPin = '4321';
          }
          if (acc.username && !data.restaurantData[acc.username.toLowerCase()]) {
            data.restaurantData[acc.username.toLowerCase()] = generateDefaultRestaurantData(acc.restaurantName);
          }
        }
        return data;
      }
    }
  } catch (err) {
    console.error('Error reading DB_FILE:', err);
  }

  const initialDB: RestaurantDB = {
    accounts: [],
    restaurantData: {}
  };
  saveDB(initialDB);
  return initialDB;
}

function saveDB(data: RestaurantDB) {
  try {
    const tmpFile = `${DB_FILE}.tmp.${process.pid}`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Error writing DB_FILE:', err);
  }
}

// ---------------- CENTRAL FIRESTORE & ACCOUNT HELPERS ----------------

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

function isLegacyAccount(acc: any): boolean {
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

function normalizeStr(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

const SESSION_COOKIE_NAME = 'rest_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const AUTH_SESSIONS_COLLECTION = 'auth_sessions';
const memorySessions = new Map<string, any>();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(inputPin: string, account: any): boolean {
  const clean = (inputPin || '').trim();
  if (!clean || !account) return false;
  if (typeof account.passwordHash === 'string' && account.passwordHash.startsWith('scrypt:')) {
    const parts = account.passwordHash.split(':');
    if (parts.length === 3) {
      const [, salt, storedHex] = parts;
      try {
        const derivedHex = crypto.scryptSync(clean, salt, 64).toString('hex');
        return timingSafeEqualStr(derivedHex, storedHex);
      } catch {
        return false;
      }
    }
  }
  if (typeof account.passwordPin === 'string' && account.passwordPin.length > 0) {
    return timingSafeEqualStr(clean, account.passwordPin.trim());
  }
  return false;
}

function sanitizeAccount(acc: any): any {
  if (!acc) return acc;
  const { passwordPin, passwordHash, ...safe } = acc;
  return safe;
}

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

function parseCookies(req: express.Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isHttpsRequest(req: express.Request): boolean {
  const proto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim().toLowerCase();
  return req.secure || proto === 'https';
}

function setSessionCookie(res: express.Response, req: express.Request, token: string): void {
  const maxAgeSec = Math.floor(SESSION_TTL_MS / 1000);
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${maxAgeSec}`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}`
    );
  }
}

function clearSessionCookie(res: express.Response, req: express.Request): void {
  if (isHttpsRequest(req)) {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
    );
  } else {
    res.setHeader(
      'Set-Cookie',
      `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
    );
  }
}

function verifySameOriginIfPresent(req: express.Request): boolean {
  const origin = req.get('origin');
  if (!origin) return true;
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim().toLowerCase();
  if (!expectedHost) return true;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

async function createPersistentSession(account: any, user?: any): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const now = Date.now();
  const sessionDoc = {
    tokenHash,
    restaurantId: String(account.id || ''),
    username: String(account.username || '').toLowerCase().trim(),
    user: user || {
      id: `usr-${account.id}-admin`,
      name: account.restaurantName || account.username,
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      email: account.email || `${account.username}@restaurant.com`
    },
    createdAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS
  };

  memorySessions.set(tokenHash, sessionDoc);
  if (firestoreDb) {
    try {
      await setDoc(doc(firestoreDb, AUTH_SESSIONS_COLLECTION, tokenHash), sanitizeForFirestore(sessionDoc));
    } catch (e) {
      console.warn('Firestore session create notice:', e);
    }
  }
  return rawToken;
}

async function getActiveSession(req: express.Request): Promise<any | null> {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = hashSessionToken(rawToken);

  let session = memorySessions.get(tokenHash) || null;
  if (!session && firestoreDb) {
    try {
      const snap = await getDoc(doc(firestoreDb, AUTH_SESSIONS_COLLECTION, tokenHash));
      if (snap.exists()) {
        session = snap.data();
        memorySessions.set(tokenHash, session);
      }
    } catch (e) {
      console.warn('Firestore session lookup notice:', e);
    }
  }

  if (!session) return null;
  if (!session.expiresAt || Number(session.expiresAt) < Date.now()) {
    memorySessions.delete(tokenHash);
    if (firestoreDb) {
      deleteDoc(doc(firestoreDb, AUTH_SESSIONS_COLLECTION, tokenHash)).catch(() => {});
    }
    return null;
  }
  return session;
}

async function deleteSessionFromReq(req: express.Request): Promise<void> {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  memorySessions.delete(tokenHash);
  if (firestoreDb) {
    try {
      await deleteDoc(doc(firestoreDb, AUTH_SESSIONS_COLLECTION, tokenHash));
    } catch {}
  }
}

async function revokeSessionsForRestaurant(username: string): Promise<void> {
  const cleanUser = (username || '').toLowerCase().trim();
  if (!cleanUser) return;
  for (const [k, v] of memorySessions.entries()) {
    if ((v?.username || '').toLowerCase() === cleanUser) {
      memorySessions.delete(k);
    }
  }
  if (firestoreDb) {
    try {
      const q = query(collection(firestoreDb, AUTH_SESSIONS_COLLECTION), where('username', '==', cleanUser));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch {}
  }
}

async function requireRestaurantSession(
  req: express.Request,
  res: express.Response,
  targetUsername?: string
): Promise<any | null> {
  const session = await getActiveSession(req);
  if (!session) {
    res.status(401).json({ error: 'Session expirée ou non authentifiée.' });
    return null;
  }
  const cleanTarget = (targetUsername || '').toLowerCase().trim();
  if (cleanTarget && (session.username || '').toLowerCase() !== cleanTarget) {
    res.status(403).json({ error: 'Accès refusé à cet établissement.' });
    return null;
  }
  return session;
}

function isMasterPinValue(pin: string): boolean {
  const clean = (pin || '').trim();
  if (!clean) return false;
  const configuredMaster = (process.env.SUPER_ADMIN_PIN || '').trim();
  if (configuredMaster) {
    return timingSafeEqualStr(clean, configuredMaster);
  }
  return timingSafeEqualStr(clean, '121107') || timingSafeEqualStr(clean, '8426');
}

function verifyAdminPin(req: express.Request): boolean {
  const pinHeader = (req.headers['x-admin-pin'] as string) || '';
  const pinBody = req.body?.adminPin || '';
  const pin = (pinHeader || pinBody).trim();
  return isMasterPinValue(pin);
}

async function getCentralAccounts(): Promise<any[]> {
  const db = loadDB();
  if (firestoreDb) {
    try {
      const snap = await getDocs(collection(firestoreDb, 'establishments'));
      const cloudList: any[] = [];
      snap.forEach(d => {
        const data = d.data();
        const candId = data.id || d.id;
        if (!isLegacyAccount({ ...data, id: candId })) {
          cloudList.push({
            ...data,
            id: candId,
            status: data.status || 'pending',
            submittedAt: data.submittedAt || data.createdAt || new Date().toISOString(),
            createdAt: data.createdAt || new Date().toISOString()
          });
        }
      });

      const map = new Map<string, any>();
      for (const item of cloudList) {
        if (item.id) map.set(item.id, item);
      }
      for (const item of db.accounts) {
        if (item.id && !map.has(item.id) && !isLegacyAccount(item)) {
          map.set(item.id, item);
        }
      }

      const combined = Array.from(map.values()).sort((a, b) => {
        const timeA = new Date(a.submittedAt || a.createdAt || 0).getTime();
        const timeB = new Date(b.submittedAt || b.createdAt || 0).getTime();
        return timeB - timeA;
      });

      db.accounts = combined;
      saveDB(db);
      return combined;
    } catch (e) {
      console.warn('Firestore fetch in server notice:', e);
    }
  }
  return db.accounts.filter(a => !isLegacyAccount(a));
}

async function saveAccountToCentral(account: any): Promise<void> {
  const db = loadDB();
  const idx = db.accounts.findIndex(a => a.id === account.id);
  if (idx >= 0) {
    db.accounts[idx] = { ...db.accounts[idx], ...account };
  } else {
    db.accounts.unshift(account);
  }
  saveDB(db);

  if (firestoreDb) {
    try {
      const docRef = doc(firestoreDb, 'establishments', account.id);
      await setDoc(docRef, { ...account, updatedAt: new Date().toISOString() }, { merge: true });
    } catch (e) {
      console.warn('Firestore save in server notice:', e);
    }
  }
}

async function updateAccountStatusInCentral(restaurantId: string, status: string, extra: Record<string, any> = {}): Promise<any | null> {
  const db = loadDB();
  const now = new Date().toISOString();
  let found = db.accounts.find(a => a.id === restaurantId || a.username === restaurantId);
  if (found) {
    found.status = status;
    Object.assign(found, extra, { updatedAt: now });
    saveDB(db);
  }

  if (firestoreDb) {
    try {
      const docRef = doc(firestoreDb, 'establishments', restaurantId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        await setDoc(docRef, { ...data, status, ...extra, updatedAt: now }, { merge: true });
        if (!found) {
          found = { ...data, id: docSnap.id, status, ...extra, updatedAt: now };
          db.accounts.unshift(found);
          saveDB(db);
        }
      } else {
        const q1 = query(collection(firestoreDb, 'establishments'), where('username', '==', restaurantId));
        const snap1 = await getDocs(q1);
        for (const d of snap1.docs) {
          await setDoc(d.ref, { status, ...extra, updatedAt: now }, { merge: true });
          if (!found) {
            found = { ...d.data(), id: d.id, status, ...extra, updatedAt: now };
            db.accounts.unshift(found);
            saveDB(db);
          }
        }
      }
    } catch (e) {
      console.warn('Firestore update status notice in server:', e);
    }
  }

  return found || null;
}

async function deleteAccountFromCentral(restaurantId: string): Promise<boolean> {
  const db = loadDB();
  const idx = db.accounts.findIndex(a => a.id === restaurantId || a.username === restaurantId);
  if (idx >= 0) {
    const [del] = db.accounts.splice(idx, 1);
    if (del?.username && db.restaurantData[del.username]) {
      delete db.restaurantData[del.username];
    }
    saveDB(db);
  }

  if (firestoreDb) {
    try {
      const docRef = doc(firestoreDb, 'establishments', restaurantId);
      await deleteDoc(docRef);
      const q = query(collection(firestoreDb, 'establishments'), where('username', '==', restaurantId));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (e) {
      console.warn('Firestore delete notice in server:', e);
    }
  }

  return true;
}

function sanitizeForFirestore<T>(data: T): T {
  try {
    return JSON.parse(
      JSON.stringify(data, (_key, value) => (value === undefined ? null : value))
    );
  } catch {
    return data;
  }
}

async function getCentralRestaurantData(username: string): Promise<any> {
  const cleanUsername = (username || '').toLowerCase().trim();
  if (!cleanUsername) return generateDefaultRestaurantData('Restaurant');

  const db = loadDB();
  let localData = db.restaurantData[cleanUsername] || null;
  let cloudData: any = null;

  if (firestoreDb) {
    try {
      const docRef = doc(firestoreDb, 'restaurant_data', cleanUsername);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        cloudData = snap.data();
      }
    } catch (e) {
      console.warn('Firestore restaurant_data fetch notice in server:', e);
    }
  }

  let selected: any = null;
  if (cloudData && localData) {
    const cloudTime = new Date(cloudData.updatedAt || cloudData.lastUpdated || 0).getTime();
    const localTime = new Date(localData.updatedAt || localData.lastUpdated || 0).getTime();
    selected = cloudTime >= localTime ? { ...localData, ...cloudData } : { ...cloudData, ...localData };
  } else {
    selected = cloudData || localData;
  }

  if (!selected) {
    const acc = db.accounts.find(a => (a.username || '').toLowerCase() === cleanUsername);
    selected = generateDefaultRestaurantData(acc ? acc.restaurantName : cleanUsername);
    db.restaurantData[cleanUsername] = selected;
    saveDB(db);
    if (firestoreDb) {
      try {
        await setDoc(
          doc(firestoreDb, 'restaurant_data', cleanUsername),
          sanitizeForFirestore({ ...selected, username: cleanUsername, lastUpdated: selected.updatedAt }),
          { merge: true }
        );
      } catch {}
    }
    return selected;
  }

  const defaults = generateDefaultRestaurantData(cleanUsername);
  const normalized = {
    ...defaults,
    ...selected,
    menuItems: Array.isArray(selected.menuItems) ? selected.menuItems : defaults.menuItems,
    tables: Array.isArray(selected.tables) && selected.tables.length > 0 ? selected.tables : defaults.tables,
    orders: Array.isArray(selected.orders) ? selected.orders : [],
    inventory: Array.isArray(selected.inventory) ? selected.inventory : defaults.inventory,
    stockMovements: Array.isArray(selected.stockMovements) ? selected.stockMovements : [],
    financialSummary: selected.financialSummary || defaults.financialSummary,
    ordersRevision: Number(selected.ordersRevision || 0),
    updatedAt: selected.updatedAt || selected.lastUpdated || new Date().toISOString()
  };

  db.restaurantData[cleanUsername] = normalized;
  saveDB(db);
  return normalized;
}

async function saveCentralRestaurantData(username: string, dataPayload: any): Promise<any> {
  const cleanUsername = (username || '').toLowerCase().trim();
  const timestamp = dataPayload?.updatedAt || new Date().toISOString();
  const db = loadDB();
  const existing = db.restaurantData[cleanUsername] || generateDefaultRestaurantData(cleanUsername);

  const merged = {
    ...existing,
    ...dataPayload,
    username: cleanUsername,
    updatedAt: timestamp,
    lastUpdated: timestamp
  };

  db.restaurantData[cleanUsername] = merged;
  saveDB(db);

  if (firestoreDb) {
    try {
      const docRef = doc(firestoreDb, 'restaurant_data', cleanUsername);
      await setDoc(docRef, sanitizeForFirestore(merged), { merge: true });
    } catch (e) {
      console.warn('Firestore restaurant_data save notice in server:', e);
    }
  }

  return merged;
}

// Compute financial summary from orders server-side
function computeServerFinancialSummary(orderList: any[], fallbackSummary?: any) {
  const paidOrders = (orderList || []).filter((o: any) => o && o.paymentStatus === 'paid');
  const base = fallbackSummary || generateDefaultRestaurantData('Restaurant').financialSummary;
  if (paidOrders.length === 0) {
    return {
      ...base,
      dailyRevenue: 0,
      monthlyRevenue: 0,
      totalOrdersToday: (orderList || []).length,
      averageTicketDH: 0
    };
  }
  const totalRevenue = paidOrders.reduce((sum: number, o: any) => sum + Number(o.total || 0), 0);
  const totalOrders = paidOrders.length;
  const averageTicket = totalOrders > 0 ? Number((totalRevenue / totalOrders).toFixed(1)) : 0;
  let cash = 0;
  let card = 0;
  let mobile = 0;
  for (const o of paidOrders) {
    if (o.paymentMethod === 'cash') cash += Number(o.total || 0);
    else if (o.paymentMethod === 'card') card += Number(o.total || 0);
    else if (o.paymentMethod === 'mobile') mobile += Number(o.total || 0);
    else cash += Number(o.total || 0);
  }
  return {
    ...base,
    dailyRevenue: totalRevenue,
    monthlyRevenue: totalRevenue,
    totalOrdersToday: (orderList || []).length,
    averageTicketDH: averageTicket,
    paymentBreakdown: [
      { method: 'Carte Bancaire', amount: card },
      { method: 'Espèces (DH)', amount: cash },
      { method: 'Paiement Mobile', amount: mobile }
    ]
  };
}

// Atomic Firestore transaction helper so concurrent orders from multiple phones/POS/KDS/Cloud Run instances never overwrite each other
const localMutationQueues = new Map<string, Promise<any>>();

async function mutateRestaurantDataAtomic<T>(
  username: string,
  mutator: (current: any) => { updated: any; result: T } | { skipWrite: true; result: T }
): Promise<{ saved: any; result: T; skipped?: boolean }> {
  const cleanUsername = (username || '').toLowerCase().trim();
  const prev = localMutationQueues.get(cleanUsername) || Promise.resolve();
  const run = prev.catch(() => {}).then(async () => {
    const defaults = generateDefaultRestaurantData(cleanUsername);

    if (firestoreDb) {
      const docRef = doc(firestoreDb, 'restaurant_data', cleanUsername);
      try {
        const txOutcome = await runTransaction(firestoreDb, async tx => {
          const snap = await tx.get(docRef);
          const raw: Record<string, any> = snap.exists() ? snap.data() : defaults;
          const current = {
            ...defaults,
            ...raw,
            menuItems: Array.isArray(raw.menuItems) ? raw.menuItems : defaults.menuItems,
            tables: Array.isArray(raw.tables) && raw.tables.length > 0 ? raw.tables : defaults.tables,
            orders: Array.isArray(raw.orders) ? raw.orders : [],
            inventory: Array.isArray(raw.inventory) ? raw.inventory : defaults.inventory,
            stockMovements: Array.isArray(raw.stockMovements) ? raw.stockMovements : [],
            financialSummary: raw.financialSummary || defaults.financialSummary,
            ordersRevision: Number(raw.ordersRevision || 0)
          };

          const outcome = mutator(current);
          if ('skipWrite' in outcome) {
            return { saved: current, result: outcome.result, skipped: true };
          }

          const nowIso = new Date().toISOString();
          const nextDoc = sanitizeForFirestore({
            ...current,
            ...outcome.updated,
            username: cleanUsername,
            ordersRevision: Number(current.ordersRevision || 0) + 1,
            updatedAt: outcome.updated?.updatedAt || nowIso,
            lastUpdated: outcome.updated?.updatedAt || nowIso
          });

          tx.set(docRef, nextDoc, { merge: true });
          return { saved: nextDoc, result: outcome.result, skipped: false };
        });

        const db = loadDB();
        db.restaurantData[cleanUsername] = txOutcome.saved;
        saveDB(db);
        return txOutcome;
      } catch (e) {
        console.warn('Firestore transaction fallback notice:', e);
      }
    }

    const db = loadDB();
    const raw: Record<string, any> = db.restaurantData[cleanUsername] || defaults;
    const current = {
      ...defaults,
      ...raw,
      menuItems: Array.isArray(raw.menuItems) ? raw.menuItems : defaults.menuItems,
      tables: Array.isArray(raw.tables) && raw.tables.length > 0 ? raw.tables : defaults.tables,
      orders: Array.isArray(raw.orders) ? raw.orders : [],
      inventory: Array.isArray(raw.inventory) ? raw.inventory : defaults.inventory,
      stockMovements: Array.isArray(raw.stockMovements) ? raw.stockMovements : [],
      financialSummary: raw.financialSummary || defaults.financialSummary,
      ordersRevision: Number(raw.ordersRevision || 0)
    };
    const outcome = mutator(current);
    if ('skipWrite' in outcome) {
      return { saved: current, result: outcome.result, skipped: true };
    }
    const nowIso = new Date().toISOString();
    const nextDoc = {
      ...current,
      ...outcome.updated,
      username: cleanUsername,
      ordersRevision: Number(current.ordersRevision || 0) + 1,
      updatedAt: outcome.updated?.updatedAt || nowIso,
      lastUpdated: outcome.updated?.updatedAt || nowIso
    };
    db.restaurantData[cleanUsername] = nextDoc;
    saveDB(db);
    return { saved: nextDoc, result: outcome.result, skipped: false };
  });

  localMutationQueues.set(cleanUsername, run);
  return run;
}

function toPublicEstablishmentSummary(acc: any) {
  return {
    id: acc.id,
    username: acc.username,
    restaurantName: acc.restaurantName,
    tagline: acc.tagline || 'Restaurant & Café Lounge',
    currency: acc.currency || 'DH',
    address: acc.address || '',
    initials: acc.initials || 'R',
    brandColor: acc.brandColor || 'yellow'
  };
}

async function resolvePublicRestaurant(usernameOrId?: string) {
  const allAccounts = await getCentralAccounts();
  const approvedAccounts = allAccounts.filter(a => a && a.status === 'approved');
  const cleanKey = (usernameOrId || '').trim().toLowerCase();

  if (cleanKey) {
    const matched = approvedAccounts.find(
      a =>
        (a.username || '').toLowerCase() === cleanKey ||
        (a.id || '').toLowerCase() === cleanKey
    );
    return {
      restaurant: matched || null,
      approvedSummaries: approvedAccounts.map(toPublicEstablishmentSummary)
    };
  }

  return {
    restaurant: approvedAccounts[0] || null,
    approvedSummaries: approvedAccounts.map(toPublicEstablishmentSummary)
  };
}

// ---------------- API ROUTES ----------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all registered accounts directly from central database (sanitized: never leaks passwords)
app.get('/api/accounts', async (req, res) => {
  const accounts = await getCentralAccounts();
  res.json({ accounts: accounts.map(sanitizeAccount) });
});

// Register new restaurant account into Central Database
app.post('/api/accounts/register', async (req, res) => {
  const accountData = req.body;
  const cleanName = (accountData.restaurantName || '').trim();
  const cleanPin = (accountData.passwordPin || '').trim();

  if (!cleanName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }
  if (!cleanPin || cleanPin.length < 4) {
    return res.status(400).json({ error: "Le mot de passe / code PIN doit contenir au moins 4 caractères." });
  }

  const normNewName = normalizeStr(cleanName);
  if (!normNewName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }

  // Central collision check across all devices
  const allAccounts = await getCentralAccounts();
  const exists = allAccounts.some(acc => {
    if (!acc || acc.status === 'rejected') return false;
    const existingName = normalizeStr(acc.restaurantName);
    return existingName.length > 0 && existingName === normNewName;
  });

  if (exists) {
    return res.status(400).json({
      error: `Un établissement nommé "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
    });
  }

  // Ensure unique username
  const baseUsername = (accountData.username || cleanName).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'rest';
  let cleanUsername = accountData.username || baseUsername;
  if (allAccounts.some(acc => (acc.username || '').toLowerCase() === cleanUsername.toLowerCase())) {
    cleanUsername = `${cleanUsername}_${Date.now().toString().slice(-4)}`;
  }

  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w: string) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'R';

  const uniqueId = accountData.id || `rest-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const nowIso = new Date().toISOString();

  const { passwordPin: _ignoredPin, passwordHash: _ignoredHash, ...safeBody } = accountData || {};
  const newAccount = {
    ...safeBody,
    id: uniqueId,
    username: cleanUsername,
    passwordHash: hashPassword(cleanPin),
    restaurantName: cleanName,
    initials: accountData.initials || initials,
    currency: accountData.currency || 'DH',
    address: accountData.address || 'Marrakech, Maroc',
    phone: accountData.phone || '06 00 00 00 00',
    email: accountData.email || `${cleanUsername}@restaurant.com`,
    tagline: accountData.tagline || 'Restaurant & Café Lounge',
    receiptFooter: accountData.receiptFooter || `Merci de votre visite à ${cleanName} ! À très bientôt.`,
    brandColor: accountData.brandColor || 'yellow',
    ordersStockPin: accountData.ordersStockPin || '1212',
    reportsPin: accountData.reportsPin || '4321',
    status: 'pending', // Strict PENDING status
    submittedAt: nowIso,
    createdAt: nowIso
  };

  await saveAccountToCentral(newAccount);

  const db = loadDB();
  if (!db.restaurantData[newAccount.username.toLowerCase()]) {
    db.restaurantData[newAccount.username.toLowerCase()] = generateDefaultRestaurantData(newAccount.restaurantName);
    saveDB(db);
  }

  const updatedAccounts = await getCentralAccounts();

  res.json({
    success: true,
    pending: true,
    message: `Votre demande de création d'établissement pour "${newAccount.restaurantName}" a été enregistrée avec succès dans la base de données centrale ! Elle est visible en direct dans l'Espace Admin.`,
    account: sanitizeAccount(newAccount),
    accounts: updatedAccounts.map(sanitizeAccount),
    data: db.restaurantData[newAccount.username.toLowerCase()]
  });
});

// Super Admin: Create direct pre-approved restaurant
app.post('/api/admin/create-restaurant', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: "Accès refusé : code PIN administrateur requis." });
  }

  const accountData = req.body;
  const cleanName = (accountData.restaurantName || '').trim();
  const cleanPin = (accountData.passwordPin || '').trim();

  if (!cleanName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }
  if (!cleanPin || cleanPin.length < 4) {
    return res.status(400).json({ error: "Le mot de passe / code PIN doit contenir au moins 4 caractères." });
  }

  const normNewName = normalizeStr(cleanName);
  const allAccounts = await getCentralAccounts();
  const exists = allAccounts.some(acc => {
    if (!acc || acc.status === 'rejected') return false;
    const existingName = normalizeStr(acc.restaurantName);
    return existingName.length > 0 && existingName === normNewName;
  });

  if (exists) {
    return res.status(400).json({
      error: `Un établissement nommé "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
    });
  }

  const cleanUsername = (accountData.username || cleanName).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  let finalUsername = cleanUsername;
  if (allAccounts.some(acc => (acc.username || '').toLowerCase() === finalUsername.toLowerCase())) {
    finalUsername = `${finalUsername}_${Date.now().toString().slice(-4)}`;
  }

  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w: string) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'R';

  const uniqueId = accountData.id || `rest-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const nowIso = new Date().toISOString();

  const { passwordPin: _ignoredPin2, passwordHash: _ignoredHash2, ...safeAdminBody } = accountData || {};
  const newAccount = {
    ...safeAdminBody,
    id: uniqueId,
    username: finalUsername || `rest_${Date.now()}`,
    passwordHash: hashPassword(cleanPin),
    restaurantName: cleanName,
    initials: accountData.initials || initials,
    currency: accountData.currency || 'DH',
    address: accountData.address || 'Marrakech, Maroc',
    phone: accountData.phone || '06 00 00 00 00',
    email: accountData.email || `${finalUsername}@restaurant.com`,
    tagline: accountData.tagline || 'Restaurant & Café Lounge',
    receiptFooter: accountData.receiptFooter || `Merci de votre visite à ${cleanName} ! À très bientôt.`,
    brandColor: accountData.brandColor || 'yellow',
    ordersStockPin: accountData.ordersStockPin || '1212',
    reportsPin: accountData.reportsPin || '4321',
    status: 'approved',
    submittedAt: nowIso,
    approvedAt: nowIso,
    createdAt: nowIso
  };

  await saveAccountToCentral(newAccount);

  const db = loadDB();
  db.restaurantData[newAccount.username.toLowerCase()] = generateDefaultRestaurantData(newAccount.restaurantName);
  saveDB(db);

  const updatedAccounts = await getCentralAccounts();

  res.json({
    success: true,
    message: `L'établissement "${newAccount.restaurantName}" a été ajouté avec succès.`,
    account: sanitizeAccount(newAccount),
    accounts: updatedAccounts.map(sanitizeAccount),
    data: db.restaurantData[newAccount.username.toLowerCase()]
  });
});

// Super Admin: Approve restaurant (Central Database)
app.post('/api/admin/approve-restaurant', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: "Accès refusé : code PIN administrateur requis." });
  }

  const { restaurantId, account } = req.body;
  const nowIso = new Date().toISOString();

  let updatedAcc = await updateAccountStatusInCentral(restaurantId, 'approved', {
    approvedAt: nowIso,
    rejectionReason: null
  });

  if (!updatedAcc && account) {
    updatedAcc = {
      ...account,
      id: account.id || restaurantId,
      status: 'approved',
      approvedAt: nowIso,
      updatedAt: nowIso
    };
    delete updatedAcc.rejectionReason;
    await saveAccountToCentral(updatedAcc);
  }

  if (!updatedAcc) {
    return res.status(404).json({ error: "Établissement introuvable dans la base centrale." });
  }

  const db = loadDB();
  const uKey = (updatedAcc.username || restaurantId).toLowerCase();
  if (!db.restaurantData[uKey]) {
    db.restaurantData[uKey] = generateDefaultRestaurantData(updatedAcc.restaurantName);
    saveDB(db);
  }

  const allAccounts = await getCentralAccounts();

  res.json({
    success: true,
    message: `La demande pour "${updatedAcc.restaurantName}" a été validée et activée avec succès !`,
    account: sanitizeAccount(updatedAcc),
    accounts: allAccounts.map(sanitizeAccount),
    data: db.restaurantData[uKey]
  });
});

// Super Admin: Reject restaurant (Central Database)
app.post('/api/admin/reject-restaurant', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: "Accès refusé : code PIN administrateur requis." });
  }

  const { restaurantId, reason } = req.body;
  const nowIso = new Date().toISOString();
  const cleanReason = (reason || "Non conforme aux critères de l'application.").trim();

  const updatedAcc = await updateAccountStatusInCentral(restaurantId, 'rejected', {
    rejectedAt: nowIso,
    rejectionReason: cleanReason
  });

  if (!updatedAcc) {
    return res.status(404).json({ error: "Établissement introuvable." });
  }

  const allAccounts = await getCentralAccounts();

  res.json({
    success: true,
    message: `La demande pour "${updatedAcc.restaurantName}" a été refusée.`,
    account: sanitizeAccount(updatedAcc),
    accounts: allAccounts.map(sanitizeAccount)
  });
});

// Super Admin: Delete restaurant (Central Database)
app.post('/api/admin/delete-restaurant', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: "Accès refusé : code PIN administrateur requis." });
  }

  const { restaurantId } = req.body;
  await deleteAccountFromCentral(restaurantId);
  const allAccounts = await getCentralAccounts();

  res.json({
    success: true,
    message: "L'établissement a été supprimé de la base centrale.",
    accounts: allAccounts.map(sanitizeAccount)
  });
});

// Super Admin: Reset all establishments completely
app.post('/api/admin/reset-all-establishments', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: "Accès refusé : code PIN administrateur requis." });
  }

  if (firestoreDb) {
    try {
      const snap = await getDocs(collection(firestoreDb, 'establishments'));
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (e) {
      console.warn('Firestore reset notice in server:', e);
    }
  }

  const db: RestaurantDB = {
    accounts: [],
    restaurantData: {}
  };
  saveDB(db);

  res.json({
    success: true,
    message: "Tous les établissements ont été réinitialisés dans la base centrale.",
    accounts: []
  });
});

// Login restaurant account - Enforces central status & issues persistent multi-instance session cookie
app.post('/api/accounts/login', async (req, res) => {
  const { usernameOrEmail, passwordPin } = req.body;
  const rawInput = (usernameOrEmail || '').trim();
  const cleanInput = rawInput.toLowerCase();
  const normInput = normalizeStr(rawInput);
  const cleanDigits = rawInput.replace(/\D/g, '');
  const cleanPin = (passwordPin || '').trim();

  if (!rawInput) {
    return res.status(400).json({ error: "Veuillez renseigner le nom de votre établissement ou email." });
  }

  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(acc => {
    const rName = (acc.restaurantName || '').toLowerCase();
    const uName = (acc.username || '').toLowerCase();
    const email = (acc.email || '').toLowerCase();
    const normRName = normalizeStr(acc.restaurantName);
    const normUName = normalizeStr(acc.username);
    const phoneDigits = (acc.phone || '').replace(/\D/g, '');

    return (
      rName === cleanInput ||
      uName === cleanInput ||
      email === cleanInput ||
      normRName === normInput ||
      normUName === normInput ||
      (normInput.length >= 4 && (normRName.includes(normInput) || normInput.includes(normRName))) ||
      (cleanDigits.length >= 6 && phoneDigits.includes(cleanDigits))
    );
  });

  if (!matched) {
    return res.status(404).json({
      error: `L'établissement "${rawInput}" n'existe pas dans le système. Vérifiez l'orthographe du nom ou du nom d'utilisateur.`
    });
  }

  if (!verifyPassword(cleanPin, matched)) {
    return res.status(401).json({
      error: "Mot de passe incorrect."
    });
  }

  // Security Check: Status enforcement
  if (matched.status === 'pending') {
    return res.status(403).json({
      error: `Votre demande de création d'établissement pour "${matched.restaurantName}" est actuellement en attente d'approbation par le propriétaire de l'application. Veuillez patienter.`
    });
  }

  if (matched.status === 'rejected') {
    return res.status(403).json({
      error: `La demande de création pour "${matched.restaurantName}" a été refusée par l'administrateur.${matched.rejectionReason ? ` Motif : ${matched.rejectionReason}` : ''}`
    });
  }

  // Transparently upgrade legacy plaintext password to scrypt hash in central store
  if (!matched.passwordHash && cleanPin) {
    matched.passwordHash = hashPassword(cleanPin);
    await saveAccountToCentral(matched);
  }

  const userPayload = {
    id: `usr-${matched.id}-admin`,
    name: matched.restaurantName || matched.username,
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    email: matched.email || `${matched.username}@restaurant.com`
  };

  const sessionToken = await createPersistentSession(matched, userPayload);
  setSessionCookie(res, req, sessionToken);

  // Fetch restaurant scoped data from central database (Firestore authoritative)
  const restaurantData = await getCentralRestaurantData(matched.username);

  res.json({
    success: true,
    account: sanitizeAccount(matched),
    user: userPayload,
    data: restaurantData
  });
});

// Super Admin direct connect without exposing passwordPin to client
app.post('/api/admin/login-restaurant', async (req, res) => {
  if (!verifyAdminPin(req)) {
    return res.status(403).json({ error: 'Accès refusé : code PIN administrateur requis.' });
  }
  const { restaurantId, username } = req.body || {};
  const target = String(restaurantId || username || '').trim().toLowerCase();
  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(
    a => (a.id || '').toLowerCase() === target || (a.username || '').toLowerCase() === target
  );
  if (!matched) {
    return res.status(404).json({ error: 'Établissement introuvable.' });
  }
  if (matched.status !== 'approved') {
    return res.status(403).json({ error: 'Cet établissement n’est pas encore approuvé.' });
  }

  const userPayload = {
    id: `usr-${matched.id}-admin`,
    name: matched.restaurantName || matched.username,
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
    email: matched.email || `${matched.username}@restaurant.com`
  };

  const sessionToken = await createPersistentSession(matched, userPayload);
  setSessionCookie(res, req, sessionToken);
  const restaurantData = await getCentralRestaurantData(matched.username);

  res.json({
    success: true,
    account: sanitizeAccount(matched),
    user: userPayload,
    data: restaurantData
  });
});

// Restore persistent session across page reload & browser restart (multi-instance Firestore backed)
app.get('/api/accounts/session', async (req, res) => {
  const session = await getActiveSession(req);
  if (!session) {
    return res.status(401).json({ authenticated: false });
  }

  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(
    a =>
      (a.id && a.id === session.restaurantId) ||
      (a.username && a.username.toLowerCase() === String(session.username || '').toLowerCase())
  );

  if (!matched || matched.status !== 'approved') {
    await deleteSessionFromReq(req);
    clearSessionCookie(res, req);
    return res.status(401).json({ authenticated: false });
  }

  const restaurantData = await getCentralRestaurantData(matched.username);
  return res.json({
    authenticated: true,
    account: sanitizeAccount(matched),
    user: session.user,
    data: restaurantData
  });
});

// Destroy persistent session on logout
app.post('/api/accounts/logout', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Requête refusée (origine non autorisée).' });
  }
  await deleteSessionFromReq(req);
  clearSessionCookie(res, req);
  res.json({ success: true });
});

// Verify current restaurant password or PIN server-side (for sensitive actions like statistics reset)
app.post('/api/accounts/verify-password', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ valid: false, error: 'Origine non autorisée.' });
  }
  const session = await getActiveSession(req);
  if (!session) {
    return res.status(401).json({ valid: false, error: 'Session expirée. Veuillez vous reconnecter.' });
  }
  const { passwordPin, inputPin } = req.body || {};
  const cleanPin = String(passwordPin ?? inputPin ?? '').trim();
  const targetUsername = String(session.username || '').toLowerCase().trim();
  if (!cleanPin || !targetUsername) {
    return res.status(400).json({ valid: false, error: 'Mot de passe requis.' });
  }
  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(a => (a.username || '').toLowerCase() === targetUsername);
  if (!matched) return res.status(404).json({ valid: false });

  const isMaster = isMasterPinValue(cleanPin);
  const isReportsPin = matched.reportsPin && timingSafeEqualStr(cleanPin, String(matched.reportsPin));
  const isPass = verifyPassword(cleanPin, matched);

  return res.json({ valid: Boolean(isPass || isReportsPin || isMaster) });
});

// Update restaurant account information (PINs, Name, Currency, etc.)
app.post('/api/accounts/update-info', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const { username, restaurantName, address, phone, currency, tagline, receiptFooter, ordersStockPin, ordersPin, stockPin, reportsPin, brandColor, publicMenuBaseUrl } = req.body;
  const cleanUser = (username || '').trim().toLowerCase();

  const session = await requireRestaurantSession(req, res, cleanUser);
  if (!session) return;

  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(a => (a.username || '').toLowerCase() === cleanUser || normalizeStr(a.username) === normalizeStr(cleanUser));

  if (!matched) {
    return res.status(404).json({ error: "Établissement non trouvé." });
  }

  if (restaurantName) matched.restaurantName = restaurantName.trim();
  if (address !== undefined) matched.address = address;
  if (phone !== undefined) matched.phone = phone;
  if (currency !== undefined) matched.currency = currency;
  if (tagline !== undefined) matched.tagline = tagline;
  if (receiptFooter !== undefined) matched.receiptFooter = receiptFooter;
  if (ordersStockPin) matched.ordersStockPin = ordersStockPin.trim();
  if (ordersPin) matched.ordersPin = ordersPin.trim();
  if (stockPin) matched.stockPin = stockPin.trim();
  if (reportsPin) matched.reportsPin = reportsPin.trim();
  if (brandColor) matched.brandColor = brandColor;
  if (publicMenuBaseUrl !== undefined) matched.publicMenuBaseUrl = String(publicMenuBaseUrl || '').trim();

  await saveAccountToCentral(matched);
  const updatedAccounts = await getCentralAccounts();

  res.json({
    success: true,
    account: sanitizeAccount(matched),
    accounts: updatedAccounts.map(sanitizeAccount)
  });
});

// Reset password (hashes password & revokes old sessions)
app.post('/api/accounts/reset-password', async (req, res) => {
  const { contactOrUsername, newPasswordPin } = req.body;
  const cleanInput = (contactOrUsername || '').trim().toLowerCase();
  const cleanDigits = (contactOrUsername || '').replace(/\D/g, '');
  const cleanPin = (newPasswordPin || '').trim();

  if (!cleanInput) {
    return res.status(400).json({ error: "Veuillez saisir votre nom d'établissement, email ou téléphone." });
  }
  if (!cleanPin || cleanPin.length < 4) {
    return res.status(400).json({ error: "Le nouveau mot de passe / code PIN doit contenir au moins 4 caractères." });
  }

  const allAccounts = await getCentralAccounts();
  const matched = allAccounts.find(acc => {
    const rName = (acc.restaurantName || '').toLowerCase();
    const uName = (acc.username || '').toLowerCase();
    const email = (acc.email || '').toLowerCase();
    const rPhoneDigits = (acc.phone || '').replace(/\D/g, '');
    const phoneMatch = cleanDigits.length >= 6 && rPhoneDigits.includes(cleanDigits);
    return rName === cleanInput || uName === cleanInput || email === cleanInput || phoneMatch;
  });

  if (!matched) {
    return res.status(404).json({
      error: "Aucun établissement trouvé avec ces informations."
    });
  }

  matched.passwordHash = hashPassword(cleanPin);
  matched.passwordPin = null;
  await saveAccountToCentral(matched);
  await revokeSessionsForRestaurant(matched.username);

  res.json({
    success: true,
    account: sanitizeAccount(matched)
  });
});

// Active SSE clients mapped by restaurant username for instant multi-device live sync
const sseClients = new Map<string, Set<express.Response>>();

function broadcastToRestaurant(username: string, eventData: any) {
  const cleanUser = (username || '').toLowerCase().trim();
  if (!cleanUser) return;
  const clients = sseClients.get(cleanUser);
  if (clients && clients.size > 0) {
    const payload = `data: ${JSON.stringify(eventData)}\n\n`;
    for (const client of clients) {
      try {
        client.write(payload);
      } catch {
        clients.delete(client);
      }
    }
  }
}

// SSE stream endpoint for instant multi-device synchronization (protected by restaurant session)
app.get('/api/restaurants/:username/stream', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  if (!username) {
    return res.status(400).end();
  }
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  if (!sseClients.has(username)) {
    sseClients.set(username, new Set());
  }
  const clientSet = sseClients.get(username)!;
  clientSet.add(res);

  // Send initial data immediately from central database
  const currentData = await getCentralRestaurantData(username);
  res.write(`data: ${JSON.stringify({ type: 'connected', data: currentData, timestamp: new Date().toISOString() })}\n\n`);

  // Periodic heartbeat ping to keep connection open through reverse proxy and Cloud Run
  const pingInterval = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(pingInterval);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(pingInterval);
    clientSet.delete(res);
    if (clientSet.size === 0) {
      sseClients.delete(username);
    }
  });
});

// Get restaurant scoped data (protected)
app.get('/api/restaurants/:username/data', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;
  const data = await getCentralRestaurantData(username);
  res.json({ success: true, data });
});

// Save restaurant scoped data (protected — preserves concurrent orders via atomic transaction)
app.post('/api/restaurants/:username/data', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const payload = req.body || {};
  const { saved } = await mutateRestaurantDataAtomic(username, current => {
    const nowIso = new Date().toISOString();
    const updated: any = { updatedAt: nowIso };
    if (Array.isArray(payload.menuItems)) updated.menuItems = payload.menuItems;
    if (Array.isArray(payload.inventory)) updated.inventory = payload.inventory;
    if (Array.isArray(payload.stockMovements)) updated.stockMovements = payload.stockMovements;
    if (Array.isArray(payload.tables)) updated.tables = payload.tables;
    if (Array.isArray(payload.orders)) {
      updated.orders = payload.orders;
      updated.financialSummary = computeServerFinancialSummary(payload.orders, payload.financialSummary || current.financialSummary);
    } else if (payload.financialSummary) {
      updated.financialSummary = payload.financialSummary;
    }
    return { updated, result: true };
  });

  broadcastToRestaurant(username, {
    type: 'data_updated',
    data: saved,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.json({ success: true, updatedAt: saved.updatedAt, ordersRevision: saved.ordersRevision, data: saved });
});

// Atomic POS order creation (never overwrites concurrent QR orders)
app.post('/api/restaurants/:username/orders/create', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const orderInput = req.body?.order;
  if (!orderInput || !Array.isArray(orderInput.items) || orderInput.items.length === 0) {
    return res.status(400).json({ error: 'Commande invalide.' });
  }

  const { saved, result: createdOrder } = await mutateRestaurantDataAtomic(username, current => {
    const existingOrders = Array.isArray(current.orders) ? current.orders : [];
    const existingDup = existingOrders.find((o: any) => o && o.id === orderInput.id);
    if (existingDup) {
      return { skipWrite: true, result: existingDup };
    }
    const nextOrderNum =
      existingOrders.length > 0
        ? Math.max(...existingOrders.map((o: any) => Number(o.orderNumber) || 100)) + 1
        : 101;
    const nowIso = new Date().toISOString();
    const newOrder = {
      ...orderInput,
      id: orderInput.id || `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      orderNumber: nextOrderNum,
      status: 'new',
      paymentStatus: 'unpaid',
      createdBy: session.user?.name || orderInput.createdBy || 'Serveur',
      createdAt: orderInput.createdAt || nowIso,
      updatedAt: nowIso
    };
    const updatedOrders = [newOrder, ...existingOrders];
    const tableNum = Number(newOrder.tableNumber || 0);
    const updatedTables =
      tableNum > 0
        ? (current.tables || []).map((t: any) =>
            Number(t.number) === tableNum ? { ...t, status: 'occupied', currentOrderId: newOrder.id } : t
          )
        : current.tables || [];
    const updatedSummary = computeServerFinancialSummary(updatedOrders, current.financialSummary);
    return {
      updated: {
        orders: updatedOrders,
        tables: updatedTables,
        financialSummary: updatedSummary,
        updatedAt: nowIso
      },
      result: newOrder
    };
  });

  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    financialSummary: saved.financialSummary,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.status(201).json({ success: true, order: createdOrder, ordersRevision: saved.ordersRevision, updatedAt: saved.updatedAt });
});

// Atomic single-order status update (preserves concurrent orders)
app.patch('/api/restaurants/:username/orders/:orderId/status', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const orderId = String(req.params.orderId || '').trim();
  const status = String(req.body?.status || '').trim();
  const allowedStatuses = new Set(['new', 'preparing', 'ready', 'served', 'cancelled']);
  if (!allowedStatuses.has(status)) {
    return res.status(400).json({ error: 'Statut de commande invalide.' });
  }
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const { saved, result: updatedOrder } = await mutateRestaurantDataAtomic(username, current => {
    const existingOrders = Array.isArray(current.orders) ? current.orders : [];
    let found: any = null;
    const nowIso = new Date().toISOString();
    const updatedOrders = existingOrders.map((o: any) => {
      if (o && o.id === orderId) {
        found = { ...o, status, updatedAt: nowIso };
        return found;
      }
      return o;
    });
    if (!found) {
      return { skipWrite: true, result: null };
    }
    return {
      updated: { orders: updatedOrders, updatedAt: nowIso },
      result: found
    };
  });

  if (!updatedOrder) {
    return res.status(404).json({ error: 'Commande introuvable.' });
  }

  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    financialSummary: saved.financialSummary,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.json({ success: true, order: updatedOrder, ordersRevision: saved.ordersRevision, updatedAt: saved.updatedAt });
});

// Atomic order payment (marks paid & frees table without overwriting concurrent orders)
app.post('/api/restaurants/:username/orders/:orderId/pay', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const orderId = String(req.params.orderId || '').trim();
  const paymentMethod = String(req.body?.paymentMethod || 'cash');
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const { saved, result: paidOrder } = await mutateRestaurantDataAtomic(username, current => {
    const existingOrders = Array.isArray(current.orders) ? current.orders : [];
    let found: any = null;
    const nowIso = new Date().toISOString();
    const updatedOrders = existingOrders.map((o: any) => {
      if (o && o.id === orderId) {
        found = {
          ...o,
          paymentStatus: 'paid',
          paymentMethod,
          status: o.status === 'new' || o.status === 'preparing' ? 'served' : o.status,
          updatedAt: nowIso
        };
        return found;
      }
      return o;
    });
    if (!found) {
      return { skipWrite: true, result: null };
    }
    const updatedTables = (current.tables || []).map((t: any) =>
      t.currentOrderId === orderId ? { ...t, status: 'available', currentOrderId: undefined } : t
    );
    const updatedSummary = computeServerFinancialSummary(updatedOrders, current.financialSummary);
    return {
      updated: { orders: updatedOrders, tables: updatedTables, financialSummary: updatedSummary, updatedAt: nowIso },
      result: found
    };
  });

  if (!paidOrder) return res.status(404).json({ error: 'Commande introuvable.' });

  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    financialSummary: saved.financialSummary,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.json({ success: true, order: paidOrder, ordersRevision: saved.ordersRevision, updatedAt: saved.updatedAt });
});

// Atomic order cancellation (cancels & frees table without overwriting concurrent orders)
app.post('/api/restaurants/:username/orders/:orderId/cancel', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const orderId = String(req.params.orderId || '').trim();
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 160) : '';
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const { saved, result: cancelledOrder } = await mutateRestaurantDataAtomic(username, current => {
    const existingOrders = Array.isArray(current.orders) ? current.orders : [];
    let found: any = null;
    const nowIso = new Date().toISOString();
    const updatedOrders = existingOrders.map((o: any) => {
      if (o && o.id === orderId) {
        found = {
          ...o,
          status: 'cancelled',
          notes: reason ? `${o.notes ? o.notes + ' | ' : ''}Annulé: ${reason}` : o.notes,
          updatedAt: nowIso
        };
        return found;
      }
      return o;
    });
    if (!found) {
      return { skipWrite: true, result: null };
    }
    const updatedTables = (current.tables || []).map((t: any) =>
      t.currentOrderId === orderId ? { ...t, status: 'available', currentOrderId: undefined } : t
    );
    const updatedSummary = computeServerFinancialSummary(updatedOrders, current.financialSummary);
    return {
      updated: { orders: updatedOrders, tables: updatedTables, financialSummary: updatedSummary, updatedAt: nowIso },
      result: found
    };
  });

  if (!cancelledOrder) return res.status(404).json({ error: 'Commande introuvable.' });

  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    financialSummary: saved.financialSummary,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.json({ success: true, order: cancelledOrder, ordersRevision: saved.ordersRevision, updatedAt: saved.updatedAt });
});

// Dedicated fast endpoint for immediate orders sync (protected)
app.post('/api/restaurants/:username/orders', async (req, res) => {
  if (!verifySameOriginIfPresent(req)) {
    return res.status(403).json({ error: 'Origine non autorisée.' });
  }
  const username = (req.params.username || '').toLowerCase().trim();
  const session = await requireRestaurantSession(req, res, username);
  if (!session) return;

  const { orders, tables } = req.body;
  const { saved } = await mutateRestaurantDataAtomic(username, current => {
    const timestamp = new Date().toISOString();
    const updated: any = { updatedAt: timestamp };
    if (Array.isArray(orders)) {
      updated.orders = orders;
      updated.financialSummary = computeServerFinancialSummary(orders, current.financialSummary);
    }
    if (Array.isArray(tables)) {
      updated.tables = tables;
    }
    return { updated, result: true };
  });

  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    financialSummary: saved.financialSummary,
    updatedAt: saved.updatedAt,
    ordersRevision: saved.ordersRevision
  });

  res.json({ success: true, updatedAt: saved.updatedAt, ordersRevision: saved.ordersRevision });
});

// ---------------- PUBLIC QR MENU & CUSTOMER ORDERING ENDPOINTS ----------------

const isPrivateOrPreviewHostname = (hostname: string): boolean => {
  const h = (hostname || '').toLowerCase().trim().replace(/^\[|\]$/g, '');
  if (
    !h ||
    h.startsWith('ais-dev-') ||
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local')
  ) {
    return true;
  }
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
  const match172 = h.match(/^172\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/);
  if (match172 && Number(match172[1]) >= 16 && Number(match172[1]) <= 31) return true;
  return false;
};

const sanitizePublicBaseUrl = (candidate?: string): string => {
  const raw = (candidate || '').trim();
  if (!raw) return '';
  try {
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'https:' || isPrivateOrPreviewHostname(parsed.hostname)) {
      return '';
    }
    const cleanPath = parsed.pathname.replace(/\/menu(\/.*)?$/i, '').replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return '';
  }
};

// Expose same-server origin & optional configured PUBLIC_URL for QR code generation (no secrets)
app.get('/api/public/server-info', (req, res) => {
  const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const forwardedProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
  const rawOrigin = forwardedHost ? `${forwardedProto}://${forwardedHost}` : '';
  const hostnameOnly = forwardedHost.split(':')[0] || '';
  const isPreviewProxy =
    !rawOrigin ||
    !rawOrigin.startsWith('https://') ||
    isPrivateOrPreviewHostname(hostnameOnly);

  const envCandidates = [
    process.env.PUBLIC_URL,
    process.env.PUBLIC_APP_URL,
    process.env.SHARED_APP_URL,
    process.env.APP_URL
  ];
  const configuredPublicUrl =
    envCandidates.map(sanitizePublicBaseUrl).find(Boolean) || '';

  res.json({
    sameServer: true,
    menuPath: '/menu',
    configuredPublicUrl,
    requestOrigin: rawOrigin,
    isPreviewProxy
  });
});

const isPrivateIpAddress = (ip: string): boolean => {
  const addr = (ip || '').toLowerCase().trim().replace(/^\[|\]$/g, '');
  if (!addr) return true;
  if (addr.startsWith('::ffff:')) {
    return isPrivateIpAddress(addr.slice(7));
  }
  if (addr === '::1' || addr === '::' || addr.startsWith('fe80:') || addr.startsWith('fc') || addr.startsWith('fd')) {
    return true;
  }
  const parts = addr.split('.');
  if (parts.length === 4 && parts.every(p => /^\d+$/.test(p))) {
    const [a, b] = parts.map(Number);
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }
  return false;
};

// Server-side reachability check so QR modal never shows a fake "ready" status for a 503/404 host
app.get('/api/public/check-url', async (req, res) => {
  const raw = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  const cleanBase = sanitizePublicBaseUrl(raw);
  if (!cleanBase) {
    return res.status(400).json({
      reachable: false,
      status: 0,
      reason: 'URL HTTPS publique invalide.'
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(cleanBase);
  } catch {
    return res.status(400).json({ reachable: false, status: 0, reason: 'URL invalide.' });
  }

  if (parsed.port && parsed.port !== '443') {
    return res.status(400).json({ reachable: false, status: 0, reason: 'Seul le port HTTPS 443 est autorisé.' });
  }

  try {
    const resolved = await dns.promises.lookup(parsed.hostname, { all: true });
    if (!resolved.length || resolved.some(entry => isPrivateIpAddress(entry.address))) {
      return res.status(400).json({
        reachable: false,
        status: 0,
        reason: 'Adresse IP privée ou locale refusée.'
      });
    }
  } catch {
    return res.json({
      reachable: false,
      status: 0,
      reason: 'Domaine introuvable (DNS).'
    });
  }

  const probeEndpoint = async (targetPath: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await fetch(`${parsed.origin}${targetPath}`, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { Accept: 'application/json, text/html' }
      });
      await response.body?.cancel().catch(() => {});
      return response.status;
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    let status = await probeEndpoint('/menu');
    if (status === 404) {
      status = await probeEndpoint('/api/health');
    }
    const reachable = status >= 200 && status < 300;
    const reason = reachable
      ? `Serveur en ligne (HTTP ${status})`
      : status === 503
      ? 'HTTP 503 Service Unavailable — le serveur Cloud Run ne répond pas.'
      : status === 404
      ? 'HTTP 404 Not Found — aucune version publiée trouvée à cette adresse.'
      : status >= 300 && status < 400
      ? `Redirection détectée (HTTP ${status}) — vérifiez que le lien est public sans connexion.`
      : `Le serveur a répondu avec HTTP ${status}.`;
    return res.json({ reachable, status, reason });
  } catch (err: any) {
    const isTimeout = err?.name === 'AbortError';
    return res.json({
      reachable: false,
      status: 0,
      reason: isTimeout
        ? 'Délai dépassé — le serveur ne répond pas.'
        : 'Impossible de joindre le serveur HTTPS.'
    });
  }
});

// Read-only public menu endpoint (NEVER returns PINs, staff info, finances, or existing orders)
app.get(['/api/public/menu', '/api/public/menu/:username'], async (req, res) => {
  try {
    const requestedKey = (req.params.username || (req.query.r as string) || '').trim();
    const { restaurant, approvedSummaries } = await resolvePublicRestaurant(requestedKey);

    if (!restaurant) {
      return res.status(404).json({
        error: requestedKey
          ? "Le menu de cet établissement est introuvable ou n'est pas encore actif."
          : "Aucun établissement public disponible pour le moment."
      });
    }

    const restData = await getCentralRestaurantData(restaurant.username);
    const rawMenu = Array.isArray(restData.menuItems) ? restData.menuItems : INITIAL_MENU_ITEMS;

    const publicMenuItems = rawMenu
      .filter((item: any) => item && item.isAvailable !== false)
      .map((item: any) => ({
        id: String(item.id),
        name: String(item.name),
        category: String(item.category || 'Autres'),
        price: Math.round(Number(item.price || 0) * 100) / 100,
        description: item.description ? String(item.description) : '',
        image: item.image ? String(item.image) : undefined,
        options: Array.isArray(item.options) ? item.options.map((o: any) => String(o)) : undefined,
        isChefSpecial: Boolean(item.isChefSpecial || item.isSpecial)
      }));

    // Preserve default category order then append custom categories from menu items
    const itemCategories = Array.from(new Set(publicMenuItems.map((i: any) => i.category)));
    const orderedCategories = [
      ...MENU_CATEGORIES.filter(cat => cat !== 'Tous' && itemCategories.includes(cat)),
      ...itemCategories.filter(cat => !MENU_CATEGORIES.includes(cat as any))
    ];

    const rawTables =
      Array.isArray(restData.tables) && restData.tables.length > 0 ? restData.tables : INITIAL_TABLES;
    const publicTables = rawTables
      .map((t: any) => ({
        id: Number(t.id),
        number: Number(t.number),
        seats: Number(t.seats || 4),
        section:
          t.section === 'Main Hall'
            ? 'Salle Principale'
            : t.section === 'Terrace'
            ? 'Terrasse'
            : t.section === 'VIP Lounge'
            ? 'Salon VIP'
            : String(t.section || 'Salle Principale')
      }))
      .sort((a: any, b: any) => a.number - b.number);

    return res.json({
      success: true,
      restaurant: toPublicEstablishmentSummary(restaurant),
      availableRestaurants: !requestedKey ? approvedSummaries : undefined,
      categories: ['Tous', ...orderedCategories],
      menuItems: publicMenuItems,
      tables: publicTables
    });
  } catch (err) {
    console.error('Public menu fetch error:', err);
    return res.status(500).json({ error: "Impossible de charger le menu public." });
  }
});

// Public customer order creation with strict server-side price verification & table linking
app.post('/api/public/menu/:username/orders', async (req, res) => {
  try {
    const requestedKey = (req.params.username || '').trim();
    const { restaurant } = await resolvePublicRestaurant(requestedKey);

    if (!restaurant) {
      return res.status(404).json({
        error: "Établissement introuvable ou non actif."
      });
    }

    const tableNumber = Number(req.body?.tableNumber);
    if (!Number.isInteger(tableNumber) || tableNumber <= 0) {
      return res.status(400).json({
        error: "Veuillez sélectionner un numéro de table valide."
      });
    }

    const rawItems = req.body?.items;
    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return res.status(400).json({
        error: "Votre panier est vide."
      });
    }
    if (rawItems.length > 50) {
      return res.status(400).json({
        error: "Trop d'articles différents dans une seule commande (maximum 50)."
      });
    }

    const restData = await getCentralRestaurantData(restaurant.username);
    const restaurantTables =
      Array.isArray(restData.tables) && restData.tables.length > 0 ? restData.tables : INITIAL_TABLES;
    const validTable = restaurantTables.some((t: any) => Number(t.number) === tableNumber);
    if (!validTable) {
      return res.status(400).json({
        error: `La Table ${tableNumber} n'existe pas dans cet établissement.`
      });
    }

    const authoritativeMenu = Array.isArray(restData.menuItems) ? restData.menuItems : INITIAL_MENU_ITEMS;
    const menuMap = new Map<string, any>();
    for (const m of authoritativeMenu) {
      if (m && m.id) {
        menuMap.set(String(m.id), m);
      }
    }

    const verifiedItems: any[] = [];
    let subtotal = 0;

    for (let idx = 0; idx < rawItems.length; idx++) {
      const entry = rawItems[idx];
      const menuItemId = String(entry?.menuItemId || '').trim();
      const quantity = Number(entry?.quantity);

      if (!menuItemId) {
        return res.status(400).json({ error: "Identifiant de plat manquant dans le panier." });
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        return res.status(400).json({ error: "Quantité invalide (doit être entre 1 et 50)." });
      }

      const menuItem = menuMap.get(menuItemId);
      if (!menuItem) {
        return res.status(400).json({ error: "Un article du panier n'existe plus dans le menu." });
      }
      if (menuItem.isAvailable === false) {
        return res.status(400).json({
          error: `Désolé, "${menuItem.name}" n'est plus disponible actuellement.`
        });
      }

      let selectedOption: string | undefined;
      if (Array.isArray(menuItem.options) && menuItem.options.length > 0 && entry?.selectedOption) {
        const candidateOpt = String(entry.selectedOption).trim();
        if (!menuItem.options.includes(candidateOpt)) {
          return res.status(400).json({
            error: `Option invalide pour "${menuItem.name}".`
          });
        }
        selectedOption = candidateOpt;
      }

      const customNotes =
        typeof entry?.customNotes === 'string' && entry.customNotes.trim()
          ? entry.customNotes.trim().slice(0, 140)
          : undefined;

      // Authoritative price strictly computed on the server (never trusts client price)
      const authoritativePrice = Math.round(Number(menuItem.price || 0) * 100) / 100;
      if (!Number.isFinite(authoritativePrice) || authoritativePrice < 0) {
        return res.status(400).json({ error: `Prix invalide pour "${menuItem.name}".` });
      }

      subtotal = Math.round((subtotal + authoritativePrice * quantity) * 100) / 100;

      verifiedItems.push({
        id: `oi-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        menuItemId: String(menuItem.id),
        name: String(menuItem.name),
        price: authoritativePrice,
        quantity,
        ...(selectedOption ? { selectedOption } : {}),
        ...(customNotes ? { customNotes } : {})
      });
    }

    const total = subtotal;
    const clientOrderKey =
      typeof req.body?.clientOrderKey === 'string' && req.body.clientOrderKey.trim()
        ? req.body.clientOrderKey.trim().slice(0, 80)
        : '';

    const customerName =
      typeof req.body?.customerName === 'string' && req.body.customerName.trim()
        ? req.body.customerName.trim().slice(0, 60)
        : `Client Table ${tableNumber}`;
    const notes =
      typeof req.body?.notes === 'string' && req.body.notes.trim()
        ? req.body.notes.trim().slice(0, 240)
        : '';

    const itemSignature = verifiedItems
      .map(i => `${i.menuItemId}:${i.quantity}:${i.selectedOption || ''}:${i.customNotes || ''}`)
      .sort()
      .join('|');

    const { saved, result: txResult } = await mutateRestaurantDataAtomic(restaurant.username, current => {
      const existingOrders = Array.isArray(current.orders) ? current.orders : [];

      // Idempotency / duplicate protection for double-taps & flaky mobile retries
      if (clientOrderKey) {
        const dup = existingOrders.find((o: any) => o && o.clientOrderKey === clientOrderKey);
        if (dup) {
          return { skipWrite: true, result: { order: dup, duplicate: true } };
        }
      } else {
        const nowMs = Date.now();
        const recentDup = existingOrders.find((o: any) => {
          if (!o || Number(o.tableNumber) !== tableNumber || o.customerName !== customerName) return false;
          const ageMs = nowMs - new Date(o.createdAt || 0).getTime();
          if (ageMs < 0 || ageMs > 10000) return false;
          const sig = (Array.isArray(o.items) ? o.items : [])
            .map((i: any) => `${i.menuItemId}:${i.quantity}:${i.selectedOption || ''}:${i.customNotes || ''}`)
            .sort()
            .join('|');
          return sig === itemSignature;
        });
        if (recentDup) {
          return { skipWrite: true, result: { order: recentDup, duplicate: true } };
        }
      }

      const nextOrderNum =
        existingOrders.length > 0
          ? Math.max(...existingOrders.map((o: any) => Number(o.orderNumber) || 100)) + 1
          : 101;
      const nowIso = new Date().toISOString();

      const newOrder: any = {
        id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: nextOrderNum,
        customerName,
        tableNumber,
        items: verifiedItems,
        subtotal,
        discount: 0,
        total,
        status: 'new' as const,
        paymentStatus: 'unpaid' as const,
        notes,
        createdBy: `Menu QR · Table ${tableNumber}`,
        ...(clientOrderKey ? { clientOrderKey } : {}),
        createdAt: nowIso,
        updatedAt: nowIso
      };

      const updatedOrders = [newOrder, ...existingOrders];
      const currentTables = Array.isArray(current.tables) && current.tables.length > 0 ? current.tables : restaurantTables;
      const updatedTables = currentTables.map((t: any) =>
        Number(t.number) === tableNumber
          ? { ...t, status: 'occupied', currentOrderId: newOrder.id }
          : t
      );
      const updatedFinancialSummary = computeServerFinancialSummary(updatedOrders, current.financialSummary);

      return {
        updated: {
          orders: updatedOrders,
          tables: updatedTables,
          financialSummary: updatedFinancialSummary,
          updatedAt: nowIso
        },
        result: { order: newOrder, duplicate: false }
      };
    });

    const newOrder = txResult.order;

    if (!txResult.duplicate) {
      broadcastToRestaurant(restaurant.username, {
        type: 'orders_update',
        orders: saved.orders,
        tables: saved.tables,
        financialSummary: saved.financialSummary,
        updatedAt: saved.updatedAt,
        ordersRevision: saved.ordersRevision
      });
    }

    return res.status(txResult.duplicate ? 200 : 201).json({
      success: true,
      duplicate: Boolean(txResult.duplicate),
      order: {
        id: newOrder.id,
        orderNumber: newOrder.orderNumber,
        customerName: newOrder.customerName,
        tableNumber: newOrder.tableNumber,
        items: newOrder.items,
        subtotal: newOrder.subtotal,
        total: newOrder.total,
        status: newOrder.status,
        notes: newOrder.notes,
        createdAt: newOrder.createdAt,
        currency: restaurant.currency || 'DH'
      }
    });
  } catch (err) {
    console.error('Public order creation error:', err);
    return res.status(500).json({ error: "Erreur lors de l'enregistrement de votre commande." });
  }
});

// ---------------- VITE & STATIC SERVING ----------------

async function startServer() {
  if (!isProductionMode) {
    let activeHandler: express.RequestHandler | null = null;
    const viteInitPromise = (async () => {
      try {
        const { createServer: createViteServer } = await import('vite');
        const vite = await createViteServer({
          server: { middlewareMode: true },
          appType: 'spa'
        });
        activeHandler = vite.middlewares;
      } catch (e) {
        console.warn('Vite middleware initialization error:', e);
        const distPath = path.join(process.cwd(), 'dist');
        if (fs.existsSync(path.join(distPath, 'index.html'))) {
          const staticHandler = express.static(distPath);
          activeHandler = (req, res, next) => {
            staticHandler(req, res, (err?: any) => {
              if (err) return next(err);
              res.sendFile(path.join(distPath, 'index.html'));
            });
          };
        }
      }
    })();

    app.use(async (req, res, next) => {
      await viteInitPromise;
      if (activeHandler) {
        return activeHandler(req, res, next);
      }
      return next();
    });
  } else {
    const candidateDistPaths = [
      path.join(process.cwd(), 'dist'),
      resolvedDir,
      path.join(resolvedDir, 'dist'),
      path.join(resolvedDir, '..')
    ];
    const distPath =
      candidateDistPaths.find(p => fs.existsSync(path.join(p, 'index.html'))) ||
      path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
