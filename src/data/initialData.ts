import { StaffUser, Table, InventoryItem, Order, StockMovement, FinancialSummary } from '../types';

export const INITIAL_STAFF_USERS: StaffUser[] = [
  { id: 'usr-admin', name: 'Administrateur', role: 'admin', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200', email: 'administrateur@gmail.com' },
  { id: 'usr-1', name: 'Youssef Alami', role: 'waiter', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200' },
  { id: 'usr-2', name: 'Chef Hassan', role: 'kitchen', avatar: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&q=80&w=200' },
  { id: 'usr-3', name: 'Amine Benali (Caissier)', role: 'cashier', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200' },
];

export const INITIAL_TABLES: Table[] = [
  // Main Hall
  { id: 1, number: 1, seats: 2, section: 'Main Hall', status: 'available' },
  { id: 2, number: 2, seats: 4, section: 'Main Hall', status: 'available' },
  { id: 3, number: 3, seats: 4, section: 'Main Hall', status: 'available' },
  { id: 4, number: 4, seats: 6, section: 'Main Hall', status: 'available' },
  { id: 5, number: 5, seats: 2, section: 'Main Hall', status: 'available' },
  { id: 6, number: 6, seats: 8, section: 'Main Hall', status: 'available' },

  // Terrace
  { id: 7, number: 7, seats: 2, section: 'Terrace', status: 'available' },
  { id: 8, number: 8, seats: 4, section: 'Terrace', status: 'available' },
  { id: 9, number: 9, seats: 4, section: 'Terrace', status: 'available' },
  { id: 10, number: 10, seats: 6, section: 'Terrace', status: 'available' },
  { id: 11, number: 11, seats: 2, section: 'Terrace', status: 'available' },
  { id: 12, number: 12, seats: 4, section: 'Terrace', status: 'available' },

  // VIP Lounge
  { id: 13, number: 13, seats: 6, section: 'VIP Lounge', status: 'available' },
  { id: 14, number: 14, seats: 10, section: 'VIP Lounge', status: 'available' },
  { id: 15, number: 15, seats: 4, section: 'VIP Lounge', status: 'available' },
];

export const INITIAL_INVENTORY: InventoryItem[] = [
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
];

export const INITIAL_ORDERS: Order[] = [];

export const INITIAL_STOCK_MOVEMENTS: StockMovement[] = [];

export const INITIAL_FINANCIAL_SUMMARY: FinancialSummary = {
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
