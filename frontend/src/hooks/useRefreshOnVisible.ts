import { useEffect, useRef } from 'react';

interface UseRefreshOnVisibleOptions {
  enabled?: boolean;
  /** Evita sequência de requisições se a aba for alternada várias vezes. */
  minIntervalMs?: number;
}

/**
 * Dispara uma atualização quando a aba volta a ficar visível, sem polling.
 * Respeita o intervalo mínimo desde a última atualização bem-sucedida.
 */
export function useRefreshOnVisible(
  onVisible: () => void,
  lastUpdatedAt: number | null,
  { enabled = true, minIntervalMs = 30_000 }: UseRefreshOnVisibleOptions = {},
) {
  const callbackRef = useRef(onVisible);
  const lastUpdatedRef = useRef(lastUpdatedAt);

  useEffect(() => {
    callbackRef.current = onVisible;
  }, [onVisible]);

  useEffect(() => {
    lastUpdatedRef.current = lastUpdatedAt;
  }, [lastUpdatedAt]);

  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      const last = lastUpdatedRef.current;
      if (last !== null && now - last < minIntervalMs) return;
      callbackRef.current();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [enabled, minIntervalMs]);
}
