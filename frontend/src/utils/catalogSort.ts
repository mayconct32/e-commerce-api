import type { Product } from '../api/types';

export type CatalogSort = 'padrao' | 'nome' | 'menor-preco' | 'maior-preco' | 'recentes';

export const CATALOG_SORT_OPTIONS: ReadonlyArray<{ value: CatalogSort; label: string }> = [
  { value: 'padrao', label: 'Ordem do balcão (API)' },
  { value: 'nome', label: 'Nome de A a Z' },
  { value: 'menor-preco', label: 'Menor preço primeiro' },
  { value: 'maior-preco', label: 'Maior preço primeiro' },
  { value: 'recentes', label: 'Chegadas mais recentes' },
];

export function parseCatalogSort(value: string | null): CatalogSort {
  if (
    value === 'nome' ||
    value === 'menor-preco' ||
    value === 'maior-preco' ||
    value === 'recentes'
  ) {
    return value;
  }
  return 'padrao';
}

function createdAtTime(product: Product): number {
  const time = new Date(product.created_at).getTime();
  return Number.isFinite(time) ? time : 0;
}

export function sortProducts(items: Product[], sort: CatalogSort): Product[] {
  const list = [...items];

  switch (sort) {
    case 'nome':
      return list.sort(
        (a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) || a.id - b.id,
      );
    case 'menor-preco':
      return list.sort(
        (a, b) =>
          a.price - b.price ||
          a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) ||
          a.id - b.id,
      );
    case 'maior-preco':
      return list.sort(
        (a, b) =>
          b.price - a.price ||
          a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }) ||
          a.id - b.id,
      );
    case 'recentes':
      return list.sort(
        (a, b) =>
          createdAtTime(b) - createdAtTime(a) ||
          b.id - a.id ||
          a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }),
      );
    case 'padrao':
    default:
      return list;
  }
}
