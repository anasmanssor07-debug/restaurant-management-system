export const formatNameFromEmail = (email: string): string => {
  if (!email || !email.includes('@')) return email || 'Administrateur';
  const localPart = email.split('@')[0];

  const cleaned = localPart.replace(/[0-9]/g, '').replace(/[._-]/g, ' ').trim();
  if (!cleaned) return localPart;

  return cleaned
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
};

/**
 * Normalizes a restaurant name for collision checks:
 * - Trims whitespace
 * - Converts to lowercase
 * - Strips diacritics / accents (e.g. é -> e, à -> a)
 * - Collapses consecutive spaces into a single space
 * - Preserves all languages including Arabic, Latin, etc.
 * Returns empty string if name is falsy or blank.
 */
export const normalizeRestaurantName = (name?: string | null): string => {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
};

/**
 * Checks if a given restaurant name is already taken by any active or pending establishment in the list.
 * Rejected establishments do not block a new creation.
 */
export const isRestaurantNameTaken = (
  name: string,
  accounts: Array<{ restaurantName?: string; status?: string }>
): boolean => {
  const target = normalizeRestaurantName(name);
  if (!target) return false;

  return accounts.some(acc => {
    if (!acc || acc.status === 'rejected') return false;
    const existing = normalizeRestaurantName(acc.restaurantName);
    return existing.length > 0 && existing === target;
  });
};

