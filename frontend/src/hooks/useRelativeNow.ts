import { useEffect, useState } from 'react';

const RELATIVE_TICK_MS = 30_000;

/** Relógio local para rótulos "há X min"; não faz requisições. */
export function useRelativeNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), RELATIVE_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  return now;
}
