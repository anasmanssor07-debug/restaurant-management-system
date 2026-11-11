import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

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

// Data storage directory & file
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'restaurants_db.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initial seed accounts if db doesn't exist (Kept empty: do not auto-add active establishments)
const DEFAULT_ACCOUNTS: any[] = [];

function generateDefaultRestaurantData(restaurantName: string = 'Restaurant') {
  return {
    orders: [],
    stockMovements: [],
    tables: [
      // Salle Principale
      { id: 1, number: 1, seats: 2, section: 'Salle Principale', status: 'available' },
      { id: 2, number: 2, seats: 4, section: 'Salle Principale', status: 'available' },
      { id: 3, number: 3, seats: 4, section: 'Salle Principale', status: 'available' },
      { id: 4, number: 4, seats: 6, section: 'Salle Principale', status: 'available' },
      { id: 5, number: 5, seats: 2, section: 'Salle Principale', status: 'available' },
      { id: 6, number: 6, seats: 8, section: 'Salle Principale', status: 'available' },
      // Terrasse
      { id: 7, number: 7, seats: 2, section: 'Terrasse', status: 'available' },
      { id: 8, number: 8, seats: 4, section: 'Terrasse', status: 'available' },
      { id: 9, number: 9, seats: 4, section: 'Terrasse', status: 'available' },
      { id: 10, number: 10, seats: 6, section: 'Terrasse', status: 'available' },
      { id: 11, number: 11, seats: 2, section: 'Terrasse', status: 'available' },
      { id: 12, number: 12, seats: 4, section: 'Terrasse', status: 'available' },
      // Salon VIP
      { id: 13, number: 13, seats: 6, section: 'Salon VIP', status: 'available' },
      { id: 14, number: 14, seats: 10, section: 'Salon VIP', status: 'available' },
      { id: 15, number: 15, seats: 4, section: 'Salon VIP', status: 'available' },
    ],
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
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing DB_FILE:', err);
  }
}

// ---------------- API ROUTES ----------------

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get all registered accounts
app.get('/api/accounts', (req, res) => {
  const db = loadDB();
  res.json({ accounts: db.accounts });
});

