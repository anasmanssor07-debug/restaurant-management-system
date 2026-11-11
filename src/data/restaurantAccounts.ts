import { RestaurantAccount } from '../types';

// Reset to empty: No establishments are added automatically.
// Establishments will only appear when created by the user or admin.
export const INITIAL_RESTAURANT_ACCOUNTS: RestaurantAccount[] = [];

// Safe fallback for UI rendering when no establishment exists or is selected yet
export const DEFAULT_EMPTY_RESTAURANT: RestaurantAccount = {
  id: 'empty-placeholder',
  username: '',
  passwordPin: '0000',
  restaurantName: 'Aucun établissement',
  address: '',
  phone: '',
  email: '',
  currency: 'DH',
  tagline: 'Créez votre établissement dans l\'Espace Admin',
  receiptFooter: '',
  initials: '?',
  brandColor: 'yellow',
  status: 'approved',
  createdAt: new Date().toISOString()
};
