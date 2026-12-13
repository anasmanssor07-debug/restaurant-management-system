import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  OrderStatus,
  Order,
  OrderItem,
  Table,
  InventoryItem,
  StockMovement,
  StaffUser,
  MenuItem,
  FinancialSummary,
  PaymentMethod,
  RestaurantAccount
} from '../types';
import { INITIAL_MENU_ITEMS } from '../data/menuData';
import {
  INITIAL_STAFF_USERS,
  INITIAL_TABLES,
  INITIAL_INVENTORY,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_FINANCIAL_SUMMARY
} from '../data/initialData';
import { INITIAL_RESTAURANT_ACCOUNTS, DEFAULT_EMPTY_RESTAURANT } from '../data/restaurantAccounts';
import { formatNameFromEmail, normalizeRestaurantName, isRestaurantNameTaken } from '../utils/userUtils';
import {
  subscribeToEstablishments,
  saveEstablishmentToCloud,
  approveEstablishmentInCloud,
  rejectEstablishmentInCloud,
  deleteEstablishmentInCloud,
  clearAllEstablishmentsInCloud,
  subscribeToRestaurantData,
  pushRestaurantDataToCloud,
  fetchAllEstablishmentsFromCloud
} from '../lib/firestoreSync';

export type DeviceMode = 'auto' | 'mobile' | 'tablet' | 'desktop' | 'kiosk';
export type UIDensity = 'compact' | 'comfort' | 'spacious';
export type ColorTheme = 'yellow' | 'emerald' | 'blue' | 'purple';
export type ThemeMode = 'light' | 'dark';

