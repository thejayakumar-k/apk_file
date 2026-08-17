import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem, ItemOrder, ItemOrderStatus, Order, PaymentStatus } from '../types/payment';
import { DEFAULT_MERCHANT_UPI_ID } from '../config';

const STORAGE_KEY = 'oorunii_orders';
const MARGIN_STORAGE_KEY = 'oorunii_margin';
const ITEM_ORDERS_KEY = 'oorunii_item_orders';
const ITEM_LINKS_KEY = 'oorunii_item_order_links';
const UPI_IDS_KEY = 'oorunii_upi_ids';
const CART_KEY = 'customer_cart';
export const SESSION_KEY = 'oorunii_session';

const KNOWN_KEYS = [
  STORAGE_KEY,
  MARGIN_STORAGE_KEY,
  ITEM_ORDERS_KEY,
  ITEM_LINKS_KEY,
  UPI_IDS_KEY,
  CART_KEY,
  SESSION_KEY,
];

const cache = new Map<string, string>();
let initialized = false;
const pendingWrites = new Map<string, Promise<void>>();

function readCache(key: string): string | null {
  const value = cache.get(key);
  return value === undefined ? null : value;
}

function writeCache(key: string, value: string): void {
  cache.set(key, value);
  if (initialized) {
    void persist(key);
  }
}

function removeCache(key: string): void {
  cache.delete(key);
  if (initialized) {
    void persist(key);
  }
}

async function persist(key: string): Promise<void> {
  const value = cache.get(key);
  const previous = pendingWrites.get(key);
  const task = (async () => {
    try {
      if (previous) await previous.catch(() => {});
      if (value === undefined) {
        await AsyncStorage.removeItem(key);
      } else {
        await AsyncStorage.setItem(key, value);
      }
    } catch {
      // ignore storage errors
    }
  })();
  pendingWrites.set(key, task);
  try {
    await task;
  } finally {
    if (pendingWrites.get(key) === task) {
      pendingWrites.delete(key);
    }
  }
}

export async function initStorage(): Promise<void> {
  if (initialized) return;
  try {
    const entries = await AsyncStorage.multiGet(KNOWN_KEYS);
    for (const [key, value] of entries) {
      if (value != null) cache.set(key, value);
    }
  } catch {
    // ignore storage errors
  }
  initialized = true;
}

export function storageGet(key: string): string | null {
  return readCache(key);
}

export function storageSet(key: string, value: string): void {
  writeCache(key, value);
}

export function storageRemove(key: string): void {
  removeCache(key);
}

/* ========================================
   Managed UPI IDs
   ======================================== */

