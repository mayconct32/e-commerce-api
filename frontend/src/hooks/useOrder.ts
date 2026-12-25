import { useEffect, useState } from 'react';
import { ApiError } from '../api/errors';
import { getOrder } from '../api/orders';
import type { Order } from '../api/types';
import { getErrorMessage } from '../utils/errors';

export type OrderLoadStatus = 'loading' | 'ready' | 'error' | 'not-found';

interface OrderLoadState {
  id: number | null;
  attempt: number;
  status: OrderLoadStatus;
  order: Order | null;
  error: string | null;
}

interface UseOrderResult {
  status: OrderLoadStatus;
  order: Order | null;
  error: string | null;
  reload: () => void;
}

/** Carrega um pedido por id, distinguindo 404 de falhas temporárias. */
export function useOrder(orderId: number | null): UseOrderResult {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<OrderLoadState>(() => ({
    id: orderId,
    attempt: 0,
    status: orderId === null ? 'not-found' : 'loading',
    order: null,
    error: null,
  }));

  useEffect(() => {
    if (orderId === null) return;
    let active = true;

    getOrder(orderId)
      .then((order) => {
        if (!active) return;
        setState({ id: orderId, attempt, status: 'ready', order, error: null });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setState({ id: orderId, attempt, status: 'not-found', order: null, error: null });
          return;
        }
        setState({
          id: orderId,
          attempt,
          status: 'error',
          order: null,
          error: getErrorMessage(error, 'Não foi possível carregar os dados deste pedido.'),
        });
      });

    return () => {
      active = false;
    };
  }, [orderId, attempt]);

  const isCurrent = state.id === orderId && state.attempt === attempt;
  const current: OrderLoadState = isCurrent
    ? state
    : {
        id: orderId,
        attempt,
        status: orderId === null ? 'not-found' : 'loading',
        order: null,
        error: null,
      };

  return {
    status: current.status,
    order: current.order,
    error: current.error,
    reload: () => setAttempt((value) => value + 1),
  };
}
