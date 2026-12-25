import { useEffect, useMemo, useState } from 'react';
import type { OrderItem } from '../api/types';
import {
  cachedProductName,
  lookupMissingProductNames,
  MAX_EXTRA_PRODUCT_LOOKUPS,
  uniqueOrderProductIds,
} from '../utils/orderItems';

interface LookupState {
  names: Record<number, string>;
  attemptedIds: number[];
  blocked: boolean;
  warning: string | null;
}

interface UseOrderProductNamesResult {
  names: Record<number, string | null>;
  loading: boolean;
  warning: string | null;
  unresolvedCount: number;
}

/**
 * Resolve nomes de produtos de um pedido via cache local e, se habilitado,
 * faz buscas extras limitadas (máximo 4) com parada em 429/erro.
 */
export function useOrderProductNames(
  items: ReadonlyArray<OrderItem>,
  enabled = true,
): UseOrderProductNamesResult {
  const [lookup, setLookup] = useState<LookupState>({
    names: {},
    attemptedIds: [],
    blocked: false,
    warning: null,
  });

  const ids = useMemo(() => uniqueOrderProductIds(items), [items]);
  const attempted = useMemo(() => new Set(lookup.attemptedIds), [lookup.attemptedIds]);

  const pending = useMemo(() => {
    if (!enabled) return [];
    return ids.filter(
      (productId) =>
        !lookup.names[productId] &&
        !cachedProductName(productId) &&
        !attempted.has(productId),
    );
  }, [attempted, enabled, ids, lookup.names]);

  const budgetLeft =
    enabled && !lookup.blocked
      ? Math.max(0, MAX_EXTRA_PRODUCT_LOOKUPS - lookup.attemptedIds.length)
      : 0;
  const targets = pending.slice(0, budgetLeft);
  const targetsKey = targets.join(',');

  useEffect(() => {
    if (targetsKey === '') return;
    let active = true;
    const targetIds = targetsKey.split(',').map(Number);

    lookupMissingProductNames(targetIds, targetIds.length)
      .then((result) => {
        if (!active) return;
        setLookup((previous) => ({
          names: { ...previous.names, ...result.names },
          attemptedIds: [...previous.attemptedIds, ...result.attemptedIds],
          blocked: previous.blocked || result.blocked,
          warning: result.warning ?? previous.warning,
        }));
      })
      .catch(() => {
        if (!active) return;
        setLookup((previous) => ({
          ...previous,
          blocked: true,
          warning:
            'Não foi possível consultar alguns nomes de itens agora. Eles seguem identificados pelo código do produto.',
        }));
      });

    return () => {
      active = false;
    };
  }, [targetsKey]);

  const names = useMemo(() => {
    const map: Record<number, string | null> = {};
    for (const productId of ids) {
      map[productId] = lookup.names[productId] ?? cachedProductName(productId);
    }
    return map;
  }, [ids, lookup.names]);

  const unresolvedCount = ids.reduce(
    (total, productId) => total + (names[productId] ? 0 : 1),
    0,
  );
  const loading = enabled && !lookup.blocked && budgetLeft > 0 && pending.length > 0;

  return {
    names,
    loading,
    warning: lookup.warning,
    unresolvedCount,
  };
}