export function getUpiIds(): string[] {
  try {
    const data = readCache(UPI_IDS_KEY);
    const list: unknown = data ? JSON.parse(data) : [];
    if (!Array.isArray(list)) return [];
    return list.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveUpiId(id: string): void {
  const trimmed = id.trim();
  if (!trimmed) return;
  const list = getUpiIds();
  if (list.includes(trimmed)) return;
  list.push(trimmed);
  writeCache(UPI_IDS_KEY, JSON.stringify(list));
}

export function removeUpiId(id: string): void {
  const list = getUpiIds().filter((x) => x !== id);
  writeCache(UPI_IDS_KEY, JSON.stringify(list));
}

export function setActiveUpiId(id: string): void {
  const list = getUpiIds();
  const idx = list.indexOf(id);
  if (idx <= 0) return;
  const [active] = list.splice(idx, 1);
  list.unshift(active);
  writeCache(UPI_IDS_KEY, JSON.stringify(list));
}

export function getActiveUpiId(): string {
  const list = getUpiIds();
  if (list.length > 0) return list[0];
  return DEFAULT_MERCHANT_UPI_ID;
}

/* ========================================
   Wallet margin
   ======================================== */

export function getMargin(customerId?: string): number {
  if (!customerId) return 0;
  try {
    const data = readCache(MARGIN_STORAGE_KEY);
    const margins: Record<string, number> = data ? JSON.parse(data) : {};
    return typeof margins[customerId] === 'number' ? margins[customerId] : 0;
  } catch {
    return 0;
  }
}

export function addMargin(customerId: string | undefined, amount: number): number {
  if (!customerId || !Number.isFinite(amount) || amount <= 0) {
    return getMargin(customerId);
  }
  const next = Math.round((getMargin(customerId) + amount) * 100) / 100;
  try {
    const data = readCache(MARGIN_STORAGE_KEY);
    const margins: Record<string, number> = data ? JSON.parse(data) : {};
    margins[customerId] = next;
    writeCache(MARGIN_STORAGE_KEY, JSON.stringify(margins));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function subtractMargin(customerId: string | undefined, amount: number): number {
  if (!customerId || !Number.isFinite(amount) || amount <= 0) {
    return getMargin(customerId);
  }
  const next = Math.max(0, Math.round((getMargin(customerId) - amount) * 100) / 100);
  try {
    const data = readCache(MARGIN_STORAGE_KEY);
    const margins: Record<string, number> = data ? JSON.parse(data) : {};
    margins[customerId] = next;
    writeCache(MARGIN_STORAGE_KEY, JSON.stringify(margins));
  } catch {
    // ignore storage errors
  }
  return next;
}

/* ========================================
   Cart
   ======================================== */

const cartListeners = new Set<() => void>();

export function subscribeCart(listener: () => void): () => void {
  cartListeners.add(listener);
  return () => {
    cartListeners.delete(listener);
  };
}

function notifyCartChange(): void {
  setTimeout(() => {
    cartListeners.forEach((listener) => listener());
  }, 0);
}

export function getCart(): CartItem[] {
  try {
    const data = readCache(CART_KEY);
    const list: unknown = data ? JSON.parse(data) : [];
    if (!Array.isArray(list)) return [];
    return list.filter(
      (item): item is CartItem =>
        !!item && typeof item === 'object' && typeof (item as CartItem).id === 'number'
    );
  } catch {
    return [];
  }
}

export function getCartCount(): number {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

export function saveCart(cart: CartItem[]): void {
  writeCache(CART_KEY, JSON.stringify(cart));
  notifyCartChange();
}

export function clearCart(): void {
  writeCache(CART_KEY, JSON.stringify([]));
  notifyCartChange();
}

/* ========================================
   Item Orders (product-level orders)
   ======================================== */

export function getItemOrders(): Record<string, ItemOrder> {
  try {
    const data = readCache(ITEM_ORDERS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function saveItemOrder(order: ItemOrder): void {
  const orders = getItemOrders();
  orders[order.id] = order;
  writeCache(ITEM_ORDERS_KEY, JSON.stringify(orders));
}

export function updateItemOrderStatus(id: string, status: ItemOrderStatus): ItemOrder | null {
  const orders = getItemOrders();
  const order = orders[id];
  if (!order) return null;
  orders[id] = { ...order, status };
  writeCache(ITEM_ORDERS_KEY, JSON.stringify(orders));
  return orders[id];
}

function readItemLinks(): Record<string, string> {
  try {
    const data = readCache(ITEM_LINKS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function linkItemOrderToPayment(itemOrderId: string, paymentOrderId: string): void {
  const links = readItemLinks();
  links[paymentOrderId] = itemOrderId;
  writeCache(ITEM_LINKS_KEY, JSON.stringify(links));
}

function getLinkedItemOrder(paymentOrderId: string): string | undefined {
  return readItemLinks()[paymentOrderId];
}

/* ========================================
   Payment orders
   ======================================== */

export function getOrders(): Record<string, Order> {
  try {
    const data = readCache(STORAGE_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function getOrder(orderId: string): Order | null {
  const orders = getOrders();
  return orders[orderId] || null;
}

export function saveOrder(order: Order): void {
  const orders = getOrders();
  orders[order.orderId] = order;
  writeCache(STORAGE_KEY, JSON.stringify(orders));
}

export function updateOrderStatus(
  orderId: string,
  status: PaymentStatus,
  transactionId?: string
): Order | null {
  const order = getOrder(orderId);
  if (!order) return null;

  const updatedOrder: Order = {
    ...order,
    paymentStatus: status,
    ...(status === 'PAID' && { paymentVerifiedAt: Date.now(), transactionId }),
    ...(status === 'FAILED' && { paymentVerifiedAt: Date.now() }),
  };

  saveOrder(updatedOrder);

  const itemOrderId = getLinkedItemOrder(orderId);

  if (status === 'PAID' && order.paymentStatus !== 'PAID' && !itemOrderId) {
    addMargin(updatedOrder.customerId, updatedOrder.amount);
  }

  if (status === 'PAID' && itemOrderId) {
    updateItemOrderStatus(itemOrderId, 'PAID');
  }

  return updatedOrder;
}

export function hasStatusChanged(orderId: string, lastStatus: PaymentStatus): boolean {
  const order = getOrder(orderId);
  return order ? order.paymentStatus !== lastStatus : false;
}
