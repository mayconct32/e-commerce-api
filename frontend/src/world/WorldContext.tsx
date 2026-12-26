import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getSkyState, normalizeHour, type SkyState } from './world';

/** Duração de um dia completo no relógio do mundo (4 minutos reais). */
export const WORLD_CYCLE_SECONDS = 240;

interface WorldContextValue {
  hour: number;
  auto: boolean;
  sky: SkyState;
  /** Move o relógio manualmente e pausa o ciclo automático. */
  setHourManual: (hour: number) => void;
  setAuto: (auto: boolean) => void;
  toggleAuto: () => void;
}

const WorldContext = createContext<WorldContextValue | null>(null);

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

interface WorldProviderProps {
  children: ReactNode;
  initialHour?: number;
  /** Padrão: ligado, exceto quando o sistema pede movimento reduzido. */
  initialAuto?: boolean;
}

export function WorldProvider({
  children,
  initialHour = 9.5,
  initialAuto,
}: WorldProviderProps) {
  const [hour, setHour] = useState(() => normalizeHour(initialHour));
  const [auto, setAutoState] = useState(() => initialAuto ?? !prefersReducedMotion());

  useEffect(() => {
    if (!auto) return;
    let previous = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const elapsedSeconds = Math.min((now - previous) / 1000, 10);
      previous = now;
      const deltaHours = (elapsedSeconds * 24) / WORLD_CYCLE_SECONDS;
      setHour((current) => normalizeHour(current + deltaHours));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [auto]);

  const setHourManual = useCallback((nextHour: number) => {
    setAutoState(false);
    setHour(normalizeHour(nextHour));
  }, []);

  const setAuto = useCallback((nextAuto: boolean) => {
    setAutoState(nextAuto);
  }, []);

  const toggleAuto = useCallback(() => {
    setAutoState((current) => !current);
  }, []);

  const sky = useMemo(() => getSkyState(hour), [hour]);

  const value = useMemo<WorldContextValue>(
    () => ({
      hour,
      auto,
      sky,
      setHourManual,
      setAuto,
      toggleAuto,
    }),
    [hour, auto, sky, setHourManual, setAuto, toggleAuto],
  );

  return <WorldContext.Provider value={value}>{children}</WorldContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorld(): WorldContextValue {
  const context = useContext(WorldContext);
  if (!context) {
    throw new Error('useWorld deve ser usado dentro de WorldProvider');
  }
  return context;
}