function normalizeStr(str: string): string {
  if (!str || typeof str !== 'string') return '';
  return str
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

// Register new restaurant account
app.post('/api/accounts/register', (req, res) => {
  const accountData = req.body;
  const cleanName = (accountData.restaurantName || '').trim();
  const baseUsername = (accountData.username || cleanName).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'rest';
  const cleanPin = (accountData.passwordPin || '').trim();

  if (!cleanName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }
  if (!cleanPin || cleanPin.length < 4) {
    return res.status(400).json({ error: "Le mot de passe / code PIN doit contenir au moins 4 caractères." });
  }

  const db = loadDB();

  // Check restaurant name collision (case-insensitive & normalized)
  const normNewName = normalizeStr(cleanName);
  if (!normNewName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }

  const exists = db.accounts.some(acc => {
    if (!acc || acc.status === 'rejected') return false;
    const existingName = normalizeStr(acc.restaurantName);
    return existingName.length > 0 && existingName === normNewName;
  });

  if (exists) {
    return res.status(400).json({
      error: `Un établissement nommé "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
    });
  }

  // Ensure username uniqueness
  let cleanUsername = accountData.username || baseUsername;
  if (db.accounts.some(acc => (acc.username || '').toLowerCase() === cleanUsername.toLowerCase())) {
    cleanUsername = `${cleanUsername}_${Date.now().toString().slice(-4)}`;
  }

  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w: string) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'R';

  const newAccount = {
    ...accountData,
    id: accountData.id || `rest-${Date.now()}`,
    username: cleanUsername || `rest_${Date.now()}`,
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
    status: accountData.status || 'pending', // Demande en attente de validation par le Super Admin
    submittedAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };

  db.accounts.unshift(newAccount);

  // Initialize new account with default tables and inventory on server
  db.restaurantData[newAccount.username.toLowerCase()] = generateDefaultRestaurantData(newAccount.restaurantName);

  saveDB(db);

  res.json({
    success: true,
    message: newAccount.status === 'pending'
      ? `Votre demande de création d'établissement pour "${newAccount.restaurantName}" a été transmise avec succès ! Elle est visible dans l'Espace Admin.`
      : `L'établissement "${newAccount.restaurantName}" a été créé et activé avec succès !`,
    account: newAccount,
    accounts: db.accounts,
    data: db.restaurantData[newAccount.username.toLowerCase()]
  });
});

// Super Admin: Create direct pre-approved restaurant
app.post('/api/admin/create-restaurant', (req, res) => {
  const accountData = req.body;
  const cleanName = (accountData.restaurantName || '').trim();
  const cleanUsername = (accountData.username || cleanName).trim().toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const cleanPin = (accountData.passwordPin || '').trim();

  if (!cleanName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }
  if (!cleanPin || cleanPin.length < 4) {
    return res.status(400).json({ error: "Le mot de passe / code PIN doit contenir au moins 4 caractères." });
  }

  const db = loadDB();
  const normNewName = normalizeStr(cleanName);
  if (!normNewName) {
    return res.status(400).json({ error: "Veuillez indiquer le nom de votre établissement." });
  }

  const exists = db.accounts.some(acc => {
    if (!acc || acc.status === 'rejected') return false;
    const existingName = normalizeStr(acc.restaurantName);
    return existingName.length > 0 && existingName === normNewName;
  });

  if (exists) {
    return res.status(400).json({
      error: `Un établissement nommé "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
    });
  }

  let finalUsername = cleanUsername;
  if (db.accounts.some(acc => (acc.username || '').toLowerCase() === finalUsername.toLowerCase())) {
    finalUsername = `${finalUsername}_${Date.now().toString().slice(-4)}`;
  }

  const initials = cleanName
    .split(' ')
    .filter(Boolean)
    .map((w: string) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'R';

  const newAccount = {
    ...accountData,
    id: `rest-${Date.now()}`,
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
    status: accountData.status || 'approved',
    submittedAt: new Date().toISOString(),
    createdAt: new Date().toISOString()
  };

  db.accounts.unshift(newAccount);
  db.restaurantData[newAccount.username.toLowerCase()] = generateDefaultRestaurantData(newAccount.restaurantName);
  saveDB(db);

  res.json({
    success: true,
    message: `L'établissement "${newAccount.restaurantName}" a été ajouté avec succès.`,
    account: newAccount,
    accounts: db.accounts,
    data: db.restaurantData[newAccount.username.toLowerCase()]
  });
});

// Super Admin: Approve restaurant
app.post('/api/admin/approve-restaurant', (req, res) => {
  const { restaurantId, account } = req.body;
  const db = loadDB();
  let acc = db.accounts.find(a => a.id === restaurantId || a.username === restaurantId);

  if (!acc && account) {
    acc = {
      ...account,
      id: account.id || restaurantId || `rest-${Date.now()}`,
      username: (account.username || restaurantId).toLowerCase(),
      status: 'approved',
      approvedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    db.accounts.unshift(acc);
  } else if (!acc) {
    return res.status(404).json({ error: "Établissement introuvable." });
  }

  acc.status = 'approved';
  acc.approvedAt = new Date().toISOString();
  delete acc.rejectionReason;

  const uKey = acc.username.toLowerCase();
  if (!db.restaurantData[uKey]) {
    db.restaurantData[uKey] = generateDefaultRestaurantData(acc.restaurantName);
  }

  saveDB(db);

  res.json({
    success: true,
    message: `La demande pour "${acc.restaurantName}" a été validée et activée avec succès !`,
    account: acc,
    accounts: db.accounts,
    data: db.restaurantData[uKey]
  });
});

// Super Admin: Reject restaurant
app.post('/api/admin/reject-restaurant', (req, res) => {
  const { restaurantId, reason } = req.body;
  const db = loadDB();
  const acc = db.accounts.find(a => a.id === restaurantId || a.username === restaurantId);

  if (!acc) {
    return res.status(404).json({ error: "Établissement introuvable." });
  }

  acc.status = 'rejected';
  acc.rejectionReason = (reason || "Non conforme aux critères de l'application.").trim();
  acc.rejectedAt = new Date().toISOString();
  saveDB(db);

  res.json({
    success: true,
    message: `La demande pour "${acc.restaurantName}" a été refusée.`,
    account: acc,
    accounts: db.accounts
  });
});

// Super Admin: Delete restaurant
app.post('/api/admin/delete-restaurant', (req, res) => {
  const { restaurantId } = req.body;
  const db = loadDB();
  const idx = db.accounts.findIndex(a => a.id === restaurantId || a.username === restaurantId);

  if (idx === -1) {
    return res.status(404).json({ error: "Établissement introuvable." });
  }

  const [deletedAcc] = db.accounts.splice(idx, 1);
  if (deletedAcc && deletedAcc.username && db.restaurantData[deletedAcc.username]) {
    delete db.restaurantData[deletedAcc.username];
  }
  saveDB(db);

  res.json({
    success: true,
    message: `L'établissement "${deletedAcc.restaurantName}" a été supprimé.`,
    accounts: db.accounts
  });
});

// Super Admin: Reset all establishments completely
app.post('/api/admin/reset-all-establishments', (req, res) => {
  const db: RestaurantDB = {
    accounts: [],
    restaurantData: {}
  };
  saveDB(db);

  res.json({
    success: true,
    message: "Tous les établissements ont été réinitialisés.",
    accounts: []
  });
});

// Login restaurant account
app.post('/api/accounts/login', (req, res) => {
  const { usernameOrEmail, passwordPin } = req.body;
  const rawInput = (usernameOrEmail || '').trim();
  const cleanInput = rawInput.toLowerCase();
  const normInput = normalizeStr(rawInput);
  const cleanDigits = rawInput.replace(/\D/g, '');
  const cleanPin = (passwordPin || '').trim();

  if (!rawInput) {
    return res.status(400).json({ error: "Veuillez renseigner le nom de votre établissement ou email." });
  }

  const db = loadDB();
  const matched = db.accounts.find(acc => {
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

  // Fetch restaurant scoped data
  const restaurantData = db.restaurantData[matched.username.toLowerCase()] || null;

  res.json({
    success: true,
    account: matched,
    data: restaurantData
  });
});

// Update restaurant account information (PINs, Name, Currency, etc.)
app.post('/api/accounts/update-info', (req, res) => {
  const { username, restaurantName, address, phone, currency, tagline, receiptFooter, ordersStockPin, ordersPin, stockPin, reportsPin, brandColor } = req.body;
  const cleanUser = (username || '').trim().toLowerCase();

  const db = loadDB();
  const accIndex = db.accounts.findIndex(a => a.username.toLowerCase() === cleanUser || normalizeStr(a.username) === normalizeStr(cleanUser));

  if (accIndex === -1) {
    return res.status(404).json({ error: "Établissement non trouvé." });
  }

  if (restaurantName) db.accounts[accIndex].restaurantName = restaurantName.trim();
  if (address !== undefined) db.accounts[accIndex].address = address;
  if (phone !== undefined) db.accounts[accIndex].phone = phone;
  if (currency !== undefined) db.accounts[accIndex].currency = currency;
  if (tagline !== undefined) db.accounts[accIndex].tagline = tagline;
  if (receiptFooter !== undefined) db.accounts[accIndex].receiptFooter = receiptFooter;
  if (ordersStockPin) db.accounts[accIndex].ordersStockPin = ordersStockPin.trim();
  if (ordersPin) db.accounts[accIndex].ordersPin = ordersPin.trim();
  if (stockPin) db.accounts[accIndex].stockPin = stockPin.trim();
  if (reportsPin) db.accounts[accIndex].reportsPin = reportsPin.trim();
  if (brandColor) db.accounts[accIndex].brandColor = brandColor;

  saveDB(db);

  res.json({
    success: true,
    account: db.accounts[accIndex],
    accounts: db.accounts
  });
});

// Reset password
app.post('/api/accounts/reset-password', (req, res) => {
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

  const db = loadDB();
  const matchedIndex = db.accounts.findIndex(acc => {
    const rName = (acc.restaurantName || '').toLowerCase();
    const uName = (acc.username || '').toLowerCase();
    const email = (acc.email || '').toLowerCase();
    const rPhoneDigits = (acc.phone || '').replace(/\D/g, '');
    const phoneMatch = cleanDigits.length >= 6 && rPhoneDigits.includes(cleanDigits);
    return rName === cleanInput || uName === cleanInput || email === cleanInput || phoneMatch;
  });

  if (matchedIndex === -1) {
    return res.status(404).json({
      error: "Aucun établissement trouvé avec ces informations."
    });
  }

  db.accounts[matchedIndex].passwordPin = cleanPin;
  saveDB(db);

  res.json({
    success: true,
    account: db.accounts[matchedIndex]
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
app.get('/api/restaurants/:username/stream', (req, res) => {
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

  // Send initial data immediately
  const db = loadDB();
  const currentData = db.restaurantData[username] || null;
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

// Get restaurant scoped data (orders, inventory, tables, stockMovements, etc.)
app.get('/api/restaurants/:username/data', (req, res) => {
  const username = (req.params.username || '').toLowerCase();
  const db = loadDB();
  let data = db.restaurantData[username];

  if (!data) {
    const acc = db.accounts.find(a => (a.username || '').toLowerCase() === username);
    data = generateDefaultRestaurantData(acc ? acc.restaurantName : username);
    db.restaurantData[username] = data;
    saveDB(db);
  }

  res.json({ success: true, data });
});

// Save restaurant scoped data
app.post('/api/restaurants/:username/data', (req, res) => {
  const username = (req.params.username || '').toLowerCase();
  const payload = req.body;

  const db = loadDB();
  const timestamp = payload.updatedAt || new Date().toISOString();
  db.restaurantData[username] = {
    ...(db.restaurantData[username] || generateDefaultRestaurantData(username)),
    ...payload,
    updatedAt: timestamp
  };
  saveDB(db);

  // Broadcast in real-time to all connected devices (especially Kitchen & Bar displays)
  broadcastToRestaurant(username, {
    type: 'data_updated',
    data: db.restaurantData[username],
    updatedAt: timestamp
  });

  res.json({ success: true, updatedAt: timestamp });
});

// Dedicated fast endpoint for immediate orders sync
app.post('/api/restaurants/:username/orders', (req, res) => {
  const username = (req.params.username || '').toLowerCase().trim();
  const { orders, tables } = req.body;

  const db = loadDB();
  if (!db.restaurantData[username]) {
    db.restaurantData[username] = generateDefaultRestaurantData(username);
  }

  const timestamp = new Date().toISOString();
  if (Array.isArray(orders)) {
    db.restaurantData[username].orders = orders;
  }
  if (Array.isArray(tables)) {
    db.restaurantData[username].tables = tables;
  }
  db.restaurantData[username].updatedAt = timestamp;
  saveDB(db);

  // Instant broadcast to all screens
  broadcastToRestaurant(username, {
    type: 'orders_update',
    orders: db.restaurantData[username].orders,
    tables: db.restaurantData[username].tables,
    updatedAt: timestamp
  });

  res.json({ success: true, updatedAt: timestamp });
});

// ---------------- VITE & STATIC SERVING ----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa'
      });
      app.use(vite.middlewares);
    } catch (e) {
      console.warn('Vite middleware initialization error:', e);
      const distPath = path.join(process.cwd(), 'dist');
      if (fs.existsSync(path.join(distPath, 'index.html'))) {
        app.use(express.static(distPath));
        app.get('*', (req, res) => {
          res.sendFile(path.join(distPath, 'index.html'));
        });
      }
    }
  } else {
    const distPath = fs.existsSync(path.join(process.cwd(), 'dist'))
      ? path.join(process.cwd(), 'dist')
      : __dirname;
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
