import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getActiveCatalog,
  loadMoreActiveCatalog,
  peekActiveCatalog,
  type ActiveCatalogState,
} from '../api/products';
import { getErrorMessage } from '../utils/errors';

interface CatalogHookState {
  status: 'loading' | 'ready' | 'error';
  catalog: ActiveCatalogState | null;
  error: string | null;
}

interface UseActiveCatalogResult extends CatalogHookState {
  loadingMore: boolean;
  reload: () => void;
  loadMore: () => Promise<void>;
}

export function useActiveCatalog(enabled = true): UseActiveCatalogResult {
  const [state, setState] = useState<CatalogHookState>(() => {
    const cached = enabled ? peekActiveCatalog() : null;
    return {
      status: cached ? 'ready' : enabled ? 'loading' : 'ready',
      catalog: cached,
      error: null,
    };
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const requestId = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const id = requestId.current + 1;
    requestId.current = id;
    setState((previous) => ({
      status: previous.catalog ? 'ready' : 'loading',
      catalog: previous.catalog,
      error: null,
    }));

    getActiveCatalog()
      .then((catalog) => {
        if (requestId.current !== id) return;
        setState({ status: 'ready', catalog, error: null });
      })
      .catch((error: unknown) => {
        if (requestId.current !== id) return;
        setState((previous) => ({
          status: 'error',
          catalog: previous.catalog,
          error: getErrorMessage(error, 'Não foi possível carregar o catálogo do empório.'),
        }));
      });

    return () => {
      requestId.current += 1;
    };
  }, [enabled]);

  const reload = useCallback(() => {
    if (!enabled) return;
    const id = requestId.current + 1;
    requestId.current = id;
    setState({ status: 'loading', catalog: null, error: null });
    getActiveCatalog({ force: true })
      .then((catalog) => {
        if (requestId.current !== id) return;
        setState({ status: 'ready', catalog, error: null });
      })
      .catch((error: unknown) => {
        if (requestId.current !== id) return;
        setState({
          status: 'error',
          catalog: null,
          error: getErrorMessage(error, 'Não foi possível carregar o catálogo do empório.'),
        });
      });
  }, [enabled]);

  const loadedCount = state.catalog?.items.length ?? 0;

  const loadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const catalog = await loadMoreActiveCatalog();
      if (catalog.items.length <= loadedCount && !catalog.complete) {
        setState((previous) => ({
          ...previous,
          catalog,
          error:
            'Não foi possível carregar mais itens agora. O servidor pode ter limitado as requisições (6 por minuto) — tente novamente em instantes.',
        }));
      } else {
        setState({ status: 'ready', catalog, error: null });
      }
    } catch (error) {
      setState((previous) => ({
        ...previous,
        error: getErrorMessage(error, 'Não foi possível carregar mais produtos agora.'),
      }));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, loadedCount]);

  return { ...state, loadingMore, reload, loadMore };
}