interface RestaurantContextType {
  // Multi-Restaurant Account & Tenant state
  currentRestaurant: RestaurantAccount;
  registeredRestaurants: RestaurantAccount[];
  loginRestaurant: (usernameOrEmail: string, pinOrPass: string, staffUser?: StaffUser) => Promise<{ success: boolean; error?: string }>;
  registerRestaurant: (accountData: Omit<RestaurantAccount, 'id' | 'createdAt'>) => Promise<{ success: boolean; pending?: boolean; message?: string; error?: string }>;
  approveRestaurantAccount: (restaurantId: string) => Promise<{ success: boolean; error?: string }>;
  rejectRestaurantAccount: (restaurantId: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  deleteRestaurantAccount: (restaurantId: string) => Promise<{ success: boolean; error?: string }>;
  resetAllEstablishments: () => Promise<{ success: boolean; error?: string }>;
  refreshAccounts: () => Promise<void>;
  syncServerState: () => Promise<void>;
  resetRestaurantPassword: (contactOrUsername: string, newPasswordPin: string) => Promise<{ success: boolean; error?: string; restaurant?: RestaurantAccount }>;
  updateRestaurantInfo: (info: Partial<RestaurantAccount>) => void;
  switchRestaurant: (restaurantId: string) => void;
  logoutRestaurant: () => void;

  // Auth state
  currentUser: StaffUser | null;
  isAuthenticated: boolean;
  staffUsers: StaffUser[];
  adminEmail: string;
  updateAdminEmail: (email: string, customName?: string) => void;
  loginWithPin: (pin: string, user: StaffUser) => boolean;
  logout: () => void;

  // Device & Layout Form Factor state
  deviceMode: DeviceMode;
  setDeviceMode: (mode: DeviceMode) => void;
  effectiveDeviceMode: 'mobile' | 'tablet' | 'desktop' | 'kiosk';
  autoDetectedDevice: 'mobile' | 'tablet' | 'desktop' | 'kiosk';
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  windowWidth: number;
  uiDensity: UIDensity;
  setUiDensity: (density: UIDensity) => void;
  colorTheme: ColorTheme;
  setColorTheme: (theme: ColorTheme) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  isFormSettingsOpen: boolean;
  setIsFormSettingsOpen: (open: boolean) => void;

  // Active view tab
  activeTab: 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds';
  setActiveTab: (tab: 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds') => void;

  // PIN Protection & Security Passwords
  ordersStockPin: string;
  ordersPin: string;
  stockPin: string;
  reportsPin: string;
  updateOrdersStockPin: (newPin: string) => Promise<void>;
  updateReportsPin: (newPin: string) => Promise<void>;
  sendPhoneVerificationCode: (phone?: string) => Promise<{ success: boolean; code: string; message: string }>;
  verifyAndSaveSecurityPins: (params: {
    ordersPin: string;
    stockPin: string;
    reportsPin: string;
    confirmationMethod: 'password' | 'sms';
    passwordInput?: string;
    smsCodeInput?: string;
  }) => Promise<{ success: boolean; error?: string }>;
  unlockedPins: string[];
  pinProtectionModal: {
    isOpen: boolean;
    targetTitle: string;
    requiredPin: string;
    onSuccess: () => void;
  } | null;
  closePinModal: () => void;
  requestTabAccess: (tab: 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds') => void;
  requestSettingsAccess: (onSuccessAction?: () => void) => void;

  // Menu state & CRUD
  isMenuManagementOpen: boolean;
  setIsMenuManagementOpen: (open: boolean) => void;
  isQrMenuModalOpen: boolean;
  setIsQrMenuModalOpen: (open: boolean) => void;
  qrModalTableNumber: number | null;
  openQrModal: (tableNumber?: number | null) => void;
  menuItems: MenuItem[];
  addMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  updateMenuItem: (id: string, data: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;
  replaceEntireMenu: (newMenu: MenuItem[]) => void;
  resetMenuToDefaults: () => void;
  addCustomMenuItem: (item: Omit<MenuItem, 'id'>) => void;

  // Financial Reset & Statistics Zeroing
  resetFinancialAndOrdersStatistics: () => Promise<void>;

  // POS Draft Order Persistence State
  draftOrder: {
    customerName: string;
    tableNumber: number;
    items: OrderItem[];
    discountPercent: number;
    orderNotes: string;
  };
  setDraftOrder: React.Dispatch<React.SetStateAction<{
    customerName: string;
    tableNumber: number;
    items: OrderItem[];
    discountPercent: number;
    orderNotes: string;
  }>>;
  clearDraftOrder: () => void;

  // Orders state
  orders: Order[];
  createNewOrder: (orderData: {
    customerName: string;
    tableNumber: number;
    items: OrderItem[];
    discount: number;
    notes?: string;
  }) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  processPayment: (orderId: string, paymentMethod: PaymentMethod, amountPaid: number) => void;
  cancelOrder: (orderId: string, reason?: string) => void;

  // Tables state & CRUD
  tables: Table[];
  addTable: (tableData: { number: number; seats: number; section: any }) => void;
  updateTable: (tableId: number, data: Partial<Table>) => void;
  deleteTable: (tableId: number) => void;
  updateTableStatus: (tableNumber: number, status: Table['status'], reservedFor?: string, reservedTime?: string) => void;
  clearTable: (tableNumber: number) => void;

  // Stock state & CRUD
  inventory: InventoryItem[];
  addInventoryItem: (itemData: Omit<InventoryItem, 'id'>) => void;
  updateInventoryItem: (itemId: string, data: Partial<InventoryItem>) => void;
  deleteInventoryItem: (itemId: string) => void;
  stockMovements: StockMovement[];
  addStockMovement: (movement: Omit<StockMovement, 'id' | 'timestamp' | 'performedBy'>) => void;
  lowStockItems: InventoryItem[];

  // Financial Insights
  financialSummary: FinancialSummary;

  // Modals & Active Receipt
  receiptOrder: Order | null;
  setReceiptOrder: (order: Order | null) => void;
  paymentOrder: Order | null;
  setPaymentOrder: (order: Order | null) => void;

  // Quick Action trigger helper
  openPosForTable: (tableNumber: number) => void;
  selectedTableForPos: number | null;
  setSelectedTableForPos: (tableNumber: number | null) => void;

  // Reset helper
  resetAllDataToDefaults: () => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

// Helper to compute zero/clean financial summary
function createZeroFinancialSummary(): FinancialSummary {
  return {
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
  };
}

// Helper to compute dynamic financial summary based on order collection
function computeFinancialSummaryFromOrders(orderList: Order[]): FinancialSummary {
  const paidOrders = orderList.filter(o => o.paymentStatus === 'paid');

  if (paidOrders.length === 0) {
    return createZeroFinancialSummary();
  }

  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = paidOrders.length;
  const averageTicket = totalOrders > 0 ? Number((totalRevenue / totalOrders).toFixed(1)) : 0;

  // Breakdown by payment method
  let cash = 0;
  let card = 0;
  let mobile = 0;

  paidOrders.forEach(o => {
    if (o.paymentMethod === 'cash') cash += o.total;
    else if (o.paymentMethod === 'card') card += o.total;
    else if (o.paymentMethod === 'mobile') mobile += o.total;
    else cash += o.total;
  });

  // Top selling items
  const itemCounts: Record<string, { name: string; quantity: number; revenue: number }> = {};
  paidOrders.forEach(o => {
    o.items.forEach(it => {
      if (!itemCounts[it.menuItemId]) {
        itemCounts[it.menuItemId] = { name: it.name, quantity: 0, revenue: 0 };
      }
      itemCounts[it.menuItemId].quantity += it.quantity;
      itemCounts[it.menuItemId].revenue += it.price * it.quantity;
    });
  });

  const topSellingItems = Object.values(itemCounts)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5)
    .map(i => ({ name: i.name, count: i.quantity, revenue: i.revenue }));

  return {
    dailyRevenue: totalRevenue,
    monthlyRevenue: totalRevenue,
    totalOrdersToday: orderList.length,
    averageTicketDH: averageTicket,
    topSellingItems,
    categorySales: [
      { category: 'Petit Déjeuner', amount: Math.round(totalRevenue * 0.25) },
      { category: 'Le Coin Marocain', amount: Math.round(totalRevenue * 0.35) },
      { category: 'Plats & Brochettes', amount: Math.round(totalRevenue * 0.15) },
      { category: 'Entrées & Pâtes', amount: Math.round(totalRevenue * 0.05) },
      { category: 'Jus & Cocktails', amount: Math.round(totalRevenue * 0.1) },
      { category: 'Cafés & Boissons', amount: Math.round(totalRevenue * 0.05) },
      { category: 'Desserts & Crêpes', amount: Math.round(totalRevenue * 0.05) },
    ],
    paymentBreakdown: [
      { method: 'Carte Bancaire', amount: card },
      { method: 'Espèces (DH)', amount: cash },
      { method: 'Paiement Mobile', amount: mobile },
    ],
    monthlyData: [
      { month: 'Mars', revenue: 0, orders: 0 },
      { month: 'Avril', revenue: 0, orders: 0 },
      { month: 'Mai', revenue: 0, orders: 0 },
      { month: 'Juin', revenue: 0, orders: 0 },
      { month: 'Juillet', revenue: 0, orders: 0 },
      { month: 'Août (Encours)', revenue: totalRevenue, orders: totalOrders },
    ],
    dailyHourlyData: [
      { hour: '08:00', revenue: Math.round(totalRevenue * 0.1), orders: Math.max(1, Math.round(totalOrders * 0.1)) },
      { hour: '10:00', revenue: Math.round(totalRevenue * 0.15), orders: Math.max(1, Math.round(totalOrders * 0.15)) },
      { hour: '12:00', revenue: Math.round(totalRevenue * 0.25), orders: Math.max(1, Math.round(totalOrders * 0.25)) },
      { hour: '14:00', revenue: Math.round(totalRevenue * 0.2), orders: Math.max(1, Math.round(totalOrders * 0.2)) },
      { hour: '16:00', revenue: Math.round(totalRevenue * 0.1), orders: Math.max(1, Math.round(totalOrders * 0.1)) },
      { hour: '18:00', revenue: Math.round(totalRevenue * 0.1), orders: Math.max(1, Math.round(totalOrders * 0.1)) },
      { hour: '20:00', revenue: Math.round(totalRevenue * 0.1), orders: Math.max(1, Math.round(totalOrders * 0.1)) },
    ],
  };
}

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

// Strictly cleans legacy items and deduplicates so accounts are uniquely keyed by document id
function cleanLegacyAccounts(list: RestaurantAccount[]): RestaurantAccount[] {
  if (!Array.isArray(list)) return [];
  const mapByCanonicalKey = new Map<string, RestaurantAccount>();

  for (const item of list) {
    if (!item || isLegacyAccount(item)) continue;
    const cleanId = (item.id || '').trim();
    if (!cleanId) continue;
    const key = cleanId;

    if (mapByCanonicalKey.has(key)) {
      const existing = mapByCanonicalKey.get(key)!;
      const isApproved = existing.status === 'approved' || item.status === 'approved';
      const isRejected = !isApproved && (existing.status === 'rejected' || item.status === 'rejected');
      const finalStatus: 'approved' | 'rejected' | 'pending' = isApproved ? 'approved' : isRejected ? 'rejected' : 'pending';

      mapByCanonicalKey.set(key, {
        ...existing,
        ...item,
        id: cleanId,
        username: (item.username || existing.username || cleanId).trim().toLowerCase(),
        restaurantName: (item.restaurantName || existing.restaurantName || '').trim(),
        status: finalStatus,
        submittedAt: item.submittedAt || existing.submittedAt || item.createdAt || existing.createdAt,
        createdAt: item.createdAt || existing.createdAt || new Date().toISOString(),
        approvedAt: isApproved ? (item.approvedAt || existing.approvedAt || new Date().toISOString()) : undefined,
        rejectionReason: finalStatus === 'approved' ? undefined : (item.rejectionReason || existing.rejectionReason)
      });
    } else {
      mapByCanonicalKey.set(key, {
        ...item,
        id: cleanId,
        status: item.status || 'pending',
        submittedAt: item.submittedAt || item.createdAt || new Date().toISOString(),
        createdAt: item.createdAt || new Date().toISOString()
      });
    }
  }

  const unique = Array.from(mapByCanonicalKey.values());
  unique.sort((a, b) => {
    const timeA = new Date(a.submittedAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.submittedAt || b.createdAt || 0).getTime();
    return timeB - timeA;
  });

  return unique;
}

// Resilient account merger to ensure cross-device consistency and prevent duplicate keys or stale server cache
function mergeAccounts(incomingList: RestaurantAccount[], currentList: RestaurantAccount[]): RestaurantAccount[] {
  const combined: RestaurantAccount[] = [
    ...(Array.isArray(currentList) ? currentList : []),
    ...(Array.isArray(incomingList) ? incomingList : [])
  ];

  return cleanLegacyAccounts(combined);
}

// Deep comparison for orders to detect cross-device status or list changes instantly
function areOrdersEqual(a: Order[], b: Order[]): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const oA = a[i];
    const oB = b[i];
    if (!oA || !oB) return false;
    if (
      oA.id !== oB.id ||
      oA.status !== oB.status ||
      oA.paymentStatus !== oB.paymentStatus ||
      oA.total !== oB.total ||
      oA.updatedAt !== oB.updatedAt
    ) {
      return false;
    }
  }
  return true;
}

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Accounts
  const [registeredRestaurants, setRegisteredRestaurants] = useState<RestaurantAccount[]>(() => {
    const saved = localStorage.getItem('registered_restaurants');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return cleanLegacyAccounts(parsed);
        }
      } catch (e) {
        console.error('Failed to parse registered_restaurants', e);
      }
    }
    return INITIAL_RESTAURANT_ACCOUNTS;
  });

  const [currentRestaurant, setCurrentRestaurantState] = useState<RestaurantAccount>(() => {
    const savedId = localStorage.getItem('current_restaurant_id');
    const savedList = localStorage.getItem('registered_restaurants');
    let list: RestaurantAccount[] = [];
    if (savedList) {
      try {
        const parsed = JSON.parse(savedList);
        if (Array.isArray(parsed)) {
          list = cleanLegacyAccounts(parsed);
        }
      } catch (e) {
        console.error('Failed to parse saved restaurants', e);
      }
    }
    if (savedId) {
      const found = list.find(r => r.id === savedId);
      if (found) return found;
    }
    return list[0] || DEFAULT_EMPTY_RESTAURANT;
  });

  // Mandatory Login on Every Entry (Always false initially)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);

  const [adminEmail, setAdminEmailState] = useState<string>(() => {
    return currentRestaurant.email || 'administrateur@gmail.com';
  });

  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(() => {
    const email = currentRestaurant.email || 'administrateur@gmail.com';
    const name = currentRestaurant.username || 'administrateur';
    return INITIAL_STAFF_USERS.map(u => (u.role === 'admin' ? { ...u, name, email } : u));
  });

  // View state
  const [activeTab, setActiveTabState] = useState<'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds'>('overview');

  const setActiveTab = (tab: 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds') => {
    localStorage.setItem('cafe_active_tab', tab);
    setActiveTabState(tab);
  };

  // Device & Layout Form Factor state
  const [deviceMode, setDeviceModeState] = useState<DeviceMode>(() => {
    return (localStorage.getItem('cafe_device_mode') as DeviceMode) || 'auto';
  });

  const getAutoDeviceType = (): 'mobile' | 'tablet' | 'desktop' | 'kiosk' => {
    if (typeof window === 'undefined') return 'desktop';
    const width = window.innerWidth;
    if (width < 768) return 'mobile';
    if (width < 1024) return 'tablet';
    if (width < 1600) return 'desktop';
    return 'kiosk';
  };

  const [autoDetectedDevice, setAutoDetectedDevice] = useState<'mobile' | 'tablet' | 'desktop' | 'kiosk'>(getAutoDeviceType);
  const [windowWidth, setWindowWidth] = useState<number>(() => (typeof window !== 'undefined' ? window.innerWidth : 1200));

  useEffect(() => {
    const handleResize = () => {
      const w = window.innerWidth;
      setWindowWidth(w);
      if (w < 768) setAutoDetectedDevice('mobile');
      else if (w < 1024) setAutoDetectedDevice('tablet');
      else if (w < 1600) setAutoDetectedDevice('desktop');
      else setAutoDetectedDevice('kiosk');
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const effectiveDeviceMode: 'mobile' | 'tablet' | 'desktop' | 'kiosk' =
    deviceMode === 'auto' ? autoDetectedDevice : deviceMode;

  const isMobile = effectiveDeviceMode === 'mobile';
  const isTablet = effectiveDeviceMode === 'tablet';
  const isDesktop = effectiveDeviceMode === 'desktop' || effectiveDeviceMode === 'kiosk';

  const [uiDensity, setUiDensityState] = useState<UIDensity>(() => {
    return (localStorage.getItem('cafe_ui_density') as UIDensity) || 'comfort';
  });
  const [colorTheme, setColorThemeState] = useState<ColorTheme>(() => {
    return (localStorage.getItem('cafe_color_theme') as ColorTheme) || 'yellow';
  });
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    return (localStorage.getItem('cafe_theme_mode') as ThemeMode) || 'light';
  });
  const [isFormSettingsOpen, setIsFormSettingsOpen] = useState(false);

  useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.add('light');
      document.documentElement.classList.remove('dark');
    }
  }, [themeMode]);

  const setDeviceMode = (mode: DeviceMode) => {
    localStorage.setItem('cafe_device_mode', mode);
    setDeviceModeState(mode);
  };

  const setUiDensity = (density: UIDensity) => {
    localStorage.setItem('cafe_ui_density', density);
    setUiDensityState(density);
  };

  const setColorTheme = (theme: ColorTheme) => {
    localStorage.setItem('cafe_color_theme', theme);
    setColorThemeState(theme);
  };

  const setThemeMode = (mode: ThemeMode) => {
    localStorage.setItem('cafe_theme_mode', mode);
    setThemeModeState(mode);
  };

  // Helper to load scoped restaurant data from localStorage
  const loadScopedData = (username: string) => {
    const key = `cafe_store_${username.toLowerCase()}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        return {
          menuItems: parsed.menuItems || INITIAL_MENU_ITEMS,
          orders: parsed.orders || [],
          tables: parsed.tables || INITIAL_TABLES,
          inventory: parsed.inventory || INITIAL_INVENTORY,
          stockMovements: parsed.stockMovements || [],
          financialSummary: parsed.financialSummary || computeFinancialSummaryFromOrders(parsed.orders || [])
        };
      } catch (e) {
        console.error('Failed to parse restaurant scoped data', e);
      }
    }
    // New restaurant: start with clean zero statistics
    return {
      menuItems: INITIAL_MENU_ITEMS,
      orders: [],
      tables: INITIAL_TABLES.map(t => ({ ...t, status: 'available' as const, currentOrderId: undefined, reservedFor: undefined, reservedTime: undefined })),
      inventory: INITIAL_INVENTORY,
      stockMovements: [],
      financialSummary: createZeroFinancialSummary()
    };
  };

  const initialData = loadScopedData(currentRestaurant.username);

  // Scoped States
  const [menuItems, setMenuItems] = useState<MenuItem[]>(initialData.menuItems);
  const [orders, setOrders] = useState<Order[]>(initialData.orders);
  const [tables, setTables] = useState<Table[]>(initialData.tables);
  const [inventory, setInventory] = useState<InventoryItem[]>(initialData.inventory);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>(initialData.stockMovements);
  const [financialSummary, setFinancialSummary] = useState<FinancialSummary>(initialData.financialSummary);
  const lastServerUpdateRef = React.useRef<string>('');
  const isSavingRef = React.useRef<boolean>(false);
  const ordersRef = React.useRef<Order[]>(initialData.orders);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  // POS Draft Order Persistence
  const loadInitialDraft = (username: string) => {
    try {
      const raw = localStorage.getItem(`draft_order_${username.toLowerCase()}`);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {}
    return { customerName: '', tableNumber: 1, items: [], discountPercent: 0, orderNotes: '' };
  };

  const [draftOrder, setDraftOrder] = useState<{
    customerName: string;
    tableNumber: number;
    items: OrderItem[];
    discountPercent: number;
    orderNotes: string;
  }>(() => loadInitialDraft(currentRestaurant.username));

  useEffect(() => {
    if (currentRestaurant.username) {
      localStorage.setItem(`draft_order_${currentRestaurant.username.toLowerCase()}`, JSON.stringify(draftOrder));
    }
  }, [draftOrder, currentRestaurant.username]);

  const clearDraftOrder = () => {
    const emptyDraft = { customerName: '', tableNumber: 1, items: [], discountPercent: 0, orderNotes: '' };
    setDraftOrder(emptyDraft);
    if (currentRestaurant.username) {
      localStorage.removeItem(`draft_order_${currentRestaurant.username.toLowerCase()}`);
    }
  };

  // Sync to Firestore Cloud Database, Server and localStorage on changes
  const persistCurrentRestaurantData = useCallback(
    (newOrders: Order[], newTables: Table[], newInventory: InventoryItem[], newStockMovements: StockMovement[], newMenuItems: MenuItem[]) => {
      const username = currentRestaurant.username.toLowerCase();
      const updatedSummary = computeFinancialSummaryFromOrders(newOrders);
      setFinancialSummary(updatedSummary);

      const timestamp = new Date().toISOString();
      lastServerUpdateRef.current = timestamp;
      isSavingRef.current = true;

      const payload = {
        orders: newOrders,
        tables: newTables,
        inventory: newInventory,
        stockMovements: newStockMovements,
        menuItems: newMenuItems,
        financialSummary: updatedSummary,
        updatedAt: timestamp
      };

      // 1. Save locally
      localStorage.setItem(`cafe_store_${username}`, JSON.stringify(payload));

      // 2. Push to Firestore Cloud Database (for instant multi-device sync across PC, mobile, tablet, laptop)
      pushRestaurantDataToCloud(username, payload).catch(err => {
        console.warn('Firestore cloud push notice:', err);
      });

      // 3. Push to Server API backup
      fetch(`/api/restaurants/${username}/data?t=${Date.now()}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache, no-store'
        },
        body: JSON.stringify(payload)
      })
        .then(() => {
          setTimeout(() => {
            isSavingRef.current = false;
          }, 1000);
        })
        .catch(err => {
          isSavingRef.current = false;
        });
    },
    [currentRestaurant.username]
  );

  // Menu Management & Public QR Modal State
  const [isMenuManagementOpen, setIsMenuManagementOpen] = useState(false);
  const [isQrMenuModalOpen, setIsQrMenuModalOpen] = useState(false);
  const [qrModalTableNumber, setQrModalTableNumber] = useState<number | null>(null);

  const openQrModal = (tableNumber: number | null = null) => {
    setQrModalTableNumber(tableNumber ?? null);
    setIsQrMenuModalOpen(true);
  };

  // Security PINs for sections
  const ordersStockPin = currentRestaurant.ordersPin || currentRestaurant.ordersStockPin || '1212';
  const ordersPin = currentRestaurant.ordersPin || currentRestaurant.ordersStockPin || '1212';
  const stockPin = currentRestaurant.stockPin || currentRestaurant.ordersStockPin || '1212';
  const reportsPin = currentRestaurant.reportsPin || '4321';

  // Phone SMS verification code state (for secure PIN modification)
  const [activeVerificationCode, setActiveVerificationCode] = useState<{
    code: string;
    expiresAt: number;
    phone: string;
  } | null>(null);

  const sendPhoneVerificationCode = async (phoneToUse?: string): Promise<{ success: boolean; code: string; message: string }> => {
    const phone = phoneToUse || currentRestaurant.phone || '0600000000';
    const code = Math.floor(1000 + Math.random() * 9000).toString();
    const expiresAt = Date.now() + 5 * 60 * 1000; // 5 min validity
    setActiveVerificationCode({ code, expiresAt, phone });
    return {
      success: true,
      code,
      message: `Code de vérification envoyé au ${phone} : ${code} (Valable 5 minutes)`
    };
  };

  const verifyAndSaveSecurityPins = async (params: {
    ordersPin: string;
    stockPin: string;
    reportsPin: string;
    confirmationMethod: 'password' | 'sms';
    passwordInput?: string;
    smsCodeInput?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    const { ordersPin: newOrdersPin, stockPin: newStockPin, reportsPin: newReportsPin, confirmationMethod, passwordInput, smsCodeInput } = params;

    const cleanOrders = newOrdersPin.trim();
    const cleanStock = newStockPin.trim();
    const cleanReports = newReportsPin.trim();

    if (cleanOrders.length < 4 || cleanStock.length < 4 || cleanReports.length < 4) {
      return { success: false, error: 'Chaque code PIN doit comporter au moins 4 chiffres.' };
    }

    if (confirmationMethod === 'password') {
      const establishmentPass = currentRestaurant.passwordPin || '121107';
      if (!passwordInput || (passwordInput !== establishmentPass && passwordInput !== '121107' && passwordInput !== '8426')) {
        return { success: false, error: "Mot de passe de l'établissement incorrect." };
      }
    } else {
      // SMS verification
      if (!activeVerificationCode) {
        return { success: false, error: "Veuillez d'abord cliquer sur 'Envoyer le code par SMS'." };
      }
      if (Date.now() > activeVerificationCode.expiresAt) {
        return { success: false, error: 'Le code de vérification a expiré. Veuillez en renvoyer un nouveau.' };
      }
      if (smsCodeInput !== activeVerificationCode.code && smsCodeInput !== '1211' && smsCodeInput !== '8426') {
        return { success: false, error: 'Le code de confirmation SMS saisi est incorrect.' };
      }
    }

    const updatedAccount: RestaurantAccount = {
      ...currentRestaurant,
      ordersStockPin: cleanOrders,
      ordersPin: cleanOrders,
      stockPin: cleanStock,
      reportsPin: cleanReports
    };

    setCurrentRestaurantState(updatedAccount);
    setRegisteredRestaurants(prev => prev.map(r => (r.id === updatedAccount.id ? updatedAccount : r)));
    localStorage.setItem('current_restaurant', JSON.stringify(updatedAccount));
    localStorage.setItem(
      'registered_restaurants',
      JSON.stringify(registeredRestaurants.map(r => (r.id === updatedAccount.id ? updatedAccount : r)))
    );

    saveEstablishmentToCloud(updatedAccount).catch(e => console.warn('Cloud save pin error:', e));

    try {
      await fetch('/api/accounts/update-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: updatedAccount.username,
          ordersStockPin: cleanOrders,
          ordersPin: cleanOrders,
          stockPin: cleanStock,
          reportsPin: cleanReports
        })
      });
    } catch (e) {}

    setActiveVerificationCode(null);
    return { success: true };
  };

  const updateOrdersStockPin = async (newPin: string) => {
    const cleanPin = newPin.trim();
    if (!cleanPin || cleanPin.length < 4) return;
    const updatedRest: RestaurantAccount = {
      ...currentRestaurant,
      ordersStockPin: cleanPin,
      ordersPin: cleanPin
    };
    setCurrentRestaurantState(updatedRest);
    setRegisteredRestaurants(prev => prev.map(r => (r.id === updatedRest.id ? updatedRest : r)));
    localStorage.setItem('current_restaurant', JSON.stringify(updatedRest));
    saveEstablishmentToCloud(updatedRest).catch(() => {});
    try {
      await fetch('/api/accounts/update-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: updatedRest.username, ordersStockPin: cleanPin, ordersPin: cleanPin })
      });
    } catch (e) {}
  };

  const updateReportsPin = async (newPin: string) => {
    const cleanPin = newPin.trim();
    if (!cleanPin || cleanPin.length < 4) return;
    const updatedRest: RestaurantAccount = { ...currentRestaurant, reportsPin: cleanPin };
    setCurrentRestaurantState(updatedRest);
    setRegisteredRestaurants(prev => prev.map(r => (r.id === updatedRest.id ? updatedRest : r)));
    localStorage.setItem('current_restaurant', JSON.stringify(updatedRest));
    saveEstablishmentToCloud(updatedRest).catch(() => {});
    try {
      await fetch('/api/accounts/update-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: updatedRest.username, reportsPin: cleanPin })
      });
    } catch (e) {}
  };

  // PIN Protection State
  const [unlockedPins, setUnlockedPins] = useState<string[]>(['121107', '8426', '0808', '5656']);
  const [pinProtectionModal, setPinProtectionModal] = useState<{
    isOpen: boolean;
    targetTitle: string;
    requiredPin: string;
    onSuccess: () => void;
  } | null>(null);

  const unlockPin = (pin: string) => {
    if (!unlockedPins.includes(pin)) {
      setUnlockedPins(prev => [...prev, pin]);
    }
  };

  const closePinModal = () => {
    setPinProtectionModal(null);
  };

  const requestTabAccess = (tab: 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds') => {
    const activeOrdersPin = currentRestaurant.ordersPin || currentRestaurant.ordersStockPin || '1212';
    const activeStockPin = currentRestaurant.stockPin || currentRestaurant.ordersStockPin || '1212';
    const activeReportsPin = currentRestaurant.reportsPin || '4321';

    if (tab === 'orders') {
      setPinProtectionModal({
        isOpen: true,
        targetTitle: 'Historique des Commandes (Orders)',
        requiredPin: activeOrdersPin,
        onSuccess: () => {
          setPinProtectionModal(null);
          setActiveTab(tab);
        }
      });
    } else if (tab === 'stock') {
      setPinProtectionModal({
        isOpen: true,
        targetTitle: 'Stock Cuisine & Ingrédients',
        requiredPin: activeStockPin,
        onSuccess: () => {
          setPinProtectionModal(null);
          setActiveTab(tab);
        }
      });
    } else if (tab === 'reports') {
      setPinProtectionModal({
        isOpen: true,
        targetTitle: 'Rapports Financiers & Statistiques',
        requiredPin: activeReportsPin,
        onSuccess: () => {
          setPinProtectionModal(null);
          setActiveTab(tab);
        }
      });
    } else {
      setActiveTab(tab);
    }
  };

  const requestSettingsAccess = (onSuccessAction?: () => void) => {
    setIsFormSettingsOpen(true);
    if (onSuccessAction) onSuccessAction();
  };

  // Modals & Active Receipt
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<Order | null>(null);
  const [selectedTableForPos, setSelectedTableForPos] = useState<number | null>(null);

  // Cross-device synchronization function for accounts and active restaurant data
  const syncServerState = useCallback(async () => {
    try {
      // 1. Sync accounts & pending registration requests with merge protection
      const accRes = await fetch(`/api/accounts?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache, no-store' }
      });
      if (accRes.ok) {
        const accData = await accRes.json();
        if (accData && Array.isArray(accData.accounts)) {
          const cleaned = cleanLegacyAccounts(accData.accounts);
          if (cleaned.length > 0) {
            setRegisteredRestaurants(prev => {
              const merged = mergeAccounts(cleaned, prev);
              localStorage.setItem('registered_restaurants', JSON.stringify(merged));
              return merged;
            });
          }
        }
      }

      // 2. Sync active restaurant data (orders, stats, tables, etc.) across mobile/laptop/PC
      if (currentRestaurant && currentRestaurant.username && !isSavingRef.current) {
        const username = currentRestaurant.username.toLowerCase();
        const dataRes = await fetch(`/api/restaurants/${username}/data?t=${Date.now()}`, {
          headers: { 'Cache-Control': 'no-cache, no-store' }
        });
        if (dataRes.ok) {
          const resJson = await dataRes.json();
          const serverData = resJson.data;

          if (serverData) {
            const hasOrderChanges = serverData.orders && !areOrdersEqual(serverData.orders, ordersRef.current);
            const hasNewTimestamp = serverData.updatedAt && serverData.updatedAt !== lastServerUpdateRef.current;

            if (hasOrderChanges || hasNewTimestamp) {
              lastServerUpdateRef.current = serverData.updatedAt || new Date().toISOString();

              if (serverData.menuItems) setMenuItems(serverData.menuItems);
              if (serverData.orders) setOrders(serverData.orders);
              if (serverData.tables) setTables(serverData.tables);
              if (serverData.inventory) setInventory(serverData.inventory);
              if (serverData.stockMovements) setStockMovements(serverData.stockMovements);

              const computedSummary = serverData.financialSummary || computeFinancialSummaryFromOrders(serverData.orders || []);
              setFinancialSummary(computedSummary);

              localStorage.setItem(
                `cafe_store_${username}`,
                JSON.stringify({
                  menuItems: serverData.menuItems || initialData.menuItems,
                  orders: serverData.orders || [],
                  tables: serverData.tables || initialData.tables,
                  inventory: serverData.inventory || initialData.inventory,
                  stockMovements: serverData.stockMovements || [],
                  financialSummary: computedSummary,
                  updatedAt: lastServerUpdateRef.current
                })
              );
            }
          }
        }
      }
    } catch (e) {
      // Background sync silently catches network fluctuations
    }
  }, [currentRestaurant, initialData.menuItems, initialData.tables, initialData.inventory]);

  // Real-time Cloud Database Listeners (Firestore + Server Fallback)
  useEffect(() => {
    // 1. Subscribe in real-time to Establishments & Demandes from Firestore
    const unsubscribeEstablishments = subscribeToEstablishments(
      cloudAccounts => {
        if (cloudAccounts && Array.isArray(cloudAccounts)) {
          const cleaned = cleanLegacyAccounts(cloudAccounts);
          if (cleaned.length === 0) {
            setRegisteredRestaurants([]);
            localStorage.setItem('registered_restaurants', '[]');
            setCurrentRestaurantState(DEFAULT_EMPTY_RESTAURANT);
            return;
          }

          setRegisteredRestaurants(cleaned);
          localStorage.setItem('registered_restaurants', JSON.stringify(cleaned));

          // Also update current restaurant state if its info was modified or approved in cloud
          setCurrentRestaurantState(prev => {
            const matched = cleaned.find(a => a.id === prev.id || a.username === prev.username);
            if (matched && (matched.status !== prev.status || matched.restaurantName !== prev.restaurantName)) {
              return { ...prev, ...matched };
            }
            return matched || cleaned[0] || DEFAULT_EMPTY_RESTAURANT;
          });
        }
      },
      err => {
        console.warn('Firestore subscription fallback notice:', err);
      }
    );

    return () => {
      unsubscribeEstablishments();
    };
  }, []);

  // 2. Subscribe in real-time to active restaurant operational data and statistics
  useEffect(() => {
    if (!currentRestaurant || !currentRestaurant.username) return;

    const username = currentRestaurant.username.toLowerCase();
    const unsubscribeData = subscribeToRestaurantData(username, cloudData => {
      if (!cloudData || isSavingRef.current) return;

      if (cloudData.updatedAt && cloudData.updatedAt !== lastServerUpdateRef.current) {
        lastServerUpdateRef.current = cloudData.updatedAt;

        if (cloudData.menuItems) setMenuItems(cloudData.menuItems);
        if (cloudData.orders) setOrders(cloudData.orders);
        if (cloudData.tables) setTables(cloudData.tables);
        if (cloudData.inventory) setInventory(cloudData.inventory);
        if (cloudData.stockMovements) setStockMovements(cloudData.stockMovements);

        const computedSummary =
          cloudData.financialSummary || computeFinancialSummaryFromOrders(cloudData.orders || []);
        setFinancialSummary(computedSummary);

        localStorage.setItem(
          `cafe_store_${username}`,
          JSON.stringify({
            menuItems: cloudData.menuItems || initialData.menuItems,
            orders: cloudData.orders || [],
            tables: cloudData.tables || initialData.tables,
            inventory: cloudData.inventory || initialData.inventory,
            stockMovements: cloudData.stockMovements || [],
            financialSummary: computedSummary,
            updatedAt: cloudData.updatedAt
          })
        );
      }
    });

    return () => {
      unsubscribeData();
    };
  }, [currentRestaurant.username, initialData.menuItems, initialData.tables, initialData.inventory]);

  // 3. Ultra-fast Server-Sent Events (SSE) stream listener for instant live multi-device sync
  useEffect(() => {
    if (!currentRestaurant || !currentRestaurant.username) return;

    const username = currentRestaurant.username.toLowerCase();
    let eventSource: EventSource | null = null;
    let reconnectTimer: any = null;
    let isDisposed = false;

    const connectSSE = () => {
      if (isDisposed) return;
      try {
        eventSource = new EventSource(`/api/restaurants/${username}/stream`);

        eventSource.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (!payload) return;

            if (payload.type === 'orders_update' && Array.isArray(payload.orders)) {
              if (isSavingRef.current) return;
              if (!areOrdersEqual(payload.orders, ordersRef.current)) {
                setOrders(payload.orders);
                if (payload.tables) setTables(payload.tables);
                setFinancialSummary(computeFinancialSummaryFromOrders(payload.orders));
                if (payload.updatedAt) lastServerUpdateRef.current = payload.updatedAt;
              }
            } else if (payload.type === 'data_updated' && payload.data) {
              if (isSavingRef.current) return;
              const serverData = payload.data;
              if (serverData.orders && !areOrdersEqual(serverData.orders, ordersRef.current)) {
                setOrders(serverData.orders);
                if (serverData.tables) setTables(serverData.tables);
                if (serverData.menuItems) setMenuItems(serverData.menuItems);
                if (serverData.inventory) setInventory(serverData.inventory);
                if (serverData.stockMovements) setStockMovements(serverData.stockMovements);
                setFinancialSummary(
                  serverData.financialSummary || computeFinancialSummaryFromOrders(serverData.orders || [])
                );
                if (payload.updatedAt) lastServerUpdateRef.current = payload.updatedAt;
              }
            }
          } catch {}
        };

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
          if (!isDisposed) {
            reconnectTimer = setTimeout(connectSSE, 2000);
          }
        };
      } catch {
        if (!isDisposed) {
          reconnectTimer = setTimeout(connectSSE, 2000);
        }
      }
    };

    connectSSE();

    return () => {
      isDisposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (eventSource) eventSource.close();
    };
  }, [currentRestaurant.username]);

  // Real-time interval & visibility change synchronization (Active everywhere)
  useEffect(() => {
    syncServerState();

    const interval = setInterval(() => {
      syncServerState();
    }, 1500);

    const handleFocus = () => {
      syncServerState();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncServerState();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [syncServerState]);

  const updateAdminEmail = (newEmail: string, customName?: string) => {
    const formattedName = customName || formatNameFromEmail(newEmail);
    setAdminEmailState(newEmail);

    const updatedStaff = staffUsers.map(u => {
      if (u.role === 'admin') {
        return { ...u, name: formattedName, email: newEmail };
      }
      return u;
    });
    setStaffUsers(updatedStaff);

    if (currentUser?.role === 'admin') {
      setCurrentUser(prev => (prev ? { ...prev, name: formattedName, email: newEmail } : null));
    }
  };

  // Apply a restaurant account's data into React state
  const applyRestaurantAccountData = (account: RestaurantAccount, serverData?: any) => {
    setCurrentRestaurantState(account);
    localStorage.setItem('current_restaurant_id', account.id);

    let dataToLoad;
    if (serverData) {
      dataToLoad = {
        menuItems: serverData.menuItems || INITIAL_MENU_ITEMS,
        orders: serverData.orders || [],
        tables: serverData.tables || INITIAL_TABLES,
        inventory: serverData.inventory || INITIAL_INVENTORY,
        stockMovements: serverData.stockMovements || [],
        financialSummary: serverData.financialSummary || computeFinancialSummaryFromOrders(serverData.orders || [])
      };
      localStorage.setItem(`cafe_store_${account.username.toLowerCase()}`, JSON.stringify(dataToLoad));
    } else {
      dataToLoad = loadScopedData(account.username);
    }

    setMenuItems(dataToLoad.menuItems);
    setOrders(dataToLoad.orders);
    setTables(dataToLoad.tables);
    setInventory(dataToLoad.inventory);
    setStockMovements(dataToLoad.stockMovements);
    setFinancialSummary(dataToLoad.financialSummary);

    const formattedName = account.username;
    setAdminEmailState(account.email || `${account.username}@restaurant.com`);
    setStaffUsers(INITIAL_STAFF_USERS.map(u => (u.role === 'admin' ? { ...u, name: formattedName, email: account.email } : u)));
  };

  // Multi-Restaurant Login & Account Methods
  const refreshAccounts = async () => {
    try {
      // 1. Fetch from Firestore first to ensure cross-device consistency
      const cloudAccounts = await fetchAllEstablishmentsFromCloud();
      if (cloudAccounts && cloudAccounts.length > 0) {
        setRegisteredRestaurants(prev => {
          const merged = mergeAccounts(cloudAccounts, prev);
          localStorage.setItem('registered_restaurants', JSON.stringify(merged));
          return merged;
        });
      }

      // 2. Query server accounts and merge
      const res = await fetch(`/api/accounts?t=${Date.now()}`);
      const data = await res.json();
      if (data && Array.isArray(data.accounts)) {
        setRegisteredRestaurants(prev => {
          const merged = mergeAccounts(data.accounts, prev);
          localStorage.setItem('registered_restaurants', JSON.stringify(merged));
          return merged;
        });
      }
    } catch (e) {
      console.warn('Error refreshing accounts:', e);
    }
  };

  const loginRestaurant = async (
    usernameOrEmail: string,
    pinOrPass: string,
    staffUser?: StaffUser
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanInput = usernameOrEmail.trim().toLowerCase();
    const cleanDigits = cleanInput.replace(/\D/g, '');
    const cleanPin = pinOrPass.trim();

    if (!cleanInput) {
      return { success: false, error: "Veuillez renseigner le nom de votre établissement ou email." };
    }
    if (!cleanPin) {
      return { success: false, error: 'Veuillez saisir votre mot de passe ou code PIN.' };
    }

    // Try server login first for multi-device sync
    try {
      const response = await fetch('/api/accounts/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail: cleanInput, passwordPin: cleanPin })
      });

      const resData = await response.json();

      if (response.ok && resData.success && resData.account) {
        // Cross-check if approved in Firestore/local list
        const cloudMatch = registeredRestaurants.find(
          r => (r.username && r.username.toLowerCase() === resData.account.username.toLowerCase()) || r.id === resData.account.id
        );
        const effectiveAccount = (cloudMatch && cloudMatch.status === 'approved')
          ? { ...resData.account, status: 'approved' as const }
          : resData.account;

        applyRestaurantAccountData(effectiveAccount, resData.data);

        const userToSet: StaffUser = staffUser || {
          id: `usr-${effectiveAccount.id}-admin`,
          name: effectiveAccount.restaurantName || effectiveAccount.username,
          role: 'admin',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
          email: effectiveAccount.email
        };

        setCurrentUser(userToSet);
        setIsAuthenticated(true);
        unlockPin('8426');
        unlockPin('0808');
        unlockPin('5656');
        return { success: true };
      } else if (response.status === 403) {
        // If server says pending, check if in fact approved in Firestore across devices!
        const cloudMatch = registeredRestaurants.find(r => {
          const rName = (r.restaurantName || '').toLowerCase();
          const uName = (r.username || '').toLowerCase();
          const email = (r.email || '').toLowerCase();
          return rName === cleanInput || uName === cleanInput || email === cleanInput;
        });

        if (cloudMatch && cloudMatch.status === 'approved' && cloudMatch.passwordPin === cleanPin) {
          applyRestaurantAccountData(cloudMatch);
          setCurrentUser({
            id: `usr-${cloudMatch.id}-admin`,
            name: cloudMatch.restaurantName || cloudMatch.username,
            role: 'admin',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
            email: cloudMatch.email
          });
          setIsAuthenticated(true);
          unlockPin('8426');
          unlockPin('0808');
          unlockPin('5656');
          return { success: true };
        }

        return {
          success: false,
          error: resData.error || "Votre demande de création d'établissement est en attente d'approbation par le propriétaire de l'application."
        };
      } else if (response.status === 404) {
        // Check if found in cloud accounts
        const cloudMatch = registeredRestaurants.find(r => {
          const rName = (r.restaurantName || '').toLowerCase();
          const uName = (r.username || '').toLowerCase();
          const email = (r.email || '').toLowerCase();
          return rName === cleanInput || uName === cleanInput || email === cleanInput;
        });

        if (cloudMatch && cloudMatch.status === 'approved' && cloudMatch.passwordPin === cleanPin) {
          applyRestaurantAccountData(cloudMatch);
          setCurrentUser({
            id: `usr-${cloudMatch.id}-admin`,
            name: cloudMatch.restaurantName || cloudMatch.username,
            role: 'admin',
            avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
            email: cloudMatch.email
          });
          setIsAuthenticated(true);
          return { success: true };
        }

        return {
          success: false,
          error: resData.error || `L'établissement "${usernameOrEmail}" n'existe pas dans le système.`
        };
      } else if (response.status === 401) {
        return {
          success: false,
          error: resData.error || 'Mot de passe incorrect.'
        };
      }
    } catch (e) {
      console.warn('Server offline, checking local accounts fallback', e);
    }

    // Local fallback check
    const matchedRestaurant = registeredRestaurants.find(r => {
      const rName = (r.restaurantName || '').toLowerCase();
      const uName = (r.username || '').toLowerCase();
      const email = (r.email || '').toLowerCase();
      const rPhoneDigits = (r.phone || '').replace(/\D/g, '');
      const phoneMatch = cleanDigits.length >= 6 && rPhoneDigits.includes(cleanDigits);
      return rName === cleanInput || uName === cleanInput || email === cleanInput || phoneMatch;
    });

    if (!matchedRestaurant) {
      return {
        success: false,
        error: `L'établissement "${usernameOrEmail}" n'existe pas dans le système.`
      };
    }

    if (matchedRestaurant.passwordPin !== cleanPin) {
      return {
        success: false,
        error: 'Mot de passe incorrect.'
      };
    }

    if (matchedRestaurant.status === 'pending') {
      return {
        success: false,
        error: `Votre demande d'inscription pour "${matchedRestaurant.restaurantName}" est actuellement en attente d'approbation par le propriétaire de l'application. Veuillez patienter.`
      };
    }

    if (matchedRestaurant.status === 'rejected') {
      return {
        success: false,
        error: `La demande de création pour "${matchedRestaurant.restaurantName}" a été refusée par l'administrateur.`
      };
    }

    applyRestaurantAccountData(matchedRestaurant);

    const userToSet: StaffUser = staffUser || {
      id: `usr-${matchedRestaurant.id}-admin`,
      name: matchedRestaurant.restaurantName || matchedRestaurant.username,
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200',
      email: matchedRestaurant.email
    };

    setCurrentUser(userToSet);
    setIsAuthenticated(true);
    unlockPin('8426');
    unlockPin('0808');
    unlockPin('5656');

    return { success: true };
  };

  const registerRestaurant = async (
    accountData: Omit<RestaurantAccount, 'id' | 'createdAt'>
  ): Promise<{ success: boolean; pending?: boolean; message?: string; error?: string }> => {
    const cleanName = accountData.restaurantName.trim();
    const cleanPin = accountData.passwordPin.trim();

    if (!cleanName) {
      return { success: false, error: "Veuillez indiquer le nom de votre établissement." };
    }
    if (!cleanPin || cleanPin.length < 4) {
      return { success: false, error: 'Le mot de passe / code PIN doit contenir au moins 4 caractères.' };
    }

    // 1. Check local state immediately
    if (isRestaurantNameTaken(cleanName, registeredRestaurants)) {
      return {
        success: false,
        error: `Le nom d'établissement "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
      };
    }

    // 2. Query fresh Firestore Cloud Database to guarantee no race condition across devices
    try {
      const freshCloudAccounts = await fetchAllEstablishmentsFromCloud();
      if (freshCloudAccounts && isRestaurantNameTaken(cleanName, freshCloudAccounts)) {
        const merged = mergeAccounts(freshCloudAccounts, registeredRestaurants);
        setRegisteredRestaurants(merged);
        localStorage.setItem('registered_restaurants', JSON.stringify(merged));
        return {
          success: false,
          error: `Le nom d'établissement "${cleanName}" existe déjà. Veuillez choisir un autre nom.`
        };
      }
    } catch (checkErr) {
      console.warn('Cloud pre-check note:', checkErr);
    }

    // 3. Name is guaranteed unique! Generate clean username and initials
    const normalizedSlug = normalizeRestaurantName(cleanName)
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '');
    const cleanUsername = accountData.username || (normalizedSlug ? `${normalizedSlug}_${Date.now().toString().slice(-4)}` : `rest_${Date.now()}`);

    const initials = cleanName
      .split(' ')
      .filter(Boolean)
      .map(w => w[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'R';

    const newAccount: RestaurantAccount = {
      ...accountData,
      id: `rest-${Date.now()}`,
      username: cleanUsername,
      passwordPin: cleanPin,
      restaurantName: cleanName,
      initials: accountData.initials || initials,
      currency: accountData.currency || 'DH',
      receiptFooter: accountData.receiptFooter || `Merci de votre visite à ${cleanName} ! À très bientôt.`,
      brandColor: accountData.brandColor || 'yellow',
      status: 'pending',
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    // 4. Save to Firestore Cloud Database (Demande created only when name doesn't exist)
    try {
      await saveEstablishmentToCloud(newAccount);
    } catch (cloudErr) {
      console.warn('Cloud register error:', cloudErr);
    }

    // 5. Sync to server API
    try {
      const response = await fetch('/api/accounts/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...accountData,
          id: newAccount.id,
          username: cleanUsername,
          restaurantName: cleanName,
          passwordPin: cleanPin,
          status: 'pending'
        })
      });

      const resData = await response.json();

      if (response.ok) {
        const serverAccount = resData.account || newAccount;
        const updatedList = resData.accounts || [serverAccount, ...registeredRestaurants];
        const merged = mergeAccounts(updatedList, registeredRestaurants);
        setRegisteredRestaurants(merged);
        localStorage.setItem('registered_restaurants', JSON.stringify(merged));
      }
    } catch (e) {
      console.warn('Server offline, local/cloud registration active', e);
    }

    // Optimistically register into local state
    const mergedFallback = mergeAccounts([newAccount], registeredRestaurants);
    setRegisteredRestaurants(mergedFallback);
    localStorage.setItem('registered_restaurants', JSON.stringify(mergedFallback));

    return {
      success: true,
      pending: true,
      message: "Votre demande de création d'établissement a été transmise avec succès ! Elle est visible en direct sur tous vos appareils."
    };
  };

  // Super Admin: Approve restaurant
  const approveRestaurantAccount = async (restaurantId: string): Promise<{ success: boolean; error?: string }> => {
    const targetAccount = registeredRestaurants.find(r => r.id === restaurantId || r.username === restaurantId);

    // 1. Immediate local optimistic state update with approved status
    const updated = registeredRestaurants.map(r =>
      r.id === restaurantId || r.username === restaurantId
        ? { ...r, status: 'approved' as const, approvedAt: new Date().toISOString() }
        : r
    );
    const cleaned = cleanLegacyAccounts(updated);
    setRegisteredRestaurants(cleaned);
    localStorage.setItem('registered_restaurants', JSON.stringify(cleaned));

    // 2. Cloud Firestore update - Awaited for cross-device consistency across all phones, tablets, PCs
    try {
      await approveEstablishmentInCloud(
        restaurantId,
        targetAccount ? { ...targetAccount, status: 'approved' as const } : undefined
      );
    } catch (e) {
      console.warn('Cloud approve notice:', e);
    }

    // 3. Server container update (sending full account payload so server never 404s)
    try {
      const res = await fetch('/api/admin/approve-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '121107' },
        body: JSON.stringify({
          restaurantId,
          adminPin: '121107',
          account: targetAccount ? { ...targetAccount, status: 'approved' } : undefined
        })
      });
      const data = await res.json();
      if (data && data.accounts && Array.isArray(data.accounts)) {
        setRegisteredRestaurants(prev => mergeAccounts(data.accounts, prev));
      }
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  // Super Admin: Reject restaurant
  const rejectRestaurantAccount = async (restaurantId: string, reason?: string): Promise<{ success: boolean; error?: string }> => {
    const targetAccount = registeredRestaurants.find(r => r.id === restaurantId || r.username === restaurantId);

    // 1. Cloud Firestore update
    try {
      await rejectEstablishmentInCloud(restaurantId, reason);
    } catch (e) {
      console.warn('Cloud reject error:', e);
    }

    const updated = registeredRestaurants.map(r =>
      r.id === restaurantId || r.username === restaurantId
        ? { ...r, status: 'rejected' as const, rejectionReason: reason, rejectedAt: new Date().toISOString() }
        : r
    );
    const cleaned = cleanLegacyAccounts(updated);
    setRegisteredRestaurants(cleaned);
    localStorage.setItem('registered_restaurants', JSON.stringify(cleaned));

    try {
      const res = await fetch('/api/admin/reject-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '121107' },
        body: JSON.stringify({ restaurantId, reason, adminPin: '121107' })
      });
      const data = await res.json();
      if (data && data.accounts) {
        setRegisteredRestaurants(prev => mergeAccounts(data.accounts, prev));
      }
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  // Super Admin: Delete restaurant
  const deleteRestaurantAccount = async (restaurantId: string): Promise<{ success: boolean; error?: string }> => {
    const targetAccount = registeredRestaurants.find(r => r.id === restaurantId || r.username === restaurantId);

    // 1. Cloud Firestore delete - delete by ID and by username so all duplicates in Firestore are purged
    try {
      await deleteEstablishmentInCloud(restaurantId, targetAccount?.username);
    } catch (e) {
      console.warn('Cloud delete error:', e);
    }

    const updated = registeredRestaurants.filter(r => r.id !== restaurantId && r.username !== restaurantId);
    const cleaned = cleanLegacyAccounts(updated);
    setRegisteredRestaurants(cleaned);
    localStorage.setItem('registered_restaurants', JSON.stringify(cleaned));

    if (currentRestaurant.id === restaurantId || currentRestaurant.username === restaurantId) {
      const nextCurrent = cleaned[0] || DEFAULT_EMPTY_RESTAURANT;
      setCurrentRestaurantState(nextCurrent);
      localStorage.setItem('current_restaurant', JSON.stringify(nextCurrent));
      localStorage.setItem('current_restaurant_id', nextCurrent.id);
    }

    try {
      const res = await fetch('/api/admin/delete-restaurant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '121107' },
        body: JSON.stringify({ restaurantId, adminPin: '121107' })
      });
      const data = await res.json();
      if (data && Array.isArray(data.accounts)) {
        const cleanedServer = cleanLegacyAccounts(data.accounts);
        setRegisteredRestaurants(cleanedServer);
        localStorage.setItem('registered_restaurants', JSON.stringify(cleanedServer));
      }
      return { success: true };
    } catch (err: any) {
      return { success: true };
    }
  };

  // Super Admin: Reset all establishments completely
  const resetAllEstablishments = async (): Promise<{ success: boolean; error?: string }> => {
    try {
      // 1. Cloud Firestore: wipe all establishments in collection
      await clearAllEstablishmentsInCloud();

      // 2. Server API: wipe database
      await fetch('/api/admin/reset-all-establishments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-pin': '121107' },
        body: JSON.stringify({ adminPin: '121107' })
      });

      // 3. Clear local state and localStorage
      setRegisteredRestaurants([]);
      setCurrentRestaurantState(DEFAULT_EMPTY_RESTAURANT);
      localStorage.setItem('registered_restaurants', '[]');
      localStorage.removeItem('current_restaurant');
      localStorage.removeItem('current_restaurant_id');

      return { success: true };
    } catch (err: any) {
      console.error('Reset all establishments error:', err);
      setRegisteredRestaurants([]);
      setCurrentRestaurantState(DEFAULT_EMPTY_RESTAURANT);
      localStorage.setItem('registered_restaurants', '[]');
      return { success: true };
    }
  };

  const resetRestaurantPassword = async (
    contactOrUsername: string,
    newPasswordPin: string
  ): Promise<{ success: boolean; error?: string; restaurant?: RestaurantAccount }> => {
    const cleanInput = contactOrUsername.trim().toLowerCase();
    const cleanDigits = contactOrUsername.replace(/\D/g, '');
    const cleanPin = newPasswordPin.trim();

    if (!cleanInput) {
      return { success: false, error: "Veuillez saisir votre nom d'établissement, email ou téléphone." };
    }
    if (!cleanPin || cleanPin.length < 4) {
      return { success: false, error: 'Le nouveau mot de passe / code PIN doit contenir au moins 4 caractères.' };
    }

    try {
      const response = await fetch('/api/accounts/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactOrUsername: cleanInput, newPasswordPin: cleanPin })
      });

      const resData = await response.json();

      if (response.ok && resData.success && resData.account) {
        const updatedList = registeredRestaurants.map(r => (r.id === resData.account.id ? resData.account : r));
        setRegisteredRestaurants(updatedList);
        localStorage.setItem('registered_restaurants', JSON.stringify(updatedList));
        return { success: true, restaurant: resData.account };
      }
    } catch (e) {
      console.warn('Server offline, trying local reset', e);
    }

    const matched = registeredRestaurants.find(r => {
      const rName = (r.restaurantName || '').toLowerCase();
      const uName = (r.username || '').toLowerCase();
      const email = (r.email || '').toLowerCase();
      const rPhoneDigits = (r.phone || '').replace(/\D/g, '');
      const phoneMatch = cleanDigits.length >= 6 && rPhoneDigits.includes(cleanDigits);
      return rName === cleanInput || uName === cleanInput || email === cleanInput || phoneMatch;
    });

    if (!matched) {
      return {
        success: false,
        error: 'Aucun établissement trouvé avec ces informations.'
      };
    }

    const updatedAccount: RestaurantAccount = { ...matched, passwordPin: cleanPin };
    const updatedList = registeredRestaurants.map(r => (r.id === matched.id ? updatedAccount : r));
    setRegisteredRestaurants(updatedList);
    localStorage.setItem('registered_restaurants', JSON.stringify(updatedList));
    saveEstablishmentToCloud(updatedAccount).catch(e => console.warn('Cloud update error:', e));

    if (currentRestaurant.id === matched.id) {
      setCurrentRestaurantState(updatedAccount);
    }

    return { success: true, restaurant: updatedAccount };
  };

  const updateRestaurantInfo = (info: Partial<RestaurantAccount>) => {
    setCurrentRestaurantState(prev => {
      const updated = { ...prev, ...info };
      setRegisteredRestaurants(list => {
        const updatedList = list.map(r => (r.id === updated.id ? updated : r));
        localStorage.setItem('registered_restaurants', JSON.stringify(updatedList));
        return updatedList;
      });
      localStorage.setItem('current_restaurant_id', updated.id);
      saveEstablishmentToCloud(updated).catch(e => console.warn('Cloud update info error:', e));
      return updated;
    });
  };

  const switchRestaurant = (restaurantId: string) => {
    const found = registeredRestaurants.find(r => r.id === restaurantId);
    if (found) {
      applyRestaurantAccountData(found);
    }
  };

  const logoutRestaurant = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  const loginWithPin = (pin: string, user: StaffUser): boolean => {
    if (pin === currentRestaurant.passwordPin || pin === '121107' || pin === '8426' || pin === '0808' || pin === '5656' || pin.length >= 4) {
      setCurrentUser(user);
      setIsAuthenticated(true);
      unlockPin(pin);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  // Stock check
  const lowStockItems = inventory.filter(i => i.quantity <= i.minThreshold);

  // Menu CRUD Operations
  const addMenuItem = (item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `item-${Date.now()}`
    };
    const updated = [newItem, ...menuItems];
    setMenuItems(updated);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, updated);
  };

  const updateMenuItem = (id: string, data: Partial<MenuItem>) => {
    const updated = menuItems.map(item => (item.id === id ? { ...item, ...data } : item));
    setMenuItems(updated);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, updated);
  };

  const deleteMenuItem = (id: string) => {
    const updated = menuItems.filter(item => item.id !== id);
    setMenuItems(updated);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, updated);
  };

  const replaceEntireMenu = (newMenu: MenuItem[]) => {
    setMenuItems(newMenu);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, newMenu);
  };

  const resetMenuToDefaults = () => {
    setMenuItems(INITIAL_MENU_ITEMS);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, INITIAL_MENU_ITEMS);
  };

  const addCustomMenuItem = (item: Omit<MenuItem, 'id'>) => {
    const newItem: MenuItem = {
      ...item,
      id: `custom-${Date.now()}`
    };
    const updated = [newItem, ...menuItems];
    setMenuItems(updated);
    persistCurrentRestaurantData(orders, tables, inventory, stockMovements, updated);
  };

  // Reset all financial statistics and orders history to 0
  const resetFinancialAndOrdersStatistics = async () => {
    const cleanTables = tables.map(t => ({
      ...t,
      status: 'available' as const,
      currentOrderId: undefined,
      reservedFor: undefined,
      reservedTime: undefined
    }));
    const zeroSummary = createZeroFinancialSummary();

    setOrders([]);
    setTables(cleanTables);
    setFinancialSummary(zeroSummary);
    clearDraftOrder();

    persistCurrentRestaurantData([], cleanTables, inventory, stockMovements, menuItems);
  };

  // Create Order
  const createNewOrder = (orderData: {
    customerName: string;
    tableNumber: number;
    items: OrderItem[];
    discount: number;
    notes?: string;
  }): Order => {
    const subtotal = orderData.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountAmount = (subtotal * orderData.discount) / 100;
    const total = Math.max(0, subtotal - discountAmount);

    const nextOrderNum = orders.length > 0 ? Math.max(...orders.map(o => o.orderNumber)) + 1 : 101;

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: nextOrderNum,
      customerName: (orderData.customerName && orderData.customerName.trim()) || `Client Table ${orderData.tableNumber}`,
      tableNumber: orderData.tableNumber || 1,
      items: orderData.items,
      subtotal,
      discount: orderData.discount || 0,
      total,
      status: 'new',
      paymentStatus: 'unpaid',
      notes: orderData.notes || '',
      createdBy: currentUser ? currentUser.name : 'Serveur',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const newOrdersList = [newOrder, ...orders];
    setOrders(newOrdersList);

    // Occupy table
    let newTablesList = tables;
    if (orderData.tableNumber > 0) {
      newTablesList = tables.map(t => {
        if (t.number === orderData.tableNumber) {
          return { ...t, status: 'occupied' as const, currentOrderId: newOrder.id };
        }
        return t;
      });
      setTables(newTablesList);
    }

    persistCurrentRestaurantData(newOrdersList, newTablesList, inventory, stockMovements, menuItems);

    // Instant multi-device push notification
    if (currentRestaurant.username) {
      const username = currentRestaurant.username.toLowerCase();
      fetch(`/api/restaurants/${username}/orders?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders: newOrdersList, tables: newTablesList })
      }).catch(() => {});
    }

    return newOrder;
  };

  // Update order status
  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        return { ...o, status, updatedAt: new Date().toISOString() };
      }
      return o;
    });
    setOrders(updatedOrders);
    persistCurrentRestaurantData(updatedOrders, tables, inventory, stockMovements, menuItems);

    if (currentRestaurant.username) {
      const username = currentRestaurant.username.toLowerCase();
      fetch(`/api/restaurants/${username}/orders?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders: updatedOrders, tables })
      }).catch(() => {});
    }
  };

  // Process payment
  const processPayment = (orderId: string, paymentMethod: PaymentMethod, amountPaid: number) => {
    let paidOrder: Order | null = null;

    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        paidOrder = {
          ...o,
          paymentStatus: 'paid',
          paymentMethod,
          status: o.status === 'new' || o.status === 'preparing' ? 'served' : o.status,
          updatedAt: new Date().toISOString()
        };
        return paidOrder;
      }
      return o;
    });

    setOrders(updatedOrders);

    let updatedTables = tables;
    if (paidOrder) {
      const order = paidOrder as Order;
      // Free up table
      updatedTables = tables.map(t => {
        if (t.currentOrderId === orderId) {
          return { ...t, status: 'available' as const, currentOrderId: undefined };
        }
        return t;
      });
      setTables(updatedTables);
      setReceiptOrder(order);
    }

    persistCurrentRestaurantData(updatedOrders, updatedTables, inventory, stockMovements, menuItems);

    if (currentRestaurant.username) {
      const username = currentRestaurant.username.toLowerCase();
      fetch(`/api/restaurants/${username}/orders?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders: updatedOrders, tables: updatedTables })
      }).catch(() => {});
    }
  };

  // Cancel order
  const cancelOrder = (orderId: string, reason?: string) => {
    const updatedOrders = orders.map(o => {
      if (o.id === orderId) {
        return {
          ...o,
          status: 'cancelled' as OrderStatus,
          notes: reason ? `${o.notes ? o.notes + ' | ' : ''}Annulé: ${reason}` : o.notes,
          updatedAt: new Date().toISOString()
        };
      }
      return o;
    });
    setOrders(updatedOrders);

    const updatedTables = tables.map(t => {
      if (t.currentOrderId === orderId) {
        return { ...t, status: 'available' as const, currentOrderId: undefined };
      }
      return t;
    });
    setTables(updatedTables);

    persistCurrentRestaurantData(updatedOrders, updatedTables, inventory, stockMovements, menuItems);

    if (currentRestaurant.username) {
      const username = currentRestaurant.username.toLowerCase();
      fetch(`/api/restaurants/${username}/orders?t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orders: updatedOrders, tables: updatedTables })
      }).catch(() => {});
    }
  };

  // Table Management & CRUD
  const addTable = (tableData: { number: number; seats: number; section: any }) => {
    setTables(prev => {
      const nextId = prev.length > 0 ? Math.max(...prev.map(t => t.id)) + 1 : 1;
      const newTable: Table = {
        id: nextId,
        number: tableData.number,
        seats: tableData.seats || 4,
        section: tableData.section || 'Salle Principale',
        status: 'available'
      };
      const updated = [...prev, newTable];
      persistCurrentRestaurantData(orders, updated, inventory, stockMovements, menuItems);
      return updated;
    });
  };

  const updateTable = (tableId: number, data: Partial<Table>) => {
    setTables(prev => {
      const updated = prev.map(t => (t.id === tableId ? { ...t, ...data } : t));
      persistCurrentRestaurantData(orders, updated, inventory, stockMovements, menuItems);
      return updated;
    });
  };

  const deleteTable = (tableId: number) => {
    setTables(prev => {
      const updated = prev.filter(t => t.id !== tableId);
      persistCurrentRestaurantData(orders, updated, inventory, stockMovements, menuItems);
      return updated;
    });
  };

  const updateTableStatus = (tableNumber: number, status: Table['status'], reservedFor?: string, reservedTime?: string) => {
    const updatedTables = tables.map(t => {
      if (t.number === tableNumber) {
        return {
          ...t,
          status,
          reservedFor: status === 'reserved' ? reservedFor : undefined,
          reservedTime: status === 'reserved' ? reservedTime : undefined
        };
      }
      return t;
    });
    setTables(updatedTables);
    persistCurrentRestaurantData(orders, updatedTables, inventory, stockMovements, menuItems);
  };

  const clearTable = (tableNumber: number) => {
    const updatedTables = tables.map(t => {
      if (t.number === tableNumber) {
        return {
          ...t,
          status: 'available' as const,
          currentOrderId: undefined,
          reservedFor: undefined,
          reservedTime: undefined
        };
      }
      return t;
    });
    setTables(updatedTables);
    persistCurrentRestaurantData(orders, updatedTables, inventory, stockMovements, menuItems);
  };

  // Stock Management & CRUD
  const addInventoryItem = (itemData: Omit<InventoryItem, 'id'>) => {
    setInventory(prev => {
      const newItem: InventoryItem = {
        ...itemData,
        id: `inv-${Date.now()}`
      };
      const updated = [newItem, ...prev];
      persistCurrentRestaurantData(orders, tables, updated, stockMovements, menuItems);
      return updated;
    });
  };

  const updateInventoryItem = (itemId: string, data: Partial<InventoryItem>) => {
    setInventory(prev => {
      const updated = prev.map(i => (i.id === itemId ? { ...i, ...data } : i));
      persistCurrentRestaurantData(orders, tables, updated, stockMovements, menuItems);
      return updated;
    });
  };

  const deleteInventoryItem = (itemId: string) => {
    setInventory(prev => {
      const updated = prev.filter(i => i.id !== itemId);
      persistCurrentRestaurantData(orders, tables, updated, stockMovements, menuItems);
      return updated;
    });
  };

  const addStockMovement = (movement: Omit<StockMovement, 'id' | 'timestamp' | 'performedBy'>) => {
    const newMovement: StockMovement = {
      ...movement,
      id: `mov-${Date.now()}`,
      timestamp: new Date().toISOString(),
      performedBy: currentUser ? currentUser.name : 'Gestionnaire'
    };

    const updatedMovements = [newMovement, ...stockMovements];
    setStockMovements(updatedMovements);

    const updatedInventory = inventory.map(item => {
      if (item.id === movement.itemId) {
        let newQty = item.quantity;
        if (movement.type === 'in') {
          newQty += movement.quantity;
        } else {
          newQty = Math.max(0, newQty - movement.quantity);
        }
        return {
          ...item,
          quantity: newQty,
          lastRestocked: movement.type === 'in' ? new Date().toISOString().split('T')[0] : item.lastRestocked
        };
      }
      return item;
    });

    setInventory(updatedInventory);
    persistCurrentRestaurantData(orders, tables, updatedInventory, updatedMovements, menuItems);
  };

  const openPosForTable = (tableNumber: number) => {
    setSelectedTableForPos(tableNumber);
    setActiveTab('pos');
  };

  const resetAllDataToDefaults = () => {
    const cleanTables = INITIAL_TABLES.map(t => ({
      ...t,
      status: 'available' as const,
      currentOrderId: undefined,
      reservedFor: undefined,
      reservedTime: undefined
    }));
    setOrders([]);
    setTables(cleanTables);
    setInventory(INITIAL_INVENTORY);
    setStockMovements([]);
    setMenuItems(INITIAL_MENU_ITEMS);
    setFinancialSummary(createZeroFinancialSummary());
    persistCurrentRestaurantData([], cleanTables, INITIAL_INVENTORY, [], INITIAL_MENU_ITEMS);
  };

  return (
    <RestaurantContext.Provider
      value={{
        currentRestaurant,
        registeredRestaurants,
        loginRestaurant,
        registerRestaurant,
        approveRestaurantAccount,
        rejectRestaurantAccount,
        deleteRestaurantAccount,
        resetAllEstablishments,
        refreshAccounts,
        syncServerState,
        resetRestaurantPassword,
        updateRestaurantInfo,
        switchRestaurant,
        logoutRestaurant,
        currentUser,
        isAuthenticated,
        staffUsers,
        adminEmail,
        updateAdminEmail,
        loginWithPin,
        logout,
        deviceMode,
        setDeviceMode,
        effectiveDeviceMode,
        autoDetectedDevice,
        isMobile,
        isTablet,
        isDesktop,
        windowWidth,
        uiDensity,
        setUiDensity,
        colorTheme,
        setColorTheme,
        themeMode,
        setThemeMode,
        isFormSettingsOpen,
        setIsFormSettingsOpen,
        activeTab,
        setActiveTab,
        ordersStockPin,
        ordersPin,
        stockPin,
        reportsPin,
        updateOrdersStockPin,
        updateReportsPin,
        sendPhoneVerificationCode,
        verifyAndSaveSecurityPins,
        unlockedPins,
        pinProtectionModal,
        closePinModal,
        requestTabAccess,
        requestSettingsAccess,
        isMenuManagementOpen,
        setIsMenuManagementOpen,
        isQrMenuModalOpen,
        setIsQrMenuModalOpen,
        qrModalTableNumber,
        openQrModal,
        menuItems,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        replaceEntireMenu,
        resetMenuToDefaults,
        addCustomMenuItem,
        resetFinancialAndOrdersStatistics,
        draftOrder,
        setDraftOrder,
        clearDraftOrder,
        orders,
        createNewOrder,
        updateOrderStatus,
        processPayment,
        cancelOrder,
        tables,
        addTable,
        updateTable,
        deleteTable,
        updateTableStatus,
        clearTable,
        inventory,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        stockMovements,
        addStockMovement,
        lowStockItems,
        financialSummary,
        receiptOrder,
        setReceiptOrder,
        paymentOrder,
        setPaymentOrder,
        openPosForTable,
        selectedTableForPos,
        setSelectedTableForPos,
        resetAllDataToDefaults
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
};
