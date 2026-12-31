import { useCallback, useEffect, useState } from 'react';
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
  updatedAt: number | null;
  refreshError: string | null;
}

interface UseOrderResult {
  status: OrderLoadStatus;
  order: Order | null;
  error: string | null;
  refreshError: string | null;
  reload: () => void;
  refreshing: boolean;
  updatedAt: number | null;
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
    updatedAt: null,
    refreshError: null,
  }));

  useEffect(() => {
    if (orderId === null) return;
    let active = true;

    getOrder(orderId)
      .then((order) => {
        if (!active) return;
        setState({
          id: orderId,
          attempt,
          status: 'ready',
          order,
          error: null,
          updatedAt: Date.now(),
          refreshError: null,
        });
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) {
          setState({
            id: orderId,
            attempt,
            status: 'not-found',
            order: null,
            error: null,
            updatedAt: null,
            refreshError: null,
          });
          return;
        }
        const message = getErrorMessage(error, 'Não foi possível carregar os dados deste pedido.');
        setState((previous) => {
          if (previous.id === orderId && previous.status === 'ready' && previous.order) {
            return { ...previous, attempt, refreshError: message };
          }
          return {
            id: orderId,
            attempt,
            status: 'error',
            order: null,
            error: message,
            updatedAt: null,
            refreshError: null,
          };
        });
      });

    return () => {
      active = false;
    };
  }, [orderId, attempt]);

  const isCurrent = state.id === orderId && state.attempt === attempt;
  const refreshing = !isCurrent && state.id === orderId && state.status === 'ready';
  const current: OrderLoadState = isCurrent
    ? state
    : refreshing
      ? { ...state, attempt, refreshError: null }
      : {
          id: orderId,
          attempt,
          status: orderId === null ? 'not-found' : 'loading',
          order: null,
          error: null,
          updatedAt: null,
          refreshError: null,
        };

  const reload = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    status: current.status,
    order: current.order,
    error: current.error,
    refreshError: current.refreshError,
    reload,
    refreshing,
    updatedAt: current.updatedAt,
  };
}
