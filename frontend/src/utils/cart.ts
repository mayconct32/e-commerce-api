import type { OrderCreateItem, Product } from '../api/types';
import { readStorage, writeStorage } from './storage';
import { toCents } from './format';

export const CART_STORAGE_KEY = 'emporio.cart.v1';
export const CART_VERSION = 1;
export const MAX_CART_DISTINCT_ITEMS = 50;
export const MIN_ITEM_QUANTITY = 1;
export const MAX_ITEM_QUANTITY = 100;

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  addedAt: number;
}

export type CartFailureReason = 'max_items' | 'max_quantity' | 'invalid_product';

export type CartMutationResult =
  | { ok: true; items: CartItem[]; clamped: boolean }
  | { ok: false; reason: CartFailureReason; items: CartItem[] };

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return MIN_ITEM_QUANTITY;
  return Math.min(MAX_ITEM_QUANTITY, Math.max(MIN_ITEM_QUANTITY, Math.trunc(quantity)));
}

function isValidStoredItem(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

/** Valida, mescla duplicados e limita o carrinho lido do armazenamento local. */
export function normalizeCart(raw: unknown): CartItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const record = raw as { version?: unknown; items?: unknown };
  if (record.version !== CART_VERSION || !Array.isArray(record.items)) return [];

  const merged = new Map<number, CartItem>();
  for (const rawItem of record.items) {
    if (!isValidStoredItem(rawItem)) continue;
    const productId = rawItem.productId;
    const name = rawItem.name;
    const price = rawItem.price;
    const quantity = rawItem.quantity;
    const addedAt = rawItem.addedAt;
    if (
      typeof productId !== 'number' ||
      !Number.isInteger(productId) ||
      productId <= 0 ||
      typeof name !== 'string' ||
      name.trim() === '' ||
      typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0 ||
      typeof quantity !== 'number' ||
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      continue;
    }

    const existing = merged.get(productId);
    const timestamp = typeof addedAt === 'number' && Number.isFinite(addedAt) ? addedAt : 0;
    if (existing) {
      existing.quantity = clampQuantity(existing.quantity + quantity);
    } else {
      merged.set(productId, {
        productId,
        name: name.trim(),
        price,
        quantity: clampQuantity(quantity),
        addedAt: timestamp,
      });
    }
  }

  return Array.from(merged.values())
    .sort((a, b) => a.addedAt - b.addedAt || a.productId - b.productId)
    .slice(0, MAX_CART_DISTINCT_ITEMS);
}

export function addItem(
  items: CartItem[],
  product: Pick<Product, 'id' | 'name' | 'price'>,
  quantity = 1,
): CartMutationResult {
  if (
    !Number.isInteger(product.id) ||
    product.id <= 0 ||
    typeof product.name !== 'string' ||
    product.name.trim() === '' ||
    !Number.isFinite(product.price) ||
    product.price < 0 ||
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    return { ok: false, reason: 'invalid_product', items };
  }

  const requested = Math.max(MIN_ITEM_QUANTITY, Math.trunc(quantity));
  const existingIndex = items.findIndex((item) => item.productId === product.id);

  if (existingIndex >= 0) {
    const existing = items[existingIndex]!;
    if (existing.quantity >= MAX_ITEM_QUANTITY) {
      return { ok: false, reason: 'max_quantity', items };
    }
    const nextQuantity = Math.min(MAX_ITEM_QUANTITY, existing.quantity + requested);
    const nextItems = items.map((item, index) =>
      index === existingIndex
        ? {
            ...item,
            name: product.name,
            price: product.price,
            quantity: nextQuantity,
          }
        : item,
    );
    return { ok: true, items: nextItems, clamped: nextQuantity < existing.quantity + requested };
  }

  if (items.length >= MAX_CART_DISTINCT_ITEMS) {
    return { ok: false, reason: 'max_items', items };
  }

  const clampedQuantity = Math.min(MAX_ITEM_QUANTITY, requested);
  const nextItem: CartItem = {
    productId: product.id,
    name: product.name,
    price: product.price,
    quantity: clampedQuantity,
    addedAt: Date.now(),
  };
  return {
    ok: true,
    items: [...items, nextItem],
    clamped: clampedQuantity < requested,
  };
}

export function updateQuantity(items: CartItem[], productId: number, quantity: number): CartItem[] {
  if (!Number.isFinite(quantity)) return items;
  return items.map((item) =>
    item.productId === productId ? { ...item, quantity: clampQuantity(quantity) } : item,
  );
}

export function removeItem(items: CartItem[], productId: number): CartItem[] {
  return items.filter((item) => item.productId !== productId);
}

export function clearItems(): CartItem[] {
  return [];
}

/** Atualiza nome e preço dos itens com os dados mais recentes do catálogo. */
export function syncProducts(
  items: CartItem[],
  products: Array<Pick<Product, 'id' | 'name' | 'price'>>,
): CartItem[] {
  if (items.length === 0) return items;
  const byId = new Map(products.map((product) => [product.id, product]));
  let changed = false;
  const next = items.map((item) => {
    const product = byId.get(item.productId);
    if (!product) return item;
    if (item.name === product.name && item.price === product.price) return item;
    changed = true;
    return { ...item, name: product.name, price: product.price };
  });
  return changed ? next : items;
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((total, item) => total + item.quantity, 0);
}

export function cartSubtotalCents(items: CartItem[]): number {
  return items.reduce((total, item) => total + toCents(item.price) * item.quantity, 0);
}

export function toOrderItems(items: CartItem[]): OrderCreateItem[] {
  return items.map((item) => ({ product_id: item.productId, quantity: item.quantity }));
}

export function loadCart(): CartItem[] {
  return normalizeCart(readStorage<unknown>(CART_STORAGE_KEY, null));
}

export function saveCart(items: CartItem[]): boolean {
  return writeStorage(CART_STORAGE_KEY, { version: CART_VERSION, items });
}
