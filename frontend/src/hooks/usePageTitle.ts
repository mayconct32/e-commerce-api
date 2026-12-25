import { useEffect } from 'react';

export const DEFAULT_PAGE_TITLE = 'Empório do Mercador · Itens para a sua jornada';

export function usePageTitle(title?: string): void {
  useEffect(() => {
    document.title = title ? `${title} · Empório do Mercador` : DEFAULT_PAGE_TITLE;
  }, [title]);
}
