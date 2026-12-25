interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <span className={`logo${compact ? ' logo--compact' : ''}`}>
      <svg
        className="logo__mark"
        viewBox="0 0 16 16"
        width="40"
        height="40"
        shapeRendering="crispEdges"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="1" y="5" width="14" height="10" fill="#2b1a0e" />
        <rect x="2" y="4" width="12" height="2" fill="#c88c2c" />
        <rect x="3" y="3" width="2" height="1" fill="#e8b23a" />
        <rect x="11" y="3" width="2" height="1" fill="#e8b23a" />
        <rect x="7" y="3" width="2" height="1" fill="#e8b23a" />
        <rect x="2" y="6" width="2" height="8" fill="#8f5c2e" />
        <rect x="12" y="6" width="2" height="8" fill="#8f5c2e" />
        <rect x="4" y="7" width="8" height="1" fill="#e8b23a" />
        <rect x="4" y="13" width="8" height="1" fill="#e8b23a" />
        <rect x="7" y="8" width="2" height="4" fill="#ffe08a" />
        <rect x="7" y="10" width="2" height="1" fill="#5a3a1e" />
        <rect x="0" y="14" width="16" height="1" fill="#0a0704" />
        <rect x="8" y="1" width="2" height="2" fill="#5b9a3a" />
        <rect x="10" y="0" width="3" height="2" fill="#8fbe4f" />
        <rect x="4" y="1" width="1" height="1" fill="#b6dc7c" />
      </svg>
      <span className="logo__text">
        <span className="logo__name">Empório do Mercador</span>
        {!compact && <span className="logo__tag">Itens para a sua jornada</span>}
      </span>
    </span>
  );
}
