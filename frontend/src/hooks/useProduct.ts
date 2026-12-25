import { useEffect, useState } from 'react';
import { ApiError } from '../api/errors';
import { getProductById } from '../api/products';
import type { Product } from '../api/types';
import { getErrorMessage } from '../utils/errors';

export type ProductLoadStatus = 'loading' | 'ready' | 'error' | 'not-found';

interface ProductLoadState {
  id: number | null;
  attempt: number;
  status: ProductLoadStatus;
  product: Product | null;
  error: string | null;
}

interface UseProductResult {
  status: ProductLoadStatus;
  product: Product | null;
  error: string | null;
  retry: () => void;
}

/**
 * Carrega um produto por id. Usa o cache de itens do catálogo quando disponível
 * e diferencia 404 (não encontrado) de falhas temporárias.
 */
export function useProduct(productId: number | null): UseProductResult {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ProductLoadState>(() => ({
    id: productId,
    attempt: 0,
    status: productId === null ? 'not-found' : 'loading',
    product: null,
    error: null,
  }));

  useEffect(() => {
    if (productId === null) return;
    let active = true;

    getProductById(productId)
      .then((product) => {
        if (!active) return;
        setState({ id: productId, attempt, status: 'ready', product, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setState({ id: productId, attempt, status: 'not-found', product: null, error: null });
          return;
        }
        setState({
          id: productId,
          attempt,
          status: 'error',
          product: null,
          error: getErrorMessage(error, 'Não foi possível abrir este item do catálogo.'),
        });
      });

    return () => {
      active = false;
    };
  }, [productId, attempt]);

  const isCurrent = state.id === productId && state.attempt === attempt;
  const current: ProductLoadState = isCurrent
    ? state
    : {
        id: productId,
        attempt,
        status: productId === null ? 'not-found' : 'loading',
        product: null,
        error: null,
      };

  return {
    status: current.status,
    product: current.product,
    error: current.error,
    retry: () => setAttempt((value) => value + 1),
  };
}
