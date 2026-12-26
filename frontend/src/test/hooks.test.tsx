import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getProductById, invalidateProductCaches } from '../api/products';
import type { OrderItem } from '../api/types';
import { resetProductLookupState } from '../utils/orderItems';
import { useOrder } from '../hooks/useOrder';
import { useOrderProductNames } from '../hooks/useOrderProductNames';
import {
  errorResponse,
  jsonResponse,
  makeOrder,
  makeProduct,
  mockFetch,
} from './fixtures';

function itemsFor(ids: number[]): OrderItem[] {
  return ids.map((productId) => ({ product_id: productId, quantity: 1, unit_price: 10 }));
}

function productFor(id: number) {
  return makeProduct({ id, name: `Produto ${id}`, price: 10 + id });
}

describe('useOrderProductNames', () => {
  beforeEach(() => {
    resetProductLookupState();
    invalidateProductCaches();
  });

  it('usa cache local e faz no máximo 4 consultas extras', async () => {
    invalidateProductCaches();
    mockFetch((url) => {
      const id = Number(url.split('/').at(-1));
      return jsonResponse(productFor(id));
    });

    await getProductById(1, { fresh: true });
    const items = itemsFor([1, 2, 3, 4, 5, 6]);
    const { result } = renderHook(() => useOrderProductNames(items));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.names[1]).toBe('Produto 1');
    expect(result.current.names[2]).toBe('Produto 2');
    expect(result.current.names[3]).toBe('Produto 3');
    expect(result.current.names[4]).toBe('Produto 4');
    expect(result.current.names[5]).toBe('Produto 5');
    expect(result.current.names[6]).toBeNull();
    expect(result.current.unresolvedCount).toBe(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(5);
  });

  it('não busca nada quando desabilitado', async () => {
    const fetchSpy = mockFetch((url) => jsonResponse(productFor(Number(url.split('/').at(-1)))));
    const items = itemsFor([21, 22]);
    const { result } = renderHook(() => useOrderProductNames(items, false));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.names[21]).toBeNull();
    expect(result.current.names[22]).toBeNull();
    expect(result.current.unresolvedCount).toBe(2);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('interrompe as consultas em 429 e exibe aviso', async () => {
    const fetchSpy = mockFetch(() => errorResponse(429, 'rate limit'));
    const items = itemsFor([31, 32]);
    const { result } = renderHook(() => useOrderProductNames(items));
    await waitFor(() => expect(result.current.warning).not.toBeNull());
    expect(result.current.warning).toContain('Muitas requisições');
    expect(result.current.loading).toBe(false);
    expect(result.current.unresolvedCount).toBe(2);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('continua após 404 e resolve o próximo nome', async () => {
    mockFetch((url) => {
      const id = Number(url.split('/').at(-1));
      return id === 41 ? errorResponse(404, 'product not found') : jsonResponse(productFor(id));
    });
    const items = itemsFor([41, 42]);
    const { result } = renderHook(() => useOrderProductNames(items));
    await waitFor(() => expect(result.current.names[42]).toBe('Produto 42'));
    expect(result.current.names[41]).toBeNull();
    expect(result.current.warning).toBeNull();
    expect(result.current.unresolvedCount).toBe(1);
    expect(result.current.loading).toBe(false);
  });

  it('guarda 404 em cache negativo e não repete a consulta', async () => {
    const fetchSpy = mockFetch(() => errorResponse(404, 'product not found'));
    const { lookupMissingProductNames } = await import('../utils/orderItems');
    const first = await lookupMissingProductNames([77]);
    expect(first.attemptedIds).toEqual([77]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const second = await lookupMissingProductNames([77]);
    expect(second.attemptedIds).toEqual([77]);
    expect(second.names).toEqual({});
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('aplica cooldown global após 429 sem tentar o servidor de novo', async () => {
    const fetchSpy = mockFetch(() => errorResponse(429, 'rate limit'));
    const { lookupMissingProductNames } = await import('../utils/orderItems');
    const first = await lookupMissingProductNames([81]);
    expect(first.blocked).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const second = await lookupMissingProductNames([82]);
    expect(second.blocked).toBe(true);
    expect(second.attemptedIds).toEqual([]);
    expect(second.warning).toContain('Muitas requisições');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe('useOrder', () => {
  it('carrega pedido, recarrega sob demanda e distingue 404', async () => {
    let calls = 0;
    const fetchSpy = mockFetch(() => {
      calls += 1;
      if (calls === 1) return jsonResponse(makeOrder({ id: 5, total: 39.8 }));
      if (calls === 2) return jsonResponse(makeOrder({ id: 5, status: 'CONFIRMED', payment_status: 'PAID' }));
      return errorResponse(404, 'order not found');
    });

    const { result } = renderHook(() => useOrder(5));
    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.order?.total).toBe(39.8);

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.order?.status).toBe('CONFIRMED'));

    act(() => result.current.reload());
    await waitFor(() => expect(result.current.status).toBe('not-found'));
    expect(result.current.order).toBeNull();
    expect(result.current.error).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('traduz erro temporário e não chama a API sem id', async () => {
    mockFetch(() => errorResponse(500, 'falha'));
    const { result, unmount } = renderHook(() => useOrder(8));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.error).toContain('problema inesperado');
    unmount();
    vi.restoreAllMocks();

    const fetchSpy = mockFetch(() => jsonResponse(makeOrder()));
    const invalid = renderHook(() => useOrder(null));
    expect(invalid.result.current.status).toBe('not-found');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
