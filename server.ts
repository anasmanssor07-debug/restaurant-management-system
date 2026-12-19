import express from 'express';
import path from 'path';
import fs from 'fs';
import dns from 'dns';
import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  deleteDoc,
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

function verifyAdminPin(req: express.Request): boolean {
  const pinHeader = (req.headers['x-admin-pin'] as string) || '';
  const pinBody = req.body?.adminPin || '';
  const pin = (pinHeader || pinBody).trim();
  return pin === '121107' || pin === '8426';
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

// Get all registered accounts directly from central database
app.get('/api/accounts', async (req, res) => {
  const accounts = await getCentralAccounts();
  res.json({ accounts });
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

  // Security: FORCE status to 'pending' (ordinary user cannot self-approve or elevate to admin)
  const newAccount = {
    ...accountData,
    id: uniqueId,
    username: cleanUsername,
    passwordPin: cleanPin,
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
    account: newAccount,
    accounts: updatedAccounts,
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

  const newAccount = {
    ...accountData,
    id: uniqueId,
    username: finalUsername || `rest_${Date.now()}`,
    passwordPin: cleanPin,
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
    account: newAccount,
    accounts: updatedAccounts,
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
    account: updatedAcc,
    accounts: allAccounts,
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
    account: updatedAcc,
    accounts: allAccounts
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
    accounts: allAccounts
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

// Login restaurant account - Enforces central status (Approved only, rejects Pending & Rejected)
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

  if (matched.passwordPin !== cleanPin) {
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

  // Fetch restaurant scoped data from central database (Firestore + cache)
  const restaurantData = await getCentralRestaurantData(matched.username);

  res.json({
    success: true,
    account: matched,
    data: restaurantData
  });
});

// Update restaurant account information (PINs, Name, Currency, etc.)
app.post('/api/accounts/update-info', async (req, res) => {
  const { username, restaurantName, address, phone, currency, tagline, receiptFooter, ordersStockPin, ordersPin, stockPin, reportsPin, brandColor, publicMenuBaseUrl } = req.body;
  const cleanUser = (username || '').trim().toLowerCase();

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
    account: matched,
    accounts: updatedAccounts
  });
});

// Reset password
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

  matched.passwordPin = cleanPin;
  await saveAccountToCentral(matched);

  res.json({
    success: true,
    account: matched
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

// SSE stream endpoint for instant multi-device synchronization (PC, mobile, tablet, kitchen screen)
app.get('/api/restaurants/:username/stream', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  if (!username) {
    return res.status(400).end();
  }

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

// Get restaurant scoped data (orders, inventory, tables, stockMovements, menuItems)
app.get('/api/restaurants/:username/data', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  const data = await getCentralRestaurantData(username);
  res.json({ success: true, data });
});

// Save restaurant scoped data
app.post('/api/restaurants/:username/data', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  const payload = req.body;
  const saved = await saveCentralRestaurantData(username, payload);

  // Broadcast in real-time to all connected devices (especially Kitchen & Bar displays)
  broadcastToRestaurant(username, {
    type: 'data_updated',
    data: saved,
    updatedAt: saved.updatedAt
  });

  res.json({ success: true, updatedAt: saved.updatedAt });
});

// Dedicated fast endpoint for immediate orders sync
app.post('/api/restaurants/:username/orders', async (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  const { orders, tables } = req.body;

  const existing = await getCentralRestaurantData(username);
  const timestamp = new Date().toISOString();
  const updatedPayload: any = {
    ...existing,
    updatedAt: timestamp
  };
  if (Array.isArray(orders)) {
    updatedPayload.orders = orders;
  }
  if (Array.isArray(tables)) {
    updatedPayload.tables = tables;
  }

  const saved = await saveCentralRestaurantData(username, updatedPayload);

  // Instant broadcast to all screens
  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: saved.orders,
    tables: saved.tables,
    updatedAt: timestamp
  });

  res.json({ success: true, updatedAt: timestamp });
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
    const customerName =
      typeof req.body?.customerName === 'string' && req.body.customerName.trim()
        ? req.body.customerName.trim().slice(0, 60)
        : `Client Table ${tableNumber}`;
    const notes =
      typeof req.body?.notes === 'string' && req.body.notes.trim()
        ? req.body.notes.trim().slice(0, 240)
        : '';

    const existingOrders = Array.isArray(restData.orders) ? restData.orders : [];
    const nextOrderNum =
      existingOrders.length > 0
        ? Math.max(...existingOrders.map((o: any) => Number(o.orderNumber) || 100)) + 1
        : 101;
    const nowIso = new Date().toISOString();

    const newOrder = {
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
      createdAt: nowIso,
      updatedAt: nowIso
    };

    const updatedOrders = [newOrder, ...existingOrders];
    const updatedTables = restaurantTables.map((t: any) =>
      Number(t.number) === tableNumber
        ? { ...t, status: 'occupied', currentOrderId: newOrder.id }
        : t
    );

    const updatedFinancialSummary = {
      ...(restData.financialSummary || generateDefaultRestaurantData(restaurant.restaurantName).financialSummary),
      totalOrdersToday: updatedOrders.length
    };

    await saveCentralRestaurantData(restaurant.username, {
      ...restData,
      orders: updatedOrders,
      tables: updatedTables,
      financialSummary: updatedFinancialSummary,
      updatedAt: nowIso
    });

    broadcastToRestaurant(restaurant.username, {
      type: 'orders_update',
      orders: updatedOrders,
      tables: updatedTables,
      updatedAt: nowIso
    });

    return res.status(201).json({
      success: true,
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
