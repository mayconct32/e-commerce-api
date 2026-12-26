import type { CSSProperties, ReactNode } from 'react';
import { useWorld } from '../../world/WorldContext';

/**
 * Aplica as variáveis CSS do ciclo do mundo ao contêiner raiz da aplicação.
 * O céu, a iluminação e os materiais reagem ao horário sem acoplar o backend.
 */
export function WorldFrame({ children }: { children: ReactNode }) {
  const { sky } = useWorld();
  return (
    <div
      className="app-shell"
      data-world-phase={sky.phase}
      style={sky.cssVars as CSSProperties}
    >
      {children}
    </div>
  );
}
