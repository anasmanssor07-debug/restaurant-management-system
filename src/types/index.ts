export type AppTab = 'overview' | 'pos' | 'orders' | 'tables' | 'stock' | 'reports' | 'kds';

export type AccountStatus = 'approved' | 'pending' | 'rejected';

export interface RestaurantAccount {
  id: string;
  username: string; // e.g. "6eme_cafe", "atlas_grill", "anasmanssor"
  passwordPin: string; // 4-6 digit PIN or password
  restaurantName: string; // e.g. "6ème Café Marrakech", "Atlas Grill & Lounge"
  address: string;
  phone: string;
  email: string;
  currency: string; // "DH", "MAD", "EUR", "USD", etc.
  tagline?: string;
  receiptFooter?: string;
  initials?: string;
  brandColor?: 'yellow' | 'emerald' | 'blue' | 'purple';
  status?: AccountStatus;
  rejectionReason?: string;
  approvedAt?: string;
  rejectedAt?: string;
  updatedAt?: string;
  ordersStockPin?: string; // Default '1212' - protects orders history & kitchen stock
  ordersPin?: string; // Dedicated PIN for orders history
  stockPin?: string; // Dedicated PIN for kitchen stock
  reportsPin?: string; // Default '4321' - protects financial reports
  publicMenuBaseUrl?: string; // Saved permanent HTTPS origin for public QR menus
  submittedAt?: string;
  createdAt: string;
}

export type OrderStatus = 'new' | 'preparing' | 'ready' | 'served' | 'cancelled';

export type PaymentMethod = 'cash' | 'card' | 'mobile' | 'unpaid';

export type TableStatus = 'available' | 'occupied' | 'reserved';

export type TableSection = 'Salle Principale' | 'Terrasse' | 'Salon VIP' | 'Main Hall' | 'Terrace' | 'VIP Lounge';

export type UserRole = 'waiter' | 'kitchen' | 'cashier' | 'admin';

export interface StaffUser {
  id: string;
  name: string;
  role: UserRole;
  avatar: string;
  email?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number; // in MAD / DH
  description?: string;
  image?: string;
  isAvailable: boolean;
  options?: string[]; // e.g. ["Riz basmati", "Frites", "Légumes", "Purée"]
  isChefSpecial?: boolean;
  isSpecial?: boolean;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  selectedOption?: string;
  customNotes?: string;
}

export interface Order {
  id: string;
  orderNumber: number;
  customerName: string;
  tableNumber: number;
  items: OrderItem[];
  subtotal: number;
  discount: number; // in percentage or fixed DH
  total: number;
  status: OrderStatus;
  paymentStatus: 'unpaid' | 'paid';
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdBy: string; // Staff member name
  createdAt: string; // ISO timestamp
  updatedAt: string;
}

export interface Table {
  id: number;
  number: number;
  seats: number;
  section: TableSection;
  status: TableStatus;
  currentOrderId?: string;
  reservedFor?: string;
  reservedTime?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Meat & Seafood' | 'Dairy & Cheese' | 'Produce' | 'Beverages & Coffee' | 'Dry Goods & Pastry' | 'Packaging';
  quantity: number;
  unit: 'kg' | 'g' | 'L' | 'cl' | 'units' | 'packs';
  minThreshold: number;
  unitCost: number; // DH
  lastRestocked: string;
}

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: 'in' | 'out' | 'spoilage' | 'adjustment';
  quantity: number;
  unit: string;
  reason: string;
  performedBy: string;
  timestamp: string;
  totalValueDH: number;
}

export interface FinancialSummary {
  dailyRevenue: number;
  monthlyRevenue: number;
  totalOrdersToday: number;
  averageTicketDH: number;
  topSellingItems: { name: string; count: number; revenue: number }[];
  categorySales: { category: string; amount: number }[];
  paymentBreakdown: { method: string; amount: number }[];
  monthlyData: { month: string; revenue: number; orders: number }[];
  dailyHourlyData: { hour: string; revenue: number; orders: number }[];
}
