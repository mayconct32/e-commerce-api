interface PixelLoaderProps {
  label?: string;
  className?: string;
}

export function PixelLoader({ label = 'Carregando', className }: PixelLoaderProps) {
  return (
    <span className={`pixel-loader${className ? ` ${className}` : ''}`} role="status" aria-label={label}>
      <span className="pixel-loader__dot" />
      <span className="pixel-loader__dot" />
      <span className="pixel-loader__dot" />
      <span className="pixel-loader__dot" />
    </span>
  );
}

interface LoadingBlockProps {
  label?: string;
}

export function LoadingBlock({ label = 'Carregando…' }: LoadingBlockProps) {
  return (
    <div className="loading-block">
      <PixelLoader label={label} />
      <p>{label}</p>
    </div>
  );
}
