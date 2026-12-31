import { useRelativeNow } from '../../hooks/useRelativeNow';
import { formatRelativeTime } from '../../utils/relativeTime';
import { Icon } from '../ui/Icon';

interface UpdatedStampProps {
  updatedAt: number | null;
  className?: string;
}

/** Mostra há quanto tempo os dados foram buscados, sem polling. */
export function UpdatedStamp({ updatedAt, className }: UpdatedStampProps) {
  const now = useRelativeNow();
  if (updatedAt === null) return null;

  return (
    <span className={`updated-stamp${className ? ` ${className}` : ''}`}>
      <Icon name="clock" size={14} />
      <span>
        Atualizado{' '}
        <time dateTime={new Date(updatedAt).toISOString()}>
          {formatRelativeTime(updatedAt, now)}
        </time>
      </span>
    </span>
  );
}
