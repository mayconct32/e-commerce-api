import { describe, expect, it, vi } from 'vitest';
import {
  deactivateProduct,
  getActiveCatalog,
  getProductById,
  invalidateProductCaches,
  listProducts,
  loadMoreActiveCatalog,
  peekActiveCatalog,
  peekProduct,
} from '../api/products';
import { jsonResponse, makeProduct, mockFetch } from './fixtures';

function parsePage(url: string): { skip: number; limit: number } {
  const parsed = new URL(url);
  return {
    skip: Number(parsed.searchParams.get('skip') ?? 0),
    limit: Number(parsed.searchParams.get('limit') ?? 50),
  };
}

function pageResponse(
  url: string,
  total: number,
  options: { emitHeader?: boolean } = {},
): Response {
  const { skip, limit } = parsePage(url);
  const count = Math.max(0, Math.min(limit, total - skip));
  const items = Array.from({ length: count }, (_, index) =>
    makeProduct({ id: skip + index + 1, name: `Produto ${skip + index + 1}` }),
  );
  const body = JSON.stringify(items);
  return {
    ok: true,
    status: 200,
    headers: {
      get: (name: string) =>
        options.emitHeader === false && name.toLowerCase() === 'x-total-count' ? null : String(total),
    },
    text: async () => body,
  } as unknown as Response;
}

describe('listagem e cache de produtos', () => {
  it('lê X-Total-Count, usa cache de página e permite atualização forçada', async () => {
    const fetchSpy = mockFetch((url) => pageResponse(url, 45));
    const first = await listProducts({ skip: 0, limit: 20 });
    expect(first.items).toHaveLength(20);
    expect(first.total).toBe(45);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const cached = await listProducts({ skip: 0, limit: 20 });
    expect(cached).toEqual(first);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    await listProducts({ skip: 0, limit: 20, fresh: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('deduz total da página quando o cabeçalho não vem', async () => {
    mockFetch((url) => pageResponse(url, 10, { emitHeader: false }));
    const result = await listProducts({ skip: 4, limit: 3 });
    expect(result.items).toHaveLength(3);
    expect(result.total).toBe(3);
  });

  it('guarda produto individual no cache e permite busca fresca', async () => {
    const product = makeProduct({ id: 7, name: 'Lança' });
    const fetchSpy = mockFetch(() => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify(product),
    }) as unknown as Response);
    const fetched = await getProductById(7);
    expect(fetched.name).toBe('Lança');
    expect(peekProduct(7)?.name).toBe('Lança');
    await getProductById(7);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    await getProductById(7, { fresh: true });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('invalida cache após desativar produto', async () => {
    const product = makeProduct({ id: 9, is_active: false });
    mockFetch(() => ({
      ok: true,
      status: 200,
      headers: { get: () => null },
      text: async () => JSON.stringify(product),
    }) as unknown as Response);
    await getProductById(9, { fresh: true });
    expect(peekProduct(9)).not.toBeNull();
    await deactivateProduct(9);
    expect(peekProduct(9)).toBeNull();
  });
});

describe('catálogo ativo com orçamento de requisições', () => {
  it('para em 5 requisições iniciais e sinaliza catálogo incompleto', async () => {
    invalidateProductCaches();
    const fetchSpy = mockFetch((url) => pageResponse(url, 1000));

    const catalog = await getActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(5);
    expect(catalog.items).toHaveLength(540);
    expect(catalog.total).toBe(1000);
    expect(catalog.complete).toBe(false);
    expect(catalog.nextSkip).toBe(540);
    expect(catalog.items[0]?.id).toBe(1);
    expect(catalog.items.at(-1)?.id).toBe(540);

    await getActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(5);

    const more = await loadMoreActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(7);
    expect(more.items).toHaveLength(780);
    expect(more.nextSkip).toBe(780);
    expect(more.complete).toBe(false);
  });

  it('respeita o TTL mesmo quando o catálogo está completo', async () => {
    invalidateProductCaches();
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    const fetchSpy = mockFetch((url) => pageResponse(url, 10));

    const first = await getActiveCatalog();
    expect(first.complete).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(peekActiveCatalog()).not.toBeNull();

    now += 14_000;
    await getActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    now += 2_000;
    expect(peekActiveCatalog()).toBeNull();
    await getActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('descarta do cache uma resposta que chega depois de uma invalidação', async () => {
    invalidateProductCaches();
    let resolveFetch: ((value: Response) => void) | null = null;
    mockFetch(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const pending = listProducts({ skip: 0, limit: 20 });
    expect(resolveFetch).not.toBeNull();
    invalidateProductCaches();
    resolveFetch!(jsonResponse([makeProduct({ id: 501, name: 'Antigo' })], {
      headers: { 'X-Total-Count': '1' },
    }));
    const result = await pending;
    expect(result.items[0]?.name).toBe('Antigo');
    expect(peekProduct(501)).toBeNull();
  });

  it('conclui o catálogo quando a segunda página cobre o total', async () => {
    invalidateProductCaches();
    const fetchSpy = mockFetch((url) => pageResponse(url, 90));
    const catalog = await getActiveCatalog();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(catalog.items).toHaveLength(90);
    expect(catalog.complete).toBe(true);
    expect(catalog.nextSkip).toBe(90);
    expect(parsePage(fetchSpy.mock.calls[0]![0] as string)).toEqual({ skip: 0, limit: 60 });
    expect(parsePage(fetchSpy.mock.calls[1]![0] as string)).toEqual({ skip: 60, limit: 30 });
  });
});
