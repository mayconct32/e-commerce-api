import {
  apiDelete,
  apiGet,
  apiGetWithResponse,
  apiPatch,
  apiPost,
  clearInFlightGets,
} from './client';
import type {
  Product,
  ProductCreatePayload,
  ProductUpdatePayload,
} from './types';

export interface ProductListResult {
  items: Product[];
  total: number;
}

export interface ActiveCatalogState {
  items: Product[];
  total: number;
  complete: boolean;
  nextSkip: number;
  loadedAt: number;
}

const PAGE_CACHE_TTL_MS = 15_000;
const ITEM_CACHE_TTL_MS = 30_000;
const CATALOG_TTL_MS = 15_000;
const CATALOG_PAGE_SIZE = 60;
const CATALOG_FOLLOW_UP_LIMIT = 120;
/** Orçamento inicial: 1 requisição + 4 páginas = 5, deixando margem no limite de 6/min. */
const CATALOG_INITIAL_BUDGET = 5;
const CATALOG_MORE_BUDGET = 2;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const pageCache = new Map<string, CacheEntry<ProductListResult>>();
const itemCache = new Map<number, CacheEntry<Product>>();
let catalogState: ActiveCatalogState | null = null;
let catalogInflight: Promise<ActiveCatalogState> | null = null;
let catalogGeneration = 0;

function now(): number {
  return Date.now();
}

function cacheProduct(product: Product): void {
  itemCache.set(product.id, { value: product, expiresAt: now() + ITEM_CACHE_TTL_MS });
}

export function peekProduct(productId: number): Product | null {
  const entry = itemCache.get(productId);
  if (!entry) return null;
  if (entry.expiresAt <= now()) {
    itemCache.delete(productId);
    return null;
  }
  return entry.value;
}

export function invalidateProductCaches(): void {
  catalogGeneration += 1;
  pageCache.clear();
  itemCache.clear();
  catalogState = null;
  catalogInflight = null;
  clearInFlightGets();
}

/** Devolve o catálogo em cache apenas enquanto ainda estiver dentro do TTL. */
export function peekActiveCatalog(): ActiveCatalogState | null {
  if (!catalogState) return null;
  if (now() - catalogState.loadedAt >= CATALOG_TTL_MS) return null;
  return catalogState;
}

interface ListProductsParams {
  skip?: number;
  limit?: number;
  fresh?: boolean;
}

export async function listProducts(params: ListProductsParams = {}): Promise<ProductListResult> {
  const skip = Math.max(0, params.skip ?? 0);
  const limit = Math.max(1, params.limit ?? 50);
  const key = `${skip}:${limit}`;

  if (!params.fresh) {
    const cached = pageCache.get(key);
    if (cached && cached.expiresAt > now()) return cached.value;
  }

  const generation = catalogGeneration;
  const { data, response } = await apiGetWithResponse<Product[]>(
    `/products?skip=${skip}&limit=${limit}`,
  );
  const items = Array.isArray(data) ? data : [];
  const header = response.headers.get('X-Total-Count');
  const parsedTotal = header === null ? Number.NaN : Number.parseInt(header, 10);
  const total = Number.isFinite(parsedTotal) ? Math.max(parsedTotal, items.length) : items.length;

  const result: ProductListResult = { items, total };
  if (generation === catalogGeneration) {
    pageCache.set(key, { value: result, expiresAt: now() + PAGE_CACHE_TTL_MS });
    items.forEach(cacheProduct);
  }
  return result;
}

export async function getProductById(
  productId: number,
  options: { fresh?: boolean; signal?: AbortSignal } = {},
): Promise<Product> {
  if (!options.fresh) {
    const cached = peekProduct(productId);
    if (cached) return cached;
  }
  const generation = catalogGeneration;
  const product = await apiGet<Product>(`/products/${productId}`, {
    signal: options.signal,
  });
  if (generation === catalogGeneration) cacheProduct(product);
  return product;
}

async function fetchActiveCatalog(force: boolean, generation: number): Promise<ActiveCatalogState> {
  const first = await listProducts({ skip: 0, limit: CATALOG_PAGE_SIZE, fresh: force });
  if (generation !== catalogGeneration) return fetchActiveCatalog(force, catalogGeneration);
  let items = [...first.items];
  const total = first.total;
  let requests = 1;

  while (items.length < total && requests < CATALOG_INITIAL_BUDGET) {
    try {
      const limit = Math.min(total - items.length, CATALOG_FOLLOW_UP_LIMIT);
      const page = await listProducts({ skip: items.length, limit, fresh: force });
      if (generation !== catalogGeneration) {
        return fetchActiveCatalog(force, catalogGeneration);
      }
      if (page.items.length === 0) break;
      items = items.concat(page.items);
    } catch {
      break;
    }
    requests += 1;
  }

  const nextState: ActiveCatalogState = {
    items,
    total,
    complete: items.length >= total,
    nextSkip: items.length,
    loadedAt: now(),
  };
  if (generation === catalogGeneration) catalogState = nextState;
  return nextState;
}

export function getActiveCatalog(options: { force?: boolean } = {}): Promise<ActiveCatalogState> {
  const force = options.force ?? false;
  if (!force && catalogState && now() - catalogState.loadedAt < CATALOG_TTL_MS) {
    return Promise.resolve(catalogState);
  }
  if (!force && catalogInflight) return catalogInflight;

  const generation = catalogGeneration;
  const request = fetchActiveCatalog(force, generation).finally(() => {
    if (catalogInflight === request) catalogInflight = null;
  });
  catalogInflight = request;
  return request;
}

export async function loadMoreActiveCatalog(): Promise<ActiveCatalogState> {
  if (!catalogState || catalogState.complete) {
    return catalogState ?? getActiveCatalog();
  }
  if (catalogInflight) return catalogInflight;

  const base = catalogState;
  const generation = catalogGeneration;
  const request = (async () => {
    let items = [...base.items];
    let requests = 0;
    while (items.length < base.total && requests < CATALOG_MORE_BUDGET) {
      try {
        const limit = Math.min(base.total - items.length, CATALOG_FOLLOW_UP_LIMIT);
        const page = await listProducts({ skip: items.length, limit });
        if (page.items.length === 0) break;
        items = items.concat(page.items);
      } catch {
        break;
      }
      requests += 1;
    }
    const nextState: ActiveCatalogState = {
      items,
      total: base.total,
      complete: items.length >= base.total,
      nextSkip: items.length,
      loadedAt: now(),
    };
    if (generation === catalogGeneration) catalogState = nextState;
    return nextState;
  })().finally(() => {
    if (catalogInflight === request) catalogInflight = null;
  });
  catalogInflight = request;
  return request;
}

export async function createProduct(payload: ProductCreatePayload): Promise<Product> {
  const product = await apiPost<Product>('/products', payload, { auth: true });
  invalidateProductCaches();
  return product;
}

export async function updateProduct(
  productId: number,
  payload: ProductUpdatePayload,
): Promise<Product> {
  const product = await apiPatch<Product>(`/products/${productId}`, payload, { auth: true });
  invalidateProductCaches();
  return product;
}

export async function deactivateProduct(productId: number): Promise<Product> {
  const product = await apiDelete<Product>(`/products/${productId}`, { auth: true });
  invalidateProductCaches();
  return product;
}
