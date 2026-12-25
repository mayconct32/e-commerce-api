import { ApiError } from '../api/errors';
import { getProductById, peekProduct } from '../api/products';
import type { OrderItem } from '../api/types';

/** Máximo de consultas extras de produtos por pedido aberto (protege o limite de 6/min). */
export const MAX_EXTRA_PRODUCT_LOOKUPS = 4;

export function cachedProductName(productId: number): string | null {
  return peekProduct(productId)?.name ?? null;
}

export function uniqueOrderProductIds(
  items: ReadonlyArray<Pick<OrderItem, 'product_id'>>,
): number[] {
  const seen = new Set<number>();
  const ids: number[] = [];
  for (const item of items) {
    if (seen.has(item.product_id)) continue;
    seen.add(item.product_id);
    ids.push(item.product_id);
  }
  return ids;
}

export interface ProductNameLookupResult {
  names: Record<number, string>;
  attemptedIds: number[];
  blocked: boolean;
  warning: string | null;
}

/**
 * Busca nomes de produtos ausentes do cache local, no máximo `budget` itens.
 * Interrompe em 429/erro para não insistir contra o limite de requisições.
 */
export async function lookupMissingProductNames(
  ids: number[],
  budget: number = MAX_EXTRA_PRODUCT_LOOKUPS,
): Promise<ProductNameLookupResult> {
  const names: Record<number, string> = {};
  const attemptedIds: number[] = [];
  let blocked = false;
  let warning: string | null = null;

  const limit = Math.max(0, Math.min(ids.length, Math.trunc(budget), MAX_EXTRA_PRODUCT_LOOKUPS));
  for (let index = 0; index < limit; index += 1) {
    const productId = ids[index]!;
    attemptedIds.push(productId);
    try {
      const product = await getProductById(productId);
      names[productId] = product.name;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        // Produto removido: não há nome a buscar e não bloqueia os demais.
        continue;
      }
      blocked = true;
      if (error instanceof ApiError && error.status === 429) {
        warning =
          'Muitas requisições ao servidor. Alguns nomes de itens não puderam ser consultados agora; eles seguem identificados pelo código do produto.';
      } else if (error instanceof Error && error.message.trim() !== '') {
        warning = `${error.message} Os itens sem nome seguem identificados pelo código do produto.`;
      } else {
        warning =
          'Não foi possível consultar alguns nomes de itens agora. Eles seguem identificados pelo código do produto.';
      }
      break;
    }
  }

  return { names, attemptedIds, blocked, warning };
}
