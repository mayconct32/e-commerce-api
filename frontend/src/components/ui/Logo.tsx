interface LogoProps {
  compact?: boolean;
}

export function Logo({ compact = false }: LogoProps) {
  return (
    <span className={`logo${compact ? ' logo--compact' : ''}`}>
      <img
        className="logo__mark logo__terraria"
        src="/terraria/ui/terraria-logo.png"
        alt=""
        decoding="async"
        width={486}
        height={142}
        draggable={false}
      />
      <span className="logo__text">
        <span className="logo__name">Empório do Mercador</span>
        {!compact && <span className="logo__tag">Inspirado em Terraria</span>}
      </span>
    </span>
  );
}
