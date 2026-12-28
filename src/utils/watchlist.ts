export interface WatchlistItem {
  id: string;
  title: string;
  author: string;
  isbn: string;
  price: number | null;
  cover: string;
  url: string;
  releaseDate?: string;
  quantity: number;
}

export type WatchlistAddInput = Omit<WatchlistItem, 'quantity'>;

const STORAGE_KEY = 'edition_atlantis_watchlist_v1';
const BOOKSTORE_STORAGE_KEY = 'edition_atlantis_watchlist_bookstore_v1';
export const STANDARD_SHIPPING_EUR = 3;
export const WATCHLIST_EVENT = 'atlantis:watchlist-change';
export const WATCHLIST_OPEN_EVENT = 'atlantis:watchlist-open';

function isValidItem(item: unknown): item is WatchlistItem {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.title === 'string' &&
    typeof candidate.quantity === 'number' &&
    Number.isFinite(candidate.quantity) &&
    candidate.quantity >= 1
  );
}

export function getWatchlist(): WatchlistItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidItem).map((item) => ({
      id: item.id,
      title: item.title,
      author: typeof item.author === 'string' ? item.author : '',
      isbn: typeof item.isbn === 'string' ? item.isbn : '',
      price: typeof item.price === 'number' && Number.isFinite(item.price) ? item.price : null,
      cover: typeof item.cover === 'string' ? item.cover : '',
      url: typeof item.url === 'string' ? item.url : '',
      releaseDate: typeof item.releaseDate === 'string' && item.releaseDate ? item.releaseDate : undefined,
      quantity: Math.min(99, Math.max(1, Math.floor(item.quantity))),
    }));
  } catch {
    return [];
  }
}

function saveWatchlist(items: WatchlistItem[], detail?: { addedTitle?: string; action?: string }): void {
  if (typeof window === 'undefined') return;
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
  window.dispatchEvent(
    new CustomEvent(WATCHLIST_EVENT, {
      detail: { items, ...detail },
    })
  );
}

export function addToWatchlist(input: WatchlistAddInput, quantity = 1): WatchlistItem[] {
  const items = getWatchlist();
  const idx = items.findIndex((item) => item.id === input.id);
  if (idx >= 0) {
    items[idx] = {
      ...items[idx],
      ...input,
      quantity: Math.min(99, items[idx].quantity + quantity),
    };
  } else {
    items.push({
      ...input,
      quantity: Math.min(99, Math.max(1, quantity)),
    });
  }
  saveWatchlist(items, { addedTitle: input.title, action: 'add' });
  return items;
}

export function toggleWatchlistItem(input: WatchlistAddInput): { items: WatchlistItem[]; added: boolean } {
  const items = getWatchlist();
  const idx = items.findIndex((item) => item.id === input.id);
  if (idx >= 0) {
    items.splice(idx, 1);
    saveWatchlist(items, { action: 'remove' });
    return { items, added: false };
  }
  items.push({ ...input, quantity: 1 });
  saveWatchlist(items, { addedTitle: input.title, action: 'add' });
  return { items, added: true };
}

export function updateWatchlistQuantity(id: string, nextQuantity: number): WatchlistItem[] {
  const items = getWatchlist();
  const idx = items.findIndex((item) => item.id === id);
  if (idx < 0) return items;

  if (nextQuantity <= 0) {
    items.splice(idx, 1);
  } else {
    items[idx] = {
      ...items[idx],
      quantity: Math.min(99, Math.floor(nextQuantity)),
    };
  }
  saveWatchlist(items, { action: 'update' });
  return items;
}

export function removeFromWatchlist(id: string): WatchlistItem[] {
  const items = getWatchlist().filter((item) => item.id !== id);
  saveWatchlist(items, { action: 'remove' });
  return items;
}

export function clearWatchlist(): WatchlistItem[] {
  saveWatchlist([], { action: 'clear' });
  return [];
}

export function getWatchlistCount(items: WatchlistItem[] = getWatchlist()): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getWatchlistTotals(items: WatchlistItem[] = getWatchlist()): {
  subtotal: number;
  hasUnpriced: boolean;
  allUnpriced: boolean;
} {
  let subtotal = 0;
  let hasUnpriced = false;
  let pricedCount = 0;

  for (const item of items) {
    if (typeof item.price === 'number' && Number.isFinite(item.price)) {
      subtotal += item.price * item.quantity;
      pricedCount += 1;
    } else {
      hasUnpriced = true;
    }
  }

  return {
    subtotal,
    hasUnpriced,
    allUnpriced: items.length > 0 && pricedCount === 0,
  };
}

export function getIsBookstore(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BOOKSTORE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setIsBookstore(isBookstore: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (isBookstore) {
      window.localStorage.setItem(BOOKSTORE_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(BOOKSTORE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(
    new CustomEvent(WATCHLIST_EVENT, {
      detail: { items: getWatchlist(), action: 'bookstore' },
    })
  );
}

export function openWatchlistDrawer(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(WATCHLIST_OPEN_EVENT));
}

export function formatEuro(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')} €`;
}
