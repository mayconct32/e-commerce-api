import { describe, expect, it } from 'vitest';
import { cartFailureMessage } from '../utils/cartMessages';
import {
  addItem,
  CART_STORAGE_KEY,
  cartCount,
  cartSubtotalCents,
  clearItems,
  loadCart,
  MAX_CART_DISTINCT_ITEMS,
  MAX_ITEM_QUANTITY,
  normalizeCart,
  removeItem,
  saveCart,
  syncProducts,
  toOrderItems,
  updateQuantity,
} from '../utils/cart';

function makeProduct(id: number, overrides: { name?: string; price?: number } = {}) {
  return { id, name: overrides.name ?? `Produto ${id}`, price: overrides.price ?? 10 + id };
}

describe('carrinho local', () => {
  it('normaliza dados inválidos, mescla duplicados e limita quantidades', () => {
    const items = normalizeCart({
      version: 1,
      items: [
        { productId: 1, name: 'Espada', price: 20, quantity: 70, addedAt: 2 },
        { productId: 1, name: 'Espada', price: 20, quantity: 40, addedAt: 3 },
        { productId: 'x', name: 'Inválido', price: 10, quantity: 1 },
        { productId: 2, name: '  Poção  ', price: 5.5, quantity: 999, addedAt: 1 },
        { productId: 3, name: 'Sem preço', price: -1, quantity: 2 },
        null,
      ],
    });

    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      productId: 2,
      name: 'Poção',
      quantity: MAX_ITEM_QUANTITY,
      addedAt: 1,
    });
    expect(items[1]).toMatchObject({ productId: 1, quantity: MAX_ITEM_QUANTITY });
    expect(items[1]!.addedAt).toBe(2);
    expect(normalizeCart({ version: 2, items: [] })).toEqual([]);
    expect(normalizeCart(null)).toEqual([]);
  });

  it('limita a 50 produtos distintos e descarta excedentes', () => {
    const raw = {
      version: 1,
      items: Array.from({ length: 60 }, (_, index) => ({
        productId: index + 1,
        name: `Produto ${index + 1}`,
        price: 1,
        quantity: 1,
        addedAt: index,
      })),
    };
    const normalized = normalizeCart(raw);
    expect(normalized).toHaveLength(MAX_CART_DISTINCT_ITEMS);
    expect(normalized[0]!.productId).toBe(1);
    expect(normalized.at(-1)!.productId).toBe(50);
  });

  it('adiciona, atualiza item existente e respeita limites', () => {
    let items: ReturnType<typeof normalizeCart> = [];
    const first = addItem(items, makeProduct(1, { price: 20 }), 2);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    items = first.items;
    expect(items[0]).toMatchObject({ productId: 1, quantity: 2, price: 20 });

    const repeated = addItem(items, makeProduct(1, { name: 'Espada Nova', price: 25 }), 3);
    expect(repeated.ok).toBe(true);
    if (!repeated.ok) return;
    items = repeated.items;
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ name: 'Espada Nova', price: 25, quantity: 5 });

    const clamped = addItem(items, makeProduct(1), 100);
    expect(clamped.ok).toBe(true);
    if (!clamped.ok) return;
    expect(clamped.items[0]!.quantity).toBe(100);

    const atLimit = addItem(clamped.items, makeProduct(1), 1);
    expect(atLimit.ok).toBe(false);
    if (!atLimit.ok) expect(atLimit.reason).toBe('max_quantity');
  });

  it('recusa produto inválido e saco com 50 produtos diferentes', () => {
    const empty: ReturnType<typeof normalizeCart> = [];
    const invalid = addItem(empty, { id: 0, name: 'X', price: 10 });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.reason).toBe('invalid_product');

    let items: ReturnType<typeof normalizeCart> = [];
    for (let id = 1; id <= MAX_CART_DISTINCT_ITEMS; id += 1) {
      const result = addItem(items, makeProduct(id));
      expect(result.ok).toBe(true);
      if (result.ok) items = result.items;
    }
    const extra = addItem(items, makeProduct(999));
    expect(extra.ok).toBe(false);
    if (!extra.ok) expect(extra.reason).toBe('max_items');
  });

  it('atualiza quantidade, remove, limpa e sincroniza preços/nomes', () => {
    let items = addItem([], makeProduct(1, { name: 'Antigo', price: 10 }), 2).items;
    items = updateQuantity(items, 1, 500);
    expect(items[0]!.quantity).toBe(100);
    items = updateQuantity(items, 1, -5);
    expect(items[0]!.quantity).toBe(1);
    expect(updateQuantity(items, 1, Number.NaN)).toBe(items);
    expect(updateQuantity(items, 99, 3)).toEqual(items);

    const synced = syncProducts(items, [{ id: 1, name: 'Novo', price: 12.5 }]);
    expect(synced[0]).toMatchObject({ name: 'Novo', price: 12.5 });
    expect(syncProducts(synced, [{ id: 1, name: 'Novo', price: 12.5 }])).toBe(synced);

    expect(cartCount(synced)).toBe(1);
    expect(cartSubtotalCents(synced)).toBe(1250);
    expect(toOrderItems(synced)).toEqual([{ product_id: 1, quantity: 1 }]);

    expect(removeItem(synced, 1)).toEqual([]);
    expect(clearItems()).toEqual([]);
  });

  it('persiste e recupera o saco, ignorando JSON corrompido', () => {
    const items = addItem([], makeProduct(1, { price: 19.9 }), 2).items;
    expect(saveCart(items)).toBe(true);
    expect(loadCart()).toEqual(items);
    expect(localStorage.getItem(CART_STORAGE_KEY)).toContain('"version":1');

    localStorage.setItem(CART_STORAGE_KEY, '{quebrado');
    expect(loadCart()).toEqual([]);
  });

  it('traduz os motivos de falha do carrinho', () => {
    expect(cartFailureMessage('max_items')).toContain('50 produtos');
    expect(cartFailureMessage('max_quantity')).toContain('100 unidades');
    expect(cartFailureMessage('invalid_product')).toContain('Não foi possível');
  });
});
